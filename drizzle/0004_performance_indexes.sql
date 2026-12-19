-- Indexes for the hot read paths found in the performance audit. All of them
-- back queries that ran as sequential scans:
--   * doener_restaurants.added_by     -> /my-spots, user stats, admin join, duplicate check
--   * doener_restaurants(lat, lon)    -> bounding-box search around the user
--   * doener_reviews.created_at      -> admin review list (ORDER BY created_at DESC)
--   * sessions.user_id               -> cascade delete from users
--   * favorites(user_id, created_at) -> "my favorites, newest first"
CREATE INDEX IF NOT EXISTS "doener_restaurants_added_by_idx" ON "doener_restaurants" USING btree ("added_by");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doener_restaurants_location_idx" ON "doener_restaurants" USING btree ("latitude","longitude");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doener_reviews_created_idx" ON "doener_reviews" USING btree ("created_at" DESC);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "favorites_user_created_idx" ON "favorites" USING btree ("user_id","created_at");
