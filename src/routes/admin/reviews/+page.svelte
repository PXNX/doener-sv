<!-- src/routes/admin/reviews/+page.svelte -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate } from '#lib/utils/format';
	import FluentChat24Regular from '~icons/fluent/chat-24-regular';
	import FluentDelete24Regular from '~icons/fluent/delete-24-regular';
	import FluentEye24Regular from '~icons/fluent/eye-24-regular';
	import FluentLocation20Filled from '~icons/fluent/location-20-filled';
	import FluentStar20Filled from '~icons/fluent/star-20-filled';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	type Review = PageData['reviews'][number];

	let deleteDialog = $state<HTMLDialogElement>();
	let deleteTarget = $state<Review | null>(null);

	function askDelete(review: Review) {
		deleteTarget = review;
		deleteDialog?.showModal();
	}
</script>

<svelte:head>
	<title>Admin - Manage Reviews</title>
</svelte:head>

<header class="mb-6 flex flex-wrap items-center gap-3">
	<div class="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
		<FluentChat24Regular class="size-6" />
	</div>
	<div class="min-w-0">
		<div class="flex flex-wrap items-center gap-2">
			<h1 class="text-2xl font-black">Reviews</h1>
			<span class="badge badge-primary badge-sm">Admin</span>
		</div>
		<p class="text-sm text-base-content/60">
			{data.reviews.length} review{data.reviews.length !== 1 ? 's' : ''} in the database
		</p>
	</div>
</header>

