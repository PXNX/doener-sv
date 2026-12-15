import { beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { createMockDb, type MockDb } from '../src/lib/server/mock/db';
import * as schema from '../src/lib/server/schema';
import { aggregateReviews, type AggregateData } from '../src/lib/server/review-stats';
import { detailAggregateColumns, toDetailAggregate } from '../src/lib/server/detail-stats';

// Booting PGlite is the expensive part, so share one instance.
let db: MockDb;

beforeAll(async () => {
	db = await createMockDb();
}, 40000);

const AVERAGE_KEYS = [
	'avgMeat',
	'avgBread',
	'avgVeggies',
	'avgSauce',
	'avgFlavor',
	'avgCleanliness',
	'avgJuiciness',
	'avgMeatCrispiness',
	'avgBreadCrispiness',
	'avgFluffy',
	'avgPrice',
] as const;

const LIST_KEYS = ['topProteins', 'topSauces', 'topVeggies', 'sizes'] as const;

function sorted(entries: AggregateData[(typeof LIST_KEYS)[number]]) {
	return [...entries].sort((a, b) => a.label.localeCompare(b.label));
}

describe('detail aggregate SQL', () => {
	it('matches the JS aggregation for every seeded restaurant', async () => {
		const restaurants = await db.query.doenerRestaurants.findMany();
		expect(restaurants.length).toBeGreaterThan(0);

		for (const restaurant of restaurants) {
			const reviews = await db.query.doenerReviews.findMany({
				where: eq(schema.doenerReviews.restaurantId, restaurant.id),
			});
			const [row] = await db
				.select(detailAggregateColumns)
				.from(schema.doenerReviews)
				.where(eq(schema.doenerReviews.restaurantId, restaurant.id));

			const expected = aggregateReviews(reviews);
			const actual = toDetailAggregate(row);

			for (const key of AVERAGE_KEYS) {
				if (expected[key] === null) {
					expect(actual[key], `${key} of ${restaurant.name}`).toBeNull();
				} else {
					expect(actual[key], `${key} of ${restaurant.name}`).toBeCloseTo(expected[key], 6);
				}
			}

			expect(actual.minPrice, `minPrice of ${restaurant.name}`).toBe(expected.minPrice);
			expect(actual.maxPrice, `maxPrice of ${restaurant.name}`).toBe(expected.maxPrice);
			expect(actual.sesamePct, `sesamePct of ${restaurant.name}`).toBe(expected.sesamePct);

			for (const key of LIST_KEYS) {
				expect(sorted(actual[key]), `${key} of ${restaurant.name}`).toEqual(sorted(expected[key]));
			}
		}
	});
});
