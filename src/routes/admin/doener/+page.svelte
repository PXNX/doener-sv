<!-- src/routes/admin/doener/+page.svelte -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate } from '#lib/utils/format';
	import FluentDelete24Regular from '~icons/fluent/delete-24-regular';
	import FluentEdit24Regular from '~icons/fluent/edit-24-regular';
	import FluentEye24Regular from '~icons/fluent/eye-24-regular';
	import FluentFood24Regular from '~icons/fluent/food-24-regular';
	import FluentLocation20Filled from '~icons/fluent/location-20-filled';
	import FluentStar20Filled from '~icons/fluent/star-20-filled';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	type Restaurant = PageData['restaurants'][number];

	let deleteDialog = $state<HTMLDialogElement>();
	let deleteTarget = $state<Restaurant | null>(null);

	function askDelete(restaurant: Restaurant) {
		deleteTarget = restaurant;
		deleteDialog?.showModal();
	}
</script>

<svelte:head>
	<title>Admin - Manage Döner Listings</title>
</svelte:head>

<header class="mb-6 flex flex-wrap items-center gap-3">
	<div class="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
		<FluentFood24Regular class="size-6" />
	</div>
	<div class="min-w-0">
		<div class="flex flex-wrap items-center gap-2">
			<h1 class="text-2xl font-black">Döner Listings</h1>
			<span class="badge badge-primary badge-sm">Admin</span>
		</div>
		<p class="text-sm text-base-content/60">
			{data.restaurants.length} listing{data.restaurants.length !== 1 ? 's' : ''} in the database
		</p>
	</div>
</header>

