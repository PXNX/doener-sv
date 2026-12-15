import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { doenerRestaurants, doenerReviews, favorites } from '$lib/server/schema';
import { and, eq, desc } from 'drizzle-orm';
import { getImageUrls } from '$lib/server/backblaze';
import { detailAggregateColumns, toDetailAggregate } from '$lib/server/detail-stats';
import { achievementDefinitions } from '$lib/server/achievements';
import type { TranslationKey } from '$lib/i18n/messages';

export const load: PageServerLoad = async ({ params, locals, url, cookies }) => {
	const restaurantId = parseInt(params.id);

	if (isNaN(restaurantId)) {
		throw error(400, 'Invalid restaurant ID');
	}

	const restaurant = await db.query.doenerRestaurants.findFirst({
		where: eq(doenerRestaurants.id, restaurantId),
	});

	if (!restaurant) {
		throw error(404, 'Restaurant not found');
	}

	// Only the review fields the page needs: ownership, photos, the latest
	// price and the aggregate summary (computed by the database below).
	const [reviews, aggregateRows] = await Promise.all([
		db
			.select({
				userId: doenerReviews.userId,
				reviewImage: doenerReviews.reviewImage,
				price: doenerReviews.price,
				createdAt: doenerReviews.createdAt,
			})
			.from(doenerReviews)
			.where(eq(doenerReviews.restaurantId, restaurantId))
			.orderBy(desc(doenerReviews.createdAt)),
		db
			.select(detailAggregateColumns)
			.from(doenerReviews)
			.where(eq(doenerReviews.restaurantId, restaurantId)),
	]);

	const aggregateRow = aggregateRows[0];
	const aggregate = aggregateRow && aggregateRow.n > 0 ? toDetailAggregate(aggregateRow) : null;

	// The reviews are already loaded - no extra query needed to check ownership.
	const userHasReviewed = locals.user
		? reviews.some((review) => review.userId === locals.user!.id)
		: false;

	// Signed-in favorites live in the account, guest favorites stay local.
	const isFavorite = locals.user
		? Boolean(
				await db.query.favorites.findFirst({
					where: and(
						eq(favorites.userId, locals.user.id),
						eq(favorites.restaurantId, restaurantId),
					),
				}),
			)
		: false;

	// One storage lookup for the listing photo and every review photo.
	const imageUrls = await getImageUrls([
		restaurant.doenerImage,
		...reviews.map((review) => review.reviewImage),
	]);
	const imageUrl = restaurant.doenerImage ? (imageUrls.get(restaurant.doenerImage) ?? null) : null;
	const photoUrls = [
		imageUrl,
		...reviews.map((review) =>
			review.reviewImage ? (imageUrls.get(review.reviewImage) ?? null) : null,
		),
	].filter((url): url is string => url !== null);

	// One-shot celebration set by the review action, then cleared.
	const flash = cookies.get('achievement_flash');
	let unlockedAchievements: { id: string; emoji: string; titleKey: TranslationKey }[] = [];
	if (flash) {
		cookies.delete('achievement_flash', { path: '/' });
		const ids = flash.split(',');
		unlockedAchievements = achievementDefinitions
			.filter((definition) => ids.includes(definition.id))
			.map(({ id, emoji, titleKey }) => ({ id, emoji, titleKey }));
	}

	// Newest review that filled in a price - old prices should not look fresh.
	const latestPriceReview = reviews.find((review) => review.price !== null);

	return {
		restaurant: {
			id: restaurant.id,
			name: restaurant.name,
			city: restaurant.city,
			country: restaurant.country,
			latitude: restaurant.latitude,
			longitude: restaurant.longitude,
			reviewCount: restaurant.reviewCount,
			averageOverallRating: restaurant.averageOverallRating || 0,
			doenerImage: imageUrl,
		},
		aggregate,
		userHasReviewed,
		signedIn: Boolean(locals.user),
		isFavorite,
		photoUrls,
		unlockedAchievements,
		latestPriceAt: latestPriceReview?.createdAt.toISOString() ?? null,
		// Absolute URL for sharing and Open Graph tags.
		shareUrl: url.origin + url.pathname,
	};
};
