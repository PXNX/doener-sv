<!-- src/routes/+page.svelte -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { browser } from '$app/env';
	import FluentArrowRight24Regular from '~icons/fluent/arrow-right-24-regular';
	import FluentEmojiStuffedFlatbread from '~icons/fluent-emoji/stuffed-flatbread';
	import FluentLocation24Regular from '~icons/fluent/location-24-regular';

	import type { PageData, ActionData } from './$types';
	import type { DoenerRestaurantResult } from '$lib/types';
	import { page } from '$app/state';
	import { t } from '$lib/i18n';
	import type { TranslationKey } from '$lib/i18n/messages';
	import DoenerCard from '$lib/components/DoenerCard.svelte';

	const sortValues = ['overall', 'meat', 'bread', 'veggies', 'sauce', 'distance'] as const;
	type SortBy = (typeof sortValues)[number];

	function parseSortBy(value: string | null | undefined): SortBy {
		return sortValues.includes(value as SortBy) ? (value as SortBy) : 'overall';
	}

	interface Props {
		data: PageData;
		form: ActionData;
	}

	let { data, form }: Props = $props();

	const sortOptions = $derived([
		{ value: 'overall' as const, label: $t('sort.overall') },
		{ value: 'meat' as const, label: $t('sort.meat') },
		{ value: 'bread' as const, label: $t('sort.bread') },
		{ value: 'veggies' as const, label: $t('sort.veggies') },
		{ value: 'sauce' as const, label: $t('sort.sauce') },
		{ value: 'distance' as const, label: $t('sort.distance') },
	]);

	// localStorage keys
	const STORAGE_KEYS = {
		searchTerm: 'doener_search_term',
		filters: 'doener_search_filters',
	};

	// Helper functions for localStorage
	function getFromStorage<T>(key: string, defaultValue: T): T {
		if (!browser) return defaultValue;
		try {
			const item = localStorage.getItem(key);
			return item ? JSON.parse(item) : defaultValue;
		} catch {
			return defaultValue;
		}
	}

	function setToStorage(key: string, value: unknown): void {
		if (!browser) return;
		try {
			localStorage.setItem(key, JSON.stringify(value));
		} catch (error) {
			console.error('Failed to save to localStorage:', error);
		}
	}

	// Initialize from URL params, then fall back to localStorage
	const urlSearchTerm = page.url.searchParams.get('location');
	const hasUrlParams = urlSearchTerm !== null;

	// Search state
	let searchTerm = $state(urlSearchTerm || getFromStorage(STORAGE_KEYS.searchTerm, ''));
	// Seed from the load data so results are in the SSR HTML, not only after hydration.
	// svelte-ignore state_referenced_locally
	let searchResults: DoenerRestaurantResult[] = $state(data.restaurants ?? []);
	let loading = $state(false);
	// A restored search term must not show the "no results" state before a search ran.
	// svelte-ignore state_referenced_locally
	let searched = $state((data.restaurants?.length ?? 0) > 0);

	// GPS location state (initialized from URL params so a shared link keeps them)
	const urlLatitude = page.url.searchParams.get('latitude');
	const urlLongitude = page.url.searchParams.get('longitude');
	let userLatitude = $state<number | null>(urlLatitude ? parseFloat(urlLatitude) : null);
	let userLongitude = $state<number | null>(urlLongitude ? parseFloat(urlLongitude) : null);
	let gettingLocation = $state(false);
	let locationError = $state<TranslationKey | null>(null);

	// Filters - initialize from URL params or localStorage
	const savedFilters = getFromStorage<Record<string, boolean | SortBy>>(STORAGE_KEYS.filters, {});
	let sortBy = $state<SortBy>(
		parseSortBy(
			hasUrlParams
				? page.url.searchParams.get('sortBy')
				: typeof savedFilters.sortBy === 'string'
					? savedFilters.sortBy
					: undefined,
		),
	);

	const f = (key: string) =>
		hasUrlParams ? page.url.searchParams.get(key) === 'true' : savedFilters[key] === true;
	const activeRankingLabel = $derived(
		sortOptions.find((option) => option.value === sortBy)?.label ?? $t('sort.overall'),
	);

	// Bread
	let filterBreadSesame = $state(f('breadSesame'));
	let filterBreadFluffy = $state(f('breadFluffy'));
	let filterBreadCrispy = $state(f('breadCrispy'));
	// Meat
	let filterMeatMinced = $state(f('meatMinced'));
	let filterMeatLayered = $state(f('meatLayered'));
	let filterMeatChicken = $state(f('meatChicken'));
	let filterMeatBeef = $state(f('meatBeef'));
	let filterMeatLamb = $state(f('meatLamb'));
	// Sauces
	let filterYoghurtSauce = $state(f('yoghurtSauce'));
	let filterGarlicSauce = $state(f('garlicSauce'));
	let filterHerbalSauce = $state(f('herbalSauce'));
	let filterCocktailSauce = $state(f('cocktailSauce'));
	let filterSpicySauce = $state(f('spicySauce'));

	let showFilters = $state(false);

	// Get user's current location
	async function getUserLocation() {
		if (!browser) return;

		gettingLocation = true;
		locationError = null;

		try {
			const position = await new Promise<GeolocationPosition>((resolve, reject) => {
				navigator.geolocation.getCurrentPosition(resolve, reject, {
					enableHighAccuracy: true,
					timeout: 10000,
					maximumAge: 0,
				});
			});

			userLatitude = position.coords.latitude;
			userLongitude = position.coords.longitude;

			// Optionally, reverse geocode to get city name
			try {
				const response = await fetch(
					`https://nominatim.openstreetmap.org/reverse?format=json&lat=${userLatitude}&lon=${userLongitude}`,
				);
				const data = (await response.json()) as {
					address?: { city?: string; town?: string; village?: string };
				};

				// Update search term with city/town name
				if (data.address) {
					searchTerm = data.address.city || data.address.town || data.address.village || '';
				}
			} catch (geocodeError) {
				console.error('Reverse geocoding failed:', geocodeError);
				// Continue with coordinates even if reverse geocoding fails
			}
		} catch (error) {
			console.error('Location error:', error);
			const code = (error as { code?: number }).code;
			if (code === 1) {
				locationError = 'search.locationDenied';
			} else if (code === 2) {
				locationError = 'search.locationUnavailable';
			} else if (code === 3) {
				locationError = 'search.locationTimeout';
			} else {
				locationError = 'search.locationFailed';
			}
		} finally {
			gettingLocation = false;
		}
	}

	// Persist search term to localStorage
	$effect(() => {
		setToStorage(STORAGE_KEYS.searchTerm, searchTerm);
	});

	// Persist filters to localStorage
	$effect(() => {
		setToStorage(STORAGE_KEYS.filters, {
			sortBy,
			breadSesame: filterBreadSesame,
			breadFluffy: filterBreadFluffy,
			breadCrispy: filterBreadCrispy,
			meatMinced: filterMeatMinced,
			meatLayered: filterMeatLayered,
			meatChicken: filterMeatChicken,
			meatBeef: filterMeatBeef,
			meatLamb: filterMeatLamb,
			yoghurtSauce: filterYoghurtSauce,
			garlicSauce: filterGarlicSauce,
			herbalSauce: filterHerbalSauce,
			cocktailSauce: filterCocktailSauce,
			spicySauce: filterSpicySauce,
		});
	});

	// Keep results in sync with the latest action response or page data. An
	// empty result list must clear the old one, so check for `undefined`.
	$effect(() => {
		const latest = form?.restaurants ?? data.restaurants;
		if (latest) searchResults = latest;
	});

	const handleFormSubmit: SubmitFunction = () => {
		loading = true;
		searched = true;
		return async ({ update }) => {
			try {
				await update({ reset: false });
			} finally {
				// A failed update must not leave the whole form disabled forever.
				loading = false;
			}
		};
	};

	const showEmptyState = $derived(
		searched &&
			!loading &&
			searchResults.length === 0 &&
			(searchTerm.length >= 2 || (userLatitude !== null && userLongitude !== null)),
	);

	const activeFilterCount = $derived(
		[
			filterBreadSesame,
			filterBreadFluffy,
			filterBreadCrispy,
			filterMeatMinced,
			filterMeatLayered,
			filterMeatChicken,
			filterMeatBeef,
			filterMeatLamb,
			filterYoghurtSauce,
			filterGarlicSauce,
			filterHerbalSauce,
			filterCocktailSauce,
			filterSpicySauce,
		].filter(Boolean).length,
	);
