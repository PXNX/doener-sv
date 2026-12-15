import { count, eq } from 'drizzle-orm';
import { db } from './db';
import { doenerRestaurants, doenerReviews } from './schema';
import {
	collectStats,
	computeAchievements,
	summarizeAchievements,
	type Achievement,
	type AchievementSummary,
	type UserAchievementStats,
} from './achievements';

export interface UserStatsBundle {
	stats: UserAchievementStats;
	achievements: Achievement[];
	summary: AchievementSummary;
}

/**
 * Load a user's activity stats and the achievements they resolve to.
 * Shared by the profile and achievements pages so both always agree.
 */
export async function loadUserStats(userId: string): Promise<UserStatsBundle> {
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
			.where(eq(doenerReviews.userId, userId)),
		db
			.select({ value: count() })
			.from(doenerRestaurants)
			.where(eq(doenerRestaurants.addedBy, userId)),
	]);

	const stats = collectStats(reviews, addedRestaurants[0]?.value ?? 0);
	const achievements = computeAchievements(stats);

	return { stats, achievements, summary: summarizeAchievements(achievements) };
}
