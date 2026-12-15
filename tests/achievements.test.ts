import { describe, expect, it } from 'vitest';
import {
	achievementDefinitions,
	collectStats,
	computeAchievements,
	newlyUnlockedAchievements,
	summarizeAchievements,
	type ReviewStatInput,
} from '../src/lib/server/achievements';

function review(overrides: Partial<ReviewStatInput> = {}): ReviewStatInput {
	return {
		meatRating: 4,
		breadRating: 4,
		veggiesRating: 4,
		sauceRating: 4,
		reviewImage: null,
		hasSpicySauce: false,
		price: 7.5,
		upvotes: 0,
		city: 'Berlin',
		country: 'DE',
		...overrides,
	};
}

describe('collectStats', () => {
	it('returns zeroed stats for no reviews', () => {
		expect(collectStats([])).toEqual({
			reviews: 0,
			restaurantsAdded: 0,
			citiesReviewed: 0,
			countriesReviewed: 0,
			photoReviews: 0,
			perfectReviews: 0,
			upvotesReceived: 0,
			spicyReviews: 0,
			bargainReviews: 0,
			averageRatingGiven: null,
		});
	});

	it('counts distinct cities and countries', () => {
		const stats = collectStats([
			review({ city: 'Berlin', country: 'DE' }),
			review({ city: 'Berlin', country: 'DE' }),
			review({ city: ' Vienna ', country: 'at' }),
			review({ city: 'Amsterdam', country: 'NL' }),
		]);

		expect(stats.reviews).toBe(4);
		expect(stats.citiesReviewed).toBe(3);
		expect(stats.countriesReviewed).toBe(3);
	});

	it('detects perfect reviews, photos, spicy sauces, upvotes and bargains', () => {
		const stats = collectStats(
			[
				review({
					meatRating: 5,
					breadRating: 5,
					veggiesRating: 5,
					sauceRating: 5,
					reviewImage: 'file-1',
					hasSpicySauce: true,
					price: 5,
					upvotes: 6,
				}),
				review({ reviewImage: 'file-2', price: 5.5, upvotes: 4 }),
				review({ price: null, hasSpicySauce: true }),
			],
			2,
		);

		expect(stats.restaurantsAdded).toBe(2);
		expect(stats.perfectReviews).toBe(1);
		expect(stats.photoReviews).toBe(2);
		expect(stats.spicyReviews).toBe(2);
		expect(stats.upvotesReceived).toBe(10);
		expect(stats.bargainReviews).toBe(1);
	});

	it('averages the rating given, rounded to one decimal', () => {
		const stats = collectStats([
			review({ meatRating: 5, breadRating: 5, veggiesRating: 5, sauceRating: 5 }),
			review({ meatRating: 4, breadRating: 4, veggiesRating: 4, sauceRating: 4 }),
			review({ meatRating: 4, breadRating: 3, veggiesRating: 5, sauceRating: 4 }),
		]);

		expect(stats.averageRatingGiven).toBe(4.3);
	});
});

describe('computeAchievements', () => {
	it('locks everything for a user without activity', () => {
		const achievements = computeAchievements(collectStats([]));

		expect(achievements).toHaveLength(achievementDefinitions.length);
		expect(achievements.every((achievement) => !achievement.unlocked)).toBe(true);
		expect(achievements.every((achievement) => achievement.progress === 0)).toBe(true);
	});

	it('unlocks achievements when the target is reached', () => {
		const achievements = computeAchievements(
			collectStats([review(), review(), review(), review(), review()]),
		);

		const firstBite = achievements.find((achievement) => achievement.id === 'first-bite');
		const regular = achievements.find((achievement) => achievement.id === 'regular');
		const connoisseur = achievements.find((achievement) => achievement.id === 'connoisseur');

		expect(firstBite?.unlocked).toBe(true);
		expect(regular?.unlocked).toBe(true);
		expect(connoisseur?.unlocked).toBe(false);
		expect(connoisseur?.progress).toBe(5);
	});

	it('clamps progress to the target instead of overshooting', () => {
		const achievements = computeAchievements(
			collectStats(Array.from({ length: 50 }, () => review())),
		);

		for (const achievement of achievements) {
			expect(achievement.progress).toBeLessThanOrEqual(achievement.target);
		}

		const legend = achievements.find((achievement) => achievement.id === 'legend');
		expect(legend?.progress).toBe(40);
		expect(legend?.unlocked).toBe(true);
	});
});

describe('summarizeAchievements', () => {
	it('counts unlocked achievements and rounds the percentage', () => {
		const achievements = computeAchievements(
			collectStats([review({ city: 'Berlin' }), review({ city: 'Munich' })]),
		);
		const summary = summarizeAchievements(achievements);

		expect(summary.total).toBe(achievementDefinitions.length);
		expect(summary.unlocked).toBe(1);
		expect(summary.percent).toBe(Math.round((1 / achievementDefinitions.length) * 100));
	});

	it('handles an empty list', () => {
		expect(summarizeAchievements([])).toEqual({ unlocked: 0, total: 0, percent: 0 });
	});
});

describe('newlyUnlockedAchievements', () => {
	it('reports only achievements that were locked before', () => {
		const before = computeAchievements(collectStats([]));
		const after = computeAchievements(collectStats([review()]));

		expect(newlyUnlockedAchievements(before, after).map((achievement) => achievement.id)).toEqual([
			'first-bite',
		]);
	});

	it('reports nothing when nothing changed', () => {
		const achievements = computeAchievements(collectStats([review()]));
		expect(newlyUnlockedAchievements(achievements, achievements)).toEqual([]);
	});
});
