import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { doenerRestaurants, doenerReviews, favorites } from '$lib/server/schema';
import { and, eq, desc } from 'drizzle-orm';
import { getImageUrl } from '$lib/server/backblaze';
import { aggregateReviews } from '$lib/server/review-stats';

export const load: PageServerLoad = async ({ params, locals, url }) => {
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

	// Signed-in favorites live in the account, guest favorites stay local.
	const isFavorite = locals.user
		? Boolean(
				await db.query.favorites.findFirst({
					where: and(
						eq(favorites.userId, locals.user.id),
						eq(favorites.restaurantId, restaurantId),
					),
				}),
			)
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
		signedIn: Boolean(locals.user),
		isFavorite,
		// Absolute URL for sharing and Open Graph tags.
		shareUrl: url.origin + url.pathname,
	};
};
