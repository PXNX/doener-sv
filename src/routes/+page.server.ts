// src/routes/+page.server.ts
import { error } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import { doenerRestaurants, doenerReviews } from '$lib/server/schema';
import { and, or, sql, gte, inArray, desc, between } from 'drizzle-orm';
import type { DoenerRestaurantResult } from '$lib/types';
import { getImageUrls } from '$lib/server/backblaze';
import { aggregateReviews, type AggregateData } from '$lib/server/review-stats';
import {
	boundingBox,
	calculateDistance,
	hasReviewFilters,
	longitudeScale,
	matchesReviewFilters,
	parseSortBy,
	type ReviewFilters,
	type SortBy,
} from '$lib/server/search';

const ratingSortColumns = {
	overall: doenerRestaurants.averageOverallRating,
	meat: doenerRestaurants.averageMeatRating,
	bread: doenerRestaurants.averageBreadRating,
	veggies: doenerRestaurants.averageVeggiesRating,
	sauce: doenerRestaurants.averageSauceRating,
} as const;

/**
 * Search restaurants with filters
 */
async function searchRestaurants(
	location?: string,
	userLat?: number,
	userLon?: number,
	maxDistanceKm: number = 50,
	filters?: ReviewFilters,
	sortBy: SortBy = 'overall',
) {
	try {
		const conditions = [];

		// Location search by name (city/restaurant name)
		if (location && location.length >= 2) {
			const searchLower = location.toLowerCase();
			conditions.push(
				or(
					sql`LOWER(${doenerRestaurants.name}) LIKE ${`%${searchLower}%`}`,
					sql`LOWER(${doenerRestaurants.city}) LIKE ${`%${searchLower}%`}`,
				),
			);
		}

		// Rating filter
		if (filters?.minRating && filters.minRating > 0) {
			conditions.push(gte(doenerRestaurants.averageOverallRating, filters.minRating));
		}

		const hasCoordinates = userLat !== undefined && userLon !== undefined;
		const lonScale = longitudeScale(userLat ?? 0);

		// Bounding box around the user, applied in SQL so the row cap below can
		// never drop a nearby restaurant in favour of a far one.
		if (hasCoordinates) {
			const { latDelta, lonDelta } = boundingBox(userLat!, maxDistanceKm);
			conditions.push(
				between(doenerRestaurants.latitude, userLat! - latDelta, userLat! + latDelta),
				between(doenerRestaurants.longitude, userLon! - lonDelta, userLon! + lonDelta),
			);
		}

		// Base query - get all restaurants matching location/rating
		const query = db
			.select({
				id: doenerRestaurants.id,
				name: doenerRestaurants.name,
				doenerImage: doenerRestaurants.doenerImage,
				city: doenerRestaurants.city,
				country: doenerRestaurants.country,
				latitude: doenerRestaurants.latitude,
				longitude: doenerRestaurants.longitude,
				reviewCount: doenerRestaurants.reviewCount,
				createdAt: doenerRestaurants.createdAt,
			})
			.from(doenerRestaurants)
			.where(conditions.length > 0 ? and(...conditions) : undefined);

		// Distance sorting uses a cheap squared equirectangular distance in SQL;
		// the exact haversine filter runs after fetching. Rating sorts keep
		// unrated listings at the end.
		const ratingSort = sortBy === 'distance' ? 'overall' : sortBy;
		const sortedQuery =
			sortBy === 'distance'
				? hasCoordinates
					? query.orderBy(
							sql`((${doenerRestaurants.latitude} - ${userLat}) * (${doenerRestaurants.latitude} - ${userLat}) + ((${doenerRestaurants.longitude} - ${userLon}) * ${lonScale}) * ((${doenerRestaurants.longitude} - ${userLon}) * ${lonScale})) ASC`,
						)
					: query.orderBy(sql`${ratingSortColumns.overall} DESC NULLS LAST`)
				: query.orderBy(sql`${ratingSortColumns[ratingSort]} DESC NULLS LAST`);
		let restaurants = await sortedQuery.limit(hasCoordinates ? 200 : 50);

		// Filter by GPS distance if coordinates provided
		if (userLat !== undefined && userLon !== undefined) {
			restaurants = restaurants
				.map((r) => ({
					...r,
					distance: calculateDistance(userLat, userLon, r.latitude, r.longitude),
				}))
				.filter((r) => r.distance <= maxDistanceKm)
				.sort((a, b) => {
					if (sortBy === 'distance') {
						return a.distance - b.distance;
					}
					return 0; // Keep existing order for other sorts
				})
				.slice(0, 50); // Limit to 50 results
		} else {
			restaurants = restaurants.slice(0, 50);
		}

		// Load every review for the candidate restaurants in one query, then
		// aggregate in memory instead of one query per restaurant.
		const restaurantIds = restaurants.map((restaurant) => restaurant.id);
		const allReviews =
			restaurantIds.length > 0
				? await db.query.doenerReviews.findMany({
						where: inArray(doenerReviews.restaurantId, restaurantIds),
						orderBy: desc(doenerReviews.createdAt),
					})
				: [];

		const reviewsByRestaurant = new Map<number, typeof allReviews>();
		for (const review of allReviews) {
			const list = reviewsByRestaurant.get(review.restaurantId) ?? [];
			list.push(review);
			reviewsByRestaurant.set(review.restaurantId, list);
		}

		const reviewFilterActive = hasReviewFilters(filters);
		const matched: { restaurant: (typeof restaurants)[number]; aggregated: AggregateData }[] = [];

		for (const restaurant of restaurants) {
			const aggregated = aggregateReviews(reviewsByRestaurant.get(restaurant.id) ?? []);

			if (reviewFilterActive && !matchesReviewFilters(aggregated, filters)) continue;
			matched.push({ restaurant, aggregated });
		}

		// Sign only the images a card actually renders: the listing photo and the
		// latest review photo - not every review image ever uploaded.
		const imageUrls = await getImageUrls(
			matched.flatMap(({ restaurant, aggregated }) => [
				restaurant.doenerImage,
				aggregated.latestReviewImageId,
			]),
		);

		return matched.map(({ restaurant, aggregated }): DoenerRestaurantResult => ({
			id: restaurant.id,
			name: restaurant.name,
			doenerImage: restaurant.doenerImage ? (imageUrls.get(restaurant.doenerImage) ?? null) : null,
			city: restaurant.city,
			country: restaurant.country,
			latitude: restaurant.latitude,
			longitude: restaurant.longitude,
			reviewCount: restaurant.reviewCount,
			distance: 'distance' in restaurant ? Number(restaurant.distance) : undefined,
			averageRating: aggregated.averageRating,
			avgPrice: aggregated.avgPrice,
			topProteins: aggregated.topProteins,
			topSauces: aggregated.topSauces,
			mostCommonMeatType: aggregated.mostCommonMeatType,
			latestReviewImage: aggregated.latestReviewImageId
				? (imageUrls.get(aggregated.latestReviewImageId) ?? null)
				: null,
		}));
	} catch (cause) {
		// Don't disguise an outage as "no results" - let the error page show it.
		console.error('Search error:', cause);
		throw error(500, 'Search failed. Please try again.');
	}
}

