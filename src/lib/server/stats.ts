export interface RatingSummary {
	reviewCount: number;
	averageMeatRating: number | null;
	averageBreadRating: number | null;
	averageVeggiesRating: number | null;
	averageSauceRating: number | null;
	averageOverallRating: number | null;
}

interface RatedReview {
	meatRating: number;
	breadRating: number;
	veggiesRating: number;
	sauceRating: number;
}

function average(values: number[]): number | null {
	if (values.length === 0) return null;
	const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
	return mean > 0 ? mean : null;
}

/**
 * Collapse review ratings into the denormalised columns stored on a
 * restaurant. Shared by the admin delete action and the mock seed so both
 * stay in sync with the detail page aggregation.
 */
export function summarizeRatings(reviews: RatedReview[]): RatingSummary {
	const meat = average(reviews.map((review) => review.meatRating));
	const bread = average(reviews.map((review) => review.breadRating));
	const veggies = average(reviews.map((review) => review.veggiesRating));
	const sauce = average(reviews.map((review) => review.sauceRating));
	const overall =
		meat !== null && bread !== null && veggies !== null && sauce !== null
			? (meat + bread + veggies + sauce) / 4
			: null;

	return {
		reviewCount: reviews.length,
		averageMeatRating: meat,
		averageBreadRating: bread,
		averageVeggiesRating: veggies,
		averageSauceRating: sauce,
		averageOverallRating: overall,
	};
}
