import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { doenerRestaurants, doenerReviews } from '$lib/server/schema';
import { desc, inArray } from 'drizzle-orm';
import { getImageUrls } from '$lib/server/backblaze';
import { aggregateReviews } from '$lib/server/review-stats';

export const GET: RequestHandler = async ({ url, setHeaders }) => {
	// Per-restaurant data changes rarely; let the browser reuse it briefly.
	setHeaders({ 'cache-control': 'private, max-age=60, stale-while-revalidate=300' });
	const idsParam = url.searchParams.get('ids');

	if (!idsParam) {
		return json({ restaurants: [] });
	}

	const restaurantIds = idsParam
		.split(',')
		.map((id) => parseInt(id))
		.filter((id) => !isNaN(id));

	if (restaurantIds.length === 0) {
		return json({ restaurants: [] });
	}

	const dbRestaurants = await db
		.select({
			id: doenerRestaurants.id,
			name: doenerRestaurants.name,
			doenerImage: doenerRestaurants.doenerImage,
			city: doenerRestaurants.city,
			country: doenerRestaurants.country,
			latitude: doenerRestaurants.latitude,
			longitude: doenerRestaurants.longitude,
			reviewCount: doenerRestaurants.reviewCount,
		})
		.from(doenerRestaurants)
		.where(inArray(doenerRestaurants.id, restaurantIds));

	// One query for all reviews and one for all images, regardless of how many
	// favorites there are.
	const reviews = await db.query.doenerReviews.findMany({
		where: inArray(
			doenerReviews.restaurantId,
			dbRestaurants.map((restaurant) => restaurant.id),
		),
		orderBy: desc(doenerReviews.createdAt),
	});

	const reviewsByRestaurant = new Map<number, typeof reviews>();
	for (const review of reviews) {
		const list = reviewsByRestaurant.get(review.restaurantId) ?? [];
		list.push(review);
		reviewsByRestaurant.set(review.restaurantId, list);
	}

	const aggregatedRestaurants = dbRestaurants.map((restaurant) => ({
		restaurant,
		aggregated: aggregateReviews(reviewsByRestaurant.get(restaurant.id) ?? []),
	}));

	// Only the listing photo and the latest review photo are rendered per card.
	const imageUrls = await getImageUrls(
		aggregatedRestaurants.flatMap(({ restaurant, aggregated }) => [
			restaurant.doenerImage,
			aggregated.latestReviewImageId,
		]),
	);

	const restaurantsWithData = aggregatedRestaurants.map(({ restaurant, aggregated }) => ({
		id: restaurant.id,
		name: restaurant.name,
		doenerImage: restaurant.doenerImage ? (imageUrls.get(restaurant.doenerImage) ?? null) : null,
		city: restaurant.city,
		country: restaurant.country,
		latitude: restaurant.latitude,
		longitude: restaurant.longitude,
		reviewCount: restaurant.reviewCount,
		averageRating: aggregated.averageRating,
		avgPrice: aggregated.avgPrice,
		topProteins: aggregated.topProteins,
		topSauces: aggregated.topSauces,
		mostCommonMeatType: aggregated.mostCommonMeatType,
		latestReviewImage: aggregated.latestReviewImageId
			? (imageUrls.get(aggregated.latestReviewImageId) ?? null)
			: null,
	}));

	return json({ restaurants: restaurantsWithData });
};
