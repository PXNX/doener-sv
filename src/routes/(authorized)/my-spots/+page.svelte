<!-- src/routes/(authorized)/my-spots/+page.svelte -->
<script lang="ts">
	import type { PageData } from './$types';
	import { t } from '#lib/i18n';
	import { formatDate } from '#lib/utils/format';
	import FluentLocation20Filled from '~icons/fluent/location-20-filled';
	import FluentStar20Filled from '~icons/fluent/star-20-filled';
	import FluentAdd24Regular from '~icons/fluent/add-24-regular';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	function ratingTone(rating: number) {
		if (rating >= 4.5) return 'badge-success';
		if (rating >= 3.5) return 'badge-info';
		if (rating >= 2.5) return 'badge-warning';
		return 'badge-error';
	}
</script>

<svelte:head>
	<title>{$t('mySpots.title')} - {$t('app.title')}</title>
	<meta name="description" content={$t('mySpots.subtitle')} />
</svelte:head>

<header class="mb-6 flex flex-wrap items-center gap-3">
	<div class="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
		<FluentLocation20Filled class="size-6" />
	</div>
	<div class="min-w-0 flex-1">
		<h1 class="text-2xl font-black text-base-content">{$t('mySpots.title')}</h1>
		<p class="text-sm text-base-content/60">
			{$t('mySpots.subtitle')} · {$t('mySpots.count', { count: data.spots.length })}
		</p>
	</div>
</header>

{#if data.spots.length === 0}
	<div class="card surface">
		<div class="card-body items-center justify-center gap-4 py-16 text-center">
			<div
				class="flex size-16 items-center justify-center rounded-2xl bg-primary/15 text-4xl"
				aria-hidden="true"
			>
				🥙
			</div>
			<h2 class="text-xl font-bold text-base-content">{$t('mySpots.emptyTitle')}</h2>
			<p class="max-w-md text-sm text-base-content/60">{$t('mySpots.emptyBody')}</p>
			<a href="/doener/create" class="btn btn-primary mt-2">
				<FluentAdd24Regular class="size-5" />
				{$t('mySpots.add')}
			</a>
		</div>
	</div>
{:else}
	<div class="grid gap-4 lg:grid-cols-2">
		{#each data.spots as spot (spot.id)}
			<a
				href="/doener/{spot.id}"
				class="card surface group transition-colors hover:border-primary/50"
			>
				<div class="card-body gap-3 p-4">
					<div class="flex items-start gap-4">
						<div class="size-20 shrink-0 overflow-hidden rounded-xl bg-base-200 sm:size-24">
							{#if spot.imageUrl}
								<img
									src={spot.imageUrl}
									alt="Döner from {spot.name}"
									width="1024"
									height="1024"
									loading="lazy"
									decoding="async"
									class="size-full object-cover"
								/>
							{:else}
								<div class="flex size-full items-center justify-center text-4xl" aria-hidden="true">
									🥙
								</div>
							{/if}
						</div>

						<div class="min-w-0 flex-1">
							<div class="flex items-start justify-between gap-3">
								<div class="min-w-0">
									<h2
										class="line-clamp-2 text-lg font-bold break-words text-base-content transition-colors group-hover:text-primary"
									>
										{spot.name}
									</h2>
									<div class="mt-1 flex items-center gap-1.5 text-sm text-base-content/60">
										<FluentLocation20Filled
											class="size-4 shrink-0 text-primary"
											aria-hidden="true"
										/>
										<span class="break-words">{spot.city}, {spot.country}</span>
									</div>
									<p class="mt-1 text-xs text-base-content/50">
										{$t('mySpots.addedOn', { date: formatDate(spot.createdAt) })}
									</p>
								</div>

								{#if spot.averageRating !== null}
									<span
										class="badge badge-lg shrink-0 gap-1 {ratingTone(spot.averageRating)}"
										title={$t('profile.statAverage')}
									>
										<FluentStar20Filled class="size-4" aria-hidden="true" />
										{spot.averageRating.toFixed(1)}
									</span>
								{:else}
									<span class="badge badge-ghost badge-lg shrink-0">
										{$t('mySpots.noRating')}
									</span>
								{/if}
							</div>
						</div>
					</div>

					<div class="flex flex-wrap gap-1.5">
						<span class="badge badge-outline badge-sm">
							{spot.reviewCount === 1
								? $t('mySpots.reviewOne')
								: $t('mySpots.reviews', { count: spot.reviewCount })}
						</span>
					</div>
				</div>
			</a>
		{/each}
	</div>
{/if}
