import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db';
import { loadAdminTelemetry } from '#lib/server/admin-telemetry';

export const load: PageServerLoad = async ({ locals }) => {
	// The admin layout guards the route too, but route loads run in parallel,
	// so this load would still run its queries for unauthorized requests.
	if (!locals.user?.isAdmin) {
		throw redirect(302, '/');
	}

	return { telemetry: await loadAdminTelemetry(db) };
};
