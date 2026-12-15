import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { doenerRestaurants, doenerReviews, favorites } from '$lib/server/schema';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { getImageUrls } from '$lib/server/backblaze';
import { aggregateReviews } from '$lib/server/review-stats';

/** Turn a list of restaurant ids into the card data the favorites page renders. */
async function loadFavoriteRestaurants(restaurantIds: number[]) {
	if (restaurantIds.length === 0) return [];

	const dbRestaurants = await db
		.select({
			id: doenerRestaurants.id,
			name: doenerRestaurants.name,
			doenerImage: doenerRestaurants.doenerImage,
			city: doenerRestaurants.city,
			country: doenerRestaurants.country,
			latitude: doenerRestaurants.latitude,
			longitude: doenerRestaurants.longitude,
			reviewCount: doenerRestaurants.reviewCount,
		})
		.from(doenerRestaurants)
		.where(inArray(doenerRestaurants.id, restaurantIds));

	// One query for all reviews and one for all images, regardless of how many
	// favorites there are.
	const reviews = await db.query.doenerReviews.findMany({
		where: inArray(
			doenerReviews.restaurantId,
			dbRestaurants.map((restaurant) => restaurant.id),
		),
		orderBy: desc(doenerReviews.createdAt),
	});

	const reviewsByRestaurant = new Map<number, typeof reviews>();
	for (const review of reviews) {
		const list = reviewsByRestaurant.get(review.restaurantId) ?? [];
		list.push(review);
		reviewsByRestaurant.set(review.restaurantId, list);
	}

	const aggregatedRestaurants = dbRestaurants.map((restaurant) => ({
		restaurant,
		aggregated: aggregateReviews(reviewsByRestaurant.get(restaurant.id) ?? []),
	}));

	// Only the listing photo and the latest review photo are rendered per card.
	const imageUrls = await getImageUrls(
		aggregatedRestaurants.flatMap(({ restaurant, aggregated }) => [
			restaurant.doenerImage,
			aggregated.latestReviewImageId,
		]),
	);

	const order = new Map(restaurantIds.map((id, index) => [id, index]));
	return aggregatedRestaurants
		.map(({ restaurant, aggregated }) => ({
			id: restaurant.id,
			name: restaurant.name,
			doenerImage: restaurant.doenerImage ? (imageUrls.get(restaurant.doenerImage) ?? null) : null,
			city: restaurant.city,
			country: restaurant.country,
			latitude: restaurant.latitude,
			longitude: restaurant.longitude,
			reviewCount: restaurant.reviewCount,
			averageRating: aggregated.averageRating,
			avgPrice: aggregated.avgPrice,
			topProteins: aggregated.topProteins,
			topSauces: aggregated.topSauces,
			mostCommonMeatType: aggregated.mostCommonMeatType,
			latestReviewImage: aggregated.latestReviewImageId
				? (imageUrls.get(aggregated.latestReviewImageId) ?? null)
				: null,
		}))
		.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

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
		.filter((id) => !isNaN(id));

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
