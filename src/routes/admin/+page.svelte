<!-- src/routes/admin/+page.svelte -->
<script lang="ts">
	import FluentDataTrending24Regular from '~icons/fluent/data-trending-24-regular';
	import FluentPeople24Regular from '~icons/fluent/people-24-regular';
	import FluentChat24Regular from '~icons/fluent/chat-24-regular';
	import FluentStar24Regular from '~icons/fluent/star-24-regular';
	import FluentImage24Regular from '~icons/fluent/image-24-regular';
	import FluentLocation24Regular from '~icons/fluent/location-24-regular';
	import FluentHeart24Regular from '~icons/fluent/heart-24-regular';
	import { formatDay } from '#lib/utils/format';
	import type { Component } from 'svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const telemetry = $derived(data.telemetry);
	const maxActivity = $derived(
		Math.max(1, ...telemetry.activity.map((day) => Math.max(day.reviews, day.spots))),
	);
	const maxBucket = $derived(Math.max(1, ...telemetry.distribution.map((entry) => entry.count)));
	const distribution = $derived(
		[5, 4, 3, 2, 1].map((bucket) => ({
			bucket,
			count: telemetry.distribution.find((entry) => entry.bucket === bucket)?.count ?? 0,
		})),
	);
	const reviewTotal = $derived(telemetry.reviews.total);
</script>

<svelte:head>
	<title>Admin - Overview</title>
</svelte:head>

<header class="mb-6 flex flex-wrap items-center gap-3">
	<div class="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
		<FluentDataTrending24Regular class="size-6" />
	</div>
	<div class="min-w-0">
		<div class="flex flex-wrap items-center gap-2">
			<h1 class="text-2xl font-black text-balance">Overview</h1>
			<span class="badge badge-primary badge-sm">Admin</span>
		</div>
		<p class="flex items-center gap-2 text-sm text-base-content/60">
			<span class="status status-success" aria-hidden="true"></span>
			Live numbers straight from the database
		</p>
	</div>
</header>

