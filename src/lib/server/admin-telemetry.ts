/**
 * Admin overview telemetry. Every number is computed by the database in a
 * handful of parallel aggregate queries - no rows are loaded into the app.
 *
 * The loader takes the database as an argument (the page passes the real one,
 * tests pass the in-memory mock) so it can be tested without `$app/env`.
 */
import { desc, eq, gte, sql } from 'drizzle-orm';
import type { Database } from './db';
import { doenerRestaurants, doenerReviews, favorites, files, users } from './schema';

const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVITY_DAYS = 14;

export interface Growth {
	total: number;
	last7: number;
	last30: number;
}

export interface ActivityDay {
	/** UTC day, YYYY-MM-DD. */
	date: string;
	reviews: number;
	spots: number;
}

export interface RatingBucket {
	bucket: number;
	count: number;
}

export interface AdminTelemetry {
	users: Growth;
	spots: Growth & { withoutReviews: number };
	reviews: Growth & {
		withPhoto: number;
		photoShare: number;
		averageRating: number | null;
		averageMeat: number | null;
		averageBread: number | null;
		averageVeggies: number | null;
		averageSauce: number | null;
		averagePrice: number | null;
	};
	favorites: number;
	photos: number;
	/** Last ACTIVITY_DAYS days, oldest first, zero-filled. */
	activity: ActivityDay[];
	/** 1..5 rounded overall rating buckets. */
	distribution: RatingBucket[];
	cities: { city: string; country: string; spots: number; reviews: number }[];
	contributors: { id: string; name: string; reviews: number }[];
	recentUsers: { id: string; name: string; createdAt: string }[];
}

const average = (value: number | null): number | null =>
	value !== null && value > 0 ? Math.round(value * 100) / 100 : null;

