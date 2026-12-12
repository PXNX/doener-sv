import { DATABASE_URL, MOCK_DB } from '$app/env/private';
import * as schema from './schema';
import type { BunSQLDatabase } from 'drizzle-orm/bun-sql';

export type Database = BunSQLDatabase<typeof schema>;

async function createDb(): Promise<Database> {
	// Mock mode runs the real schema on an in-memory Postgres (PGlite) with seed
	// data, so every screen can be exercised without a database server.
	if (MOCK_DB === '1' || DATABASE_URL?.startsWith('memory://')) {
		const { createMockDb } = await import('./mock/db');
		return (await createMockDb()) as unknown as Database;
	}

	const { drizzle } = await import('drizzle-orm/bun-sql');
	// Bun SQL supplies the PostgreSQL client and connection pool natively.
	return drizzle(DATABASE_URL ?? '', { schema });
}

export const db = await createDb();
