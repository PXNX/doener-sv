/**
 * Reverse-geocode coordinates to a city and ISO country code via Nominatim.
 * Shared by the create and edit listing actions; falls back to Unknown/DE.
 */
export async function getCityFromCoordinates(
	lat: number,
	lon: number,
): Promise<{ city: string; country: string }> {
	try {
		const response = await fetch(
			`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`,
			{
				headers: {
					'User-Agent': 'DoenerReviewApp/1.0',
				},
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

		return { city, country };
	} catch (err) {
		console.error('Geocoding error:', err);
		return { city: 'Unknown', country: 'DE' };
	}
}
