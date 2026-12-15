import { db } from '$lib/server/db';
import { doenerRestaurants, files } from '$lib/server/schema';
import { fail, redirect } from '@sveltejs/kit';
import { and, or, sql } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import type { Actions, PageServerLoad } from './$types';
import { uploadFileFromForm } from '$lib/server/backblaze';
import { superValidate, message } from 'sveltekit-superforms';
import { valibot } from 'sveltekit-superforms/adapters/valibot';
import { createDoenerSchema } from './schema';
import { getCityFromCoordinates } from '$lib/server/geocode';
import { calculateDistance } from '$lib/server/search';

function cleanRestaurantName(name: string): string {
	return name.split(',')[0].trim();
}

export const load: PageServerLoad = async ({ url }) => {
	const form = await superValidate(valibot(createDoenerSchema));

	const lat = url.searchParams.get('lat');
	const lon = url.searchParams.get('lon');
	const name = url.searchParams.get('name');

	if (lat && lon) {
		const latitude = parseFloat(lat);
		const longitude = parseFloat(lon);

		if (
			!isNaN(latitude) &&
			!isNaN(longitude) &&
			latitude >= -90 &&
			latitude <= 90 &&
			longitude >= -180 &&
			longitude <= 180
		) {
			form.data.latitude = latitude;
			form.data.longitude = longitude;
		}
	}

	if (name) {
		form.data.restaurantName = cleanRestaurantName(name);
	}

	return { form };
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const account = locals.user!;
		const form = await superValidate(request, valibot(createDoenerSchema));

		if (!form.valid) {
			return message(form, 'Please fix the validation errors', { status: 400 });
		}

		const { restaurantName, latitude, longitude, doenerImage } = form.data;

		const { city, country } = await getCityFromCoordinates(latitude, longitude);

		// Warn instead of failing: a nearby pin or the same name in the same city
		// usually means the stand was already added and only needs a review.
		const candidates = await db
			.select({
				id: doenerRestaurants.id,
				name: doenerRestaurants.name,
				city: doenerRestaurants.city,
				latitude: doenerRestaurants.latitude,
				longitude: doenerRestaurants.longitude,
			})
			.from(doenerRestaurants)
			.where(
				or(
					and(
						sql`ABS(${doenerRestaurants.latitude} - ${latitude}) < 0.01`,
						sql`ABS(${doenerRestaurants.longitude} - ${longitude}) < 0.01`,
					),
					and(
						sql`LOWER(${doenerRestaurants.name}) = LOWER(${restaurantName})`,
						sql`LOWER(${doenerRestaurants.city}) = LOWER(${city})`,
					),
				),
			)
			.limit(10);

		const normalizedName = restaurantName.trim().toLowerCase();
		const duplicates = candidates
			.map((candidate) => ({
				id: candidate.id,
				name: candidate.name,
				city: candidate.city,
				distanceM: Math.round(
					calculateDistance(latitude, longitude, candidate.latitude, candidate.longitude) * 1000,
				),
			}))
			.filter(
				(candidate) =>
					candidate.distanceM <= 100 || candidate.name.trim().toLowerCase() === normalizedName,
			)
			.sort((a, b) => a.distanceM - b.distanceM)
			.slice(0, 5);

		if (duplicates.length > 0) {
			return fail(409, { form, duplicates });
		}

		let imageFileId: string | null = null;
		if (doenerImage) {
			const uploadResult = await uploadFileFromForm(doenerImage);

			if (!uploadResult.success) {
				return message(form, 'Failed to upload image', { status: 500 });
			}

			const fileId = randomUUID();
			await db.insert(files).values({
				id: fileId,
				key: uploadResult.key,
				fileName: doenerImage.name,
				contentType: 'image/webp',
				sizeBytes: doenerImage.size,
				uploadedBy: account.id,
			});
			imageFileId = fileId;
		}

		const result = await db
			.insert(doenerRestaurants)
			.values({
				name: restaurantName,
				city,
				country,
				latitude,
				longitude,
				doenerImage: imageFileId,
				addedBy: account.id,
				reviewCount: 0,
			})
			.returning();

		if (!result || result.length === 0 || !result[0]?.id) {
			return message(form, 'Failed to create döner listing. Please try again.', { status: 500 });
		}

		redirect(303, `/doener/${result[0].id}/review`);
	},
};
