<!-- src/lib/components/maps/InteractiveMap.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import type * as Leaflet from 'leaflet';
	import 'leaflet/dist/leaflet.css';

	interface InteractiveMapProps {
		latitude: number;
		longitude: number;
		onLocationChange: (lat: number, lon: number) => void;
	}

	let { latitude, longitude, onLocationChange }: InteractiveMapProps = $props();

	let container: HTMLDivElement | undefined = $state();
	let map: Leaflet.Map | undefined;
	let marker: Leaflet.Marker | undefined;

	onMount(() => {
		if (!container) return;

		let disposed = false;
		let cleanup: (() => void) | undefined;

		void (async () => {
			// Leaflet touches `window` at import time, so it must only load in the browser.
			const L = (await import('leaflet')).default;
			if (disposed || !container) return;

			map = L.map(container, {
				center: [latitude, longitude],
				zoom: 13,
				minZoom: 1,
				maxZoom: 19,
				zoomControl: true,
			});

			L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
				attribution:
					'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
				maxZoom: 19,
			}).addTo(map);

			// A small döner pin drawn with theme colors. Leaflet injects this HTML
			// outside Svelte's scoping, so the classes are plain Tailwind.
			const icon = L.divIcon({
				className: 'doener-pin',
				iconSize: [40, 40],
				iconAnchor: [20, 40],
				html: `
					<div class="relative size-10">
						<div class="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-1/2 rotate-[-45deg] rounded-[50%_50%_50%_0] border-[3px] border-white bg-primary shadow-lg"></div>
						<div class="absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"></div>
					</div>
				`,
			});

			marker = L.marker([latitude, longitude], { icon, draggable: true }).addTo(map);

			marker.on('dragend', () => {
				const position = marker?.getLatLng();
				if (position) onLocationChange(position.lat, position.lng);
			});

			map.on('click', (event: Leaflet.LeafletMouseEvent) => {
				marker?.setLatLng(event.latlng);
				onLocationChange(event.latlng.lat, event.latlng.lng);
			});

			cleanup = () => {
				map?.remove();
				map = undefined;
				marker = undefined;
			};
		})();

		return () => {
			disposed = true;
			cleanup?.();
		};
	});

	// Keep the pin in sync when the location is changed from the search box.
	// Only recenter when the new point is off-screen, so clicking or dragging
	// inside the map never fights the user's own pan.
	$effect(() => {
		if (marker && latitude != null && longitude != null) {
			marker.setLatLng([latitude, longitude]);
			if (map && !map.getBounds().contains([latitude, longitude])) {
				map.panTo([latitude, longitude]);
			}
		}
	});
</script>

<div
	bind:this={container}
	class="h-full w-full"
	role="application"
	aria-label="Map to pick the döner location"
></div>

<style>
	:global(.leaflet-container) {
		background: var(--color-base-300);
		font-family: inherit;
	}

	:global(.leaflet-control-zoom) {
		border: 1px solid color-mix(in oklab, var(--color-primary) 40%, transparent) !important;
		border-radius: var(--radius-field) !important;
		overflow: hidden;
	}

	:global(.leaflet-control-zoom a) {
		background: color-mix(in oklab, var(--color-base-200) 92%, transparent) !important;
		color: var(--color-primary) !important;
		border: none !important;
		backdrop-filter: blur(8px);
	}

	:global(.leaflet-control-zoom a:hover) {
		background: color-mix(in oklab, var(--color-primary) 20%, var(--color-base-200)) !important;
	}

	:global(.leaflet-control-attribution) {
		background: color-mix(in oklab, var(--color-base-200) 90%, transparent) !important;
		color: var(--color-base-content) !important;
		font-size: 10px !important;
	}

	:global(.leaflet-control-attribution a) {
		color: var(--color-primary) !important;
	}

	:global(.doener-pin) {
		background: transparent !important;
		border: none !important;
	}
</style>
