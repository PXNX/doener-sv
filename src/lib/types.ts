/**
 * The review aggregate subset a discovery card renders. Keeping it trimmed
 * keeps the SSR payload small; full aggregate data stays server-side.
 */
export interface DoenerRestaurantResult {
	id: number;
	name: string;
	doenerImage: string | null;
	city: string;
	country: string;
	latitude: number;
	longitude: number;
	reviewCount: number;
	averageRating: number | null;
	distance?: number;
	avgPrice: number | null;
	topProteins: { label: string; pct: number }[];
	topSauces: { label: string; pct: number }[];
	mostCommonMeatType: string | null;
	latestReviewImage: string | null;
}
