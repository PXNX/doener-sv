import type { AggregateData } from './review-stats';

export const sortOptions = ['overall', 'meat', 'bread', 'veggies', 'sauce', 'distance'] as const;
export type SortBy = (typeof sortOptions)[number];

export function parseSortBy(value: string | null | undefined): SortBy {
	return sortOptions.includes(value as SortBy) ? (value as SortBy) : 'overall';
}

/**
 * Great-circle distance in kilometres (Haversine).
 */
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
	const R = 6371; // Earth's radius in km
	const dLat = ((lat2 - lat1) * Math.PI) / 180;
	const dLon = ((lon2 - lon1) * Math.PI) / 180;
	const a =
		Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.cos((lat1 * Math.PI) / 180) *
			Math.cos((lat2 * Math.PI) / 180) *
			Math.sin(dLon / 2) *
			Math.sin(dLon / 2);
	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	return R * c;
}

/**
 * How much a degree of longitude shrinks relative to a degree of latitude at
 * the given latitude. Clamped so the box stays finite at the poles.
 */
export function longitudeScale(latitude: number): number {
	return Math.max(Math.cos((latitude * Math.PI) / 180), 0.01);
}

/**
 * Latitude/longitude deltas in degrees covering `radiusKm` around a point.
 * One degree of latitude is ~111 km; longitude degrees shrink with cos(lat).
 */
export function boundingBox(
	latitude: number,
	radiusKm: number,
): { latDelta: number; lonDelta: number } {
	const scale = longitudeScale(latitude);
	return { latDelta: radiusKm / 111, lonDelta: radiusKm / (111 * scale) };
}

export interface ReviewFilters {
	minRating?: number;
	breadSesame?: boolean;
	breadFluffy?: boolean;
	breadCrispy?: boolean;
	meatMinced?: boolean;
	meatLayered?: boolean;
	meatChicken?: boolean;
	meatBeef?: boolean;
	meatLamb?: boolean;
	yoghurtSauce?: boolean;
	garlicSauce?: boolean;
	herbalSauce?: boolean;
	cocktailSauce?: boolean;
	spicySauce?: boolean;
}

export function hasReviewFilters(filters: ReviewFilters | undefined): boolean {
	if (!filters) return false;
	return Boolean(
		filters.breadSesame ||
		filters.breadFluffy ||
		filters.breadCrispy ||
		filters.meatMinced ||
		filters.meatLayered ||
		filters.meatChicken ||
		filters.meatBeef ||
		filters.meatLamb ||
		filters.yoghurtSauce ||
		filters.garlicSauce ||
		filters.herbalSauce ||
		filters.cocktailSauce ||
		filters.spicySauce,
	);
}

/**
 * Apply the review-derived chips (bread, meat, sauce) to one aggregated
 * restaurant. Selections within a group are OR-ed, groups are AND-ed.
 */
export function matchesReviewFilters(
	aggregate: AggregateData,
	filters: ReviewFilters | undefined,
): boolean {
	if (!filters) return true;

	if (filters.breadSesame || filters.breadFluffy || filters.breadCrispy) {
		const breadMatch =
			(filters.breadSesame && aggregate.mostCommonBreadSesame) ||
			(filters.breadFluffy && aggregate.mostCommonBreadFluffy) ||
			(filters.breadCrispy && aggregate.mostCommonBreadCrispy);
		if (!breadMatch) return false;
	}

	if (filters.meatMinced || filters.meatLayered) {
		const meatTypeMatch =
			(filters.meatMinced && aggregate.mostCommonMeatType === 'minced') ||
			(filters.meatLayered && aggregate.mostCommonMeatType === 'layered');
		if (!meatTypeMatch) return false;
	}

	if (filters.meatChicken || filters.meatBeef || filters.meatLamb) {
		const proteinMatch =
			(filters.meatChicken && aggregate.mostCommonMeatProtein === 'Chicken') ||
			(filters.meatBeef && aggregate.mostCommonMeatProtein === 'Beef') ||
			(filters.meatLamb && aggregate.mostCommonMeatProtein === 'Lamb');
		if (!proteinMatch) return false;
	}

	if (filters.yoghurtSauce && !aggregate.mostCommonYoghurtSauce) return false;
	if (filters.garlicSauce && !aggregate.mostCommonGarlicSauce) return false;
	if (filters.herbalSauce && !aggregate.mostCommonHerbalSauce) return false;
	if (filters.cocktailSauce && !aggregate.mostCommonCocktailSauce) return false;
	if (filters.spicySauce && !aggregate.mostCommonSpicySauce) return false;

	return true;
}
