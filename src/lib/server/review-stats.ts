/**
 * Pure review aggregation. Kept free of database imports so it can be unit
 * tested directly and reused by every server load.
 */
export interface ReviewLike {
	meatRating: number;
	breadRating: number;
	veggiesRating: number;
	sauceRating: number;
	overallFlavorRating?: number | null;
	cleanlinessRating?: number | null;
	meatChicken?: boolean;
	meatBeef?: boolean;
	meatLamb?: boolean;
	meatStyle?: string | null;
	meatJuiciness?: number | null;
	meatCrispiness?: number | null;
	meatDryFeel?: number | null;
	meatFatty?: number | null;
	breadShape?: string | null;
	breadThickness?: number | null;
	breadCrispiness?: number | null;
	breadFluffy?: number | null;
	breadSesameSeeds?: boolean;
	hasTomatoes?: boolean;
	hasCabbage?: boolean;
	hasRucola?: boolean;
	hasCorn?: boolean;
	hasParsley?: boolean;
	hasHerbalSauce?: boolean;
	hasYoghurtSauce?: boolean;
	hasGarlicSauce?: boolean;
	hasCocktailSauce?: boolean;
	hasSpicySauce?: boolean;
	doenerSize?: string | null;
	price?: number | null;
	description?: string;
	reviewImage?: string | null;
}

export interface LabelCount {
	label: string;
	count: number;
	pct: number;
}

export interface AggregateData {
	averageRating: number | null;
	avgPrice: number | null;
	minPrice: number | null;
	maxPrice: number | null;
	topProteins: LabelCount[];
	topStyles: LabelCount[];
	topSauces: LabelCount[];
	topVeggies: LabelCount[];
	shapes: LabelCount[];
	sizes: LabelCount[];
	mostCommonBreadSesame: boolean;
	mostCommonBreadFluffy: boolean;
	mostCommonBreadCrispy: boolean;
	mostCommonMeatType: string | null;
	mostCommonMeatProtein: string | null;
	mostCommonMeatSeasoning: string | null;
	mostCommonYoghurtSauce: boolean;
	mostCommonGarlicSauce: boolean;
	mostCommonHerbalSauce: boolean;
	mostCommonCocktailSauce: boolean;
	mostCommonSpicySauce: boolean;
	latestReviewImageId: string | null;
	latestReviewNotes: string | null;
	// Detail scorecard
	avgMeat: number | null;
	avgBread: number | null;
	avgVeggies: number | null;
	avgSauce: number | null;
	avgFlavor: number | null;
	avgCleanliness: number | null;
	avgOverall: number | null;
	avgJuiciness: number | null;
	avgMeatCrispiness: number | null;
	avgDryFeel: number | null;
	avgFatty: number | null;
	avgThickness: number | null;
	avgBreadCrispiness: number | null;
	avgFluffy: number | null;
	sesamePct: number;
}

export const EMPTY_AGGREGATE: AggregateData = {
	averageRating: null,
	avgPrice: null,
	minPrice: null,
	maxPrice: null,
	topProteins: [],
	topStyles: [],
	topSauces: [],
	topVeggies: [],
	shapes: [],
	sizes: [],
	mostCommonBreadSesame: false,
	mostCommonBreadFluffy: false,
	mostCommonBreadCrispy: false,
	mostCommonMeatType: null,
	mostCommonMeatProtein: null,
	mostCommonMeatSeasoning: null,
	mostCommonYoghurtSauce: false,
	mostCommonGarlicSauce: false,
	mostCommonHerbalSauce: false,
	mostCommonCocktailSauce: false,
	mostCommonSpicySauce: false,
	latestReviewImageId: null,
	latestReviewNotes: null,
	avgMeat: null,
	avgBread: null,
	avgVeggies: null,
	avgSauce: null,
	avgFlavor: null,
	avgCleanliness: null,
	avgOverall: null,
	avgJuiciness: null,
	avgMeatCrispiness: null,
	avgDryFeel: null,
	avgFatty: null,
	avgThickness: null,
	avgBreadCrispiness: null,
	avgFluffy: null,
	sesamePct: 0,
};

function average(values: (number | null | undefined)[]): number | null {
	const valid = values.filter((value): value is number => value != null);
	if (valid.length === 0) return null;
	const mean = valid.reduce((sum, value) => sum + value, 0) / valid.length;
	return mean > 0 ? mean : null;
}

function countTrue(values: (boolean | undefined)[]): number {
	return values.filter(Boolean).length;
}

export function topEntries(counts: Record<string, number>, total: number): LabelCount[] {
	if (total === 0) return [];
	return Object.entries(counts)
		.filter(([, count]) => count > 0)
		.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
		.map(([label, count]) => ({ label, count, pct: Math.round((count / total) * 100) }));
}

function getMostCommon(counts: Record<string, number>): string | null {
	const entries = Object.entries(counts);
	if (entries.length === 0) return null;
	// Highest count wins; ties resolve alphabetically, the same way the SQL
	// aggregates (topEntries and mode()) break them.
	return entries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
}

/**
 * Collapse any number of reviews into the shape used by discovery cards and
 * the restaurant detail page. Expects reviews ordered newest first.
 */
