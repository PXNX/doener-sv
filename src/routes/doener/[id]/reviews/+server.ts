import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '#lib/server/db';
import { doenerReviews } from '#lib/server/schema';
import { asc, count, desc, eq, sql } from 'drizzle-orm';
import { getImageUrls } from '#lib/server/backblaze';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export const GET: RequestHandler = async ({ params, url, setHeaders }) => {
	const restaurantId = parseInt(params.id);
	if (isNaN(restaurantId)) throw error(400, 'Invalid ID');

	// Reviews change rarely; reuse the response briefly instead of refetching
	// every time the section is reopened.
	setHeaders({ 'cache-control': 'private, max-age=30, stale-while-revalidate=120' });

	// Sorting happens in SQL so it stays correct across pages.
	const sort = url.searchParams.get('sort');
	const limit = Math.min(
		Math.max(parseInt(url.searchParams.get('limit') ?? '') || DEFAULT_LIMIT, 1),
		MAX_LIMIT,
	);
	const offset = Math.max(parseInt(url.searchParams.get('offset') ?? '') || 0, 0);

	const overallScore = sql`(${doenerReviews.meatRating} + ${doenerReviews.breadRating} + ${doenerReviews.veggiesRating} + ${doenerReviews.sauceRating})`;
	const orderBy =
		sort === 'highest'
			? [desc(overallScore), desc(doenerReviews.createdAt)]
			: sort === 'lowest'
				? [asc(overallScore), desc(doenerReviews.createdAt)]
				: [desc(doenerReviews.createdAt)];

	const [rows, totals] = await Promise.all([
		db.query.doenerReviews.findMany({
			where: eq(doenerReviews.restaurantId, restaurantId),
			orderBy,
			limit,
			offset,
		}),
		db
			.select({ total: count() })
			.from(doenerReviews)
			.where(eq(doenerReviews.restaurantId, restaurantId)),
	]);

	// One storage lookup for all review images instead of one per review.
	const imageUrls = await getImageUrls(rows.map((r) => r.reviewImage));

	const reviews = rows.map((r) => ({
		id: r.id,
		reviewImageUrl: r.reviewImage ? (imageUrls.get(r.reviewImage) ?? null) : null,
		meatRating: r.meatRating,
		breadRating: r.breadRating,
		veggiesRating: r.veggiesRating,
		sauceRating: r.sauceRating,
		overallFlavorRating: r.overallFlavorRating,
		cleanlinessRating: r.cleanlinessRating,
		overallRating: (r.meatRating + r.breadRating + r.veggiesRating + r.sauceRating) / 4,
		meatChicken: r.meatChicken,
		meatBeef: r.meatBeef,
		meatLamb: r.meatLamb,
		meatStyle: r.meatStyle,
		breadShape: r.breadShape,
		breadSesameSeeds: r.breadSesameSeeds,
		hasHerbalSauce: r.hasHerbalSauce,
		hasYoghurtSauce: r.hasYoghurtSauce,
		hasGarlicSauce: r.hasGarlicSauce,
		hasCocktailSauce: r.hasCocktailSauce,
		hasSpicySauce: r.hasSpicySauce,
		doenerSize: r.doenerSize,
		price: r.price,
		upvotes: r.upvotes,
		description: r.description,
		createdAt: r.createdAt.toISOString(),
	}));

	return json({ reviews, total: totals[0]?.total ?? 0, limit, offset });
};

export const POST: RequestHandler = async ({ params, request, locals }) => {
	const restaurantId = parseInt(params.id);
	if (isNaN(restaurantId)) throw error(400, 'Invalid ID');

	if (!locals.user) throw error(401, 'Log in to upvote a review');

	const body = await request.json();
	const reviewId = parseInt(body.reviewId);
	if (isNaN(reviewId)) throw error(400, 'Invalid review ID');

	// Return the incremented value in the same statement instead of re-selecting.
	const [updated] = await db
		.update(doenerReviews)
		.set({ upvotes: sql`${doenerReviews.upvotes} + 1` })
		.where(eq(doenerReviews.id, reviewId))
		.returning({ upvotes: doenerReviews.upvotes });

	return json({ upvotes: updated?.upvotes ?? 0 });
};
