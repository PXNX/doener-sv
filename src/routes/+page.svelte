<!-- src/routes/+page.svelte -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import FluentArrowRight24Regular from '~icons/fluent/arrow-right-24-regular';
	import FluentEmojiStuffedFlatbread from '~icons/fluent-emoji/stuffed-flatbread';
	import FluentLocation24Regular from '~icons/fluent/location-24-regular';
	import type { PageData, ActionData } from './$types';
	import type { DoenerRestaurantResult } from '#lib/types';
	import type { TranslationKey } from '#lib/i18n/messages';
	import { t } from '#lib/i18n';
	import DoenerCard from '#lib/components/DoenerCard.svelte';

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
	const initialSort = parseSortBy(
		hasUrlParams
			? page.url.searchParams.get('sortBy')
			: typeof savedFilters.sortBy === 'string'
				? savedFilters.sortBy
				: undefined,
	);
	// svelte-ignore state_referenced_locally
	let sortBy = $state<SortBy>(
		initialSort === 'distance' && userLatitude === null ? 'overall' : initialSort,
	);
	const activeRankingLabel = $derived(
		sortOptions.find((option) => option.value === sortBy)?.label ?? $t('sort.overall'),
	);

	const filterKeys = [
		'breadSesame',
		'breadFluffy',
		'breadCrispy',
		'meatMinced',
		'meatLayered',
		'meatChicken',
		'meatBeef',
		'meatLamb',
		'yoghurtSauce',
		'garlicSauce',
		'herbalSauce',
		'cocktailSauce',
		'spicySauce',
	] as const;
	type FilterKey = (typeof filterKeys)[number];
	type FilterState = Record<FilterKey, boolean>;

	const filterFromUrl = (key: FilterKey) =>
		hasUrlParams ? page.url.searchParams.get(key) === 'true' : savedFilters[key] === true;

	let filters = $state<FilterState>(
		Object.fromEntries(filterKeys.map((key) => [key, filterFromUrl(key)])) as FilterState,
	);
	const activeFilterCount = $derived(Object.values(filters).filter(Boolean).length);

	interface FilterChip {
		key: FilterKey;
		label: string;
		emoji: string;
	}

	const filterGroups: { title: string; chips: FilterChip[] }[] = $derived([
		{
			title: $t('category.bread'),
			chips: [
				{ key: 'breadSesame', label: $t('bread.sesame'), emoji: '🌰' },
				{ key: 'breadFluffy', label: $t('bread.fluffy'), emoji: '☁️' },
				{ key: 'breadCrispy', label: $t('bread.crispy'), emoji: '🔥' },
			],
		},
		{
			title: $t('category.meat'),
			chips: [
				{ key: 'meatMinced', label: $t('meat.minced'), emoji: '🔪' },
				{ key: 'meatLayered', label: $t('meat.layered'), emoji: '📐' },
				{ key: 'meatChicken', label: $t('protein.chicken'), emoji: '🐔' },
				{ key: 'meatBeef', label: $t('protein.beef'), emoji: '🐄' },
				{ key: 'meatLamb', label: $t('protein.lamb'), emoji: '🐑' },
			],
		},
		{
			title: $t('category.sauce'),
			chips: [
				{ key: 'yoghurtSauce', label: $t('sauce.yoghurt'), emoji: '🥛' },
				{ key: 'garlicSauce', label: $t('sauce.garlic'), emoji: '🧄' },
				{ key: 'herbalSauce', label: $t('sauce.herbal'), emoji: '🌿' },
				{ key: 'cocktailSauce', label: $t('sauce.cocktail'), emoji: '🍹' },
				{ key: 'spicySauce', label: $t('sauce.spicy'), emoji: '🌶️' },
			],
		},
	]);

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

			// Fill the search box with the city name, but keep the coordinates
			// even if reverse geocoding fails.
			try {
				const response = await fetch(
					`https://nominatim.openstreetmap.org/reverse?format=json&lat=${userLatitude}&lon=${userLongitude}`,
				);
				const data = (await response.json()) as {
					address?: { city?: string; town?: string; village?: string };
				};
				if (data.address) {
					searchTerm = data.address.city || data.address.town || data.address.village || '';
				}
			} catch (geocodeError) {
				console.error('Reverse geocoding failed:', geocodeError);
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

	// Persist the search term and the filter selection between visits. Writes
	// are debounced: serializing into localStorage on every keystroke blocks
	// the main thread for no benefit.
	let persistTimer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		const term = searchTerm;
		const filterState = { sortBy, ...filters };
		clearTimeout(persistTimer);
		persistTimer = setTimeout(() => {
			setToStorage(STORAGE_KEYS.searchTerm, term);
			setToStorage(STORAGE_KEYS.filters, filterState);
		}, 300);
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

	// Results can be browsed as cards or on the map.
	let view = $state<'list' | 'map'>('list');
</script>

<header class="mb-6 flex items-center gap-4">
	<div
		class="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-primary-content shadow-lg shadow-primary/20"
	>
		<FluentEmojiStuffedFlatbread class="size-9" />
	</div>
	<div class="min-w-0">
		<h1 class="text-3xl font-black text-base-content sm:text-4xl">{$t('app.title')}</h1>
		<p class="text-sm text-base-content/60 sm:text-base">{$t('home.subtitle')}</p>
	</div>
</header>

<search>
	<form
		id="doener-search-form"
		method="POST"
		action="?/search"
		use:enhance={handleFormSubmit}
		aria-labelledby="search-heading"
		class="card surface mb-6"
	>
		<div class="card-body gap-4 p-4 md:p-6">
			<h2 id="search-heading" class="sr-only">{$t('search.find')}</h2>

			<div class="flex flex-col gap-2">
				<label for="location" class="text-sm font-semibold text-base-content/80">
					{$t('search.locationLabel')}
				</label>
				<div class="relative">
					<FluentLocation24Regular
						class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary"
					/>
					<input
						id="location"
						type="search"
						name="location"
						placeholder={$t('search.locationPlaceholder')}
						class="input input-lg w-full pl-12"
						bind:value={searchTerm}
						disabled={loading}
						autocomplete="off"
						autocapitalize="none"
						spellcheck="false"
						enterkeyhint="search"
					/>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					<button
						type="button"
						onclick={getUserLocation}
						disabled={gettingLocation || loading}
						class="btn btn-outline btn-sm gap-2"
					>
						{#if gettingLocation}
							<span class="loading loading-spinner loading-xs"></span>
						{:else}
							<FluentLocation24Regular class="size-4" />
						{/if}
						{$t(gettingLocation ? 'search.gettingLocation' : 'search.useLocation')}
					</button>
					{#if userLatitude !== null && userLongitude !== null}
						<span class="badge badge-success badge-soft badge-sm">
							{$t('search.usingLocation')}
						</span>
					{/if}
					{#if locationError}
						<span class="text-sm text-error" role="alert">{$t(locationError)}</span>
					{/if}
				</div>

				{#if userLatitude !== null && userLongitude !== null}
					<input type="hidden" name="latitude" value={userLatitude} />
					<input type="hidden" name="longitude" value={userLongitude} />
				{/if}
			</div>

			<div class="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
				<label for="sortBy" class="text-sm font-semibold text-base-content/80">
					{$t('search.rankBy')}
				</label>
				<select
					id="sortBy"
					name="sortBy"
					bind:value={sortBy}
					class="select w-full sm:w-64"
					disabled={loading}
				>
					{#each sortOptions as option (option.value)}
						<option
							value={option.value}
							disabled={option.value === 'distance' && userLatitude === null}
						>
							{option.label}
						</option>
					{/each}
				</select>
			</div>

			<details class="collapse collapse-arrow rounded-xl bg-base-200/60">
				<summary
					class="collapse-title flex min-h-0 items-center gap-2 py-2.5 text-sm font-semibold"
				>
					{$t('search.filters')}
					{#if activeFilterCount > 0}
						<span class="badge badge-primary badge-sm">{activeFilterCount}</span>
					{/if}
				</summary>
				<div class="collapse-content space-y-3 pt-1">
					{#each filterGroups as group (group.title)}
						<fieldset>
							<legend class="mb-1.5 text-xs font-bold tracking-wide text-base-content/50 uppercase">
								{group.title}
							</legend>
							<div class="flex flex-wrap gap-1.5">
								{#each group.chips as chip (chip.key)}
									<label
										class="flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary {filters[
											chip.key
										]
											? 'bg-primary/15 text-primary ring-1 ring-primary/30'
											: 'bg-base-200 text-base-content/70 hover:bg-base-300'}"
									>
										<input
											type="checkbox"
											name={chip.key}
											checked={filters[chip.key]}
											onchange={(event) => (filters[chip.key] = event.currentTarget.checked)}
											class="sr-only"
										/>
										<span aria-hidden="true">{chip.emoji}</span>
										{chip.label}
									</label>
								{/each}
							</div>
						</fieldset>
					{/each}
				</div>
			</details>

			<button
				type="submit"
				class="btn btn-primary btn-lg w-full gap-2"
				disabled={loading || (searchTerm.length < 2 && userLatitude === null)}
			>
				{#if loading}
					<span class="loading loading-spinner loading-md"></span>
				{:else}
					<FluentEmojiStuffedFlatbread class="size-6" />
				{/if}
				<span>{$t('search.find')}</span>
				<FluentArrowRight24Regular class="size-5" />
			</button>

			<a href="/random" class="btn btn-ghost btn-sm self-center gap-2">
				<span aria-hidden="true">🎲</span>
				{$t('search.random')}
			</a>

			{#if form?.error}
				<div class="alert alert-error" role="alert">
					<span>{form.error}</span>
				</div>
			{/if}
		</div>
	</form>
</search>

<!-- Search Results -->
{#if !loading && searchResults.length > 0}
	<section class="mt-8" aria-label={$t('search.results')}>
		<div class="mb-4 flex flex-wrap items-center justify-between gap-2">
			<h2 class="text-xl font-bold text-base-content">
				{$t(searchResults.length === 1 ? 'search.resultFound' : 'search.resultsFound', {
					count: searchResults.length,
				})}
			</h2>
			<div class="flex flex-wrap items-center gap-2">
				<span class="badge badge-outline">
					{$t('search.rankedBy', { ranking: activeRankingLabel })}
				</span>
				<div class="join" role="group" aria-label={$t('map.view')}>
					<button
						type="button"
						class="btn btn-sm join-item"
						class:btn-primary={view === 'list'}
						aria-pressed={view === 'list'}
						onclick={() => (view = 'list')}
					>
						{$t('map.listView')}
					</button>
					<button
						type="button"
						class="btn btn-sm join-item"
						class:btn-primary={view === 'map'}
						aria-pressed={view === 'map'}
						onclick={() => (view = 'map')}
					>
						{$t('map.mapView')}
					</button>
				</div>
			</div>
		</div>

		{#if view === 'map'}
			{#await import('#lib/components/maps/DiscoveryMap.svelte')}
				<div
					class="flex h-[420px] items-center justify-center rounded-2xl border border-base-300 bg-base-200/60"
				>
					<span class="loading loading-ring loading-lg text-primary"></span>
					<span class="sr-only">{$t('map.loading')}</span>
				</div>
			{:then { default: DiscoveryMap }}
				<DiscoveryMap restaurants={searchResults} />
			{:catch}
				<div class="alert alert-error" role="alert">
					<span>{$t('map.loadError')}</span>
				</div>
			{/await}
		{:else}
			<div class="grid gap-4 lg:grid-cols-2">
				{#each searchResults as restaurant, index (restaurant.id)}
					<DoenerCard {restaurant} position={index + 1} rankingLabel={activeRankingLabel} />
				{/each}
			</div>
		{/if}
	</section>
{/if}

<!-- Empty State -->
{#if showEmptyState}
	<div class="card surface">
		<div class="card-body items-center justify-center gap-4 py-16 text-center">
			<div class="text-8xl" aria-hidden="true">😢</div>
			<h2 class="text-2xl font-bold text-base-content">{$t('search.noResultsTitle')}</h2>
			<p class="max-w-md text-base-content/70">{$t('search.noResultsBody')}</p>
		</div>
	</div>
{/if}
