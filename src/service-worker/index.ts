/// <reference types="@sveltejs/kit" />
import { assets, immutable, prerendered } from '$app/manifest';
import { version } from '$app/env';
import { asset, resolve } from '$app/paths';

declare const self: ServiceWorkerGlobalScope;

// Create a unique cache name for this deployment
const CACHE = `cache-${version}`;
// Runtime responses (pages, __data.json) live apart from the precache so a
// bounded runtime cache can never evict the app shell.
const DATA_CACHE = `data-${version}`;
// Entries kept in the runtime cache before the oldest are dropped.
const MAX_RUNTIME_ENTRIES = 100;

// The service worker is scoped to the app base path; prefix build files with it.
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, '');
const withBase = (path: string) => `${BASE}${path}`;

// Map screens are lazy-loaded (`import('leaflet')` behind a dynamic import), so
// their chunks and stylesheets are only precached waste for users who never
// open a map. Everything else is precached for offline use.
const LAZY_ASSET = /leaflet|DiscoveryMap|InteractiveMap/i;
const ASSETS = new Set(
	[
		...immutable.map(({ path }) => withBase(path)),
		...assets.map(({ path }) => asset(path)),
		...prerendered.map(({ path }) => resolve(path)),
	].filter((path) => !LAZY_ASSET.test(path)),
);

/** Store a runtime response, dropping the oldest entries past the cap. */
async function putBounded(cache: Cache, request: Request, response: Response) {
	await cache.put(request, response);
	const keys = await cache.keys();
	const excess = keys.length - MAX_RUNTIME_ENTRIES;
	if (excess > 0) {
		for (const key of keys.slice(0, excess)) {
			await cache.delete(key);
		}
	}
}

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
			if (key !== CACHE && key !== DATA_CACHE) {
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
				const cache = await caches.open(DATA_CACHE);
				await putBounded(cache, event.request, response.clone());
			}
			return response;
		});
		event.waitUntil(network.catch(() => {}));
		event.respondWith(
			(async () => {
				const cache = await caches.open(DATA_CACHE);
				return (await cache.match(event.request)) ?? (await network);
			})(),
		);
		return;
	}

	async function respond(): Promise<Response> {
		const url = new URL(event.request.url);

		// `immutable`/`assets`/`prerendered` can always be served from the cache
		if (ASSETS.has(url.pathname)) {
			const cache = await caches.open(CACHE);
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
			// waitUntil keeps the write alive after the response is returned.
			if (response.status === 200 && !url.search) {
				const cache = await caches.open(DATA_CACHE);
				event.waitUntil(putBounded(cache, event.request, response.clone()).catch(() => {}));
			}

			return response;
		} catch (err) {
			const dataCache = await caches.open(DATA_CACHE);
			const response =
				(await dataCache.match(event.request)) ??
				(await caches.match(event.request, { ignoreSearch: true }));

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
