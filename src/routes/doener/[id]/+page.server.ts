import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { doenerRestaurants, doenerReviews, users } from '$lib/server/schema';
import { eq, desc, and } from 'drizzle-orm';
import { getImageUrl } from '$lib/server/backblaze';
import { aggregateReviews } from '$lib/server/review-stats';

export const load: PageServerLoad = async ({ params, locals }) => {
	const restaurantId = parseInt(params.id);

	if (isNaN(restaurantId)) {
		throw error(400, 'Invalid restaurant ID');
	}

	const restaurant = await db.query.doenerRestaurants.findFirst({
		where: eq(doenerRestaurants.id, restaurantId)
	});

	if (!restaurant) {
		throw error(404, 'Restaurant not found');
	}

	const reviewsData = await db
		.select({ review: doenerReviews, user: users })
		.from(doenerReviews)
		.innerJoin(users, eq(doenerReviews.userId, users.id))
		.where(eq(doenerReviews.restaurantId, restaurantId))
		.orderBy(desc(doenerReviews.createdAt));

	const reviews = reviewsData.map(({ review }) => review);
	const aggregate = reviews.length > 0 ? aggregateReviews(reviews) : null;

	let userHasReviewed = false;
	if (locals.user) {
		const existingReview = await db.query.doenerReviews.findFirst({
			where: and(
				eq(doenerReviews.restaurantId, restaurantId),
				eq(doenerReviews.userId, locals.user.id)
			)
		});
		userHasReviewed = !!existingReview;
	}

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
			doenerImage: imageUrl
		},
		aggregate,
		userHasReviewed,
		user: locals.user,
		session: locals.session
	};
};
