// src/routes/admin/reviews/+page.server.ts
import { redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { db } from '#lib/server/db';
import { doenerReviews, doenerRestaurants, users } from '#lib/server/schema';
import { eq, desc } from 'drizzle-orm';
import { getImageUrls } from '#lib/server/backblaze';
import { refreshRestaurantRatingSummary } from '#lib/server/restaurant-stats';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user?.isAdmin) {
		throw redirect(302, '/');
	}

	// Fetch all reviews with restaurant and user info. Only the columns the
	// table renders are selected, not the full rows of three tables.
	const allReviews = await db
		.select({
			review: {
				id: doenerReviews.id,
				meatRating: doenerReviews.meatRating,
				breadRating: doenerReviews.breadRating,
				veggiesRating: doenerReviews.veggiesRating,
				sauceRating: doenerReviews.sauceRating,
				description: doenerReviews.description,
				createdAt: doenerReviews.createdAt,
			},
			restaurant: {
				id: doenerRestaurants.id,
				name: doenerRestaurants.name,
				city: doenerRestaurants.city,
				country: doenerRestaurants.country,
				doenerImage: doenerRestaurants.doenerImage,
			},
			user: { id: users.id, name: users.name, email: users.email },
		})
		.from(doenerReviews)
		.innerJoin(doenerRestaurants, eq(doenerReviews.restaurantId, doenerRestaurants.id))
		.innerJoin(users, eq(doenerReviews.userId, users.id))
		.orderBy(desc(doenerReviews.createdAt))
		.limit(100);

	// Resolve every restaurant image in one storage lookup.
	const imageUrls = await getImageUrls(allReviews.map(({ restaurant }) => restaurant.doenerImage));

	const reviews = allReviews.map(({ review, restaurant, user }) => {
		const imageUrl = restaurant.doenerImage
			? (imageUrls.get(restaurant.doenerImage) ?? null)
			: null;

		const overallRating =
			(review.meatRating + review.breadRating + review.veggiesRating + review.sauceRating) / 4;

		return {
			id: review.id,
			rating: Math.round(overallRating * 10) / 10,
			meatRating: review.meatRating,
			breadRating: review.breadRating,
			veggiesRating: review.veggiesRating,
			sauceRating: review.sauceRating,
			description: review.description,
			createdAt: review.createdAt.toISOString(),
			imageUrl,
			restaurant: {
				id: restaurant.id,
				name: restaurant.name,
				city: restaurant.city,
				country: restaurant.country,
			},
			user: {
				id: user.id,
				name: user.name,
				email: user.email,
			},
		};
	});

	return {
		reviews,
	};
};

export const actions: Actions = {
	delete: async ({ request, locals }) => {
		if (!locals.user?.isAdmin) {
			return fail(403, { error: 'Admin access required' });
		}

		const formData = await request.formData();
		const reviewId = formData.get('reviewId')?.toString();

		if (!reviewId) {
			return fail(400, { error: 'Review ID required' });
		}

		// Get review to update restaurant stats
		const reviewIdNum = parseInt(reviewId);
		if (isNaN(reviewIdNum)) {
			return fail(400, { error: 'Invalid review ID' });
		}

		const review = await db.query.doenerReviews.findFirst({
			where: eq(doenerReviews.id, reviewIdNum),
		});

		if (!review) {
			return fail(404, { error: 'Review not found' });
		}

		await db.delete(doenerReviews).where(eq(doenerReviews.id, reviewIdNum));

		// Rebuild the restaurant summary with one SQL aggregate instead of
		// loading every remaining review into the app.
		await refreshRestaurantRatingSummary(review.restaurantId);

		return { success: true };
	},
};
