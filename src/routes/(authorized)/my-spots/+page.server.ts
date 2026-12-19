// src/routes/(authorized)/my-spots/+page.server.ts
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db';
import { doenerRestaurants } from '#lib/server/schema';
import { desc, eq } from 'drizzle-orm';
import { getImageUrls } from '#lib/server/backblaze';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, `/auth/login?next=${encodeURIComponent(url.pathname)}`);
	}

	const spots = await db
		.select({
			id: doenerRestaurants.id,
			name: doenerRestaurants.name,
			city: doenerRestaurants.city,
			country: doenerRestaurants.country,
			reviewCount: doenerRestaurants.reviewCount,
			averageRating: doenerRestaurants.averageOverallRating,
			createdAt: doenerRestaurants.createdAt,
			doenerImage: doenerRestaurants.doenerImage,
		})
		.from(doenerRestaurants)
		.where(eq(doenerRestaurants.addedBy, locals.user.id))
		.orderBy(desc(doenerRestaurants.createdAt));

	const imageUrls = await getImageUrls(spots.map((spot) => spot.doenerImage));

	return {
		spots: spots.map((spot) => ({
			id: spot.id,
			name: spot.name,
			city: spot.city,
			country: spot.country,
			reviewCount: spot.reviewCount,
			averageRating: spot.averageRating,
			createdAt: spot.createdAt.toISOString(),
			imageUrl: spot.doenerImage ? (imageUrls.get(spot.doenerImage) ?? null) : null,
		})),
	};
};
