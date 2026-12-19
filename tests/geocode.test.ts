import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const json = (body: unknown) =>
	new Response(JSON.stringify(body), {
		status: 200,
		headers: { 'content-type': 'application/json' },
	});

// The geocode answers are cached at module level, so every test imports a
// fresh copy instead of depending on the coordinates used by earlier tests.
beforeEach(() => {
	vi.resetModules();
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

async function load() {
	return (await import('../src/lib/server/geocode')).getCityFromCoordinates;
}

describe('getCityFromCoordinates', () => {
	it('maps Nominatim address fields to city and ISO country', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => json({ address: { city: 'Berlin', country_code: 'de' } })),
		);

		await expect((await load())(52.52, 13.405)).resolves.toEqual({
			city: 'Berlin',
			country: 'DE',
		});
	});

	it('falls back to town and village when there is no city', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => json({ address: { village: 'Kleindorf', country_code: 'at' } })),
		);

		await expect((await load())(47.1, 11.2)).resolves.toEqual({
			city: 'Kleindorf',
			country: 'AT',
		});
	});

	it('reuses the cached answer for nearby coordinates', async () => {
		const fetchMock = vi.fn(async () => json({ address: { town: 'Potsdam', country_code: 'de' } }));
		vi.stubGlobal('fetch', fetchMock);
		const getCity = await load();

		await getCity(52.40004, 13.05999);
		await getCity(52.40001, 13.06001); // same ~110 m bucket

		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it('passes an abort signal so a hung geocoder cannot block the action', async () => {
		const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
			json({ address: {} }),
		);
		vi.stubGlobal('fetch', fetchMock);

		await (
			await load()
		)(9.876, 4.321);

		const init = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
		expect(init?.signal).toBeInstanceOf(AbortSignal);
	});

	it('falls back when the geocoder answers with an error status', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response('rate limited', { status: 429 })),
		);

		await expect((await load())(2.345, 6.789)).resolves.toEqual({
			city: 'Unknown',
			country: 'DE',
		});
	});

	it('falls back when the request fails', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => {
				throw new Error('offline');
			}),
		);

		await expect((await load())(1.234, 5.678)).resolves.toEqual({
			city: 'Unknown',
			country: 'DE',
		});
	});
});
