// src/routes/(authorized)/achievements/+page.server.ts
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { loadUserStats } from '#lib/server/user-stats';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, `/auth/login?next=${encodeURIComponent(url.pathname)}`);
	}

	const { achievements, summary } = await loadUserStats(locals.user.id);

	return {
		achievements,
		summary,
	};
};
