import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/**
 * Persist the language choice and send the user back where they came from.
 * Only same-origin paths are accepted as the return target.
 */
export const GET: RequestHandler = async ({ url, cookies }) => {
	const lang = url.searchParams.get('lang');
	const next = url.searchParams.get('next') ?? '/';
	const target = next.startsWith('/') && !next.startsWith('//') ? next : '/';

	if (lang === 'en' || lang === 'de') {
		cookies.set('lang', lang, {
			path: '/',
			maxAge: 60 * 60 * 24 * 365,
			sameSite: 'lax',
		});
	}

	redirect(303, target);
};
