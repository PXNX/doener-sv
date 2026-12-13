import { describe, expect, it } from 'vitest';
import {
	boundingBox,
	calculateDistance,
	hasReviewFilters,
	longitudeScale,
	matchesReviewFilters,
	parseSortBy,
} from '../src/lib/server/search';
import { EMPTY_AGGREGATE, type AggregateData } from '../src/lib/server/review-stats';

function aggregate(overrides: Partial<AggregateData> = {}): AggregateData {
	return { ...EMPTY_AGGREGATE, ...overrides };
}

describe('parseSortBy', () => {
	it('accepts known sort keys', () => {
		for (const value of ['overall', 'meat', 'bread', 'veggies', 'sauce', 'distance']) {
			expect(parseSortBy(value)).toBe(value);
		}
	});

	it('falls back to overall', () => {
		expect(parseSortBy(null)).toBe('overall');
		expect(parseSortBy(undefined)).toBe('overall');
		expect(parseSortBy('price')).toBe('overall');
		expect(parseSortBy('')).toBe('overall');
	});
});

describe('calculateDistance', () => {
	it('is zero for the same point', () => {
		expect(calculateDistance(52.52, 13.405, 52.52, 13.405)).toBe(0);
	});

	it('is symmetric', () => {
		const a = calculateDistance(52.52, 13.405, 48.137, 11.575);
		const b = calculateDistance(48.137, 11.575, 52.52, 13.405);
		expect(a).toBeCloseTo(b, 10);
	});

	it('matches known city distances', () => {
		// Berlin -> Munich is roughly 504 km, Berlin -> Hamburg roughly 255 km.
		expect(calculateDistance(52.52, 13.405, 48.137, 11.575)).toBeGreaterThan(490);
		expect(calculateDistance(52.52, 13.405, 48.137, 11.575)).toBeLessThan(520);
		expect(calculateDistance(52.52, 13.405, 53.551, 9.994)).toBeGreaterThan(240);
		expect(calculateDistance(52.52, 13.405, 53.551, 9.994)).toBeLessThan(270);
	});

	it('handles antipodal and polar points without NaN', () => {
		expect(calculateDistance(0, 0, 0, 180)).toBeCloseTo(20015, 0);
		expect(Number.isNaN(calculateDistance(90, 0, -90, 0))).toBe(false);
	});
});

describe('boundingBox', () => {
	it('covers the radius in kilometres at the equator', () => {
		const { latDelta, lonDelta } = boundingBox(0, 50);
		expect(calculateDistance(0, 0, latDelta, 0)).toBeCloseTo(50, 0);
		expect(calculateDistance(0, 0, 0, lonDelta)).toBeCloseTo(50, 0);
	});

	it('widens longitude with latitude', () => {
		const equator = boundingBox(0, 50);
		const north = boundingBox(60, 50);
		expect(north.latDelta).toBeCloseTo(equator.latDelta, 10);
		expect(north.lonDelta).toBeGreaterThan(equator.lonDelta * 1.8);
		// A point on the eastern edge is still about 50 km away at 60°N.
		expect(calculateDistance(60, 10, 60, 10 + north.lonDelta)).toBeGreaterThan(45);
	});

	it('stays finite at the poles', () => {
		const { latDelta, lonDelta } = boundingBox(90, 50);
		expect(Number.isFinite(latDelta)).toBe(true);
		expect(Number.isFinite(lonDelta)).toBe(true);
		expect(lonDelta).toBeLessThan(100);
	});

	it('clamps the longitude scale to a positive value', () => {
		expect(longitudeScale(0)).toBe(1);
		expect(longitudeScale(90)).toBeGreaterThan(0);
	});
});

describe('hasReviewFilters', () => {
	it('is false for no filters or only a rating filter', () => {
		expect(hasReviewFilters(undefined)).toBe(false);
		expect(hasReviewFilters({})).toBe(false);
		expect(hasReviewFilters({ minRating: 4 })).toBe(false);
	});

	it('is true for any review-derived filter', () => {
		expect(hasReviewFilters({ garlicSauce: true })).toBe(true);
		expect(hasReviewFilters({ breadCrispy: true })).toBe(true);
	});
});

describe('matchesReviewFilters', () => {
	it('passes without filters', () => {
		expect(matchesReviewFilters(aggregate(), undefined)).toBe(true);
		expect(matchesReviewFilters(aggregate(), {})).toBe(true);
	});

	it('ORs selections inside the bread group', () => {
		const data = aggregate({ mostCommonBreadSesame: false, mostCommonBreadCrispy: true });
		expect(matchesReviewFilters(data, { breadSesame: true, breadCrispy: true })).toBe(true);
		expect(matchesReviewFilters(data, { breadSesame: true })).toBe(false);
	});

	it('checks meat style and protein', () => {
		const data = aggregate({
			mostCommonMeatType: 'layered',
			mostCommonMeatProtein: 'Chicken',
		});
		expect(matchesReviewFilters(data, { meatLayered: true })).toBe(true);
		expect(matchesReviewFilters(data, { meatMinced: true })).toBe(false);
		expect(matchesReviewFilters(data, { meatChicken: true })).toBe(true);
		expect(matchesReviewFilters(data, { meatBeef: true })).toBe(false);
	});

	it('requires every selected sauce', () => {
		const data = aggregate({ mostCommonGarlicSauce: true, mostCommonSpicySauce: false });
		expect(matchesReviewFilters(data, { garlicSauce: true })).toBe(true);
		expect(matchesReviewFilters(data, { garlicSauce: true, spicySauce: true })).toBe(false);
	});

	it('ANDs groups together', () => {
		const data = aggregate({
			mostCommonBreadSesame: true,
			mostCommonMeatType: 'layered',
			mostCommonYoghurtSauce: true,
		});
		expect(
			matchesReviewFilters(data, {
				breadSesame: true,
				meatLayered: true,
				yoghurtSauce: true,
			}),
		).toBe(true);
		expect(
			matchesReviewFilters(data, {
				breadSesame: true,
				meatLayered: true,
				spicySauce: true,
			}),
		).toBe(false);
	});
});
