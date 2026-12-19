/**
 * Card data for a list of favorite restaurant ids. Shared by the favorites
 * page load and the /api/favorites JSON endpoint so both stay identical.
 */
import { db } from '#lib/server/db';
import { doenerRestaurants, doenerReviews } from '#lib/server/schema';
import { inArray } from 'drizzle-orm';
import { getImageUrls } from '#lib/server/backblaze';
import { EMPTY_AGGREGATE } from '#lib/server/review-stats';
import { cardAggregateColumns, toCardAggregate } from '#lib/server/card-stats';
import type { DoenerRestaurantResult } from '#lib/types';

export async function loadFavoriteRestaurants(
	restaurantIds: number[],
): Promise<DoenerRestaurantResult[]> {
	if (restaurantIds.length === 0) return [];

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

	// One grouped aggregate for all reviews and one query for all images,
	// regardless of how many favorites there are.
	const idsToAggregate = dbRestaurants.map((restaurant) => restaurant.id);
	const aggregateRows =
		idsToAggregate.length > 0
			? await db
					.select(cardAggregateColumns)
					.from(doenerReviews)
					.where(inArray(doenerReviews.restaurantId, idsToAggregate))
					.groupBy(doenerReviews.restaurantId)
			: [];
	const aggregates = new Map(aggregateRows.map((row) => [row.restaurantId, toCardAggregate(row)]));

	// Only the listing photo and the latest review photo are rendered per card.
	const imageUrls = await getImageUrls(
		dbRestaurants.flatMap((restaurant) => [
			restaurant.doenerImage,
			aggregates.get(restaurant.id)?.latestReviewImageId,
		]),
	);

	const order = new Map(restaurantIds.map((id, index) => [id, index]));
	return dbRestaurants
		.map((restaurant) => {
			const aggregated = aggregates.get(restaurant.id) ?? EMPTY_AGGREGATE;
			return {
				id: restaurant.id,
				name: restaurant.name,
				doenerImage: restaurant.doenerImage
					? (imageUrls.get(restaurant.doenerImage) ?? null)
					: null,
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
			};
		})
		.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}