export const load: PageServerLoad = async ({ url }) => {
	const location = url.searchParams.get('location');
	const latitude = url.searchParams.get('latitude');
	const longitude = url.searchParams.get('longitude');
	const sortBy = parseSortBy(url.searchParams.get('sortBy'));
	const minRating = parseInt(url.searchParams.get('minRating') || '0');

	// Parse GPS coordinates
	const userLat = latitude ? parseFloat(latitude) : undefined;
	const userLon = longitude ? parseFloat(longitude) : undefined;

	// Bread filters
	const breadSesame = url.searchParams.get('breadSesame') === 'true';
	const breadFluffy = url.searchParams.get('breadFluffy') === 'true';
	const breadCrispy = url.searchParams.get('breadCrispy') === 'true';

	// Meat filters
	const meatMinced = url.searchParams.get('meatMinced') === 'true';
	const meatLayered = url.searchParams.get('meatLayered') === 'true';
	const meatChicken = url.searchParams.get('meatChicken') === 'true';
	const meatBeef = url.searchParams.get('meatBeef') === 'true';
	const meatLamb = url.searchParams.get('meatLamb') === 'true';

	// Sauce filters
	const yoghurtSauce = url.searchParams.get('yoghurtSauce') === 'true';
	const garlicSauce = url.searchParams.get('garlicSauce') === 'true';
	const herbalSauce = url.searchParams.get('herbalSauce') === 'true';
	const cocktailSauce = url.searchParams.get('cocktailSauce') === 'true';
	const spicySauce = url.searchParams.get('spicySauce') === 'true';

	// Require either location text or GPS coordinates
	if ((!location || location.length < 2) && (userLat === undefined || userLon === undefined)) {
		return {
			restaurants: [],
		};
	}

	const restaurants = await searchRestaurants(
		location ?? undefined,
		userLat,
		userLon,
		50, // 50km max distance
		{
			minRating: minRating > 0 ? minRating : undefined,
			breadSesame,
			breadFluffy,
			breadCrispy,
			meatMinced,
			meatLayered,
			meatChicken,
			meatBeef,
			meatLamb,
			yoghurtSauce,
			garlicSauce,
			herbalSauce,
			cocktailSauce,
			spicySauce,
		},
		sortBy,
	);

	return {
		restaurants,
	};
};

