import { eq, sql } from 'drizzle-orm';
import { db } from './db';
import { doenerRestaurants, doenerReviews } from './schema';

/**
 * Recompute the denormalised rating columns of a restaurant from its reviews.
 * One SQL aggregate instead of loading every review row into the app.
 */
export async function refreshRestaurantRatingSummary(restaurantId: number): Promise<void> {
	const [summary] = await db
		.select({
			reviewCount: sql<number>`count(*)::int`,
			averageMeatRating: sql<number | null>`avg(${doenerReviews.meatRating})::float8`,
			averageBreadRating: sql<number | null>`avg(${doenerReviews.breadRating})::float8`,
			averageVeggiesRating: sql<number | null>`avg(${doenerReviews.veggiesRating})::float8`,
			averageSauceRating: sql<number | null>`avg(${doenerReviews.sauceRating})::float8`,
		})
		.from(doenerReviews)
		.where(eq(doenerReviews.restaurantId, restaurantId));

	const { averageMeatRating, averageBreadRating, averageVeggiesRating, averageSauceRating } =
		summary;
	const averageOverallRating =
		averageMeatRating !== null &&
		averageBreadRating !== null &&
		averageVeggiesRating !== null &&
		averageSauceRating !== null
			? (averageMeatRating + averageBreadRating + averageVeggiesRating + averageSauceRating) / 4
			: null;

	await db
		.update(doenerRestaurants)
		.set({
			reviewCount: summary.reviewCount,
			averageMeatRating,
			averageBreadRating,
			averageVeggiesRating,
			averageSauceRating,
			averageOverallRating,
			updatedAt: new Date(),
		})
		.where(eq(doenerRestaurants.id, restaurantId));
}
