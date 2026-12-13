// src/routes/admin/doener/+page.server.ts
import { redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { db } from '$lib/server/db';
import { doenerRestaurants, users, files } from '$lib/server/schema';
import { eq, desc } from 'drizzle-orm';
import { getImageUrls } from '$lib/server/backblaze';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user?.isAdmin) {
		throw redirect(302, '/');
	}

	// Fetch all döner listings with user info
	const allRestaurants = await db
		.select({
			restaurant: doenerRestaurants,
			user: users,
		})
		.from(doenerRestaurants)
		.innerJoin(users, eq(doenerRestaurants.addedBy, users.id))
		.orderBy(desc(doenerRestaurants.createdAt))
		.limit(100);

	// Resolve every listing image in one storage lookup.
	const imageUrls = await getImageUrls(
		allRestaurants.map(({ restaurant }) => restaurant.doenerImage),
	);

	const restaurants = allRestaurants.map(({ restaurant, user }) => {
		const imageUrl = restaurant.doenerImage
			? (imageUrls.get(restaurant.doenerImage) ?? null)
			: null;

		return {
			id: restaurant.id,
			name: restaurant.name,
			city: restaurant.city,
			country: restaurant.country,
			latitude: restaurant.latitude,
			longitude: restaurant.longitude,
			breadShape: restaurant.breadShape,
			breadHasSesame: restaurant.breadHasSesame,
			breadFluffyInside: restaurant.breadFluffyInside,
			breadCrispyOutside: restaurant.breadCrispyOutside,
			meatType: restaurant.meatType,
			meatProtein: restaurant.meatProtein,
			meatSeasoning: restaurant.meatSeasoning,
			onionLevel: restaurant.onionLevel,
			krautLevel: restaurant.krautLevel,
			hasYoghurtSauce: restaurant.hasYoghurtSauce,
			hasGarlicSauce: restaurant.hasGarlicSauce,
			reviewCount: restaurant.reviewCount,
			averageRating: restaurant.averageOverallRating,
			createdAt: restaurant.createdAt.toISOString(),
			updatedAt: restaurant.updatedAt.toISOString(),
			imageUrl,
			addedBy: {
				id: user.id,
				name: user.name,
				email: user.email,
			},
		};
	});

	return {
		restaurants,
	};
};

export const actions: Actions = {
	delete: async ({ request, locals }) => {
		if (!locals.user?.isAdmin) {
			return fail(403, { error: 'Admin access required' });
		}

		const formData = await request.formData();
		const restaurantId = Number(formData.get('restaurantId'));

		if (!Number.isInteger(restaurantId)) {
			return fail(400, { error: 'Valid restaurant ID required' });
		}

		// Get restaurant to delete associated image
		const restaurant = await db.query.doenerRestaurants.findFirst({
			where: eq(doenerRestaurants.id, restaurantId),
		});

		if (!restaurant) {
			return fail(404, { error: 'Restaurant not found' });
		}

		// Delete associated image if exists
		if (restaurant.doenerImage) {
			await db.delete(files).where(eq(files.id, restaurant.doenerImage));
		}

		// Delete the restaurant (reviews will be cascade deleted)
		await db.delete(doenerRestaurants).where(eq(doenerRestaurants.id, restaurantId));

		return { success: true };
	},
};