{#snippet overallRating(review: Review)}
	<span class="badge badge-warning gap-1">
		<FluentStar20Filled class="size-3.5" />
		{review.rating}
	</span>
{/snippet}

{#snippet categoryRatings(review: Review)}
	<span class="badge badge-error badge-outline badge-xs">Meat {review.meatRating}/5</span>
	<span class="badge badge-warning badge-outline badge-xs">Bread {review.breadRating}/5</span>
	<span class="badge badge-success badge-outline badge-xs">Veggies {review.veggiesRating}/5</span>
	<span class="badge badge-info badge-outline badge-xs">Sauce {review.sauceRating}/5</span>
{/snippet}

{#if data.reviews.length === 0}
	<div class="card surface">
		<div class="card-body items-center gap-3 py-12 text-center">
			<FluentChat24Regular class="size-10 text-primary" />
			<h2 class="text-lg font-bold">No reviews yet</h2>
			<p class="max-w-sm text-sm text-base-content/60">
				Reviews from the community will show up here. Start by exploring the map.
			</p>
			<a href="/" class="btn btn-primary btn-sm">Discover döner</a>
		</div>
	</div>
{:else}
	<!-- Desktop: data table -->
	<div class="card surface hidden overflow-hidden lg:block">
		<div class="overflow-x-auto">
			<table class="table table-zebra">
				<thead>
					<tr>
						<th scope="col">Restaurant</th>
						<th scope="col">Rating</th>
						<th scope="col">Review</th>
						<th scope="col">Reviewer</th>
						<th scope="col" class="text-right">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each data.reviews as review (review.id)}
						<tr>
							<td>
								<div class="flex items-center gap-3">
									{#if review.imageUrl}
										<img
											src={review.imageUrl}
											alt="Döner at {review.restaurant.name}"
											width="1024"
											height="1024"
											loading="lazy"
											decoding="async"
											class="size-10 shrink-0 rounded-lg object-cover"
										/>
									{:else}
										<div
											class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-base-300 text-lg"
											aria-hidden="true"
										>
											🥙
										</div>
									{/if}
									<div class="min-w-0">
										<a href="/doener/{review.restaurant.id}" class="link-hover link font-semibold">
											{review.restaurant.name}
										</a>
										<div class="flex items-center gap-1 text-xs text-base-content/60">
											<FluentLocation20Filled class="size-3.5 shrink-0" />
											<span class="truncate">
												{review.restaurant.city}, {review.restaurant.country}
											</span>
										</div>
									</div>
								</div>
							</td>
							<td>
								<div class="flex flex-col items-start gap-1">
									{@render overallRating(review)}
									<div class="flex flex-wrap gap-1">{@render categoryRatings(review)}</div>
								</div>
							</td>
							<td class="max-w-xs">
								{#if review.description}
									<p class="line-clamp-2 text-sm text-base-content/70">{review.description}</p>
								{:else}
									<span class="text-xs text-base-content/40">No comment</span>
								{/if}
							</td>
							<td>
								<div class="text-sm">{review.user.name}</div>
								<div class="text-xs text-base-content/60">{review.user.email}</div>
								<time class="text-xs text-base-content/50" datetime={review.createdAt}>
									{formatDate(review.createdAt)}
								</time>
							</td>
							<td class="text-right">
								<div class="flex justify-end gap-1">
									<a
										href="/doener/{review.restaurant.id}"
										class="btn btn-ghost btn-xs btn-square"
										aria-label="View {review.restaurant.name}"
										title="View"
									>
										<FluentEye24Regular class="size-4" />
									</a>
									<button
										type="button"
										class="btn btn-ghost btn-xs btn-square text-error"
										aria-label="Delete review by {review.user.name}"
										title="Delete"
										onclick={() => askDelete(review)}
									>
										<FluentDelete24Regular class="size-4" />
									</button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>

	<!-- Mobile: compact cards -->
	<div class="space-y-3 lg:hidden">
		{#each data.reviews as review (review.id)}
			<article class="card surface defer-render [--defer-size:10rem]">
				<div class="card-body gap-3 p-4">
					<div class="flex gap-3">
						{#if review.imageUrl}
							<img
								src={review.imageUrl}
								alt="Döner at {review.restaurant.name}"
								width="1024"
								height="1024"
								loading="lazy"
								decoding="async"
								class="size-16 shrink-0 rounded-xl object-cover"
							/>
						{:else}
							<div
								class="flex size-16 shrink-0 items-center justify-center rounded-xl bg-base-300 text-2xl"
								aria-hidden="true"
							>
								🥙
							</div>
						{/if}
						<div class="min-w-0 flex-1">
							<h2 class="truncate font-bold">{review.restaurant.name}</h2>
							<p class="flex items-center gap-1 text-sm text-base-content/60">
								<FluentLocation20Filled class="size-4 shrink-0" />
								<span class="truncate">
									{review.restaurant.city}, {review.restaurant.country}
								</span>
							</p>
							<div class="mt-1">{@render overallRating(review)}</div>
						</div>
					</div>

					<div class="flex flex-wrap gap-1">{@render categoryRatings(review)}</div>

					{#if review.description}
						<p class="line-clamp-3 rounded-lg bg-base-200/60 p-2 text-sm text-base-content/70">
							{review.description}
						</p>
					{/if}

					<p class="text-xs text-base-content/60">
						By {review.user.name} on
						<time datetime={review.createdAt}>{formatDate(review.createdAt)}</time>
					</p>

					<div class="flex flex-wrap gap-2 border-t border-base-300 pt-3">
						<a href="/doener/{review.restaurant.id}" class="btn btn-ghost btn-sm">View</a>
						<button
							type="button"
							class="btn btn-outline btn-error btn-sm"
							aria-label="Delete review by {review.user.name}"
							onclick={() => askDelete(review)}
						>
							<FluentDelete24Regular class="size-4" />
							Delete
						</button>
					</div>
				</div>
			</article>
		{/each}
	</div>
{/if}

<dialog bind:this={deleteDialog} class="modal" aria-labelledby="delete-review-title">
	<div class="modal-box">
		<h3 id="delete-review-title" class="text-lg font-bold">Delete review?</h3>
		<p class="py-2 text-sm text-base-content/70">
			{#if deleteTarget}
				The review by {deleteTarget.user.name} for "{deleteTarget.restaurant.name}" will be
				permanently deleted. This cannot be undone.
			{/if}
		</p>
		<form
			method="POST"
			action="?/delete"
			use:enhance
			class="modal-action"
			onsubmit={() => deleteDialog?.close()}
		>
			<input type="hidden" name="reviewId" value={deleteTarget?.id ?? ''} />
			<button type="button" class="btn btn-ghost" onclick={() => deleteDialog?.close()}>
				Cancel
			</button>
			<button type="submit" class="btn btn-error">
				<FluentDelete24Regular class="size-4" />
				Delete review
			</button>
		</form>
	</div>
	<form method="dialog" class="modal-backdrop">
		<button aria-label="Close dialog">close</button>
	</form>
</dialog>