</script>

<!-- Header -->
<header class="mb-6 flex items-center gap-4">
	<div
		class="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-primary-content shadow-lg shadow-primary/20"
	>
		<FluentEmojiStuffedFlatbread class="size-9" />
	</div>
	<div class="min-w-0">
		<h1 class="text-3xl font-black text-base-content sm:text-4xl">Döner Rating</h1>
		<p class="text-sm text-base-content/60 sm:text-base">
			{$t('home.subtitle')}
		</p>
	</div>
</header>

<!-- Search Form -->
<div class="card surface mb-6">
	<div class="card-body p-4 md:p-6">
		<form
			id="doener-search-form"
			method="POST"
			action="?/search"
			use:enhance={handleFormSubmit}
			class="space-y-4 md:space-y-6"
		>
			<!-- Location Input -->
			<div class="space-y-2">
				<div class="relative">
					<div class="pointer-events-none absolute inset-y-0 left-4 flex items-center">
						<FluentLocation24Regular class="size-5 text-orange-400" />
					</div>
					<input
						id="location"
						type="text"
						name="location"
						aria-label={$t('search.locationLabel')}
						placeholder={$t('search.locationPlaceholder')}
						class="input w-full rounded-xl border-2 border-orange-500/40 bg-slate-900/50 py-4 pr-4 pl-12 text-lg text-white placeholder-orange-300/50 backdrop-blur-sm transition-all duration-200 focus:border-orange-500 focus:bg-slate-900/70 focus:ring-2 focus:ring-orange-500/50"
						bind:value={searchTerm}
						disabled={loading}
						autocomplete="off"
					/>
				</div>

				<!-- GPS Location Button and Status -->
				<div class="flex items-center gap-2">
					<button
						type="button"
						onclick={getUserLocation}
						disabled={gettingLocation || loading}
						class="btn btn-sm border-0 bg-orange-600/30 text-orange-100 hover:bg-orange-600/50"
					>
						{#if gettingLocation}
							<span class="loading loading-spinner loading-sm"></span>
							{$t('search.gettingLocation')}
						{:else}
							📍 {$t('search.useLocation')}
						{/if}
					</button>

					{#if userLatitude !== null && userLongitude !== null}
						<span class="text-sm text-success"> ✓ {$t('search.usingLocation')} </span>
					{/if}

					{#if locationError}
						<span class="text-sm text-error" role="alert">{$t(locationError)}</span>
					{/if}
				</div>

				<!-- Hidden inputs for GPS coordinates -->
				{#if userLatitude !== null && userLongitude !== null}
					<input type="hidden" name="latitude" value={userLatitude} />
					<input type="hidden" name="longitude" value={userLongitude} />
				{/if}
			</div>

			<!-- Result ranking -->
			<label
				class="flex flex-col gap-1.5 text-sm font-semibold text-orange-200 sm:flex-row sm:items-center sm:justify-between"
			>
				<span>{$t('search.rankBy')}</span>
				<select
					name="sortBy"
					bind:value={sortBy}
					class="select select-sm w-full border-orange-500/40 bg-slate-950 text-orange-100 focus:bg-slate-950 sm:w-64"
					disabled={loading}
				>
					{#each sortOptions as option (option.value)}
						<option
							value={option.value}
							class="bg-slate-950 text-orange-100"
							disabled={option.value === 'distance' && userLatitude === null}
						>
							{option.label}
						</option>
					{/each}
				</select>
			</label>

			<!-- Filters (collapsible) -->
			<button
				type="button"
				onclick={() => (showFilters = !showFilters)}
				aria-expanded={showFilters}
				aria-controls="search-filters"
				class="flex w-full items-center justify-between rounded-lg bg-base-300/40 px-3 py-2 text-left transition-colors hover:bg-base-300/70"
			>
				<span class="text-sm font-semibold text-orange-200">
					🔍 {$t('search.filters')}
					{#if activeFilterCount > 0}
						<span class="badge badge-xs ml-1 border-0 bg-orange-600 text-white">
							{activeFilterCount}
						</span>
					{/if}
				</span>
				<span class="text-xs text-base-content/50" aria-hidden="true">
					{showFilters ? '▲' : '▼'}
				</span>
			</button>

			{#if showFilters}
				<div id="search-filters" class="space-y-3 rounded-lg bg-base-200/60 p-3">
					<!-- Bread -->
					<div>
						<p class="mb-1.5 text-xs font-semibold text-orange-300">
							🍞 {$t('category.bread')}
						</p>
						<div class="flex flex-wrap gap-1.5">
							{#each [{ name: 'breadSesame', label: `🌰 ${$t('bread.sesame')}`, bind: () => filterBreadSesame, set: (v: boolean) => (filterBreadSesame = v) }, { name: 'breadFluffy', label: `☁️ ${$t('bread.fluffy')}`, bind: () => filterBreadFluffy, set: (v: boolean) => (filterBreadFluffy = v) }, { name: 'breadCrispy', label: `🔥 ${$t('bread.crispy')}`, bind: () => filterBreadCrispy, set: (v: boolean) => (filterBreadCrispy = v) }] as opt}
								<label
									class="flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary
									{opt.bind()
										? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
										: 'bg-slate-700/40 text-gray-300 border border-transparent hover:bg-slate-700/60'}"
								>
									<input
										type="checkbox"
										name={opt.name}
										checked={opt.bind()}
										onchange={(e) => opt.set(e.currentTarget.checked)}
										class="sr-only"
									/>
									{opt.label}
								</label>
							{/each}
						</div>
					</div>

					<!-- Meat -->
					<div>
						<p class="mb-1.5 text-xs font-semibold text-orange-300">
							🥩 {$t('category.meat')}
						</p>
						<div class="flex flex-wrap gap-1.5">
							{#each [{ name: 'meatMinced', label: `🔪 ${$t('meat.minced')}`, bind: () => filterMeatMinced, set: (v: boolean) => (filterMeatMinced = v) }, { name: 'meatLayered', label: `📐 ${$t('meat.layered')}`, bind: () => filterMeatLayered, set: (v: boolean) => (filterMeatLayered = v) }, { name: 'meatChicken', label: `🐔 ${$t('protein.chicken')}`, bind: () => filterMeatChicken, set: (v: boolean) => (filterMeatChicken = v) }, { name: 'meatBeef', label: `🐄 ${$t('protein.beef')}`, bind: () => filterMeatBeef, set: (v: boolean) => (filterMeatBeef = v) }, { name: 'meatLamb', label: `🐑 ${$t('protein.lamb')}`, bind: () => filterMeatLamb, set: (v: boolean) => (filterMeatLamb = v) }] as opt}
								<label
									class="flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary
									{opt.bind()
										? 'bg-red-500/25 text-red-200 border border-red-400/40'
										: 'bg-slate-700/40 text-gray-300 border border-transparent hover:bg-slate-700/60'}"
								>
									<input
										type="checkbox"
										name={opt.name}
										checked={opt.bind()}
										onchange={(e) => opt.set(e.currentTarget.checked)}
										class="sr-only"
									/>
									{opt.label}
								</label>
							{/each}
						</div>
					</div>

					<!-- Sauces -->
					<div>
						<p class="mb-1.5 text-xs font-semibold text-orange-300">
							🫗 {$t('category.sauce')}
						</p>
						<div class="flex flex-wrap gap-1.5">
							{#each [{ name: 'yoghurtSauce', label: `🥛 ${$t('sauce.yoghurt')}`, bind: () => filterYoghurtSauce, set: (v: boolean) => (filterYoghurtSauce = v) }, { name: 'garlicSauce', label: `🧄 ${$t('sauce.garlic')}`, bind: () => filterGarlicSauce, set: (v: boolean) => (filterGarlicSauce = v) }, { name: 'herbalSauce', label: `🌿 ${$t('sauce.herbal')}`, bind: () => filterHerbalSauce, set: (v: boolean) => (filterHerbalSauce = v) }, { name: 'cocktailSauce', label: `🍹 ${$t('sauce.cocktail')}`, bind: () => filterCocktailSauce, set: (v: boolean) => (filterCocktailSauce = v) }, { name: 'spicySauce', label: `🌶️ ${$t('sauce.spicy')}`, bind: () => filterSpicySauce, set: (v: boolean) => (filterSpicySauce = v) }] as opt}
								<label
									class="flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary
									{opt.bind()
										? 'bg-blue-500/25 text-blue-200 border border-blue-400/40'
										: 'bg-slate-700/40 text-gray-300 border border-transparent hover:bg-slate-700/60'}"
								>
									<input
										type="checkbox"
										name={opt.name}
										checked={opt.bind()}
										onchange={(e) => opt.set(e.currentTarget.checked)}
										class="sr-only"
									/>
									{opt.label}
								</label>
							{/each}
						</div>
					</div>
				</div>
			{/if}

			<!-- Submit button -->
			<button
				type="submit"
				class="btn btn-lg w-full border-0 bg-gradient-to-r from-orange-600 to-red-600 text-lg text-white hover:from-orange-500 hover:to-red-500"
				disabled={loading || (searchTerm.length < 2 && userLatitude === null)}
			>
				{#if loading}
					<span class="loading loading-spinner loading-md"></span>
				{:else}
					<FluentEmojiStuffedFlatbread class="size-6" />
				{/if}
				<span>{$t('search.find')}</span>
				<FluentArrowRight24Regular class="size-6" />
			</button>
		</form>
	</div>
</div>

<!-- Error Message -->
{#if form?.error}
	<div class="alert alert-error mb-4 border-red-500/50 bg-red-900/50">
		<span class="text-red-100">{form.error}</span>
	</div>
{/if}

<!-- Search Results -->
{#if !loading && searchResults.length > 0}
	<section class="mt-8" aria-label={$t('search.results')}>
		<div
			class="mb-5 flex flex-col gap-3 rounded-2xl bg-slate-900/45 p-4 sm:flex-row sm:items-center sm:justify-between"
		>
			<div>
				<p class="text-[11px] font-bold tracking-[0.16em] text-orange-300 uppercase">
					{$t('search.results')}
				</p>
				<h2 class="mt-1 text-2xl font-bold text-white">
					{$t(searchResults.length === 1 ? 'search.resultFound' : 'search.resultsFound', {
						count: searchResults.length,
					})}
				</h2>
			</div>
			<div
				class="rounded-xl border border-orange-400/25 bg-orange-400/10 px-3 py-2 text-sm font-semibold text-orange-100"
			>
				{$t('search.rankedBy', { ranking: activeRankingLabel })}
			</div>
		</div>

		<div class="grid gap-4 lg:grid-cols-2">
			{#each searchResults as restaurant, index (restaurant.id)}
				<DoenerCard {restaurant} position={index + 1} rankingLabel={activeRankingLabel} />
			{/each}
		</div>
	</section>
{/if}

<!-- Empty State -->
{#if showEmptyState}
	<div class="card surface">
		<div class="card-body items-center justify-center gap-y-4 py-16">
			<div class="text-8xl">😢</div>
			<h3 class="text-3xl font-bold text-white">{$t('search.noResultsTitle')}</h3>
			<p class="max-w-md text-center text-lg text-orange-200/90">
				{$t('search.noResultsBody')}
			</p>
		</div>
	</div>
{/if}
