import { describe, expect, it } from 'vitest';
import { summarizeRatings } from '../src/lib/server/stats';

describe('summarizeRatings', () => {
	it('returns null averages for no reviews', () => {
		expect(summarizeRatings([])).toEqual({
			reviewCount: 0,
			averageMeatRating: null,
			averageBreadRating: null,
			averageVeggiesRating: null,
			averageSauceRating: null,
			averageOverallRating: null,
		});
	});

	it('averages each category', () => {
		const summary = summarizeRatings([
			{ meatRating: 5, breadRating: 3, veggiesRating: 1, sauceRating: 4 },
			{ meatRating: 1, breadRating: 5, veggiesRating: 3, sauceRating: 2 },
		]);

		expect(summary.reviewCount).toBe(2);
		expect(summary.averageMeatRating).toBe(3);
		expect(summary.averageBreadRating).toBe(4);
		expect(summary.averageVeggiesRating).toBe(2);
		expect(summary.averageSauceRating).toBe(3);
		expect(summary.averageOverallRating).toBe(3);
	});

	it('handles a single review', () => {
		const summary = summarizeRatings([
			{ meatRating: 2, breadRating: 4, veggiesRating: 4, sauceRating: 2 },
		]);
		expect(summary.reviewCount).toBe(1);
		expect(summary.averageOverallRating).toBe(3);
	});
});