export const actions: Actions = {
	search: async ({ request }) => {
		const formData = await request.formData();
		const location = formData.get('location')?.toString() || '';
		const latitude = formData.get('latitude')?.toString();
		const longitude = formData.get('longitude')?.toString();
		const sortBy = parseSortBy(formData.get('sortBy')?.toString());
		const minRating = parseInt(formData.get('minRating')?.toString() || '0');

		// Parse GPS coordinates
		const userLat = latitude ? parseFloat(latitude) : undefined;
		const userLon = longitude ? parseFloat(longitude) : undefined;

		// Bread filters
		const breadSesame = formData.get('breadSesame') === 'on';
		const breadFluffy = formData.get('breadFluffy') === 'on';
		const breadCrispy = formData.get('breadCrispy') === 'on';

		// Meat filters
		const meatMinced = formData.get('meatMinced') === 'on';
		const meatLayered = formData.get('meatLayered') === 'on';
		const meatChicken = formData.get('meatChicken') === 'on';
		const meatBeef = formData.get('meatBeef') === 'on';
		const meatLamb = formData.get('meatLamb') === 'on';

		// Sauce filters
		const yoghurtSauce = formData.get('yoghurtSauce') === 'on';
		const garlicSauce = formData.get('garlicSauce') === 'on';
		const herbalSauce = formData.get('herbalSauce') === 'on';
		const cocktailSauce = formData.get('cocktailSauce') === 'on';
		const spicySauce = formData.get('spicySauce') === 'on';

		// Require either location text or GPS coordinates
		if ((!location || location.length < 2) && (userLat === undefined || userLon === undefined)) {
			return {
				restaurants: [],
				error: 'Please enter a location or use your current location',
			};
		}

		const restaurants = await searchRestaurants(
			location,
			userLat,
			userLon,
			50, // 50km max distance
			{
				minRating: minRating > 0 ? minRating : undefined,
				breadSesame,
				breadFluffy,
				breadCrispy,
				meatMinced,
				meatLayered,
				meatChicken,
				meatBeef,
				meatLamb,
				yoghurtSauce,
				garlicSauce,
				herbalSauce,
				cocktailSauce,
				spicySauce,
			},
			sortBy,
		);

		return {
			restaurants,
			success: true,
		};
	},
};
