import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { doenerRestaurants, doenerReviews } from '$lib/server/schema';
import { eq, desc } from 'drizzle-orm';
import { getImageUrl } from '$lib/server/backblaze';
import { aggregateReviews } from '$lib/server/review-stats';

export const load: PageServerLoad = async ({ params, locals }) => {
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

	// No user join needed: the page aggregates ratings only.
	const reviews = await db.query.doenerReviews.findMany({
		where: eq(doenerReviews.restaurantId, restaurantId),
		orderBy: desc(doenerReviews.createdAt),
	});
	const aggregate = reviews.length > 0 ? aggregateReviews(reviews) : null;

	// The reviews are already loaded - no extra query needed to check ownership.
	const userHasReviewed = locals.user
		? reviews.some((review) => review.userId === locals.user!.id)
		: false;

	const imageUrl = await getImageUrl(restaurant.doenerImage);

	return {
		restaurant: {
			id: restaurant.id,
			name: restaurant.name,
			city: restaurant.city,
			country: restaurant.country,
			latitude: restaurant.latitude,
			longitude: restaurant.longitude,
			reviewCount: restaurant.reviewCount,
			averageOverallRating: restaurant.averageOverallRating || 0,
			doenerImage: imageUrl,
		},
		aggregate,
		userHasReviewed,
	};
};
