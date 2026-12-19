/**
 * SQL aggregate for discovery cards (home search, favorites).
 *
 * The cards only need a handful of review-derived values per restaurant
 * (average rating, price range, protein/sauce badges, bread and meat chips,
 * latest review image), so this runs one grouped aggregate query for the whole
 * result list instead of loading every review row and aggregating in JS.
 *
 * The column expressions and the mapper live here without a database import
 * so the mapper can be unit tested against `aggregateReviews` on the mock DB.
 */
import { sql } from 'drizzle-orm';
import { doenerReviews } from './schema';
import { EMPTY_AGGREGATE, topEntries, type AggregateData } from './review-stats';

const {
	restaurantId,
	meatRating,
	breadRating,
	veggiesRating,
	sauceRating,
	price,
	meatChicken,
	meatBeef,
	meatLamb,
	meatStyle,
	breadSesameSeeds,
	breadFluffy,
	breadCrispiness,
	hasHerbalSauce,
	hasYoghurtSauce,
	hasGarlicSauce,
	hasCocktailSauce,
	hasSpicySauce,
	reviewImage,
	createdAt,
} = doenerReviews;

export const cardAggregateColumns = {
	restaurantId,
	n: sql<number>`count(*)::int`,
	// Same value `aggregateReviews` computes: the mean of each review's
	// (meat + bread + veggies + sauce) / 4.
	avgRating: sql<
		number | null
	>`avg((${meatRating} + ${breadRating} + ${veggiesRating} + ${sauceRating}) / 4.0)::float8`,
	avgPrice: sql<number | null>`avg(${price})::float8`,
	minPrice: sql<number | null>`min(${price})::float8`,
	maxPrice: sql<number | null>`max(${price})::float8`,
	chicken: sql<number>`count(*) filter (where ${meatChicken})::int`,
	beef: sql<number>`count(*) filter (where ${meatBeef})::int`,
	lamb: sql<number>`count(*) filter (where ${meatLamb})::int`,
	meatStyle: sql<string | null>`mode() within group (order by ${meatStyle})`,
	sesame: sql<number>`count(*) filter (where ${breadSesameSeeds})::int`,
	fluffy: sql<number>`count(*) filter (where ${breadFluffy} >= 3)::int`,
	crispy: sql<number>`count(*) filter (where ${breadCrispiness} >= 3)::int`,
	herbal: sql<number>`count(*) filter (where ${hasHerbalSauce})::int`,
	yoghurt: sql<number>`count(*) filter (where ${hasYoghurtSauce})::int`,
	garlic: sql<number>`count(*) filter (where ${hasGarlicSauce})::int`,
	cocktail: sql<number>`count(*) filter (where ${hasCocktailSauce})::int`,
	spicy: sql<number>`count(*) filter (where ${hasSpicySauce})::int`,
	// Newest review first, exactly like `aggregateReviews` reading reviews[0].
	latestReviewImage: sql<string | null>`(array_agg(${reviewImage} order by ${createdAt} desc))[1]`,
};

export type CardAggregateRow = { restaurantId: number } & {
	[
		Key in Exclude<keyof typeof cardAggregateColumns, 'restaurantId'>
	]: (typeof cardAggregateColumns)[Key]['_']['type'];
};

/** Same rule as the JS aggregation: an average of zero counts as "no data". */
function average(value: number | null): number | null {
	return value !== null && value > 0 ? value : null;
}

/**
 * Shape the grouped SQL row exactly like `aggregateReviews` does for the
 * fields the discovery cards and their filters read. Everything else stays at
 * its empty default.
 */
export function toCardAggregate(row: CardAggregateRow): AggregateData {
	const n = row.n;
	const proteins = topEntries({ Chicken: row.chicken, Beef: row.beef, Lamb: row.lamb }, n);
	const sauces = topEntries(
		{
			Herbal: row.herbal,
			Yoghurt: row.yoghurt,
			Garlic: row.garlic,
			Cocktail: row.cocktail,
			Spicy: row.spicy,
		},
		n,
	);

	return {
		...EMPTY_AGGREGATE,
		averageRating: average(row.avgRating),
		avgPrice: average(row.avgPrice),
		minPrice: row.minPrice,
		maxPrice: row.maxPrice,
		topProteins: proteins,
		topSauces: sauces,
		mostCommonBreadSesame: row.sesame > n / 2,
		mostCommonBreadFluffy: row.fluffy > n / 2,
		mostCommonBreadCrispy: row.crispy > n / 2,
		mostCommonMeatType: row.meatStyle,
		// Highest count wins; ties resolve alphabetically, like `topEntries`.
		mostCommonMeatProtein: proteins[0]?.label ?? null,
		mostCommonYoghurtSauce: row.yoghurt > n / 2,
		mostCommonGarlicSauce: row.garlic > n / 2,
		mostCommonHerbalSauce: row.herbal > n / 2,
		mostCommonCocktailSauce: row.cocktail > n / 2,
		mostCommonSpicySauce: row.spicy > n / 2,
		latestReviewImageId: row.latestReviewImage,
	};
}
