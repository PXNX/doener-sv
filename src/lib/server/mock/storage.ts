/**
 * Deterministic placeholder images for mock mode. No network and no S3:
 * the key is hashed into a warm gradient with a döner glyph.
 */
export function getMockImageUrl(key: string): string {
	let hash = 0;
	for (let i = 0; i < key.length; i++) {
		hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
	}

	const hue = hash % 60; // warm palette: red -> amber
	const hue2 = (hue + 25) % 60;
	const glyph = ['🥙', '🌯', '🥖', '🧅', '🌶️', '🥩'][hash % 6];

	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
	<defs>
		<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0" stop-color="hsl(${20 + hue}, 80%, 52%)"/>
			<stop offset="1" stop-color="hsl(${hue2}, 75%, 34%)"/>
		</linearGradient>
	</defs>
	<rect width="800" height="800" fill="url(#g)"/>
	<circle cx="400" cy="400" r="260" fill="rgba(0,0,0,0.18)"/>
	<text x="400" y="470" font-size="260" text-anchor="middle">${glyph}</text>
</svg>`;

	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
