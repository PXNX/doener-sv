import { beforeAll, describe, expect, it } from 'vitest';
import { desc, eq } from 'drizzle-orm';
import { createMockDb, type MockDb } from '../src/lib/server/mock/db';
import * as schema from '../src/lib/server/schema';
import { aggregateReviews, type AggregateData } from '../src/lib/server/review-stats';
import { cardAggregateColumns, toCardAggregate } from '../src/lib/server/card-stats';

// Booting PGlite is the expensive part, so share one instance.
let db: MockDb;

beforeAll(async () => {
	db = await createMockDb();
}, 40000);

const SORTED_KEYS = ['topProteins', 'topSauces'] as const;

const FLAG_KEYS = [
	'mostCommonBreadSesame',
	'mostCommonBreadFluffy',
	'mostCommonBreadCrispy',
	'mostCommonMeatType',
	'mostCommonYoghurtSauce',
	'mostCommonGarlicSauce',
	'mostCommonHerbalSauce',
	'mostCommonCocktailSauce',
	'mostCommonSpicySauce',
	'latestReviewImageId',
] as const;

function labels(entries: AggregateData[(typeof SORTED_KEYS)[number]]) {
	return entries.map((entry) => `${entry.label}:${entry.count}`).sort();
}

describe('card aggregate SQL', () => {
	it('matches the JS aggregation for every seeded restaurant', async () => {
		const restaurants = await db.query.doenerRestaurants.findMany();
		expect(restaurants.length).toBeGreaterThan(0);

		for (const restaurant of restaurants) {
			// aggregateReviews expects the newest review first.
			const reviews = await db.query.doenerReviews.findMany({
				where: eq(schema.doenerReviews.restaurantId, restaurant.id),
				orderBy: desc(schema.doenerReviews.createdAt),
			});
			const [row] = await db
				.select(cardAggregateColumns)
				.from(schema.doenerReviews)
				.where(eq(schema.doenerReviews.restaurantId, restaurant.id))
				.groupBy(schema.doenerReviews.restaurantId);

			const expected = aggregateReviews(reviews);
			if (!row) {
				// A restaurant without reviews never appears in the grouped query;
				// its card falls back to the empty aggregate.
				expect(expected.averageRating).toBeNull();
				continue;
			}
			const actual = toCardAggregate(row);

			if (expected.averageRating === null) {
				expect(actual.averageRating, `averageRating of ${restaurant.name}`).toBeNull();
			} else {
				expect(actual.averageRating, `averageRating of ${restaurant.name}`).toBeCloseTo(
					expected.averageRating,
					6,
				);
			}
			if (expected.avgPrice === null) {
				expect(actual.avgPrice, `avgPrice of ${restaurant.name}`).toBeNull();
			} else {
				expect(actual.avgPrice, `avgPrice of ${restaurant.name}`).toBeCloseTo(expected.avgPrice, 6);
			}
			expect(actual.minPrice, `minPrice of ${restaurant.name}`).toBe(expected.minPrice);
			expect(actual.maxPrice, `maxPrice of ${restaurant.name}`).toBe(expected.maxPrice);

			for (const key of SORTED_KEYS) {
				expect(labels(actual[key]), `${key} of ${restaurant.name}`).toEqual(labels(expected[key]));
			}

			for (const key of FLAG_KEYS) {
				expect(actual[key], `${key} of ${restaurant.name}`).toBe(expected[key]);
			}
		}
	});

	it('uses the newest review for the latest image and the protein list', async () => {
		// Seeded reviews have no photos, so add a spot with photo reviews on a
		// fresh database and compare the SQL result with the JS aggregation.
		const fresh = await createMockDb();
		const [spot] = await fresh
			.insert(schema.doenerRestaurants)
			.values({
				name: 'Test Spot',
				city: 'Testville',
				country: 'DE',
				latitude: 1,
				longitude: 1,
				addedBy: 'user-ayse',
			})
			.returning();

		const base = {
			restaurantId: spot.id,
			meatRating: 4,
			breadRating: 4,
			veggiesRating: 4,
			sauceRating: 4,
			description: 'test review',
		};
		await fresh.insert(schema.doenerReviews).values([
			{
				...base,
				userId: 'dev-admin',
				reviewImage: 'file-berlin',
				createdAt: new Date('2026-01-01T10:00:00Z'),
				meatChicken: true,
			},
			{
				...base,
				userId: 'dev-user',
				reviewImage: 'file-munich',
				createdAt: new Date('2026-02-01T10:00:00Z'),
				meatBeef: true,
			},
		]);

		const reviews = await fresh.query.doenerReviews.findMany({
			where: eq(schema.doenerReviews.restaurantId, spot.id),
			orderBy: desc(schema.doenerReviews.createdAt),
		});
		const [row] = await fresh
			.select(cardAggregateColumns)
			.from(schema.doenerReviews)
			.where(eq(schema.doenerReviews.restaurantId, spot.id))
			.groupBy(schema.doenerReviews.restaurantId);

		const expected = aggregateReviews(reviews);
		const actual = toCardAggregate(row);

		// The newest review (February) carries the image shown on the card.
		expect(actual.latestReviewImageId).toBe('file-munich');
		expect(actual.latestReviewImageId).toBe(expected.latestReviewImageId);
		expect(labels(actual.topProteins)).toEqual(labels(expected.topProteins));
		expect(actual.mostCommonMeatProtein).toBe(expected.mostCommonMeatProtein);
		expect(actual.averageRating).toBeCloseTo(expected.averageRating ?? 0, 6);
	});
});
