// src/routes/(authorized)/profile/+page.server.ts
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { users } from '$lib/server/schema';
import { eq } from 'drizzle-orm';
import { loadUserStats } from '$lib/server/user-stats';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, `/auth/login?next=${encodeURIComponent(url.pathname)}`);
	}

	const [{ stats, summary }, account] = await Promise.all([
		loadUserStats(locals.user.id),
		db.select({ createdAt: users.createdAt }).from(users).where(eq(users.id, locals.user.id)),
	]);

	return {
		user: locals.user,
		memberSince: account[0]?.createdAt.toISOString() ?? null,
		stats,
		achievementSummary: summary,
	};
};
