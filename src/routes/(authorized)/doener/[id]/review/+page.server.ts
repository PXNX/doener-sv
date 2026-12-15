import { error, fail, redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import { doenerRestaurants, doenerReviews, files } from '$lib/server/schema';
import { eq, and } from 'drizzle-orm';
import { getImageUrl, uploadFileFromForm } from '$lib/server/backblaze';
import { superValidate, message } from 'sveltekit-superforms';
import type { InferInput } from 'valibot';
import { valibot } from 'sveltekit-superforms/adapters/valibot';
import { createReviewSchema } from './schema';
import { randomUUID } from 'crypto';
import { refreshRestaurantRatingSummary } from '$lib/server/restaurant-stats';

export const load: PageServerLoad = async ({ params, locals }) => {
	const account = locals.user!;
	const restaurantId = parseInt(params.id);

	if (isNaN(restaurantId)) {
		throw error(400, 'Invalid restaurant ID');
	}

	const restaurant = await db.query.doenerRestaurants.findFirst({
		where: eq(doenerRestaurants.id, restaurantId),
	});

	if (!restaurant) {
		throw error(404, 'Restaurant not found');
	}

	const existingReview = await db.query.doenerReviews.findFirst({
		where: and(eq(doenerReviews.restaurantId, restaurantId), eq(doenerReviews.userId, account.id)),
	});

	const imageUrl = await getImageUrl(restaurant.doenerImage);

	// Editing reuses the same wizard, prefilled with the existing values. The
	// stored row uses nulls where the schema applies defaults, and its image
	// column is a file id rather than a File, so both are dropped before
	// validating; unknown columns (id, dates) are ignored by the schema.
	const existingValues = existingReview
		? (Object.fromEntries(
				Object.entries(existingReview).filter(
					([key, value]) => key !== 'reviewImage' && value !== null,
				),
			) as Partial<InferInput<typeof createReviewSchema>>)
		: undefined;

	const form = existingValues
		? await superValidate(existingValues, valibot(createReviewSchema), { errors: false })
		: await superValidate(valibot(createReviewSchema));

	return {
		restaurant: {
			id: restaurant.id,
			name: restaurant.name,
			city: restaurant.city,
			country: restaurant.country,
			doenerImage: imageUrl,
		},
		form,
		isEditing: Boolean(existingReview),
	};
};

export const actions: Actions = {
	default: async ({ request, params, locals }) => {
		const account = locals.user!;
		const restaurantId = parseInt(params.id);

		if (isNaN(restaurantId)) {
			return fail(400, { error: 'Invalid restaurant ID' });
		}

		const restaurant = await db.query.doenerRestaurants.findFirst({
			where: eq(doenerRestaurants.id, restaurantId),
		});

		if (!restaurant) {
			return fail(404, { error: 'Restaurant not found' });
		}

		const existingReview = await db.query.doenerReviews.findFirst({
			where: and(
				eq(doenerReviews.restaurantId, restaurantId),
				eq(doenerReviews.userId, account.id),
			),
		});

		const form = await superValidate(request, valibot(createReviewSchema));

		if (!form.valid) {
			return message(form, 'Please fix the validation errors', { status: 400 });
		}

		const d = form.data;

		// Handle image upload
		let imageFileId: string | null = null;
		if (d.reviewImage) {
			const uploadResult = await uploadFileFromForm(d.reviewImage);
			if (!uploadResult.success) {
				return message(form, 'Failed to upload image', { status: 500 });
			}
			const fileId = randomUUID();
			await db.insert(files).values({
				id: fileId,
				key: uploadResult.key,
				fileName: d.reviewImage.name,
				contentType: 'image/webp',
				sizeBytes: d.reviewImage.size,
				uploadedBy: account.id,
			});
			imageFileId = fileId;
		}

		const values = {
			// Keep the existing photo unless a new one was uploaded.
			reviewImage: imageFileId ?? existingReview?.reviewImage ?? null,
			// Meat
			meatChicken: d.meatChicken,
			meatBeef: d.meatBeef,
			meatLamb: d.meatLamb,
			meatStyle: d.meatStyle,
			meatJuiciness: d.meatJuiciness,
			meatCrispiness: d.meatCrispiness,
			meatDryFeel: d.meatDryFeel,
			meatFatty: d.meatFatty,
			meatRating: d.meatRating,
			// Bread
			breadShape: d.breadShape,
			breadThickness: d.breadThickness,
			breadCrispiness: d.breadCrispiness,
			breadFluffy: d.breadFluffy,
			breadSesameSeeds: d.breadSesameSeeds,
			breadRating: d.breadRating,
			// Veggies
			hasTomatoes: d.hasTomatoes,
			onionType: d.onionType,
			redCabbageType: d.redCabbageType,
			hasCabbage: d.hasCabbage,
			saladType: d.saladType,
			hasRucola: d.hasRucola,
			hasCorn: d.hasCorn,
			hasParsley: d.hasParsley,
			veggiesRating: d.veggiesRating,
			// Sauces
			hasHerbalSauce: d.hasHerbalSauce,
			hasYoghurtSauce: d.hasYoghurtSauce,
			hasGarlicSauce: d.hasGarlicSauce,
			hasCocktailSauce: d.hasCocktailSauce,
			hasSpicySauce: d.hasSpicySauce,
			sauceRating: d.sauceRating,
			// Overall
			overallFlavorRating: d.overallFlavorRating,
			doenerSize: d.doenerSize,
			price: d.price,
			cleanlinessRating: d.cleanlinessRating,
			description: d.description || '',
		};

		if (existingReview) {
			await db
				.update(doenerReviews)
				.set({ ...values, updatedAt: new Date() })
				.where(eq(doenerReviews.id, existingReview.id));
		} else {
			await db.insert(doenerReviews).values({ restaurantId, userId: account.id, ...values });
		}

		await refreshRestaurantRatingSummary(restaurantId);

		redirect(303, `/doener/${restaurantId}`);
	},
};
