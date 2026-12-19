import { PGlite } from '@electric-sql/pglite';
import { drizzle, type PgliteDatabase } from 'drizzle-orm/pglite';
import { eq, sql } from 'drizzle-orm';
import { pushSchema } from 'drizzle-kit/api';
import * as schema from '../schema';
import { summarizeRatings } from '../stats';
import { mockFiles, mockRestaurants, mockReviews, mockUsers } from './seed';

export type MockDb = PgliteDatabase<typeof schema>;

/**
 * Create a fresh in-memory Postgres (PGlite) with the real Drizzle schema and
 * seed data. Used by mock mode and by the unit tests, so server code runs
 * against actual SQL instead of hand-written stubs.
 */
export async function createMockDb(): Promise<MockDb> {
	const client = new PGlite();
	await client.waitReady;

	// MOCK_DB_LOG=1 prints every SQL statement to stderr, which the A/B
	// performance harness (scripts/bench.ts) uses to count queries per request.
	const db = drizzle(client, {
		schema,
		logger:
			process.env.MOCK_DB_LOG === '1'
				? { logQuery: (query) => console.error('[SQL]', query) }
				: false,
	});

	const { apply } = await pushSchema(schema, db as unknown as Parameters<typeof pushSchema>[1]);
	await apply();

	await seed(db);

	return db;
}

async function seed(db: MockDb): Promise<void> {
	await db.insert(schema.users).values(mockUsers);
	await db.insert(schema.files).values(mockFiles);
	await db.insert(schema.doenerRestaurants).values(mockRestaurants);
	await db.insert(schema.doenerReviews).values(mockReviews);

	// Seeded rows use explicit ids, which does not advance the identity
	// sequences - resync them so app-created rows don't collide on the pk.
	await db.execute(
		sql`SELECT setval(pg_get_serial_sequence('doener_restaurants', 'id'), (SELECT COALESCE(MAX(id), 0) FROM doener_restaurants) + 1, false)`,
	);
	await db.execute(
		sql`SELECT setval(pg_get_serial_sequence('doener_reviews', 'id'), (SELECT COALESCE(MAX(id), 0) FROM doener_reviews) + 1, false)`,
	);

	for (const restaurant of mockRestaurants) {
		const reviews = await db.query.doenerReviews.findMany({
			where: eq(schema.doenerReviews.restaurantId, restaurant.id),
		});
		await db
			.update(schema.doenerRestaurants)
			.set(summarizeRatings(reviews))
			.where(eq(schema.doenerRestaurants.id, restaurant.id));
	}
}