{#snippet ratingBadges(restaurant: Restaurant)}
	<div class="flex flex-wrap items-center gap-1">
		{#if restaurant.averageRating}
			<span class="badge badge-warning gap-1">
				<FluentStar20Filled class="size-3.5" />
				{restaurant.averageRating.toFixed(1)}
			</span>
		{:else}
			<span class="badge badge-ghost">Unrated</span>
		{/if}
		<span class="badge badge-ghost">
			{restaurant.reviewCount} review{restaurant.reviewCount !== 1 ? 's' : ''}
		</span>
	</div>
{/snippet}

{#snippet attributeBadges(restaurant: Restaurant)}
	<span class="badge badge-warning badge-outline badge-xs">{restaurant.breadShape}</span>
	{#if restaurant.breadHasSesame}
		<span class="badge badge-warning badge-outline badge-xs">Sesame</span>
	{/if}
	{#if restaurant.breadFluffyInside}
		<span class="badge badge-warning badge-outline badge-xs">Fluffy</span>
	{/if}
	{#if restaurant.breadCrispyOutside}
		<span class="badge badge-warning badge-outline badge-xs">Crispy</span>
	{/if}
	<span class="badge badge-error badge-outline badge-xs">{restaurant.meatType}</span>
	<span class="badge badge-error badge-outline badge-xs">{restaurant.meatProtein}</span>
	<span class="badge badge-error badge-outline badge-xs">{restaurant.meatSeasoning}</span>
	{#if restaurant.onionLevel}
		<span class="badge badge-success badge-outline badge-xs">{restaurant.onionLevel} onions</span>
	{/if}
	{#if restaurant.krautLevel}
		<span class="badge badge-success badge-outline badge-xs">{restaurant.krautLevel} kraut</span>
	{/if}
	{#if restaurant.hasYoghurtSauce}
		<span class="badge badge-info badge-outline badge-xs">Yoghurt</span>
	{/if}
	{#if restaurant.hasGarlicSauce}
		<span class="badge badge-info badge-outline badge-xs">Garlic</span>
	{/if}
{/snippet}

{#if data.restaurants.length === 0}
	<div class="card surface">
		<div class="card-body items-center gap-3 py-12 text-center">
			<FluentFood24Regular class="size-10 text-primary" />
			<h2 class="text-lg font-bold">No döner listings yet</h2>
			<p class="max-w-sm text-sm text-base-content/60">
				Listings added by the community will show up here. Start by exploring the map.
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
						<th scope="col">Listing</th>
						<th scope="col">Rating</th>
						<th scope="col">Attributes</th>
						<th scope="col">Added by</th>
						<th scope="col" class="text-right">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each data.restaurants as restaurant (restaurant.id)}
						<tr>
							<td>
								<div class="flex items-center gap-3">
									{#if restaurant.imageUrl}
										<img
											src={restaurant.imageUrl}
											alt="Döner at {restaurant.name}"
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
										<a href="/doener/{restaurant.id}" class="link-hover link font-semibold">
											{restaurant.name}
										</a>
										<div class="flex items-center gap-1 text-xs text-base-content/60">
											<FluentLocation20Filled class="size-3.5 shrink-0" />
											<span class="truncate">{restaurant.city}, {restaurant.country}</span>
										</div>
									</div>
								</div>
							</td>
							<td>{@render ratingBadges(restaurant)}</td>
							<td>
								<div class="flex max-w-xs flex-wrap gap-1">
									{@render attributeBadges(restaurant)}
								</div>
							</td>
							<td>
								<div class="text-sm">{restaurant.addedBy.name}</div>
								<div class="text-xs text-base-content/60">{restaurant.addedBy.email}</div>
								<time class="text-xs text-base-content/50" datetime={restaurant.createdAt}>
									{formatDate(restaurant.createdAt)}
								</time>
							</td>
							<td class="text-right">
								<div class="flex justify-end gap-1">
									<a
										href="/doener/{restaurant.id}"
										class="btn btn-ghost btn-xs btn-square"
										aria-label="View {restaurant.name}"
										title="View"
									>
										<FluentEye24Regular class="size-4" />
									</a>
									<a
										href="/doener/{restaurant.id}/edit"
										class="btn btn-ghost btn-xs btn-square"
										aria-label="Edit {restaurant.name}"
										title="Edit"
									>
										<FluentEdit24Regular class="size-4" />
									</a>
									<button
										type="button"
										class="btn btn-ghost btn-xs btn-square text-error"
										aria-label="Delete {restaurant.name}"
										title="Delete"
										onclick={() => askDelete(restaurant)}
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
		{#each data.restaurants as restaurant (restaurant.id)}
			<article class="card surface defer-render [--defer-size:10rem]">
				<div class="card-body gap-3 p-4">
					<div class="flex gap-3">
						{#if restaurant.imageUrl}
							<img
								src={restaurant.imageUrl}
								alt="Döner at {restaurant.name}"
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
							<h2 class="truncate font-bold">{restaurant.name}</h2>
							<p class="flex items-center gap-1 text-sm text-base-content/60">
								<FluentLocation20Filled class="size-4 shrink-0" />
								<span class="truncate">{restaurant.city}, {restaurant.country}</span>
							</p>
							<div class="mt-1">{@render ratingBadges(restaurant)}</div>
						</div>
					</div>

					<div class="flex flex-wrap gap-1">{@render attributeBadges(restaurant)}</div>

					<p class="text-xs text-base-content/60">
						Added by {restaurant.addedBy.name} on
						<time datetime={restaurant.createdAt}>{formatDate(restaurant.createdAt)}</time>
					</p>

					<div class="flex flex-wrap gap-2 border-t border-base-300 pt-3">
						<a href="/doener/{restaurant.id}" class="btn btn-ghost btn-sm">View</a>
						<a href="/doener/{restaurant.id}/edit" class="btn btn-outline btn-info btn-sm">
							<FluentEdit24Regular class="size-4" />
							Edit
						</a>
						<button
							type="button"
							class="btn btn-outline btn-error btn-sm"
							aria-label="Delete {restaurant.name}"
							onclick={() => askDelete(restaurant)}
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

<dialog bind:this={deleteDialog} class="modal" aria-labelledby="delete-listing-title">
	<div class="modal-box">
		<h3 id="delete-listing-title" class="text-lg font-bold">Delete döner listing?</h3>
		<p class="py-2 text-sm text-base-content/70">
			{#if deleteTarget}
				"{deleteTarget.name}" and its {deleteTarget.reviewCount} review{deleteTarget.reviewCount !==
				1
					? 's'
					: ''} will be permanently deleted. This cannot be undone.
			{/if}
		</p>
		<form
			method="POST"
			action="?/delete"
			use:enhance
			class="modal-action"
			onsubmit={() => deleteDialog?.close()}
		>
			<input type="hidden" name="restaurantId" value={deleteTarget?.id ?? ''} />
			<button type="button" class="btn btn-ghost" onclick={() => deleteDialog?.close()}>
				Cancel
			</button>
			<button type="submit" class="btn btn-error">
				<FluentDelete24Regular class="size-4" />
				Delete listing
			</button>
		</form>
	</div>
	<form method="dialog" class="modal-backdrop">
		<button aria-label="Close dialog">close</button>
	</form>
</dialog>
