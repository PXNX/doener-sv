import { describe, expect, it } from 'vitest';
import { aggregateReviews, EMPTY_AGGREGATE, type ReviewLike } from '../src/lib/server/review-stats';

function review(overrides: Partial<ReviewLike> = {}): ReviewLike {
	return {
		meatRating: 4,
		breadRating: 4,
		veggiesRating: 4,
		sauceRating: 4,
		...overrides,
	};
}

describe('aggregateReviews', () => {
	it('returns a fresh empty aggregate for no reviews', () => {
		const result = aggregateReviews([]);
		expect(result).toEqual(EMPTY_AGGREGATE);
		expect(result).not.toBe(EMPTY_AGGREGATE);
	});

	it('averages each category and the overall score', () => {
		const result = aggregateReviews([
			review({ meatRating: 5, breadRating: 4, veggiesRating: 3, sauceRating: 2 }),
			review({ meatRating: 3, breadRating: 2, veggiesRating: 1, sauceRating: 4 }),
		]);

		expect(result.avgMeat).toBe(4);
		expect(result.avgBread).toBe(3);
		expect(result.avgVeggies).toBe(2);
		expect(result.avgSauce).toBe(3);
		expect(result.avgOverall).toBe(3);
		expect(result.averageRating).toBe(3);
	});

	it('ignores null optional ratings in averages', () => {
		const result = aggregateReviews([
			review({ overallFlavorRating: 5, cleanlinessRating: null }),
			review({ overallFlavorRating: null, cleanlinessRating: 3 }),
		]);

		expect(result.avgFlavor).toBe(5);
		expect(result.avgCleanliness).toBe(3);
	});

	it('counts proteins, sauces and veggies with percentages', () => {
		const result = aggregateReviews([
			review({ meatChicken: true, meatBeef: true, hasGarlicSauce: true, hasTomatoes: true }),
			review({ meatChicken: true, hasGarlicSauce: false, hasTomatoes: true }),
			review({ meatChicken: false, meatBeef: true, hasGarlicSauce: true }),
		]);

		// Chicken and Beef are tied at 2, so the alphabetical tie-break puts Beef first.
		expect(result.topProteins[0]).toEqual({ label: 'Beef', count: 2, pct: 67 });
		expect(result.topProteins.find((entry) => entry.label === 'Chicken')?.count).toBe(2);
		expect(result.topSauces.find((entry) => entry.label === 'Garlic')).toEqual({
			label: 'Garlic',
			count: 2,
			pct: 67,
		});
		expect(result.topVeggies).toEqual([{ label: 'Tomatoes', count: 2, pct: 67 }]);
	});

	it('uses a strict majority for the "most common" booleans', () => {
		const twoOfThree = aggregateReviews([
			review({ hasYoghurtSauce: true }),
			review({ hasYoghurtSauce: true }),
			review({ hasYoghurtSauce: false }),
		]);
		expect(twoOfThree.mostCommonYoghurtSauce).toBe(true);

		const oneOfTwo = aggregateReviews([
			review({ hasYoghurtSauce: true }),
			review({ hasYoghurtSauce: false }),
		]);
		expect(oneOfTwo.mostCommonYoghurtSauce).toBe(false);
	});

	it('summarises prices and ignores missing ones', () => {
		const result = aggregateReviews([
			review({ price: 5 }),
			review({ price: 10 }),
			review({ price: null }),
		]);

		expect(result.avgPrice).toBe(7.5);
		expect(result.minPrice).toBe(5);
		expect(result.maxPrice).toBe(10);
	});

	it('reports no prices as null', () => {
		const result = aggregateReviews([review({ price: null })]);
		expect(result.avgPrice).toBeNull();
		expect(result.minPrice).toBeNull();
		expect(result.maxPrice).toBeNull();
	});

	it('keeps the newest review for the latest image and note', () => {
		const result = aggregateReviews([
			review({ reviewImage: 'new.webp', description: 'Newest' }),
			review({ reviewImage: 'old.webp', description: 'Older' }),
		]);

		expect(result.latestReviewImageId).toBe('new.webp');
		expect(result.latestReviewNotes).toBe('Newest');
	});

	it('derives common meat style and protein', () => {
		const result = aggregateReviews([
			review({ meatStyle: 'layered', meatLamb: true }),
			review({ meatStyle: 'layered', meatLamb: true }),
			review({ meatStyle: 'minced', meatChicken: true }),
		]);

		expect(result.mostCommonMeatType).toBe('layered');
		expect(result.mostCommonMeatProtein).toBe('Lamb');
	});

	it('computes bread signals and sesame percentage', () => {
		const result = aggregateReviews([
			review({ breadSesameSeeds: true, breadFluffy: 4, breadCrispiness: 5 }),
			review({ breadSesameSeeds: false, breadFluffy: 2, breadCrispiness: 1 }),
		]);

		expect(result.sesamePct).toBe(50);
		expect(result.mostCommonBreadSesame).toBe(false);
		expect(result.mostCommonBreadFluffy).toBe(false);
		expect(result.mostCommonBreadCrispy).toBe(false);
	});
});
