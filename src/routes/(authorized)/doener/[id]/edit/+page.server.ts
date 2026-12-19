// src/routes/doener/[id]/edit/+page.server.ts
// This is for editing a döner LISTING (not a review)
import { error, redirect, fail, isRedirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { db } from '#lib/server/db';
import { doenerRestaurants, files } from '#lib/server/schema';
import { eq } from 'drizzle-orm';
import { superValidate, message } from 'sveltekit-superforms';
import { valibot } from 'sveltekit-superforms/adapters/valibot';
import { createDoenerSchema } from './schema';
import { getSignedDownloadUrl, uploadFileFromForm } from '#lib/server/backblaze';
import { randomUUID } from 'crypto';
import { getCityFromCoordinates } from '#lib/server/geocode';

export const load: PageServerLoad = async ({ params, locals, url }) => {
	if (!locals.user) {
		throw redirect(302, `/auth/login?next=${encodeURIComponent(url.pathname)}`);
	}

	const restaurantId = Number(params.id);
	if (!Number.isInteger(restaurantId)) {
		throw error(404, 'Restaurant not found');
	}

	const restaurant = await db.query.doenerRestaurants.findFirst({
		where: eq(doenerRestaurants.id, restaurantId),
		with: {
			image: true,
		},
	});

	if (!restaurant) {
		throw error(404, 'Restaurant not found');
	}

	// Only the creator or admin can edit
	if (restaurant.addedBy !== locals.user.id && !locals.user.isAdmin) {
		throw error(403, 'You do not have permission to edit this döner listing');
	}

	const form = await superValidate(
		{
			restaurantName: restaurant.name,
			latitude: restaurant.latitude,
			longitude: restaurant.longitude,
			breadShape: restaurant.breadShape ?? undefined,
			breadHasSesame: restaurant.breadHasSesame ?? false,
			breadFluffyInside: restaurant.breadFluffyInside ?? false,
			breadCrispyOutside: restaurant.breadCrispyOutside ?? false,
			meatType: restaurant.meatType ?? undefined,
			meatProtein: restaurant.meatProtein ?? undefined,
			meatSeasoning: restaurant.meatSeasoning ?? undefined,
			onionLevel: restaurant.onionLevel || null,
			krautLevel: restaurant.krautLevel || null,
			hasYoghurtSauce: restaurant.hasYoghurtSauce ?? false,
			hasGarlicSauce: restaurant.hasGarlicSauce ?? false,
		},
		valibot(createDoenerSchema),
	);

	return {
		form,
		restaurant: {
			id: restaurant.id,
			name: restaurant.name,
			city: restaurant.city,
			country: restaurant.country,
			currentImageUrl: restaurant.image ? getSignedDownloadUrl(restaurant.image.key) : null,
		},
		isAdmin: locals.user.isAdmin,
	};
};

export const actions: Actions = {
	default: async ({ request, params, locals }) => {
		if (!locals.user) {
			throw redirect(302, '/auth/login');
		}

		const restaurantId = Number(params.id);
		if (!Number.isInteger(restaurantId)) {
			return fail(400, { error: 'Invalid restaurant ID' });
		}

		const restaurant = await db.query.doenerRestaurants.findFirst({
			where: eq(doenerRestaurants.id, restaurantId),
		});

		if (!restaurant) {
			return fail(404, { error: 'Restaurant not found' });
		}

		if (restaurant.addedBy !== locals.user.id && !locals.user.isAdmin) {
			return fail(403, { error: 'You do not have permission to edit this döner listing' });
		}

		const form = await superValidate(request, valibot(createDoenerSchema));

		if (!form.valid) {
			return message(form, 'Please fix the validation errors', { status: 400 });
		}

		const {
			restaurantName,
			doenerImage,
			latitude,
			longitude,
			breadShape,
			breadHasSesame,
			breadFluffyInside,
			breadCrispyOutside,
			meatType,
			meatProtein,
			meatSeasoning,
			onionLevel,
			krautLevel,
			hasYoghurtSauce,
			hasGarlicSauce,
		} = form.data;

		try {
			let imageFileId = restaurant.doenerImage;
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
					uploadedBy: locals.user.id,
				});

				if (restaurant.doenerImage) {
					await db.delete(files).where(eq(files.id, restaurant.doenerImage));
				}

				imageFileId = fileId;
			}

			// A moved pin must not keep the old city/country in search results.
			const locationChanged =
				Math.abs(latitude - restaurant.latitude) > 1e-6 ||
				Math.abs(longitude - restaurant.longitude) > 1e-6;
			const location = locationChanged ? await getCityFromCoordinates(latitude, longitude) : null;

			await db
				.update(doenerRestaurants)
				.set({
					name: restaurantName,
					latitude,
					longitude,
					...(location ? { city: location.city, country: location.country } : {}),
					doenerImage: imageFileId,
					breadShape,
					breadHasSesame,
					breadFluffyInside,
					breadCrispyOutside,
					meatType,
					meatProtein,
					meatSeasoning,
					onionLevel: onionLevel || null,
					krautLevel: krautLevel || null,
					hasYoghurtSauce,
					hasGarlicSauce,
					updatedAt: new Date(),
				})
				.where(eq(doenerRestaurants.id, restaurantId));

			throw redirect(303, `/doener/${restaurantId}`);
		} catch (err) {
			// Redirects are not Responses - rethrow them before reporting failure.
			if (isRedirect(err)) throw err;
			console.error('Error updating döner listing:', err);
			return message(form, 'Failed to update döner listing. Please try again.', { status: 500 });
		}
	},
};
