// src/routes/(authorized)/achievements/+page.server.ts
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { doenerReviews, doenerRestaurants } from '$lib/server/schema';
import { count, eq } from 'drizzle-orm';
import { collectStats, computeAchievements, summarizeAchievements } from '$lib/server/achievements';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, `/auth/login?next=${encodeURIComponent(url.pathname)}`);
	}

	const [reviews, addedRestaurants] = await Promise.all([
		db
			.select({
				meatRating: doenerReviews.meatRating,
				breadRating: doenerReviews.breadRating,
				veggiesRating: doenerReviews.veggiesRating,
				sauceRating: doenerReviews.sauceRating,
				reviewImage: doenerReviews.reviewImage,
				hasSpicySauce: doenerReviews.hasSpicySauce,
				price: doenerReviews.price,
				upvotes: doenerReviews.upvotes,
				city: doenerRestaurants.city,
				country: doenerRestaurants.country,
			})
			.from(doenerReviews)
			.innerJoin(doenerRestaurants, eq(doenerReviews.restaurantId, doenerRestaurants.id))
			.where(eq(doenerReviews.userId, locals.user.id)),
		db
			.select({ value: count() })
			.from(doenerRestaurants)
			.where(eq(doenerRestaurants.addedBy, locals.user.id)),
	]);

	const stats = collectStats(reviews, addedRestaurants[0]?.value ?? 0);
	const achievements = computeAchievements(stats);

	return {
		achievements,
		summary: summarizeAchievements(achievements),
	};
};
