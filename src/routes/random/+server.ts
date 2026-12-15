import { redirect } from '@sveltejs/kit';
import { count } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { doenerRestaurants } from '$lib/server/schema';

/** Send the visitor to a random spot - the "surprise me" button. */
export const GET: RequestHandler = async () => {
	// ORDER BY random() would sort the whole table; count + offset reads two
	// cheap indexed values instead and is just as uniformly random.
	const [row] = await db.select({ total: count() }).from(doenerRestaurants);
	const total = row?.total ?? 0;

	if (total === 0) {
		redirect(303, '/');
	}

	const [spot] = await db
		.select({ id: doenerRestaurants.id })
		.from(doenerRestaurants)
		.orderBy(doenerRestaurants.id)
		.limit(1)
		.offset(Math.floor(Math.random() * total)); // total > 0 checked above

	redirect(303, spot ? `/doener/${spot.id}` : '/');
};
