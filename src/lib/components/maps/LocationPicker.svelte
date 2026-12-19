<!-- src/lib/components/maps/LocationPicker.svelte -->
<script lang="ts">
	import FluentLocation20Filled from '~icons/fluent/location-20-filled';
	import FluentSearch20Regular from '~icons/fluent/search-20-regular';
	import FluentDismiss20Regular from '~icons/fluent/dismiss-20-regular';
	import FluentMap24Regular from '~icons/fluent/map-24-regular';
	import { browser } from '$app/env';
	import { t } from '#lib/i18n';

	interface NominatimPlace {
		place_id: number;
		lat: string;
		lon: string;
		display_name: string;
		address?: {
			road?: string;
			city?: string;
			town?: string;
			village?: string;
		};
	}

	interface LocationPickerProps {
		latitude: number | undefined;
		longitude: number | undefined;
		onLocationChange?: (lat: number, lon: number, address?: string) => void;
	}

	let {
		latitude = $bindable(),
		longitude = $bindable(),
		onLocationChange,
	}: LocationPickerProps = $props();

	let searchQuery = $state('');
	let searchResults = $state<NominatimPlace[]>([]);
	let isSearching = $state(false);
	let showResults = $state(false);
	let isGettingLocation = $state(false);
	let selectedAddress = $state('');
	let locationMessage = $state('');

	// Overlapping Nominatim requests must not apply stale results.
	let searchController: AbortController | undefined;

	// Default to Berlin if no location provided
	const BERLIN_LAT = 52.52;
	const BERLIN_LON = 13.405;

	async function reverseGeocode(lat: number, lon: number) {
		try {
			const response = await fetch(
				`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`,
				{ headers: { 'Accept-Language': 'en' } },
			);
			const data = await response.json();
			if (data.display_name) {
				selectedAddress = data.display_name;
			}
		} catch (error) {
			console.error('Reverse geocoding failed:', error);
		}
	}

	async function searchLocation() {
		if (!searchQuery.trim()) return;

		searchController?.abort();
		const controller = new AbortController();
		searchController = controller;

		isSearching = true;
		showResults = true;

		try {
			const response = await fetch(
				`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchQuery)}&format=json&addressdetails=1&limit=5`,
				{ headers: { 'Accept-Language': 'en' }, signal: controller.signal },
			);
			searchResults = await response.json();
		} catch (error) {
			// A newer search superseded this one; keep its results.
			if (controller.signal.aborted) return;
			console.error('Search failed:', error);
			searchResults = [];
		} finally {
			if (searchController === controller) isSearching = false;
		}
	}

	function selectResult(result: NominatimPlace) {
		const lat = parseFloat(result.lat);
		const lon = parseFloat(result.lon);

		latitude = lat;
		longitude = lon;
		selectedAddress = result.display_name;

		onLocationChange?.(lat, lon, result.display_name);
		searchQuery = '';
		showResults = false;
		searchResults = [];

		// Reverse geocode to ensure we have the address
		reverseGeocode(lat, lon);
	}

	async function getCurrentLocation() {
		locationMessage = '';
		if (!navigator.geolocation) {
			locationMessage = $t('location.unsupported');
			return;
		}

		isGettingLocation = true;
		try {
			const position = await new Promise<GeolocationPosition>((resolve, reject) => {
				navigator.geolocation.getCurrentPosition(resolve, reject, {
					enableHighAccuracy: true,
					timeout: 10000,
				});
			});

			latitude = position.coords.latitude;
			longitude = position.coords.longitude;

			onLocationChange?.(latitude, longitude);
			await reverseGeocode(latitude, longitude);
		} catch {
			locationMessage = $t('location.unavailable');
		} finally {
			isGettingLocation = false;
		}
	}

	function handleSearchKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
			searchLocation();
		}
	}

	function clearSearch() {
		searchQuery = '';
		showResults = false;
		searchResults = [];
	}
</script>

