import { beforeAll, describe, expect, it } from 'vitest';
import { createMockDb, type MockDb } from '../src/lib/server/mock/db';
import * as schema from '../src/lib/server/schema';
import { loadAdminTelemetry } from '../src/lib/server/admin-telemetry';
import type { Database } from '../src/lib/server/db';
import { mockFiles, mockRestaurants, mockReviews, mockUsers } from '../src/lib/server/mock/seed';

let db: MockDb;

beforeAll(async () => {
	db = await createMockDb();
}, 40000);

describe('admin telemetry', () => {
	it('reports exact totals from the mock database', async () => {
		const telemetry = await loadAdminTelemetry(db as unknown as Database);

		expect(telemetry.users.total).toBe(mockUsers.length);
		expect(telemetry.spots.total).toBe(mockRestaurants.length);
		expect(telemetry.reviews.total).toBe(mockReviews.length);
		expect(telemetry.photos).toBe(mockFiles.length);
		expect(telemetry.favorites).toBe(0);

		// Growth windows count from the seeded timestamps, never negative.
		for (const growth of [telemetry.users, telemetry.spots, telemetry.reviews]) {
			expect(growth.last7).toBeGreaterThanOrEqual(0);
			expect(growth.last7).toBeLessThanOrEqual(growth.last30);
			expect(growth.last30).toBeLessThanOrEqual(growth.total);
		}
	});

	it('zero-fills the activity chart with one entry per day', async () => {
		const telemetry = await loadAdminTelemetry(db as unknown as Database);

		expect(telemetry.activity).toHaveLength(14);
		expect(telemetry.activity.at(-1)?.date).toBe(new Date().toISOString().slice(0, 10));

		const dates = telemetry.activity.map((day) => day.date);
		expect(new Set(dates).size).toBe(14);
		expect([...dates].sort()).toEqual(dates);

		// Seeded reviews are recent, so the chart shows them somewhere.
		const charted = telemetry.activity.reduce((sum, day) => sum + day.reviews, 0);
		expect(charted).toBeGreaterThan(0);
	});

	it('buckets every review into the 1-5 rating distribution', async () => {
		const telemetry = await loadAdminTelemetry(db as unknown as Database);

		const bucketed = telemetry.distribution.reduce((sum, entry) => sum + entry.count, 0);
		expect(bucketed).toBe(mockReviews.length);
		for (const entry of telemetry.distribution) {
			expect(entry.bucket).toBeGreaterThanOrEqual(1);
			expect(entry.bucket).toBeLessThanOrEqual(5);
			expect(entry.count).toBeGreaterThan(0);
		}
	});

	it('computes averages, photo share and gaps from the reviews', async () => {
		const telemetry = await loadAdminTelemetry(db as unknown as Database);

		const mean = (...values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
		const expectedAverage = mean(
			...mockReviews.map(
				(review) =>
					(review.meatRating + review.breadRating + review.veggiesRating + review.sauceRating) / 4,
			),
		);
		expect(telemetry.reviews.averageRating).toBeCloseTo(expectedAverage, 2);

		const withPhoto = mockReviews.filter((review) => review.reviewImage != null).length;
		expect(telemetry.reviews.withPhoto).toBe(withPhoto);
		expect(telemetry.reviews.photoShare).toBe(Math.round((withPhoto / mockReviews.length) * 100));

		const withoutReviews = mockRestaurants.filter(
			(restaurant) => !mockReviews.some((review) => review.restaurantId === restaurant.id),
		).length;
		expect(telemetry.spots.withoutReviews).toBe(withoutReviews);
	});

	it('ranks cities and contributors', async () => {
		const telemetry = await loadAdminTelemetry(db as unknown as Database);

		const spotsPerCity = telemetry.cities.map((city) => city.spots);
		expect(spotsPerCity).toEqual([...spotsPerCity].sort((a, b) => b - a));
		expect(telemetry.cities.length).toBeLessThanOrEqual(8);

		const reviewsPerContributor = telemetry.contributors.map((entry) => entry.reviews);
		expect(reviewsPerContributor).toEqual([...reviewsPerContributor].sort((a, b) => b - a));
		expect(telemetry.contributors[0]?.reviews).toBeGreaterThan(0);

		const recent = telemetry.recentUsers.map((user) => user.createdAt);
		expect(recent).toEqual([...recent].sort().reverse());
	});

	it('reports an empty database without crashing', async () => {
		const empty = await createMockDb();
		// Files first: restaurant image references are set to null, then the
		// user cascade removes spots, reviews, favorites and sessions.
		await empty.delete(schema.files);
		await empty.delete(schema.users);

		const telemetry = await loadAdminTelemetry(empty as unknown as Database);

		expect(telemetry.users.total).toBe(0);
		expect(telemetry.spots.total).toBe(0);
		expect(telemetry.reviews.total).toBe(0);
		expect(telemetry.favorites).toBe(0);
		expect(telemetry.photos).toBe(0);
		expect(telemetry.reviews.averageRating).toBeNull();
		expect(telemetry.reviews.averagePrice).toBeNull();
		expect(telemetry.reviews.photoShare).toBe(0);
		expect(telemetry.distribution).toEqual([]);
		expect(telemetry.cities).toEqual([]);
		expect(telemetry.contributors.every((entry) => entry.reviews === 0)).toBe(true);
		// The activity chart is still a full, zeroed fortnight.
		expect(telemetry.activity).toHaveLength(14);
		expect(telemetry.activity.every((day) => day.reviews === 0 && day.spots === 0)).toBe(true);
	});
});
