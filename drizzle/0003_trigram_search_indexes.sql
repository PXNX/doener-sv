-- The search matches `LOWER(name) LIKE '%term%'` / `LOWER(city) LIKE '%term%'`,
-- which cannot use the plain btree indexes. pg_trgm GIN indexes can.
-- They live only in this migration (not in the Drizzle schema) because the
-- in-memory PGlite mock used for development and tests does not ship pg_trgm.
CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doener_restaurants_name_trgm_idx" ON "doener_restaurants" USING gin (LOWER("name") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doener_restaurants_city_trgm_idx" ON "doener_restaurants" USING gin (LOWER("city") gin_trgm_ops);
