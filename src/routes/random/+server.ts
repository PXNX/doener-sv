import { redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { doenerRestaurants } from '$lib/server/schema';

/** Send the visitor to a random spot - the "surprise me" button. */
export const GET: RequestHandler = async () => {
	const [spot] = await db
		.select({ id: doenerRestaurants.id })
		.from(doenerRestaurants)
		.orderBy(sql`random()`)
		.limit(1);

	redirect(303, spot ? `/doener/${spot.id}` : '/');
};
