import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '#lib/server/db';
import { doenerRestaurants, favorites } from '#lib/server/schema';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { loadFavoriteRestaurants } from '#lib/server/favorites';

export const GET: RequestHandler = async ({ url, locals, setHeaders }) => {
	// Per-restaurant data changes rarely; let the browser reuse it briefly.
	setHeaders({ 'cache-control': 'private, max-age=60, stale-while-revalidate=300' });

	// Signed-in users get their account favorites, guests pass local ids.
	if (locals.user) {
		const rows = await db
			.select({ restaurantId: favorites.restaurantId })
			.from(favorites)
			.where(eq(favorites.userId, locals.user.id))
			.orderBy(desc(favorites.createdAt));
		return json({
			restaurants: await loadFavoriteRestaurants(rows.map((row) => row.restaurantId)),
		});
	}

	const idsParam = url.searchParams.get('ids');
	if (!idsParam) {
		return json({ restaurants: [] });
	}

	const restaurantIds = idsParam
		.split(',')
		.map((id) => parseInt(id))
		.filter((id) => !isNaN(id))
		// Guests control this list; cap it so a crafted URL can't trigger a
		// huge IN (...) and load unbounded review aggregates.
		.slice(0, 100);

	return json({ restaurants: await loadFavoriteRestaurants(restaurantIds) });
};

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) {
		return json({ error: 'Log in to save favorites' }, { status: 401 });
	}

	const body = await request.json().catch(() => null);
	if (!body || typeof body !== 'object') {
		return json({ error: 'Invalid body' }, { status: 400 });
	}

	const userId = locals.user.id;

	// Guests collect favorites in localStorage; signing in merges them once.
	if (Array.isArray(body.merge)) {
		const requested = body.merge
			.map((id: unknown) => Number(id))
			.filter((id: number) => Number.isInteger(id));
		if (requested.length === 0) return json({ merged: 0 });

		const existing = await db
			.select({ id: doenerRestaurants.id })
			.from(doenerRestaurants)
			.where(inArray(doenerRestaurants.id, requested));

		if (existing.length > 0) {
			await db
				.insert(favorites)
				.values(existing.map((restaurant) => ({ userId, restaurantId: restaurant.id })))
				.onConflictDoNothing();
		}
		return json({ merged: existing.length });
	}

	const restaurantId = Number(body.restaurantId);
	if (!Number.isInteger(restaurantId)) {
		return json({ error: 'Invalid restaurant' }, { status: 400 });
	}

	const favorite = body.favorite === true;
	if (favorite) {
		const restaurant = await db.query.doenerRestaurants.findFirst({
			where: eq(doenerRestaurants.id, restaurantId),
		});
		if (!restaurant) return json({ error: 'Restaurant not found' }, { status: 404 });
		await db.insert(favorites).values({ userId, restaurantId }).onConflictDoNothing();
	} else {
		await db
			.delete(favorites)
			.where(and(eq(favorites.userId, userId), eq(favorites.restaurantId, restaurantId)));
	}

	return json({ favorite });
};

export const DELETE: RequestHandler = async ({ locals }) => {
	if (!locals.user) {
		return json({ error: 'Log in to manage favorites' }, { status: 401 });
	}
	await db.delete(favorites).where(eq(favorites.userId, locals.user.id));
	return json({ ok: true });
};
