import { dev } from '$app/env';
import { MN_DEV_AUTH } from '$app/env/private';
import { validateSessionToken } from '#lib/server/auth';
import { resolveLocale } from '#lib/i18n/messages';
import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
	// An explicit choice from the language switch beats the browser header.
	const langCookie = event.cookies.get('lang');
	event.locals.locale =
		langCookie === 'de' || langCookie === 'en'
			? langCookie
			: resolveLocale(event.request.headers.get('accept-language'));

	const token = event.cookies.get('session');

	if (token) {
		const result = await validateSessionToken(token);
		if (result) {
			event.locals.user = result.user;
			event.locals.session = result.session;
		}
	}

	// Development-only sign-in shortcut: MN_DEV_AUTH=admin (or any role) fakes a
	// viewer so protected screens can be checked without Google OAuth.
	// It is compiled out of production builds because `dev` is false there.
	if (!event.locals.user && dev && MN_DEV_AUTH) {
		const role = MN_DEV_AUTH;
		const id = `dev-${role}`;
		event.locals.user = {
			id,
			email: `${role}@dev.local`,
			name: `Dev ${role.charAt(0).toUpperCase()}${role.slice(1)}`,
			picture: null,
			isAdmin: role === 'admin',
		};
		event.locals.session = {
			id: `dev-session-${role}`,
			expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
		};
	}

	if (!event.locals.user) {
		event.locals.user = null;
		event.locals.session = null;
	}

	return resolve(event, {
		// Set the right language on the server-rendered <html> so it isn't only
		// corrected after hydration (screen readers and crawlers read it early).
		transformPageChunk: ({ html }) =>
			html.replace('<html lang="en"', `<html lang="${event.locals.locale}"`),
	});
};