<div class="space-y-4">
	<!-- Search Bar -->
	<div class="relative">
		<div class="relative">
			<input
				type="text"
				bind:value={searchQuery}
				onkeydown={handleSearchKeydown}
				aria-label={$t('search.locationLabel')}
				placeholder="Search for address or place..."
				class="input w-full rounded-xl border-2 border-orange-500/40 bg-slate-900/50 pr-12 pl-12 text-white placeholder-orange-300/50 backdrop-blur-sm transition-all duration-200 focus:border-orange-500 focus:bg-slate-900/70 focus:ring-2 focus:ring-orange-500/50"
			/>
			<FluentSearch20Regular
				class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-orange-400"
			/>
			{#if searchQuery}
				<button
					type="button"
					onclick={clearSearch}
					aria-label={$t('search.clearLocation')}
					class="absolute top-1/2 right-4 -translate-y-1/2 text-orange-400 hover:text-orange-300"
				>
					<FluentDismiss20Regular class="size-5" />
				</button>
			{/if}
		</div>

		<div class="mt-2 flex gap-2">
			<button
				type="button"
				onclick={searchLocation}
				disabled={!searchQuery.trim() || isSearching}
				class="btn btn-sm flex-1 rounded-lg border-2 border-orange-500/40 bg-orange-600/20 text-orange-300 transition-all hover:bg-orange-600/30 disabled:opacity-50"
			>
				{#if isSearching}
					<span class="loading loading-spinner loading-xs"></span>
					Searching...
				{:else}
					<FluentSearch20Regular class="size-4" />
					Search
				{/if}
			</button>

			<button
				type="button"
				onclick={getCurrentLocation}
				disabled={isGettingLocation}
				class="btn btn-sm flex-1 rounded-lg border-2 border-blue-500/40 bg-blue-600/20 text-blue-300 transition-all hover:bg-blue-600/30 disabled:opacity-50"
			>
				{#if isGettingLocation}
					<span class="loading loading-spinner loading-xs"></span>
					Getting...
				{:else}
					<FluentLocation20Filled class="size-4" />
					Use My Location
				{/if}
			</button>
		</div>

		{#if locationMessage}
			<p class="mt-2 rounded-lg bg-red-900/30 px-3 py-2 text-sm text-red-200" role="alert">
				{locationMessage}
			</p>
		{/if}

		<!-- Search Results -->
		{#if showResults && searchResults.length > 0}
			<div
				class="absolute z-10 mt-2 w-full overflow-hidden rounded-xl border-2 border-orange-500/40 bg-slate-900/95 shadow-xl backdrop-blur-md"
			>
				<div class="max-h-64 overflow-y-auto">
					{#each searchResults as result}
						<button
							type="button"
							onclick={() => selectResult(result)}
							class="w-full border-b border-orange-500/20 px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-orange-600/20"
						>
							<div class="flex items-start gap-3">
								<FluentLocation20Filled class="mt-1 size-5 flex-shrink-0 text-orange-400" />
								<div class="flex-1">
									<p class="text-sm font-medium text-white">{result.display_name}</p>
									{#if result.address}
										<p class="mt-1 text-xs text-orange-200/70">
											{#if result.address.road}{result.address.road},
											{/if}
											{#if result.address.city}{result.address
													.city}{:else if result.address.town}{result.address
													.town}{:else if result.address.village}{result.address.village}{/if}
										</p>
									{/if}
								</div>
							</div>
						</button>
					{/each}
				</div>
			</div>
		{/if}

		{#if showResults && searchResults.length === 0 && !isSearching}
			<div
				class="mt-2 rounded-xl border-2 border-orange-500/40 bg-slate-900/95 p-4 text-center backdrop-blur-md"
			>
				<p class="text-sm text-orange-200/70">No results found. Try a different search.</p>
			</div>
		{/if}
	</div>

	<!-- Selected Address Display -->
	{#if selectedAddress}
		<div class="rounded-xl bg-orange-900/20 px-4 py-3 backdrop-blur-sm">
			<p class="flex items-start gap-2 text-sm text-orange-200">
				<FluentLocation20Filled class="mt-0.5 size-4 flex-shrink-0" />
				<span>{selectedAddress}</span>
			</p>
		</div>
	{/if}

	<!-- Map Container -->
	<div class="overflow-hidden rounded-xl border-2 border-orange-500/40 bg-slate-900/50 shadow-xl">
		<div class="h-100 w-full">
			{#if browser}
				{#await import('#lib/components/maps/InteractiveMap.svelte')}
					<div class="flex h-full items-center justify-center">
						<FluentMap24Regular class="size-12 animate-pulse text-orange-400/50" />
					</div>
				{:then { default: InteractiveMap }}
					<InteractiveMap
						latitude={latitude ?? BERLIN_LAT}
						longitude={longitude ?? BERLIN_LON}
						onLocationChange={async (lat, lon) => {
							latitude = lat;
							longitude = lon;
							onLocationChange?.(lat, lon);
							await reverseGeocode(lat, lon);
						}}
					/>
				{/await}
			{:else}
				<div class="flex h-full items-center justify-center">
					<FluentMap24Regular class="size-12 text-orange-400/50" />
				</div>
			{/if}
		</div>
	</div>
</div>
