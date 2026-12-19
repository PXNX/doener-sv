/**
 * Reverse-geocode coordinates to a city and ISO country code via Nominatim.
 * Shared by the create and edit listing actions; falls back to Unknown/DE.
 */

// Nominatim is rate-limited and the same spot is often resolved repeatedly
// (create form retries, edits), so keep a small bounded cache of answers.
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;
const cache = new Map<string, { at: number; value: GeoResult }>();

interface GeoResult {
	city: string;
	country: string;
}

export async function getCityFromCoordinates(lat: number, lon: number): Promise<GeoResult> {
	// ~110 m resolution is plenty for a city lookup.
	const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
	const cached = cache.get(key);
	if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.value;

	try {
		const response = await fetch(
			`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`,
			{
				headers: {
					'User-Agent': 'DoenerReviewApp/1.0',
				},
				// Never let a slow geocoder hold a form action hostage.
				signal: AbortSignal.timeout(3000),
			},
		);

		if (!response.ok) {
			throw new Error('Geocoding request failed');
		}

		const data = await response.json();

		const city =
			data.address?.city ||
			data.address?.town ||
			data.address?.village ||
			data.address?.municipality ||
			data.address?.county ||
			'Unknown';

		const country = data.address?.country_code?.toUpperCase() || 'DE';

		const value = { city, country };
		if (cache.size >= CACHE_MAX_ENTRIES) {
			// Simple FIFO eviction: drop the oldest entry.
			const oldest = cache.keys().next().value;
			if (oldest !== undefined) cache.delete(oldest);
		}
		cache.set(key, { at: Date.now(), value });
		return value;
	} catch (err) {
		console.error('Geocoding error:', err);
		return { city: 'Unknown', country: 'DE' };
	}
}
