<!-- src/routes/(authorized)/my-reviews/+page.svelte -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import FluentFood20Filled from '~icons/fluent/food-20-filled';
	import FluentStar20Filled from '~icons/fluent/star-20-filled';
	import FluentLocation20Filled from '~icons/fluent/location-20-filled';
	import type { PageData } from './$types';
	import { formatDate } from '#lib/utils/format';
	import { t } from '#lib/i18n';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	let deleteDialog = $state<HTMLDialogElement>();
	let pendingDelete = $state<{ id: number; name: string } | null>(null);

	function askDelete(review: { id: number; restaurant: { name: string } }) {
		pendingDelete = { id: review.id, name: review.restaurant.name };
		deleteDialog?.showModal();
	}

	const CATEGORY_LABELS = ['Sub Average', 'Average', 'Good', 'Very Good', 'Excellent'];
	const CATEGORY_EMOJIS = ['😕', '😐', '🙂', '😊', '🤩'];

	function getCategoryLabel(rating: number): string {
		return CATEGORY_LABELS[rating - 1] ?? 'N/A';
	}

	function getCategoryEmoji(rating: number): string {
		return CATEGORY_EMOJIS[rating - 1] ?? '❓';
	}

	function ratingTone(rating: number) {
		if (rating >= 5) return { badge: 'badge-success', text: 'text-success' };
		if (rating >= 4) return { badge: 'badge-info', text: 'text-info' };
		if (rating >= 3) return { badge: 'badge-warning', text: 'text-warning' };
		return { badge: 'badge-error', text: 'text-error' };
	}
</script>

<svelte:head>
	<title>My Reviews - Döner Rating</title>
</svelte:head>

<header class="mb-6 flex flex-wrap items-center gap-3">
	<div class="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
		<FluentFood20Filled class="size-6" />
	</div>
	<div class="min-w-0 flex-1">
		<h1 class="text-2xl font-black text-base-content">My Döner Reviews</h1>
		<p class="text-sm text-base-content/60">
			You've contributed {data.reviews.length} review{data.reviews.length !== 1 ? 's' : ''}
		</p>
	</div>
</header>

