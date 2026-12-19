import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db';
import { favorites } from '#lib/server/schema';
import { desc, eq } from 'drizzle-orm';
import { loadFavoriteRestaurants } from '#lib/server/favorites';

export const load: PageServerLoad = async ({ locals }) => {
	// Guests keep favorites in localStorage, so the client fills those in.
	if (!locals.user) {
		return { restaurants: null, favoriteIds: null };
	}

	// Signed-in favorites are account data: load them with the page instead of
	// a client-side fetch waterfall after hydration.
	const rows = await db
		.select({ restaurantId: favorites.restaurantId })
		.from(favorites)
		.where(eq(favorites.userId, locals.user.id))
		.orderBy(desc(favorites.createdAt));
	const favoriteIds = rows.map((row) => row.restaurantId);

	return {
		restaurants: await loadFavoriteRestaurants(favoriteIds),
		favoriteIds,
	};
};
