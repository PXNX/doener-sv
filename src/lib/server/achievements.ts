/**
 * Pure achievement logic. Kept free of database imports so it can be unit
 * tested directly and reused by every server load.
 */
import type { TranslationKey } from '$lib/i18n/messages';

export interface ReviewStatInput {
	meatRating: number;
	breadRating: number;
	veggiesRating: number;
	sauceRating: number;
	reviewImage: string | null;
	hasSpicySauce: boolean;
	price: number | null;
	upvotes: number;
	city: string;
	country: string;
}

export interface UserAchievementStats {
	reviews: number;
	restaurantsAdded: number;
	citiesReviewed: number;
	countriesReviewed: number;
	photoReviews: number;
	perfectReviews: number;
	upvotesReceived: number;
	spicyReviews: number;
	bargainReviews: number;
	/** Mean of the four category ratings across the user's reviews, rounded to one decimal. */
	averageRatingGiven: number | null;
}

export type AchievementCategory = 'reviews' | 'exploration' | 'contribution' | 'community';

export interface AchievementDefinition {
	id: string;
	emoji: string;
	category: AchievementCategory;
	titleKey: TranslationKey;
	descriptionKey: TranslationKey;
	target: number;
	progress: (stats: UserAchievementStats) => number;
}

export interface Achievement {
	id: string;
	emoji: string;
	category: AchievementCategory;
	titleKey: TranslationKey;
	descriptionKey: TranslationKey;
	target: number;
	progress: number;
	unlocked: boolean;
}

export interface AchievementSummary {
	unlocked: number;
	total: number;
	percent: number;
}

/** Collapse a user's reviews (plus the spots they added) into achievement stats. */
export function collectStats(
	reviews: readonly ReviewStatInput[],
	restaurantsAdded = 0,
): UserAchievementStats {
	const overallRatings = reviews.map(
		(review) =>
			(review.meatRating + review.breadRating + review.veggiesRating + review.sauceRating) / 4,
	);
	const averageRating =
		overallRatings.length === 0
			? null
			: Math.round(
					(overallRatings.reduce((sum, rating) => sum + rating, 0) / overallRatings.length) * 10,
				) / 10;

	return {
		reviews: reviews.length,
		restaurantsAdded,
		citiesReviewed: new Set(reviews.map((review) => review.city.trim().toLowerCase())).size,
		countriesReviewed: new Set(reviews.map((review) => review.country.trim().toUpperCase())).size,
		photoReviews: reviews.filter((review) => review.reviewImage !== null).length,
		perfectReviews: reviews.filter(
			(review) =>
				review.meatRating === 5 &&
				review.breadRating === 5 &&
				review.veggiesRating === 5 &&
				review.sauceRating === 5,
		).length,
		upvotesReceived: reviews.reduce((sum, review) => sum + review.upvotes, 0),
		spicyReviews: reviews.filter((review) => review.hasSpicySauce).length,
		bargainReviews: reviews.filter((review) => review.price !== null && review.price <= 5).length,
		averageRatingGiven: averageRating,
	};
}

