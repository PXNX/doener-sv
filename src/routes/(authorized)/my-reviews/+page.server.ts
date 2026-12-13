// src/routes/my-reviews/+page.server.ts
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { doenerReviews, doenerRestaurants } from '$lib/server/schema';
import { eq, desc } from 'drizzle-orm';
import { getImageUrls } from '$lib/server/backblaze';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, `/auth/login?next=${encodeURIComponent(url.pathname)}`);
	}

	// Fetch user's reviews with restaurant info
	const userReviews = await db
		.select({
			review: doenerReviews,
			restaurant: doenerRestaurants,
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
