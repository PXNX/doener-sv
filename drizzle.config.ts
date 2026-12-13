// drizzle.config.ts
import { defineConfig } from 'drizzle-kit';

// Bun loads .env automatically, so DATABASE_URL is already in process.env.
export default defineConfig({
	schema: './src/lib/server/schema.ts',
	out: './drizzle',
	dialect: 'postgresql',
	dbCredentials: {
		url: process.env.DATABASE_URL || 'postgresql://localhost:5432/trainstation',
	},
});