export const achievementDefinitions: AchievementDefinition[] = [
	{
		id: 'first-bite',
		emoji: '🥙',
		category: 'reviews',
		titleKey: 'achievement.firstBite.title',
		descriptionKey: 'achievement.firstBite.description',
		target: 1,
		progress: (stats) => stats.reviews,
	},
	{
		id: 'regular',
		emoji: '🍽️',
		category: 'reviews',
		titleKey: 'achievement.regular.title',
		descriptionKey: 'achievement.regular.description',
		target: 5,
		progress: (stats) => stats.reviews,
	},
	{
		id: 'connoisseur',
		emoji: '🧐',
		category: 'reviews',
		titleKey: 'achievement.connoisseur.title',
		descriptionKey: 'achievement.connoisseur.description',
		target: 15,
		progress: (stats) => stats.reviews,
	},
	{
		id: 'legend',
		emoji: '👑',
		category: 'reviews',
		titleKey: 'achievement.legend.title',
		descriptionKey: 'achievement.legend.description',
		target: 40,
		progress: (stats) => stats.reviews,
	},
	{
		id: 'city-hopper',
		emoji: '🗺️',
		category: 'exploration',
		titleKey: 'achievement.cityHopper.title',
		descriptionKey: 'achievement.cityHopper.description',
		target: 3,
		progress: (stats) => stats.citiesReviewed,
	},
	{
		id: 'border-crosser',
		emoji: '🌍',
		category: 'exploration',
		titleKey: 'achievement.borderCrosser.title',
		descriptionKey: 'achievement.borderCrosser.description',
		target: 3,
		progress: (stats) => stats.countriesReviewed,
	},
	{
		id: 'scout',
		emoji: '📍',
		category: 'contribution',
		titleKey: 'achievement.scout.title',
		descriptionKey: 'achievement.scout.description',
		target: 1,
		progress: (stats) => stats.restaurantsAdded,
	},
	{
		id: 'cartographer',
		emoji: '🧭',
		category: 'contribution',
		titleKey: 'achievement.cartographer.title',
		descriptionKey: 'achievement.cartographer.description',
		target: 5,
		progress: (stats) => stats.restaurantsAdded,
	},
	{
		id: 'photographer',
		emoji: '📸',
		category: 'contribution',
		titleKey: 'achievement.photographer.title',
		descriptionKey: 'achievement.photographer.description',
		target: 3,
		progress: (stats) => stats.photoReviews,
	},
	{
		id: 'crowd-pleaser',
		emoji: '❤️',
		category: 'community',
		titleKey: 'achievement.crowdPleaser.title',
		descriptionKey: 'achievement.crowdPleaser.description',
		target: 10,
		progress: (stats) => stats.upvotesReceived,
	},
	{
		id: 'perfectionist',
		emoji: '💯',
		category: 'community',
		titleKey: 'achievement.perfectionist.title',
		descriptionKey: 'achievement.perfectionist.description',
		target: 1,
		progress: (stats) => stats.perfectReviews,
	},
	{
		id: 'heat-seeker',
		emoji: '🌶️',
		category: 'community',
		titleKey: 'achievement.heatSeeker.title',
		descriptionKey: 'achievement.heatSeeker.description',
		target: 3,
		progress: (stats) => stats.spicyReviews,
	},
	{
		id: 'bargain-hunter',
		emoji: '💰',
		category: 'community',
		titleKey: 'achievement.bargainHunter.title',
		descriptionKey: 'achievement.bargainHunter.description',
		target: 3,
		progress: (stats) => stats.bargainReviews,
	},
];

/** Resolve every definition against the user's stats, clamped to its target. */
export function computeAchievements(stats: UserAchievementStats): Achievement[] {
	return achievementDefinitions.map((definition) => {
		const { progress: progressOf, ...achievement } = definition;
		const progress = Math.min(Math.max(progressOf(stats), 0), definition.target);
		return { ...achievement, progress, unlocked: progress >= definition.target };
	});
}

/** Ids unlocked now that were locked before - drives the celebration toast. */
export function newlyUnlockedAchievements(
	before: readonly Achievement[],
	after: readonly Achievement[],
): Achievement[] {
	const unlockedBefore = new Set(
		before.filter((achievement) => achievement.unlocked).map((achievement) => achievement.id),
	);
	return after.filter((achievement) => achievement.unlocked && !unlockedBefore.has(achievement.id));
}

export function summarizeAchievements(achievements: readonly Achievement[]): AchievementSummary {
	const unlocked = achievements.filter((achievement) => achievement.unlocked).length;
	return {
		unlocked,
		total: achievements.length,
		percent: achievements.length === 0 ? 0 : Math.round((unlocked / achievements.length) * 100),
	};
}
