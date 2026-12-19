<!-- src/lib/components/maps/DiscoveryMap.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import type * as Leaflet from 'leaflet';
	import 'leaflet/dist/leaflet.css';
	import type { DoenerRestaurantResult } from '#lib/types';
	import { t } from '#lib/i18n';

	interface Props {
		restaurants: DoenerRestaurantResult[];
	}

	let { restaurants }: Props = $props();

	let container: HTMLDivElement | undefined = $state();
	let map: Leaflet.Map | undefined;
	let markersLayer: Leaflet.LayerGroup | undefined;
	// Set once Leaflet is loaded in the browser; triggers the marker effect.
	let ready = $state(false);
	let leaflet: typeof Leaflet | undefined;

	const points = $derived(
		restaurants.filter(
			(restaurant) => Number.isFinite(restaurant.latitude) && Number.isFinite(restaurant.longitude),
		),
	);

	// Leaflet popups bypass Svelte, so any user text must be escaped by hand.
	function escapeHtml(value: string): string {
		return value
			.replaceAll('&', '&amp;')
			.replaceAll('<', '&lt;')
			.replaceAll('>', '&gt;')
			.replaceAll('"', '&quot;')
			.replaceAll("'", '&#39;');
	}

	onMount(() => {
		if (!container) return;

		let disposed = false;
		let cleanup: (() => void) | undefined;

		void (async () => {
			// Leaflet touches `window` at import time, so it only loads in the browser.
			const L = (await import('leaflet')).default;
			if (disposed || !container) return;

			leaflet = L as unknown as typeof Leaflet;
			map = L.map(container, { center: [51.1, 10.4], zoom: 5, minZoom: 1, maxZoom: 19 });

			L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
				attribution:
					'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
				maxZoom: 19,
			}).addTo(map);

			markersLayer = L.layerGroup().addTo(map);
			ready = true;

			cleanup = () => {
				map?.remove();
				map = undefined;
				markersLayer = undefined;
			};
		})();

		return () => {
			disposed = true;
			cleanup?.();
		};
	});

	// Redraw the pins whenever the results change (new search, filters, sort).
	// Locale changes also re-run this effect ($t is reactive); skip those so the
	// markers and the user's pan/zoom survive.
	let lastPoints: DoenerRestaurantResult[] | undefined;
	$effect(() => {
		if (!ready || !leaflet || !map || !markersLayer) return;
		const L = leaflet;
		const current = points;
		if (current === lastPoints) return;
		lastPoints = current;

		markersLayer.clearLayers();

		for (const restaurant of current) {
			const rating = restaurant.averageRating !== null ? restaurant.averageRating.toFixed(1) : '–';
			const marker = L.marker([restaurant.latitude, restaurant.longitude], {
				title: restaurant.name,
				icon: L.divIcon({
					className: 'doener-map-pin',
					iconSize: [34, 34],
					iconAnchor: [17, 17],
					html: `<div class="flex size-[34px] items-center justify-center rounded-full border-2 border-white bg-primary text-xs font-bold text-primary-content shadow-lg">${rating}</div>`,
				}),
			});

			marker.bindPopup(
				`<div class="space-y-1">
					<strong>${escapeHtml(restaurant.name)}</strong>
					<div>${escapeHtml(restaurant.city)}, ${escapeHtml(restaurant.country)}</div>
					<a href="/doener/${restaurant.id}" class="font-semibold text-primary">${escapeHtml($t('map.openSpot'))}</a>
				</div>`,
			);
			marker.addTo(markersLayer);
		}

		if (current.length === 1) {
			map.setView([current[0].latitude, current[0].longitude], 13);
		} else if (current.length > 1) {
			map.fitBounds(
				L.latLngBounds(current.map((restaurant) => [restaurant.latitude, restaurant.longitude])),
				{ padding: [40, 40] },
			);
		}
	});
</script>

<div
	bind:this={container}
	class="h-[420px] w-full overflow-hidden rounded-2xl border border-base-300"
	role="application"
	aria-label={$t('map.label')}
	data-testid="discovery-map"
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

	:global(.leaflet-control-attribution) {
		background: color-mix(in oklab, var(--color-base-200) 90%, transparent) !important;
		color: var(--color-base-content) !important;
		font-size: 10px !important;
	}

	:global(.leaflet-control-attribution a) {
		color: var(--color-primary) !important;
	}

	:global(.doener-map-pin) {
		background: transparent !important;
		border: none !important;
	}

	:global(.leaflet-popup-content) {
		color: var(--color-base-content);
		margin: 0.75rem 1rem;
	}
</style>
