/**
 * SQL aggregate for the spot detail page. The page only needs a summary of
 * the reviews (averages, price range and the most common attributes), so it
 * runs one aggregate query instead of loading every review row.
 *
 * The column expressions and the mapper live here without a database import
 * so the mapper can be unit tested against `aggregateReviews` on the mock DB.
 */
import { sql } from 'drizzle-orm';
import { doenerReviews } from './schema';
import { EMPTY_AGGREGATE, topEntries, type AggregateData } from './review-stats';

const { meatRating, breadRating, veggiesRating, sauceRating } = doenerReviews;

export const detailAggregateColumns = {
	n: sql<number>`count(*)::int`,
	avgMeat: sql<number | null>`avg(${meatRating})::float8`,
	avgBread: sql<number | null>`avg(${breadRating})::float8`,
	avgVeggies: sql<number | null>`avg(${veggiesRating})::float8`,
	avgSauce: sql<number | null>`avg(${sauceRating})::float8`,
	avgFlavor: sql<number | null>`avg(${doenerReviews.overallFlavorRating})::float8`,
	avgCleanliness: sql<number | null>`avg(${doenerReviews.cleanlinessRating})::float8`,
	avgJuiciness: sql<number | null>`avg(${doenerReviews.meatJuiciness})::float8`,
	avgMeatCrispiness: sql<number | null>`avg(${doenerReviews.meatCrispiness})::float8`,
	avgBreadCrispiness: sql<number | null>`avg(${doenerReviews.breadCrispiness})::float8`,
	avgFluffy: sql<number | null>`avg(${doenerReviews.breadFluffy})::float8`,
	avgPrice: sql<number | null>`avg(${doenerReviews.price})::float8`,
	minPrice: sql<number | null>`min(${doenerReviews.price})::float8`,
	maxPrice: sql<number | null>`max(${doenerReviews.price})::float8`,
	sesame: sql<number>`count(*) filter (where ${doenerReviews.breadSesameSeeds})::int`,
	chicken: sql<number>`count(*) filter (where ${doenerReviews.meatChicken})::int`,
	beef: sql<number>`count(*) filter (where ${doenerReviews.meatBeef})::int`,
	lamb: sql<number>`count(*) filter (where ${doenerReviews.meatLamb})::int`,
	herbal: sql<number>`count(*) filter (where ${doenerReviews.hasHerbalSauce})::int`,
	yoghurt: sql<number>`count(*) filter (where ${doenerReviews.hasYoghurtSauce})::int`,
	garlic: sql<number>`count(*) filter (where ${doenerReviews.hasGarlicSauce})::int`,
	cocktail: sql<number>`count(*) filter (where ${doenerReviews.hasCocktailSauce})::int`,
	spicy: sql<number>`count(*) filter (where ${doenerReviews.hasSpicySauce})::int`,
	tomatoes: sql<number>`count(*) filter (where ${doenerReviews.hasTomatoes})::int`,
	cabbage: sql<number>`count(*) filter (where ${doenerReviews.hasCabbage})::int`,
	rucola: sql<number>`count(*) filter (where ${doenerReviews.hasRucola})::int`,
	corn: sql<number>`count(*) filter (where ${doenerReviews.hasCorn})::int`,
	parsley: sql<number>`count(*) filter (where ${doenerReviews.hasParsley})::int`,
	small: sql<number>`count(*) filter (where ${doenerReviews.doenerSize} = 'small')::int`,
	medium: sql<number>`count(*) filter (where ${doenerReviews.doenerSize} = 'medium')::int`,
	large: sql<number>`count(*) filter (where ${doenerReviews.doenerSize} = 'large')::int`,
};

export type DetailAggregateRow = {
	[Key in keyof typeof detailAggregateColumns]: (typeof detailAggregateColumns)[Key]['_']['type'];
};

/** Same rule as the JS aggregation: an average of zero counts as "no data". */
function average(value: number | null): number | null {
	return value !== null && value > 0 ? value : null;
}

/**
 * Shape the SQL row exactly like `aggregateReviews` does for the fields the
 * detail page renders. Everything else stays at its empty default.
 */
export function toDetailAggregate(row: DetailAggregateRow): AggregateData {
	const n = row.n;

	return {
		...EMPTY_AGGREGATE,
		avgMeat: average(row.avgMeat),
		avgBread: average(row.avgBread),
		avgVeggies: average(row.avgVeggies),
		avgSauce: average(row.avgSauce),
		avgFlavor: average(row.avgFlavor),
		avgCleanliness: average(row.avgCleanliness),
		avgJuiciness: average(row.avgJuiciness),
		avgMeatCrispiness: average(row.avgMeatCrispiness),
		avgBreadCrispiness: average(row.avgBreadCrispiness),
		avgFluffy: average(row.avgFluffy),
		avgPrice: average(row.avgPrice),
		minPrice: row.minPrice,
		maxPrice: row.maxPrice,
		topProteins: topEntries({ Chicken: row.chicken, Beef: row.beef, Lamb: row.lamb }, n),
		topSauces: topEntries(
			{
				Herbal: row.herbal,
				Yoghurt: row.yoghurt,
				Garlic: row.garlic,
				Cocktail: row.cocktail,
				Spicy: row.spicy,
			},
			n,
		),
		topVeggies: topEntries(
			{
				Tomatoes: row.tomatoes,
				Cabbage: row.cabbage,
				Rucola: row.rucola,
				Corn: row.corn,
				Parsley: row.parsley,
			},
			n,
		),
		sizes: topEntries({ small: row.small, medium: row.medium, large: row.large }, n),
		sesamePct: n === 0 ? 0 : Math.round((row.sesame / n) * 100),
	};
}
