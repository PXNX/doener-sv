import { beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { createMockDb, type MockDb } from '../src/lib/server/mock/db';
import * as schema from '../src/lib/server/schema';
import { summarizeRatings } from '../src/lib/server/stats';
import { getMockImageUrl } from '../src/lib/server/mock/storage';
import { aggregateReviews } from '../src/lib/server/review-stats';
import { matchesReviewFilters } from '../src/lib/server/search';
import * as v from 'valibot';
import { createReviewSchema } from '../src/routes/(authorized)/doener/[id]/review/schema';

// Booting PGlite is the expensive part, so share one instance. Tests are
// written to be order independent except for the cascading delete, which runs
// last and only touches restaurant 2.
let db: MockDb;

beforeAll(async () => {
	db = await createMockDb();
}, 40000);

describe('mock database', () => {
	it('creates the real schema and seeds restaurants, reviews and users', async () => {
		const restaurants = await db.query.doenerRestaurants.findMany();
		const reviews = await db.query.doenerReviews.findMany();
		const users = await db.query.users.findMany();

		expect(restaurants).toHaveLength(6);
		expect(reviews).toHaveLength(9);
		expect(users).toHaveLength(3);
		expect(restaurants[0].name).toBe('Mustafa Gemüse Döner');
	});

	it('keeps denormalised restaurant ratings in sync with its reviews', async () => {
		const restaurant = await db.query.doenerRestaurants.findFirst({
			where: eq(schema.doenerRestaurants.id, 1),
		});
		const reviews = await db.query.doenerReviews.findMany({
			where: eq(schema.doenerReviews.restaurantId, 1),
		});

		expect(restaurant?.reviewCount).toBe(3);
		expect(restaurant?.averageOverallRating).toBeCloseTo(
			summarizeRatings(reviews).averageOverallRating ?? 0,
		);
	});

	it('supports joins', async () => {
		const joined = await db
			.select({ review: schema.doenerReviews, restaurant: schema.doenerRestaurants })
			.from(schema.doenerReviews)
			.innerJoin(
				schema.doenerRestaurants,
				eq(schema.doenerReviews.restaurantId, schema.doenerRestaurants.id),
			);

		expect(joined.length).toBe(9);
	});

	it('runs the discovery pipeline end to end: SQL, aggregation and filters', async () => {
		const rows = await db.query.doenerRestaurants.findMany({
			where: eq(schema.doenerRestaurants.city, 'Berlin'),
		});
		expect(rows).toHaveLength(1);

		const reviews = await db.query.doenerReviews.findMany({
			where: eq(schema.doenerReviews.restaurantId, rows[0].id),
		});
		const aggregate = aggregateReviews(reviews);

		expect(aggregate.avgMeat).toBeCloseTo(4.67, 1);
		expect(aggregate.topSauces.find((entry) => entry.label === 'Garlic')?.pct).toBe(67);
		expect(matchesReviewFilters(aggregate, { garlicSauce: true })).toBe(true);
		expect(matchesReviewFilters(aggregate, { garlicSauce: true, spicySauce: true })).toBe(true);
		expect(matchesReviewFilters(aggregate, { meatChicken: true })).toBe(false);
	});

	it('accepts an empty optional review and updates the restaurant stats', async () => {
		const parsed = v.safeParse(createReviewSchema, { description: '' });
		expect(parsed.success).toBe(true);
		if (!parsed.success) return;

		await db.insert(schema.doenerReviews).values({
			...parsed.output,
			restaurantId: 5,
			userId: 'dev-admin',
		} as typeof schema.doenerReviews.$inferInsert);

		const reviews = await db.query.doenerReviews.findMany({
			where: eq(schema.doenerReviews.restaurantId, 5),
		});
		await db
			.update(schema.doenerRestaurants)
			.set(summarizeRatings(reviews))
			.where(eq(schema.doenerRestaurants.id, 5));

		const restaurant = await db.query.doenerRestaurants.findFirst({
			where: eq(schema.doenerRestaurants.id, 5),
		});
		expect(restaurant?.reviewCount).toBe(2);
	});

	it('assigns fresh ids after seeded rows (identity sequences are synced)', async () => {
		const [created] = await db
			.insert(schema.doenerRestaurants)
			.values({
				name: 'Sequence Test Döner',
				city: 'Berlin',
				latitude: 52.5,
				longitude: 13.4,
				addedBy: 'dev-admin',
			})
			.returning();

		expect(created.id).toBeGreaterThan(6);
		await db.delete(schema.doenerRestaurants).where(eq(schema.doenerRestaurants.id, created.id));
	});

	it('cascades deletes from restaurant to reviews', async () => {
		await db.delete(schema.doenerRestaurants).where(eq(schema.doenerRestaurants.id, 2));

		const remaining = await db.query.doenerReviews.findMany({
			where: eq(schema.doenerReviews.restaurantId, 2),
		});
		expect(remaining).toHaveLength(0);
	});
});

describe('summarizeRatings', () => {
	it('returns nulls for an empty review set', () => {
		expect(summarizeRatings([])).toEqual({
			reviewCount: 0,
			averageMeatRating: null,
			averageBreadRating: null,
			averageVeggiesRating: null,
			averageSauceRating: null,
			averageOverallRating: null,
		});
	});

	it('averages each category and the overall score', () => {
		const summary = summarizeRatings([
			{ meatRating: 5, breadRating: 4, veggiesRating: 3, sauceRating: 2 },
			{ meatRating: 3, breadRating: 2, veggiesRating: 1, sauceRating: 4 },
		]);

		expect(summary.reviewCount).toBe(2);
		expect(summary.averageMeatRating).toBe(4);
		expect(summary.averageBreadRating).toBe(3);
		expect(summary.averageVeggiesRating).toBe(2);
		expect(summary.averageSauceRating).toBe(3);
		expect(summary.averageOverallRating).toBe(3);
	});
});

describe('mock storage', () => {
	it('is deterministic and produces an inline SVG', () => {
		const first = getMockImageUrl('berlin.webp');
		expect(first).toBe(getMockImageUrl('berlin.webp'));
		expect(first).not.toBe(getMockImageUrl('munich.webp'));
		expect(first.startsWith('data:image/svg+xml')).toBe(true);
	});
});