export async function loadAdminTelemetry(db: Database): Promise<AdminTelemetry> {
	const now = Date.now();
	const since7 = new Date(now - 7 * DAY_MS);
	const since30 = new Date(now - 30 * DAY_MS);
	const sinceActivity = new Date(now - ACTIVITY_DAYS * DAY_MS);
	const { meatRating, breadRating, veggiesRating, sauceRating } = doenerReviews;

	const [
		userRows,
		spotRows,
		reviewRows,
		favoriteRows,
		fileRows,
		reviewDays,
		spotDays,
		distributionRows,
		cityRows,
		contributorRows,
		recentUserRows,
	] = await Promise.all([
		db
			.select({
				total: sql<number>`count(*)::int`,
				last7: sql<number>`count(*) filter (where ${users.createdAt} >= ${since7})::int`,
				last30: sql<number>`count(*) filter (where ${users.createdAt} >= ${since30})::int`,
			})
			.from(users),
		db
			.select({
				total: sql<number>`count(*)::int`,
				last7: sql<number>`count(*) filter (where ${doenerRestaurants.createdAt} >= ${since7})::int`,
				last30: sql<number>`count(*) filter (where ${doenerRestaurants.createdAt} >= ${since30})::int`,
				withoutReviews: sql<number>`count(*) filter (where ${doenerRestaurants.reviewCount} = 0)::int`,
			})
			.from(doenerRestaurants),
		db
			.select({
				total: sql<number>`count(*)::int`,
				last7: sql<number>`count(*) filter (where ${doenerReviews.createdAt} >= ${since7})::int`,
				last30: sql<number>`count(*) filter (where ${doenerReviews.createdAt} >= ${since30})::int`,
				withPhoto: sql<number>`count(*) filter (where ${doenerReviews.reviewImage} is not null)::int`,
				averageRating: sql<
					number | null
				>`avg((${meatRating} + ${breadRating} + ${veggiesRating} + ${sauceRating}) / 4.0)::float8`,
				averageMeat: sql<number | null>`avg(${meatRating})::float8`,
				averageBread: sql<number | null>`avg(${breadRating})::float8`,
				averageVeggies: sql<number | null>`avg(${veggiesRating})::float8`,
				averageSauce: sql<number | null>`avg(${sauceRating})::float8`,
				averagePrice: sql<number | null>`avg(${doenerReviews.price})::float8`,
			})
			.from(doenerReviews),
		db.select({ total: sql<number>`count(*)::int` }).from(favorites),
		db.select({ total: sql<number>`count(*)::int` }).from(files),
		db
			.select({
				day: sql<string>`to_char(${doenerReviews.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`,
				n: sql<number>`count(*)::int`,
			})
			.from(doenerReviews)
			.where(gte(doenerReviews.createdAt, sinceActivity))
			.groupBy(sql`1`),
		db
			.select({
				day: sql<string>`to_char(${doenerRestaurants.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`,
				n: sql<number>`count(*)::int`,
			})
			.from(doenerRestaurants)
			.where(gte(doenerRestaurants.createdAt, sinceActivity))
			.groupBy(sql`1`),
		db
			.select({
				bucket: sql<number>`round((${meatRating} + ${breadRating} + ${veggiesRating} + ${sauceRating}) / 4.0)::int`,
				count: sql<number>`count(*)::int`,
			})
			.from(doenerReviews)
			.groupBy(sql`1`)
			.orderBy(sql`1`),
		db
			.select({
				city: doenerRestaurants.city,
				country: doenerRestaurants.country,
				spots: sql<number>`count(*)::int`,
				reviews: sql<number>`coalesce(sum(${doenerRestaurants.reviewCount}), 0)::int`,
			})
			.from(doenerRestaurants)
			.groupBy(doenerRestaurants.city, doenerRestaurants.country)
			.orderBy(desc(sql`count(*)`))
			.limit(8),
		db
			.select({
				id: users.id,
				name: users.name,
				reviews: sql<number>`count(${doenerReviews.id})::int`,
			})
			.from(users)
			// Inner join: users who never wrote a review are not contributors.
			.innerJoin(doenerReviews, eq(doenerReviews.userId, users.id))
			.groupBy(users.id, users.name)
			.orderBy(desc(sql`count(${doenerReviews.id})`))
			.limit(8),
		db
			.select({ id: users.id, name: users.name, createdAt: users.createdAt })
			.from(users)
			.orderBy(desc(users.createdAt))
			.limit(5),
	]);

	const userTotals = userRows[0];
	const spotTotals = spotRows[0];
	const reviewTotals = reviewRows[0];

	// Zero-fill the activity chart: aggregate rows only exist for days with data.
	const reviewByDay = new Map(reviewDays.map((row) => [row.day, row.n]));
	const spotsByDay = new Map(spotDays.map((row) => [row.day, row.n]));
	const activity: ActivityDay[] = [];
	for (let offset = ACTIVITY_DAYS - 1; offset >= 0; offset--) {
		const date = new Date(now - offset * DAY_MS).toISOString().slice(0, 10);
		activity.push({
			date,
			reviews: reviewByDay.get(date) ?? 0,
			spots: spotsByDay.get(date) ?? 0,
		});
	}

	return {
		users: { total: userTotals.total, last7: userTotals.last7, last30: userTotals.last30 },
		spots: {
			total: spotTotals.total,
			last7: spotTotals.last7,
			last30: spotTotals.last30,
			withoutReviews: spotTotals.withoutReviews,
		},
		reviews: {
			total: reviewTotals.total,
			last7: reviewTotals.last7,
			last30: reviewTotals.last30,
			withPhoto: reviewTotals.withPhoto,
			photoShare:
				reviewTotals.total === 0
					? 0
					: Math.round((reviewTotals.withPhoto / reviewTotals.total) * 100),
			averageRating: average(reviewTotals.averageRating),
			averageMeat: average(reviewTotals.averageMeat),
			averageBread: average(reviewTotals.averageBread),
			averageVeggies: average(reviewTotals.averageVeggies),
			averageSauce: average(reviewTotals.averageSauce),
			averagePrice: average(reviewTotals.averagePrice),
		},
		favorites: favoriteRows[0].total,
		photos: fileRows[0].total,
		activity,
		distribution: distributionRows,
		cities: cityRows,
		contributors: contributorRows,
		recentUsers: recentUserRows.map((user) => ({
			id: user.id,
			name: user.name,
			createdAt: user.createdAt.toISOString(),
		})),
	};
}