<!-- Headline numbers -->
<section class="mb-6 @container" aria-label="Totals">
	<div class="grid grid-cols-2 gap-3 @md:grid-cols-3 @4xl:grid-cols-5">
		{#snippet statCard(label: string, value: number, hint: string, Icon: Component)}
			<div class="card surface">
				<div class="card-body gap-1 p-4">
					<div class="flex items-center gap-2 text-base-content/60">
						<Icon class="size-4" />
						<span class="text-xs font-semibold tracking-wide uppercase">{label}</span>
					</div>
					<p class="text-3xl font-black leading-none">{value}</p>
					<p class="text-xs text-base-content/50">{hint}</p>
				</div>
			</div>
		{/snippet}

		{@render statCard(
			'Users',
			telemetry.users.total,
			`+${telemetry.users.last7} this week · +${telemetry.users.last30} this month`,
			FluentPeople24Regular,
		)}
		{@render statCard(
			'Spots',
			telemetry.spots.total,
			`+${telemetry.spots.last7} this week · +${telemetry.spots.last30} this month`,
			FluentLocation24Regular,
		)}
		{@render statCard(
			'Reviews',
			telemetry.reviews.total,
			`+${telemetry.reviews.last7} this week · +${telemetry.reviews.last30} this month`,
			FluentChat24Regular,
		)}
		{@render statCard(
			'Favorites',
			telemetry.favorites,
			'Saved spots on accounts',
			FluentHeart24Regular,
		)}
		{@render statCard(
			'Photos',
			telemetry.photos,
			`${telemetry.reviews.photoShare}% of reviews have one`,
			FluentImage24Regular,
		)}
	</div>
</section>

<div class="grid gap-6 xl:grid-cols-2">
	<!-- Activity chart -->
	<section class="card surface" aria-label="Activity">
		<div class="card-body">
			<h2 class="card-title text-base">Activity, last 14 days</h2>
			<div class="flex items-center gap-4 text-xs text-base-content/60">
				<span class="flex items-center gap-1.5">
					<span class="size-2.5 rounded-sm bg-primary"></span> Reviews
				</span>
				<span class="flex items-center gap-1.5">
					<span class="size-2.5 rounded-sm bg-secondary"></span> New spots
				</span>
			</div>
			<div
				class="mt-2 flex h-36 items-end gap-1"
				role="img"
				aria-label="Reviews and new spots per day"
			>
				{#each telemetry.activity as day (day.date)}
					<div
						class="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-0.5"
						title="{day.date}: {day.reviews} reviews, {day.spots} spots"
					>
						<div class="flex h-full w-full items-end justify-center gap-0.5">
							<div
								class="w-1/2 rounded-t-sm bg-primary"
								style="height: {(day.reviews / maxActivity) * 100}%"
							></div>
							<div
								class="w-1/2 rounded-t-sm bg-secondary"
								style="height: {(day.spots / maxActivity) * 100}%"
							></div>
						</div>
						<span class="hidden text-[10px] text-base-content/40 sm:block">
							{day.date.slice(8)}
						</span>
					</div>
				{/each}
			</div>
		</div>
	</section>

	<!-- Ratings -->
	<section class="card surface" aria-label="Ratings">
		<div class="card-body">
			<h2 class="card-title text-base">Ratings</h2>
			<div class="flex items-baseline gap-2">
				<span class="text-3xl font-black">{telemetry.reviews.averageRating ?? '–'}</span>
				<span class="text-sm text-base-content/60">average overall</span>
			</div>
			<ul class="mt-1 space-y-1.5">
				{#each distribution as entry (entry.bucket)}
					<li class="flex items-center gap-2 text-sm">
						<span class="w-6 shrink-0 text-right font-semibold">{entry.bucket}</span>
						<FluentStar24Regular class="size-3.5 shrink-0 text-warning" />
						<div class="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-base-300">
							<div
								class="h-full rounded-full bg-warning"
								style="width: {(entry.count / maxBucket) * 100}%"
							></div>
						</div>
						<span class="w-10 shrink-0 text-right text-xs text-base-content/60">
							{entry.count}
						</span>
						<span class="w-9 shrink-0 text-right text-xs text-base-content/40">
							{reviewTotal === 0 ? 0 : Math.round((entry.count / reviewTotal) * 100)}%
						</span>
					</li>
				{/each}
			</ul>
			<dl class="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
				<div class="rounded-lg bg-base-200/60 p-2">
					<dt class="text-xs text-base-content/50">Meat</dt>
					<dd class="font-bold">{telemetry.reviews.averageMeat ?? '–'}</dd>
				</div>
				<div class="rounded-lg bg-base-200/60 p-2">
					<dt class="text-xs text-base-content/50">Bread</dt>
					<dd class="font-bold">{telemetry.reviews.averageBread ?? '–'}</dd>
				</div>
				<div class="rounded-lg bg-base-200/60 p-2">
					<dt class="text-xs text-base-content/50">Veggies</dt>
					<dd class="font-bold">{telemetry.reviews.averageVeggies ?? '–'}</dd>
				</div>
				<div class="rounded-lg bg-base-200/60 p-2">
					<dt class="text-xs text-base-content/50">Sauce</dt>
					<dd class="font-bold">{telemetry.reviews.averageSauce ?? '–'}</dd>
				</div>
				<div class="rounded-lg bg-base-200/60 p-2">
					<dt class="text-xs text-base-content/50">Average price</dt>
					<dd class="font-bold">
						{telemetry.reviews.averagePrice != null
							? `€${telemetry.reviews.averagePrice.toFixed(2)}`
							: '–'}
					</dd>
				</div>
				<div class="rounded-lg bg-base-200/60 p-2">
					<dt class="text-xs text-base-content/50">With photo</dt>
					<dd class="font-bold">{telemetry.reviews.photoShare}%</dd>
				</div>
			</dl>
		</div>
	</section>

	<!-- Cities -->
	<section class="card surface" aria-label="Cities">
		<div class="card-body">
			<h2 class="card-title text-base">Top cities</h2>
			{#if telemetry.cities.length === 0}
				<p class="text-sm text-base-content/60">No spots yet.</p>
			{:else}
				<ul class="space-y-1">
					{#each telemetry.cities as city (city.city + city.country)}
						<li class="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm odd:bg-base-200/50">
							<span class="min-w-0 flex-1 truncate font-semibold">{city.city}</span>
							<span class="text-xs text-base-content/50">{city.country}</span>
							<span class="badge badge-ghost badge-sm">{city.spots} spots</span>
							<span class="badge badge-ghost badge-sm">{city.reviews} reviews</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</section>

	<!-- Contributors -->
	<section class="card surface" aria-label="Contributors">
		<div class="card-body">
			<h2 class="card-title text-base">Top contributors</h2>
			{#if telemetry.contributors.length === 0}
				<p class="text-sm text-base-content/60">No contributors yet.</p>
			{:else}
				<ul class="space-y-1">
					{#each telemetry.contributors as contributor, index (contributor.id)}
						<li class="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm odd:bg-base-200/50">
							<span class="w-4 text-right text-xs font-bold text-base-content/40">{index + 1}</span>
							<span
								class="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary"
							>
								{contributor.name.slice(0, 1).toUpperCase()}
							</span>
							<span class="min-w-0 flex-1 truncate">{contributor.name}</span>
							<span class="badge badge-ghost badge-sm">{contributor.reviews} reviews</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</section>

	<!-- Needs attention -->
	<section class="card surface" aria-label="Needs attention">
		<div class="card-body">
			<h2 class="card-title text-base">Needs attention</h2>
			<ul class="space-y-2 text-sm">
				<li class="flex items-center justify-between gap-2 rounded-lg bg-base-200/50 px-3 py-2">
					<span class="flex items-center gap-2">
						<FluentLocation24Regular class="size-4 text-warning" />
						Spots without any review
					</span>
					<span class="badge badge-warning badge-sm">{telemetry.spots.withoutReviews}</span>
				</li>
				<li class="flex items-center justify-between gap-2 rounded-lg bg-base-200/50 px-3 py-2">
					<span class="flex items-center gap-2">
						<FluentImage24Regular class="size-4 text-info" />
						Reviews without a photo
					</span>
					<span class="badge badge-info badge-sm">
						{telemetry.reviews.total - telemetry.reviews.withPhoto}
					</span>
				</li>
				<li class="flex items-center justify-between gap-2 rounded-lg bg-base-200/50 px-3 py-2">
					<span class="flex items-center gap-2">
						<FluentStar24Regular class="size-4 text-success" />
						Photos stored
					</span>
					<span class="badge badge-success badge-sm">{telemetry.photos}</span>
				</li>
			</ul>
		</div>
	</section>

	<!-- Recent users -->
	<section class="card surface" aria-label="Recent signups">
		<div class="card-body">
			<h2 class="card-title text-base">Newest users</h2>
			{#if telemetry.recentUsers.length === 0}
				<p class="text-sm text-base-content/60">No users yet.</p>
			{:else}
				<ul class="space-y-1">
					{#each telemetry.recentUsers as user (user.id)}
						<li class="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm odd:bg-base-200/50">
							<span class="min-w-0 flex-1 truncate font-semibold">{user.name}</span>
							<span class="text-xs text-base-content/50">{formatDay(user.createdAt)}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</section>
</div>
