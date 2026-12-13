import { PGlite } from '@electric-sql/pglite';
import { drizzle, type PgliteDatabase } from 'drizzle-orm/pglite';
import { eq } from 'drizzle-orm';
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

	const db = drizzle(client, { schema });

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