{#snippet categoryChip(label: string, value: number)}
	<div class="rounded-lg bg-base-200 px-2.5 py-2">
		<div class="text-xs text-base-content/50">{label}</div>
		<div class="mt-0.5 flex items-center gap-1.5 text-sm font-semibold {ratingTone(value).text}">
			<span aria-hidden="true">{getCategoryEmoji(value)}</span>
			<span>{getCategoryLabel(value)}</span>
		</div>
	</div>
{/snippet}

{#if data.reviews.length === 0}
	<div class="card surface">
		<div class="card-body items-center justify-center gap-4 py-16 text-center">
			<div
				class="flex size-16 items-center justify-center rounded-2xl bg-primary/15 text-4xl"
				aria-hidden="true"
			>
				🥙
			</div>
			<h2 class="text-xl font-bold text-base-content">No reviews yet</h2>
			<p class="max-w-md text-sm text-base-content/60">
				Start contributing to the community by reviewing döner spots!
			</p>
			<a href={resolve('/')} class="btn btn-primary mt-2">
				<FluentFood20Filled class="size-5" />
				Find Döner Spots
			</a>
		</div>
	</div>
{:else}
	<div class="grid gap-4 lg:grid-cols-2">
		{#each data.reviews as review (review.id)}
			<div class="defer-render flex min-w-0 flex-col gap-2 [--defer-size:12rem]">
				<a
					href={resolve('/doener/[id]', { id: String(review.restaurant.id) })}
					class="card surface group flex-1 transition-colors hover:border-primary/50"
				>
					<div class="card-body gap-4 p-4">
						<div class="flex items-start gap-4">
							<!-- Review Image -->
							<div class="size-20 shrink-0 overflow-hidden rounded-xl bg-base-200 sm:size-24">
								{#if review.imageUrl}
									<img
										src={review.imageUrl}
										alt="Döner from {review.restaurant.name}"
										width="1024"
										height="1024"
										loading="lazy"
										decoding="async"
										class="size-full object-cover"
									/>
								{:else}
									<div
										class="flex size-full items-center justify-center text-4xl"
										aria-hidden="true"
									>
										🥙
									</div>
								{/if}
							</div>

							<!-- Review Info -->
							<div class="min-w-0 flex-1">
								<div class="flex items-start justify-between gap-3">
									<div class="min-w-0">
										<h2
											class="line-clamp-2 text-lg font-bold break-words text-base-content transition-colors group-hover:text-primary"
										>
											{review.restaurant.name}
										</h2>
										<div class="mt-1 flex items-center gap-1.5 text-sm text-base-content/60">
											<FluentLocation20Filled
												class="size-4 shrink-0 text-primary"
												aria-hidden="true"
											/>
											<span class="break-words">
												{review.restaurant.city}, {review.restaurant.country}
											</span>
										</div>
										<p class="mt-1 text-xs text-base-content/50">
											Reviewed on {formatDate(review.createdAt)}
										</p>
									</div>

									<!-- Overall Rating -->
									<span class="badge badge-lg shrink-0 gap-1 {ratingTone(review.rating).badge}">
										<FluentStar20Filled class="size-4" aria-hidden="true" />
										{review.rating}/5
									</span>
								</div>
							</div>
						</div>

						<!-- Category Ratings -->
						<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
							{@render categoryChip('Meat', review.meatRating)}
							{@render categoryChip('Bread', review.breadRating)}
							{@render categoryChip('Veggies', review.veggiesRating)}
							{@render categoryChip('Sauce', review.sauceRating)}
						</div>

						<!-- Döner Characteristics (from this specific review) -->
						<div class="flex flex-wrap gap-1.5">
							{#if review.meatChicken}<span class="badge badge-outline badge-sm">
									🐔 Chicken
								</span>{/if}
							{#if review.meatBeef}<span class="badge badge-outline badge-sm">🐄 Beef</span>{/if}
							{#if review.meatLamb}<span class="badge badge-outline badge-sm">🐑 Lamb</span>{/if}
							{#if review.meatStyle}<span class="badge badge-outline badge-sm">
									🥩 {review.meatStyle === 'minced' ? 'Minced' : 'Layered'}
								</span>{/if}
							{#if review.breadShape}<span class="badge badge-outline badge-sm">
									🍞 {review.breadShape}
								</span>{/if}
							{#if review.breadSesameSeeds}<span class="badge badge-outline badge-sm">
									🌰 Sesame
								</span>{/if}
							{#if review.hasHerbalSauce}<span class="badge badge-outline badge-sm">
									🌿 Herbal
								</span>{/if}
							{#if review.hasYoghurtSauce}<span class="badge badge-outline badge-sm">
									🥛 Yoghurt
								</span>{/if}
							{#if review.hasGarlicSauce}<span class="badge badge-outline badge-sm">
									🧄 Garlic
								</span>{/if}
							{#if review.hasCocktailSauce}<span class="badge badge-outline badge-sm">
									🍹 Cocktail
								</span>{/if}
							{#if review.hasSpicySauce}<span class="badge badge-outline badge-sm">
									🌶️ Spicy
								</span>{/if}
							{#if review.doenerSize}<span class="badge badge-outline badge-sm">
									📏 {review.doenerSize}
								</span>{/if}
							{#if review.price}<span class="badge badge-outline badge-sm">
									💰 €{review.price.toFixed(2)}
								</span>{/if}
						</div>

						<!-- Review Description -->
						{#if review.description}
							<p class="rounded-lg bg-base-200 p-3 text-sm leading-relaxed text-base-content/70">
								"{review.description}"
							</p>
						{/if}
					</div>
				</a>
				<div class="flex justify-end gap-2">
					<a
						href="/doener/{review.restaurantId}/review"
						aria-label={`${$t('myReviews.edit')}: ${review.restaurant.name}`}
						class="btn btn-sm btn-outline"
					>
						✏️ {$t('myReviews.edit')}
					</a>
					<button
						type="button"
						class="btn btn-sm btn-error btn-outline"
						aria-label={`${$t('myReviews.delete')}: ${review.restaurant.name}`}
						onclick={() => askDelete(review)}
					>
						🗑️ {$t('myReviews.delete')}
					</button>
				</div>
			</div>
		{/each}
	</div>
{/if}

<!-- Delete confirmation -->
<dialog bind:this={deleteDialog} class="modal" aria-labelledby="delete-review-title">
	<div class="modal-box">
		<h2 id="delete-review-title" class="text-lg font-bold text-base-content">
			{$t('myReviews.deleteTitle')}
		</h2>
		<p class="mt-2 text-sm text-base-content/60">
			{$t('myReviews.deleteBody', { name: pendingDelete?.name ?? '' })}
		</p>
		<form method="POST" action="?/delete" class="modal-action">
			<input type="hidden" name="reviewId" value={pendingDelete?.id ?? ''} />
			<button type="button" class="btn btn-sm" onclick={() => deleteDialog?.close()}>
				{$t('common.cancel')}
			</button>
			<button type="submit" class="btn btn-error btn-sm">{$t('common.remove')}</button>
		</form>
	</div>
	<form method="dialog" class="modal-backdrop">
		<button>{$t('common.close')}</button>
	</form>
</dialog>
