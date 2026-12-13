// src/routes/admin/reviews/+page.server.ts
import { redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import { doenerReviews, doenerRestaurants, users } from '$lib/server/schema';
import { eq, desc } from 'drizzle-orm';
import { getImageUrls } from '$lib/server/backblaze';
import { summarizeRatings } from '$lib/server/stats';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user?.isAdmin) {
		throw redirect(302, '/');
	}

	// Fetch all reviews with restaurant and user info
	const allReviews = await db
		.select({
			review: doenerReviews,
			restaurant: doenerRestaurants,
			user: users,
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

		// Update restaurant stats from the remaining reviews (only the rated columns).
		const remainingReviews = await db
			.select({
				meatRating: doenerReviews.meatRating,
				breadRating: doenerReviews.breadRating,
				veggiesRating: doenerReviews.veggiesRating,
				sauceRating: doenerReviews.sauceRating,
			})
			.from(doenerReviews)
			.where(eq(doenerReviews.restaurantId, review.restaurantId));

		await db
			.update(doenerRestaurants)
			.set({ ...summarizeRatings(remainingReviews), updatedAt: new Date() })
			.where(eq(doenerRestaurants.id, review.restaurantId));

		return { success: true };
	},
};
