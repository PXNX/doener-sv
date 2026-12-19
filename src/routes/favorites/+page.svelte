<!-- src/routes/favorites/+page.svelte -->
<script lang="ts">
	import { browser } from '$app/env';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { invalidateAll } from '$app/navigation';
	import FluentEmojiGlowingStar from '~icons/fluent-emoji/glowing-star';
	import FluentFood20Filled from '~icons/fluent/food-20-filled';
	import FluentArrowRight24Regular from '~icons/fluent/arrow-right-24-regular';
	import FluentDelete24Regular from '~icons/fluent/delete-24-regular';
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n';
	import DoenerCard from '#lib/components/DoenerCard.svelte';
	import type { DoenerRestaurantResult } from '#lib/types';
	import { readLocalFavorites, writeLocalFavorites } from '#lib/client/favorites';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// Guests: localStorage ids and cards fetched after mount.
	let guestFavorites = $state<number[]>([]);
	let guestRestaurants = $state<DoenerRestaurantResult[]>([]);
	let guestLoading = $state(true);

	let loadError = $state(false);
	let clearDialog = $state<HTMLDialogElement>();

	const signedIn = $derived(Boolean(page.data.user));
	// Signed-in favorites are account data and come with the page load; after
	// a merge or clear, invalidateAll() refreshes them.
	const favorites = $derived(signedIn ? (data.favoriteIds ?? []) : guestFavorites);
	const restaurants = $derived(signedIn ? (data.restaurants ?? []) : guestRestaurants);
	const isLoading = $derived(!signedIn && guestLoading);

	async function fetchFavoriteRestaurants(favoriteIds: number[]) {
		if (favoriteIds.length === 0) {
			guestLoading = false;
			guestRestaurants = [];
			return;
		}

		try {
			const response = await fetch(`/api/favorites?ids=${favoriteIds.join(',')}`);
			if (response.ok) {
				const data = await response.json();
				guestRestaurants = data.restaurants || [];
			} else {
				loadError = true;
			}
		} catch (error) {
			console.error('Failed to fetch favorite restaurants:', error);
			loadError = true;
		} finally {
			guestLoading = false;
		}
	}

	async function clearAllFavorites() {
		if (signedIn) {
			try {
				const response = await fetch('/api/favorites', { method: 'DELETE' });
				if (!response.ok) throw new Error(`Clear failed: ${response.status}`);
				await invalidateAll();
			} catch (error) {
				console.error('Failed to clear favorites:', error);
				loadError = true;
				clearDialog?.close();
				return;
			}
		} else {
			writeLocalFavorites([]);
			guestFavorites = [];
			guestRestaurants = [];
		}
		clearDialog?.close();
	}

	onMount(() => {
		if (!browser) return;
		// Signed-in favorites come with the page load; the root layout merges
		// guest favorites into the account and refreshes the data. Guests read
		// their ids from localStorage and fetch the cards here.
		if (!page.data.user) {
			const loadedFavorites = readLocalFavorites();
			guestFavorites = loadedFavorites;
			void fetchFavoriteRestaurants(loadedFavorites);
		}
	});
</script>

<svelte:head>
	<title>{$t('favorites.heading')} - {$t('app.title')}</title>
	<meta name="description" content={$t('favorites.heading')} />
</svelte:head>

<header class="mb-6 flex flex-wrap items-center gap-3">
	<div class="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
		<FluentEmojiGlowingStar class="size-6" />
	</div>
	<div class="min-w-0 flex-1">
		<h1 class="text-2xl font-black text-base-content">{$t('favorites.heading')}</h1>
		<p class="text-sm text-base-content/60">
			{$t('favorites.count', { count: restaurants.length })}
		</p>
	</div>
	{#if restaurants.length > 0}
		<button
			onclick={() => clearDialog?.showModal()}
			class="btn btn-error btn-sm btn-outline"
			aria-haspopup="dialog"
		>
			<FluentDelete24Regular class="size-4" />
			{$t('favorites.clearAll')}
		</button>
	{/if}
</header>

<!-- Loading State -->
{#if isLoading}
	<div class="card surface">
		<div class="card-body items-center gap-3 py-10">
			<span class="loading loading-ring loading-md text-primary"></span>
			<span class="text-sm font-medium text-base-content/70">{$t('favorites.loading')}</span>
		</div>
	</div>
{/if}

<!-- Error State -->
{#if !isLoading && loadError}
	<div class="alert alert-error">
		<span>{$t('favorites.loadError')}</span>
	</div>
{/if}

<!-- Restaurant Cards -->
{#if !isLoading && !loadError && restaurants.length > 0}
	<div class="grid gap-4 lg:grid-cols-2">
		{#each restaurants as restaurant (restaurant.id)}
			<DoenerCard {restaurant} />
		{/each}
	</div>
{/if}

<!-- Empty State -->
{#if !isLoading && !loadError && restaurants.length === 0}
	<div class="card surface">
		<div class="card-body items-center justify-center gap-4 py-16 text-center">
			<div
				class="flex size-16 items-center justify-center rounded-2xl bg-primary/15 text-4xl"
				aria-hidden="true"
			>
				😢
			</div>
			<h2 class="text-xl font-bold text-base-content">{$t('favorites.emptyTitle')}</h2>
			<p class="max-w-md text-sm text-base-content/60">
				{$t('favorites.emptyBody')}
			</p>
			<a href={resolve('/')} class="btn btn-primary mt-2">
				<FluentFood20Filled class="size-5" />
				{$t('favorites.findSpots')}
				<FluentArrowRight24Regular class="size-5" />
			</a>
		</div>
	</div>
{/if}

<!-- Clear all confirmation -->
<dialog bind:this={clearDialog} class="modal" aria-labelledby="clear-favorites-title">
	<div class="modal-box">
		<h2 id="clear-favorites-title" class="text-lg font-bold text-base-content">
			{$t('favorites.clearTitle')}
		</h2>
		<p class="mt-2 text-sm text-base-content/60">
			{$t('favorites.clearBody', { count: favorites.length })}
		</p>
		<div class="modal-action">
			<button class="btn btn-sm" onclick={() => clearDialog?.close()}>
				{$t('common.cancel')}
			</button>
			<button class="btn btn-error btn-sm" onclick={clearAllFavorites}>
				{$t('favorites.clearAll')}
			</button>
		</div>
	</div>
	<form method="dialog" class="modal-backdrop">
		<button>{$t('common.close')}</button>
	</form>
</dialog>
