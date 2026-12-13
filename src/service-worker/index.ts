/// <reference types="@sveltejs/kit" />
import { assets, immutable, prerendered } from '$app/manifest';
import { version } from '$app/env';
import { asset, resolve } from '$app/paths';

declare const self: ServiceWorkerGlobalScope;

// Create a unique cache name for this deployment
const CACHE = `cache-${version}`;

// The service worker is scoped to the app base path; prefix build files with it.
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, '');
const withBase = (path: string) => `${BASE}${path}`;

// The legacy TTF font fallback is never requested by modern browsers (the
// WOFF2 is preloaded), so precaching it only wastes offline storage.
const ASSETS = new Set(
	[
		...immutable.map(({ path }) => withBase(path)),
		...assets.map(({ path }) => asset(path)),
		...prerendered.map(({ path }) => resolve(path)),
	].filter((path) => !path.endsWith('.ttf')),
);

self.addEventListener('install', (event) => {
	// Create a new cache and add all files to it
	async function addFilesToCache() {
		const cache = await caches.open(CACHE);
		await cache.addAll([...ASSETS]);
	}

	event.waitUntil(addFilesToCache());
});

self.addEventListener('activate', (event) => {
	// Remove previous cached data from disk
	async function deleteOldCaches() {
		for (const key of await caches.keys()) {
			if (key !== CACHE) {
				await caches.delete(key);
			}
		}
	}

	event.waitUntil(deleteOldCaches());
});

self.addEventListener('fetch', (event) => {
	// ignore POST requests etc
	if (event.request.method !== 'GET') {
		return;
	}

	const requestUrl = new URL(event.request.url);

	// In-app data requests: serve the cached response immediately and refresh
	// it in the background (stale-while-revalidate), so revisiting a page feels
	// instant. Invalidation after an action adds a query string, which is a
	// different cache key, so stale data cannot leak past a real update.
	if (requestUrl.origin === self.location.origin && requestUrl.pathname.endsWith('/__data.json')) {
		const network = fetch(event.request).then(async (response) => {
			if (response.status === 200) {
				const cache = await caches.open(CACHE);
				await cache.put(event.request, response.clone());
			}
			return response;
		});
		event.waitUntil(network.catch(() => {}));
		event.respondWith(
			(async () => {
				const cache = await caches.open(CACHE);
				return (await cache.match(event.request)) ?? (await network);
			})(),
		);
		return;
	}

	async function respond(): Promise<Response> {
		const url = new URL(event.request.url);
		const cache = await caches.open(CACHE);

		// `immutable`/`assets`/`prerendered` can always be served from the cache
		if (ASSETS.has(url.pathname)) {
			const response = await cache.match(url.pathname);

			if (response) {
				return response;
			}
		}

		// for everything else, try the network first, but
		// fall back to the cache if we're offline
		try {
			const response = await fetch(event.request);

			// if we're offline, fetch can return a value that is not a Response
			// instead of throwing - and we can't pass this non-Response to respondWith
			if (!(response instanceof Response)) {
				throw new Error('invalid response from fetch');
			}

			// Cache by path only: query-string variants (every search URL,
			// every image signature) would grow the cache without bound.
			if (response.status === 200 && !url.search) {
				cache.put(event.request, response.clone());
			}

			return response;
		} catch (err) {
			const response = await cache.match(event.request);

			if (response) {
				return response;
			}

			// if there's no cache, then just error out
			// as there is nothing we can do
			throw err;
		}
	}

	event.respondWith(respond());
});
