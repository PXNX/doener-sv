// src/routes/my-reviews/+page.server.ts
import { fail, redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { db } from '#lib/server/db';
import { doenerReviews, doenerRestaurants } from '#lib/server/schema';
import { eq, desc, and } from 'drizzle-orm';
import { getImageUrls } from '#lib/server/backblaze';
import { refreshRestaurantRatingSummary } from '#lib/server/restaurant-stats';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, `/auth/login?next=${encodeURIComponent(url.pathname)}`);
	}

	// Fetch user's reviews with restaurant info. Only the columns the page
	// renders are selected - the full review row is ~50 columns.
	const userReviews = await db
		.select({
			review: {
				id: doenerReviews.id,
				restaurantId: doenerReviews.restaurantId,
				meatRating: doenerReviews.meatRating,
				breadRating: doenerReviews.breadRating,
				veggiesRating: doenerReviews.veggiesRating,
				sauceRating: doenerReviews.sauceRating,
				description: doenerReviews.description,
				createdAt: doenerReviews.createdAt,
				meatChicken: doenerReviews.meatChicken,
				meatBeef: doenerReviews.meatBeef,
				meatLamb: doenerReviews.meatLamb,
				meatStyle: doenerReviews.meatStyle,
				breadShape: doenerReviews.breadShape,
				breadSesameSeeds: doenerReviews.breadSesameSeeds,
				hasHerbalSauce: doenerReviews.hasHerbalSauce,
				hasYoghurtSauce: doenerReviews.hasYoghurtSauce,
				hasGarlicSauce: doenerReviews.hasGarlicSauce,
				hasCocktailSauce: doenerReviews.hasCocktailSauce,
				hasSpicySauce: doenerReviews.hasSpicySauce,
				doenerSize: doenerReviews.doenerSize,
				price: doenerReviews.price,
				overallFlavorRating: doenerReviews.overallFlavorRating,
				cleanlinessRating: doenerReviews.cleanlinessRating,
			},
			restaurant: {
				id: doenerRestaurants.id,
				name: doenerRestaurants.name,
				city: doenerRestaurants.city,
				country: doenerRestaurants.country,
				doenerImage: doenerRestaurants.doenerImage,
			},
		})
		.from(doenerReviews)
		.innerJoin(doenerRestaurants, eq(doenerReviews.restaurantId, doenerRestaurants.id))
		.where(eq(doenerReviews.userId, locals.user.id))
		.orderBy(desc(doenerReviews.createdAt));

	// Resolve every restaurant image in one storage lookup.
	const imageUrls = await getImageUrls(userReviews.map(({ restaurant }) => restaurant.doenerImage));

	const reviews = userReviews.map(({ review, restaurant }) => {
		// Get image from restaurant
		const imageUrl = restaurant.doenerImage
			? (imageUrls.get(restaurant.doenerImage) ?? null)
			: null;

		// Calculate overall rating from category ratings
		const overallRating = Math.round(
			(review.meatRating + review.breadRating + review.veggiesRating + review.sauceRating) / 4,
		);

		return {
			id: review.id,
			restaurantId: review.restaurantId,
			rating: overallRating,
			// Individual category ratings
			meatRating: review.meatRating,
			breadRating: review.breadRating,
			veggiesRating: review.veggiesRating,
			sauceRating: review.sauceRating,
			description: review.description,
			createdAt: review.createdAt.toISOString(),
			// Meat details from review
			meatChicken: review.meatChicken,
			meatBeef: review.meatBeef,
			meatLamb: review.meatLamb,
			meatStyle: review.meatStyle,
			// Bread details from review
			breadShape: review.breadShape,
			breadSesameSeeds: review.breadSesameSeeds,
			// Sauce details from review
			hasHerbalSauce: review.hasHerbalSauce,
			hasYoghurtSauce: review.hasYoghurtSauce,
			hasGarlicSauce: review.hasGarlicSauce,
			hasCocktailSauce: review.hasCocktailSauce,
			hasSpicySauce: review.hasSpicySauce,
			// Overall details from review
			doenerSize: review.doenerSize,
			price: review.price,
			overallFlavorRating: review.overallFlavorRating,
			cleanlinessRating: review.cleanlinessRating,
			imageUrl,
			restaurant: {
				id: restaurant.id,
				name: restaurant.name,
				city: restaurant.city,
				country: restaurant.country,
			},
		};
	});

	return {
		reviews,
	};
};

export const actions: Actions = {
	// Reviews are yours to remove; the restaurant summary is rebuilt afterwards.
	delete: async ({ request, locals }) => {
		if (!locals.user) throw redirect(302, '/auth/login');

		const formData = await request.formData();
		const reviewId = Number(formData.get('reviewId'));
		if (!Number.isInteger(reviewId)) {
			return fail(400, { error: 'Invalid review' });
		}

		const review = await db.query.doenerReviews.findFirst({
			where: and(eq(doenerReviews.id, reviewId), eq(doenerReviews.userId, locals.user.id)),
		});
		if (!review) {
			return fail(404, { error: 'Review not found' });
		}

		await db.delete(doenerReviews).where(eq(doenerReviews.id, review.id));
		await refreshRestaurantRatingSummary(review.restaurantId);

		return { deleted: true };
	},
};