export function aggregateReviews(reviews: readonly ReviewLike[]): AggregateData {
	const n = reviews.length;
	if (n === 0) return { ...EMPTY_AGGREGATE };

	const proteinCounts: Record<string, number> = {};
	const styleCounts: Record<string, number> = {};
	const shapeCounts: Record<string, number> = {};
	const sizeCounts: Record<string, number> = {};

	for (const review of reviews) {
		if (review.meatChicken) proteinCounts.Chicken = (proteinCounts.Chicken ?? 0) + 1;
		if (review.meatBeef) proteinCounts.Beef = (proteinCounts.Beef ?? 0) + 1;
		if (review.meatLamb) proteinCounts.Lamb = (proteinCounts.Lamb ?? 0) + 1;
		if (review.meatStyle) styleCounts[review.meatStyle] = (styleCounts[review.meatStyle] ?? 0) + 1;
		if (review.breadShape)
			shapeCounts[review.breadShape] = (shapeCounts[review.breadShape] ?? 0) + 1;
		if (review.doenerSize) sizeCounts[review.doenerSize] = (sizeCounts[review.doenerSize] ?? 0) + 1;
	}

	const sauceCounts: Record<string, number> = {
		Herbal: countTrue(reviews.map((review) => review.hasHerbalSauce)),
		Yoghurt: countTrue(reviews.map((review) => review.hasYoghurtSauce)),
		Garlic: countTrue(reviews.map((review) => review.hasGarlicSauce)),
		Cocktail: countTrue(reviews.map((review) => review.hasCocktailSauce)),
		Spicy: countTrue(reviews.map((review) => review.hasSpicySauce)),
	};

	const veggieCounts: Record<string, number> = {
		Tomatoes: countTrue(reviews.map((review) => review.hasTomatoes)),
		Cabbage: countTrue(reviews.map((review) => review.hasCabbage)),
		Rucola: countTrue(reviews.map((review) => review.hasRucola)),
		Corn: countTrue(reviews.map((review) => review.hasCorn)),
		Parsley: countTrue(reviews.map((review) => review.hasParsley)),
	};

	const prices = reviews
		.map((review) => review.price)
		.filter((price): price is number => price != null);

	const breadSesameCount = countTrue(reviews.map((review) => review.breadSesameSeeds));
	const breadFluffyCount = reviews.filter((review) => (review.breadFluffy ?? 0) >= 3).length;
	const breadCrispyCount = reviews.filter((review) => (review.breadCrispiness ?? 0) >= 3).length;

	const overallRatings = reviews.map(
		(review) =>
			(review.meatRating + review.breadRating + review.veggiesRating + review.sauceRating) / 4,
	);

	return {
		averageRating: average(overallRatings),
		avgPrice: average(prices),
		minPrice: prices.length > 0 ? Math.min(...prices) : null,
		maxPrice: prices.length > 0 ? Math.max(...prices) : null,
		topProteins: topEntries(proteinCounts, n),
		topStyles: topEntries(styleCounts, n),
		topSauces: topEntries(sauceCounts, n),
		topVeggies: topEntries(veggieCounts, n),
		shapes: topEntries(shapeCounts, n),
		sizes: topEntries(sizeCounts, n),
		mostCommonBreadSesame: breadSesameCount > n / 2,
		mostCommonBreadFluffy: breadFluffyCount > n / 2,
		mostCommonBreadCrispy: breadCrispyCount > n / 2,
		mostCommonMeatType: getMostCommon(styleCounts),
		mostCommonMeatProtein: getMostCommon(proteinCounts),
		mostCommonMeatSeasoning: null,
		mostCommonYoghurtSauce: countTrue(reviews.map((review) => review.hasYoghurtSauce)) > n / 2,
		mostCommonGarlicSauce: countTrue(reviews.map((review) => review.hasGarlicSauce)) > n / 2,
		mostCommonHerbalSauce: countTrue(reviews.map((review) => review.hasHerbalSauce)) > n / 2,
		mostCommonCocktailSauce: countTrue(reviews.map((review) => review.hasCocktailSauce)) > n / 2,
		mostCommonSpicySauce: countTrue(reviews.map((review) => review.hasSpicySauce)) > n / 2,
		latestReviewImageId: reviews[0]?.reviewImage ?? null,
		latestReviewNotes: reviews[0]?.description ?? null,
		avgMeat: average(reviews.map((review) => review.meatRating)),
		avgBread: average(reviews.map((review) => review.breadRating)),
		avgVeggies: average(reviews.map((review) => review.veggiesRating)),
		avgSauce: average(reviews.map((review) => review.sauceRating)),
		avgFlavor: average(reviews.map((review) => review.overallFlavorRating)),
		avgCleanliness: average(reviews.map((review) => review.cleanlinessRating)),
		avgOverall: average(overallRatings),
		avgJuiciness: average(reviews.map((review) => review.meatJuiciness)),
		avgMeatCrispiness: average(reviews.map((review) => review.meatCrispiness)),
		avgDryFeel: average(reviews.map((review) => review.meatDryFeel)),
		avgFatty: average(reviews.map((review) => review.meatFatty)),
		avgThickness: average(reviews.map((review) => review.breadThickness)),
		avgBreadCrispiness: average(reviews.map((review) => review.breadCrispiness)),
		avgFluffy: average(reviews.map((review) => review.breadFluffy)),
		sesamePct: Math.round((breadSesameCount / n) * 100),
	};
}
