<script lang="ts">
	import { browser } from '$app/env';
	import { locale, t } from '#lib/i18n';
	import BackButton from '#lib/components/BackButton.svelte';
	import PreviewImage from '#lib/components/PreviewImage.svelte';
	import RadarChart from '#lib/components/RadarChart.svelte';
	import FluentStar20Filled from '~icons/fluent/star-20-filled';
	import FluentLocation20Filled from '~icons/fluent/location-20-filled';
	import FluentAdd24Regular from '~icons/fluent/add-24-regular';
	import FluentHeart20Filled from '~icons/fluent/heart-20-filled';
	import FluentHeart20Regular from '~icons/fluent/heart-20-regular';
	import FluentChevronDown20Regular from '~icons/fluent/chevron-down-20-regular';
	import FluentChevronUp20Regular from '~icons/fluent/chevron-up-20-regular';
	import FluentChevronRight20Regular from '~icons/fluent/chevron-right-20-regular';
	import FluentShare24Regular from '~icons/fluent/share-24-regular';
	import type { PageData } from './$types';
	import { formatDay } from '#lib/utils/format';
	import { readLocalFavorites, writeLocalFavorites } from '#lib/client/favorites';

	let { data }: { data: PageData } = $props();

	// Server-rendered initial state; the effect below resyncs it on navigation
	// and reads local storage for guests.
	// svelte-ignore state_referenced_locally
	let isFavorite = $state(data.isFavorite);
	let favoritePending = $state(false);
	let shareFeedback = $state(false);

	// The same text feeds the meta description and the share sheet.
	const shareDescription = $derived(
		data.restaurant.reviewCount > 0
			? $t('detail.ogDescriptionRated', {
					rating: data.restaurant.averageOverallRating.toFixed(1),
					count: data.restaurant.reviewCount,
					city: data.restaurant.city,
					country: data.restaurant.country,
				})
			: $t('detail.ogDescriptionUnrated', {
					city: data.restaurant.city,
					country: data.restaurant.country,
				}),
	);
	// Open Graph crawlers need an absolute image URL; mock image data URLs are skipped.
	const ogImage = $derived(
		data.restaurant.doenerImage && /^https?:\/\//.test(data.restaurant.doenerImage)
			? data.restaurant.doenerImage
			: null,
	);

	let photoDialog = $state<HTMLDialogElement>();
	let selectedPhoto = $state<number | null>(null);
	let achievementsDismissed = $state(false);
	const showAchievements = $derived(!achievementsDismissed && data.unlockedAchievements.length > 0);

	function openPhoto(index: number) {
		selectedPhoto = index;
		photoDialog?.showModal();
	}

	function stepPhoto(delta: number) {
		if (selectedPhoto === null || data.photoUrls.length === 0) return;
		selectedPhoto = (selectedPhoto + delta + data.photoUrls.length) % data.photoUrls.length;
	}

	async function share() {
		if (browser && navigator.share) {
			try {
				await navigator.share({
					title: data.restaurant.name,
					text: shareDescription,
					url: data.shareUrl,
				});
				return;
			} catch (error) {
				// The user closing the share sheet is not a failure.
				if ((error as DOMException).name === 'AbortError') return;
			}
		}

		try {
			await navigator.clipboard.writeText(data.shareUrl);
			shareFeedback = true;
			setTimeout(() => (shareFeedback = false), 2000);
		} catch (error) {
			console.error('Failed to copy the link', error);
		}
	}
	let showReviews = $state(false);
	interface ReviewSummary {
		id: number;
		reviewImageUrl: string | null;
		meatRating: number;
		breadRating: number;
		veggiesRating: number;
		sauceRating: number;
		overallFlavorRating: number | null;
		cleanlinessRating: number | null;
		overallRating: number;
		meatChicken: boolean;
		meatBeef: boolean;
		meatLamb: boolean;
		meatStyle: string | null;
		breadShape: string | null;
		breadSesameSeeds: boolean;
		hasHerbalSauce: boolean;
		hasYoghurtSauce: boolean;
		hasGarlicSauce: boolean;
		hasCocktailSauce: boolean;
		hasSpicySauce: boolean;
		doenerSize: string | null;
		price: number | null;
		upvotes: number;
		description: string;
		createdAt: string;
	}

	let reviews = $state<ReviewSummary[]>([]);
	let reviewsLoading = $state(false);
	let reviewsLoaded = $state(false);
	let reviewsError = $state(false);
	let reviewsTotal = $state(0);
	let upvoting = $state(false);
	let sortBy = $state<'recent' | 'highest' | 'lowest'>('recent');

	const REVIEWS_PAGE_SIZE = 20;

	$effect(() => {
		if (!browser) return;
		// Guests keep favorites on this device, signed-in users in the account.
		isFavorite = data.signedIn
			? data.isFavorite
			: readLocalFavorites().includes(data.restaurant.id);
	});

	async function toggleFavorite() {
		if (!browser || favoritePending) return;

		if (data.signedIn) {
			const next = !isFavorite;
			isFavorite = next;
			favoritePending = true;
			try {
				const response = await fetch('/api/favorites', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ restaurantId: data.restaurant.id, favorite: next }),
				});
				if (!response.ok) throw new Error(`Favorite failed: ${response.status}`);
			} catch (error) {
				console.error('Failed to update favorite', error);
				isFavorite = !next;
			} finally {
				favoritePending = false;
			}
			return;
		}

		const favorites = readLocalFavorites();
		writeLocalFavorites(
			isFavorite
				? favorites.filter((id) => id !== data.restaurant.id)
				: [...favorites, data.restaurant.id],
		);
		isFavorite = !isFavorite;
	}

	async function loadReviews(reset = true) {
		reviewsLoading = true;
		reviewsError = false;
		try {
			const offset = reset ? 0 : reviews.length;
			const response = await fetch(
				`/doener/${data.restaurant.id}/reviews?sort=${sortBy}&limit=${REVIEWS_PAGE_SIZE}&offset=${offset}`,
			);
			if (!response.ok) throw new Error(`Reviews request failed: ${response.status}`);
			const pageData = await response.json();
			reviews = reset ? pageData.reviews : [...reviews, ...pageData.reviews];
			reviewsTotal = pageData.total;
			reviewsLoaded = true;
		} catch (error) {
			console.error('Failed to load reviews', error);
			// Keep reviewsLoaded false so opening the section again retries.
			reviewsError = true;
		} finally {
			reviewsLoading = false;
		}
	}

	async function toggleReviews() {
		showReviews = !showReviews;
		if (showReviews && !reviewsLoaded) await loadReviews();
	}

	async function changeSort(next: typeof sortBy) {
		if (sortBy === next) return;
		sortBy = next;
		await loadReviews();
	}

	async function upvote(reviewId: number) {
		if (upvoting) return;
		upvoting = true;
		const previous = reviews;
		// Optimistic increment, rolled back when the request fails.
		reviews = reviews.map((review) =>
			review.id === reviewId ? { ...review, upvotes: (review.upvotes ?? 0) + 1 } : review,
		);
		try {
			const response = await fetch(`/doener/${data.restaurant.id}/reviews`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ reviewId }),
			});
			if (!response.ok) throw new Error(`Upvote failed: ${response.status}`);
			const { upvotes } = await response.json();
			reviews = reviews.map((review) => (review.id === reviewId ? { ...review, upvotes } : review));
		} catch (error) {
			console.error('Failed to upvote review', error);
			reviews = previous;
		} finally {
			upvoting = false;
		}
	}

	// Sorting happens in the reviews endpoint (SQL) so it stays correct across
	// pages; the loaded list is already in the chosen order.

	function formatDate(date: string) {
		return new Date(date).toLocaleDateString($locale === 'de' ? 'de-DE' : 'en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
		});
	}
	function rc(rating: number) {
		if (rating >= 4.5) return 'text-success';
		if (rating >= 3.5) return 'text-info';
		if (rating >= 2.5) return 'text-warning';
		return 'text-error';
	}
	function rb(rating: number) {
		if (rating >= 4.5) return 'border-success/40 bg-success/10';
		if (rating >= 3.5) return 'border-info/40 bg-info/10';
		if (rating >= 2.5) return 'border-warning/40 bg-warning/10';
		return 'border-error/40 bg-error/10';
	}
	function scoreLabel(rating: number) {
		if (rating >= 4.5) return $t('detail.exceptional');
		if (rating >= 3.5) return $t('detail.strong');
		if (rating >= 2.5) return $t('detail.mixed');
		return $t('detail.awaiting');
	}
	function barWidth(value: number | null) {
		return value != null ? `${(value / 5) * 100}%` : '0%';
	}

	const a = $derived(data.aggregate);
	const overall = $derived(a?.avgOverall ?? data.restaurant.averageOverallRating ?? 0);
	const googleMapsUrl = $derived(
		`https://www.google.com/maps/search/?api=1&query=${data.restaurant.latitude},${data.restaurant.longitude}`,
	);
	const primaryMeatStyle = $derived(a?.topStyles?.[0]?.label ?? null);
	const scoreCards = $derived([
		{
			label: $t('category.meat'),
			emoji: '🥩',
			value: a?.avgMeat ?? null,
			tone: 'from-red-500/20 to-orange-500/5',
		},
		{
			label: $t('category.bread'),
			emoji: '🍞',
			value: a?.avgBread ?? null,
			tone: 'from-amber-500/20 to-orange-500/5',
		},
		{
			label: $t('category.veggies'),
			emoji: '🥬',
			value: a?.avgVeggies ?? null,
			tone: 'from-emerald-500/20 to-green-500/5',
		},
		{
			label: $t('category.sauce'),
			emoji: '🫗',
			value: a?.avgSauce ?? null,
			tone: 'from-sky-500/20 to-blue-500/5',
		},
	]);

	const sauceEmoji: Record<string, string> = {
		Herbal: '🌿',
		Yoghurt: '🥛',
		Garlic: '🧄',
		Cocktail: '🍹',
		Spicy: '🌶️',
	};
	const proteinEmoji: Record<string, string> = { Chicken: '🐔', Beef: '🐄', Lamb: '🐑' };
	const veggieEmoji: Record<string, string> = {
		Tomatoes: '🍅',
		Cabbage: '🥬',
		Rucola: '🌿',
		Corn: '🌽',
		Parsley: '🌱',
	};
</script>

<svelte:head>
	<title>{data.restaurant.name} — {$t('app.title')}</title>
	<meta name="description" content={shareDescription} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={$t('app.title')} />
	<meta property="og:title" content={data.restaurant.name} />
	<meta property="og:description" content={shareDescription} />
	<meta property="og:url" content={data.shareUrl} />
	{#if ogImage}
		<meta property="og:image" content={ogImage} />
		<meta name="twitter:card" content="summary_large_image" />
	{:else}
		<meta name="twitter:card" content="summary" />
	{/if}
</svelte:head>

<BackButton href="/" class="mb-4" />

{#if showAchievements}
	<div class="toast toast-top toast-center z-50" role="status">
		<div class="alert alert-success shadow-lg">
			<span class="text-xl" aria-hidden="true">🏆</span>
			<div class="min-w-0">
				<p class="font-bold">{$t('detail.achievementUnlocked')}</p>
				<ul class="text-sm">
					{#each data.unlockedAchievements as achievement (achievement.id)}
						<li>
							<a href="/achievements" class="link font-semibold">
								{achievement.emoji}
								{$t(achievement.titleKey)}
							</a>
						</li>
					{/each}
				</ul>
			</div>
			<button
				class="btn btn-ghost btn-xs"
				onclick={() => (achievementsDismissed = true)}
				aria-label={$t('common.close')}
			>
				✕
			</button>
		</div>
	</div>
{/if}

<section class="card surface mb-6 overflow-hidden">
	<div class="grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
		<div class="relative h-64 bg-base-300 sm:h-80 lg:h-full lg:min-h-80">
			<PreviewImage
				src={data.restaurant.doenerImage}
				alt={data.restaurant.name}
				priority
				class="absolute inset-0 h-full w-full rounded-none"
			/>
		</div>

		<div class="relative p-5 sm:p-6">
			<div class="flex items-start justify-between gap-5">
				<div class="min-w-0">
					<h1 class="text-3xl font-black tracking-tight break-words text-base-content sm:text-4xl">
						{data.restaurant.name}
					</h1>
					<a
						href={googleMapsUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="mt-3 inline-flex items-center gap-2 text-sm font-medium text-base-content/60 transition-colors hover:text-primary"
					>
						<FluentLocation20Filled class="size-4 text-primary" />
						<span>{data.restaurant.city}, {data.restaurant.country}</span>
						<FluentChevronRight20Regular class="size-4" />
					</a>
				</div>
				{#if shareFeedback}
					<span class="badge badge-success badge-soft self-center" role="status">
						{$t('detail.shareCopied')}
					</span>
				{/if}
				<button
					onclick={share}
					aria-label={$t('detail.share')}
					class="btn btn-circle border-base-300 bg-base-100/60 text-primary hover:border-primary/60"
				>
					<FluentShare24Regular class="size-5" />
				</button>
				<button
					onclick={toggleFavorite}
					aria-label={isFavorite ? $t('detail.favoriteRemove') : $t('detail.favoriteAdd')}
					aria-pressed={isFavorite}
					class="btn btn-circle {isFavorite
						? 'btn-primary'
						: 'border-base-300 bg-base-100/60 text-primary hover:border-primary/60'}"
				>
					{#if isFavorite}<FluentHeart20Filled class="size-5" />{:else}<FluentHeart20Regular
							class="size-5"
						/>{/if}
				</button>
			</div>

			<div class="mt-6 flex flex-wrap items-end gap-4">
				<div class="rounded-2xl border px-4 py-3 {rb(overall)}">
					<div class="flex items-center gap-2">
						<FluentStar20Filled class="size-5 {rc(overall)}" />
						<span class="text-4xl font-black leading-none {rc(overall)}">
							{overall > 0 ? overall.toFixed(1) : '—'}
						</span>
						<span class="self-end pb-0.5 text-sm font-semibold text-base-content/50">/ 5</span>
					</div>
					<p class="mt-1 text-xs font-semibold text-base-content/60">{scoreLabel(overall)}</p>
				</div>
				{#if a?.avgPrice != null}
					<p class="pb-1 text-sm text-success">
						{$t('detail.typicalSpend', { price: `€${a.avgPrice.toFixed(1)}` })}
					</p>
				{/if}
				{#if data.latestPriceAt}
					<p class="pb-1 text-xs text-base-content/50">
						{$t('detail.priceReported', { date: formatDay(data.latestPriceAt) })}
					</p>
				{/if}
			</div>

			<div class="mt-6 flex flex-wrap gap-2">
				{#if data.user && !data.userHasReviewed}
					<a
						href="/doener/{data.restaurant.id}/review"
						class="btn btn-primary shadow-lg shadow-primary/20"
					>
						<FluentAdd24Regular class="size-4" />
						{$t('detail.addReview')}
					</a>
				{:else if data.userHasReviewed}
					<a href="/doener/{data.restaurant.id}/review" class="btn btn-outline">
						✏️ {$t('detail.editReview')}
					</a>
				{/if}
				<a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" class="btn btn-outline">
					{$t('detail.openDirections')}
				</a>
			</div>
		</div>
	</div>
</section>

{#if a}
	<section class="mb-5" aria-label={$t('detail.ratings')}>
		<div class="mb-3 flex items-end justify-between gap-4">
			<div>
				<h2 class="text-2xl font-bold text-white">{$t('detail.ratings')}</h2>
			</div>
		</div>

		<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
			{#each scoreCards as score}
				<div class="rounded-2xl bg-gradient-to-br {score.tone} p-4">
					<div class="flex items-start justify-between gap-2">
						<span class="text-xl">{score.emoji}</span>
						<span class="text-2xl font-black text-white">
							{score.value != null ? score.value.toFixed(1) : '—'}
						</span>
					</div>
					<p class="mt-4 text-sm font-semibold text-slate-200">{score.label}</p>
					<div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-950/45">
						<div
							class="h-full rounded-full bg-white/75"
							style={`width: ${barWidth(score.value)}`}
						></div>
					</div>
				</div>
			{/each}
		</div>

		<div class="mt-3 grid gap-3 lg:grid-cols-[0.9fr_1.1fr]">
			<div class="rounded-2xl bg-slate-900/55 p-5">
				<div class="mb-3 flex items-center justify-between">
					<h3 class="font-semibold text-white">{$t('detail.tasteBreakdown')}</h3>
				</div>
				<RadarChart
					axes={[
						{ emoji: '🥩', label: $t('category.meat'), value: a.avgMeat },
						{ emoji: '🍞', label: $t('category.bread'), value: a.avgBread },
						{ emoji: '🥬', label: $t('category.veggies'), value: a.avgVeggies },
						{ emoji: '🫗', label: $t('category.sauce'), value: a.avgSauce },
						{ emoji: '⭐', label: $t('category.flavor'), value: a.avgFlavor },
						{ emoji: '🧹', label: $t('category.hygiene'), value: a.avgCleanliness },
					]}
				/>
			</div>
			<div class="rounded-2xl bg-slate-900/55 p-5">
				<div class="mb-4 flex items-center justify-between">
					<h3 class="font-semibold text-white">{$t('detail.details')}</h3>
				</div>
				<div class="grid gap-4 sm:grid-cols-2">
					<div>
						<p class="text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase">
							{$t('detail.proteinAndStyle')}
						</p>
						<div class="mt-2 flex flex-wrap gap-1.5">
							{#each a.topProteins as protein}<span
									class="rounded-full border border-red-400/25 bg-red-400/10 px-2 py-1 text-xs text-red-100"
								>
									{proteinEmoji[protein.label] || '🍖'}
									{protein.label}
								</span>{/each}
							{#if primaryMeatStyle}<span
									class="rounded-full border border-orange-400/25 bg-orange-400/10 px-2 py-1 text-xs text-orange-100"
								>
									🥩 {primaryMeatStyle === 'minced'
										? $t('card.meat.minced')
										: $t('card.meat.layered')}
								</span>{/if}
						</div>
					</div>
					<div>
						<p class="text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase">
							{$t('detail.sauces')}
						</p>
						<div class="mt-2 flex flex-wrap gap-1.5">
							{#each a.topSauces as sauce}<span
									class="rounded-full border border-sky-400/25 bg-sky-400/10 px-2 py-1 text-xs text-sky-100"
								>
									{sauceEmoji[sauce.label] || '🫗'}
									{sauce.label}
								</span>{/each}
						</div>
					</div>
					<div>
						<p class="text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase">
							{$t('detail.veggieSignals')}
						</p>
						<div class="mt-2 flex flex-wrap gap-1.5">
							{#each a.topVeggies as veggie}<span
									class="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-1 text-xs text-emerald-100"
								>
									{veggieEmoji[veggie.label] || '🥗'}
									{veggie.label}
								</span>{/each}
						</div>
					</div>
					<div>
						<p class="text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase">
							{$t('detail.valueAndBuild')}
						</p>
						<div class="mt-2 space-y-1 text-sm text-slate-300">
							{#if a.avgPrice != null}<p>
									{$t('detail.average', { price: `€${a.avgPrice.toFixed(1)}` })}
									{#if a.minPrice != null && a.maxPrice != null && a.minPrice !== a.maxPrice}<span
											class="text-slate-500"
										>
											(€{a.minPrice.toFixed(0)}–{a.maxPrice.toFixed(0)})
										</span>{/if}
								</p>{/if}
							{#if (a.avgBreadCrispiness ?? 0) >= 3}<p>🔥 {$t('detail.oftenCrisp')}</p>{/if}
							{#if a.sesamePct >= 50}<p>🌰 {$t('detail.sesameFrequent')}</p>{/if}
						</div>
					</div>
				</div>
			</div>
		</div>

		<div class="mt-3 grid gap-3 md:grid-cols-2">
			<div class="rounded-2xl bg-slate-900/45 p-5">
				<p class="text-[11px] font-bold tracking-[0.14em] text-orange-300 uppercase">
					{$t('detail.textureNotes')}
				</p>
				<h3 class="mt-1 font-semibold text-white">{$t('detail.meatAndBread')}</h3>
				<div class="mt-4 space-y-3">
					{#each [{ label: $t('detail.meatJuiciness'), value: a.avgJuiciness }, { label: $t('detail.meatCrispiness'), value: a.avgMeatCrispiness }, { label: $t('detail.breadCrispiness'), value: a.avgBreadCrispiness }, { label: $t('detail.breadFluffiness'), value: a.avgFluffy }] as metric}
						<div>
							<div class="mb-1 flex items-center justify-between text-sm">
								<span class="text-slate-300">{metric.label}</span><span
									class="font-semibold text-orange-200"
								>
									{metric.value != null ? metric.value.toFixed(1) : '—'}
								</span>
							</div>
							<div class="h-1.5 overflow-hidden rounded-full bg-slate-800">
								<div
									class="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-300"
									style={`width: ${barWidth(metric.value)}`}
								></div>
							</div>
						</div>
					{/each}
				</div>
			</div>
			<div class="rounded-2xl bg-slate-900/45 p-5">
				<p class="text-[11px] font-bold tracking-[0.14em] text-orange-300 uppercase">
					{$t('detail.servingNotes')}
				</p>
				<h3 class="mt-1 font-semibold text-white">{$t('detail.portionAndBread')}</h3>
				<div class="mt-4 grid grid-cols-3 gap-2">
					{#each a.sizes as size}
						<div class="rounded-xl bg-slate-800/70 p-3 text-center">
							<p class="text-xl">
								{size.label === 'small' ? '🤏' : size.label === 'medium' ? '👌' : '💪'}
							</p>
							<p class="mt-1 text-xs font-semibold text-slate-200">
								{size.label === 'small'
									? $t('size.small')
									: size.label === 'medium'
										? $t('size.medium')
										: $t('size.large')}
							</p>
							<p class="text-xs text-slate-500">{size.pct}%</p>
						</div>
					{/each}
					{#if a.sizes.length === 0}<p class="col-span-3 text-sm text-slate-500">
							{$t('detail.noPortionNotes')}
						</p>{/if}
				</div>
			</div>
		</div>
	</section>
{:else}
	<section
		class="mb-5 rounded-3xl border border-orange-400/25 bg-gradient-to-br from-orange-500/10 to-slate-900 p-8 text-center"
	>
		<div class="text-5xl">📝</div>
		<p class="mt-4 text-lg font-semibold text-white">
			{$t('detail.waitingFirst')}
		</p>
		<p class="mt-1 text-sm text-slate-400">
			{$t('detail.waitingFirstBody')}
		</p>
		{#if data.user}<a
				href="/doener/{data.restaurant.id}/review"
				class="btn mt-5 border-0 bg-gradient-to-r from-orange-500 to-red-500 text-white"
			>
				<FluentAdd24Regular class="size-4" />
				{$t('detail.writeFirstReview')}
			</a>{/if}
	</section>
{/if}

{#if data.photoUrls.length > 0}
	<section class="mb-6" aria-labelledby="photos-heading">
		<h2 id="photos-heading" class="mb-3 text-xl font-bold text-base-content">
			{$t('detail.photos')}
		</h2>
		<ul class="flex gap-2 overflow-x-auto pb-1">
			{#each data.photoUrls as photoUrl, index (photoUrl + index)}
				<li class="shrink-0">
					<button
						type="button"
						class="block size-24 overflow-hidden rounded-xl border border-base-300 transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-primary sm:size-28"
						onclick={() => openPhoto(index)}
						aria-label={$t('detail.openPhoto', { index: index + 1 })}
					>
						<img
							src={photoUrl}
							alt=""
							width="1024"
							height="1024"
							loading="lazy"
							decoding="async"
							class="size-full object-cover"
						/>
					</button>
				</li>
			{/each}
		</ul>
	</section>

	<dialog
		bind:this={photoDialog}
		class="modal"
		aria-labelledby="photo-dialog-title"
		onclose={() => (selectedPhoto = null)}
	>
		<div class="modal-box max-w-3xl p-4">
			<h2 id="photo-dialog-title" class="sr-only">{$t('detail.photos')}</h2>
			{#if selectedPhoto !== null}
				<img
					src={data.photoUrls[selectedPhoto]}
					alt={$t('detail.photoAlt')}
					width="1024"
					height="1024"
					class="max-h-[70vh] w-full rounded-xl bg-base-300 object-contain"
				/>
			{/if}
			<div class="mt-3 flex items-center justify-between gap-2">
				<button
					type="button"
					class="btn btn-sm btn-outline"
					onclick={() => stepPhoto(-1)}
					aria-label={$t('detail.previousPhoto')}
				>
					←
				</button>
				<span class="text-sm text-base-content/60">
					{selectedPhoto !== null ? selectedPhoto + 1 : 0} / {data.photoUrls.length}
				</span>
				<button
					type="button"
					class="btn btn-sm btn-outline"
					onclick={() => stepPhoto(1)}
					aria-label={$t('detail.nextPhoto')}
				>
					→
				</button>
			</div>
		</div>
		<form method="dialog" class="modal-backdrop">
			<button>{$t('common.close')}</button>
		</form>
	</dialog>
{/if}

{#if data.restaurant.reviewCount > 0}
	<section class="mb-6 rounded-3xl bg-slate-900/45 p-4 sm:p-5" aria-label={$t('detail.reviews')}>
		<div class="flex items-center justify-between gap-4">
			<h2 class="text-xl font-bold text-base-content">{$t('detail.reviews')}</h2>
			<button
				onclick={toggleReviews}
				aria-expanded={showReviews}
				aria-controls="community-reviews"
				class="btn btn-ghost btn-sm btn-square"
				aria-label={$t('detail.reviews')}
			>
				{#if showReviews}<FluentChevronUp20Regular
						class="size-5"
					/>{:else}<FluentChevronDown20Regular class="size-5" />{/if}
			</button>
		</div>

		{#if showReviews}
			<div id="community-reviews">
				{#if reviewsLoading}
					<div class="flex justify-center py-12">
						<span class="loading loading-spinner loading-lg text-orange-400"></span>
					</div>
				{:else if reviewsError}
					<div class="alert alert-error mt-4">
						<span>{$t('detail.reviewsError')}</span>
						<button type="button" class="btn btn-sm" onclick={() => loadReviews()}>
							{$t('common.retry')}
						</button>
					</div>
				{:else if reviews.length === 0}
					<p class="mt-5 text-sm text-base-content/60">{$t('detail.noReviews')}</p>
				{:else}
					<div class="mt-5 flex flex-wrap gap-2">
						{#each [{ key: 'recent', label: $t('detail.latest') }, { key: 'highest', label: $t('detail.highestScore') }, { key: 'lowest', label: $t('detail.lowestScore') }] as option}
							<button
								aria-pressed={sortBy === option.key}
								onclick={() => changeSort(option.key as typeof sortBy)}
								class="rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors {sortBy ===
								option.key
									? 'border-orange-300 bg-orange-400 text-slate-950'
									: 'border-slate-700/70 bg-white/5 text-slate-300 hover:border-orange-300/50'}"
							>
								{option.label}
							</button>
						{/each}
					</div>

					<div class="mt-4 grid gap-3 lg:grid-cols-2">
						{#each reviews as review (review.id)}
							<article class="defer-render rounded-2xl bg-slate-950/35 p-4 [--defer-size:14rem]">
								<div class="flex items-start justify-between gap-3">
									<div>
										<p class="text-xs text-slate-500">{formatDate(review.createdAt)}</p>
										<p class="mt-1 text-sm font-semibold text-slate-200">
											{$t('detail.communityNote')}
										</p>
									</div>
									<div class="flex items-center gap-2">
										{#if data.user}
											<button
												onclick={() => upvote(review.id)}
												disabled={upvoting}
												aria-label={$t('detail.upvote')}
												class="btn btn-ghost btn-xs gap-1"
											>
												👍 {review.upvotes ?? 0}
											</button>
										{:else}
											<span class="px-2 text-xs text-slate-400">👍 {review.upvotes ?? 0}</span>
										{/if}
										<div
											class="flex items-center gap-1 rounded-lg border px-2 py-1 {rb(
												review.overallRating,
											)}"
										>
											<FluentStar20Filled class="size-3.5 {rc(review.overallRating)}" /><span
												class="text-sm font-bold {rc(review.overallRating)}"
											>
												{review.overallRating.toFixed(1)}
											</span>
										</div>
									</div>
								</div>
								{#if review.reviewImageUrl}<img
										src={review.reviewImageUrl}
										alt={$t('detail.reviewImageAlt')}
										width="640"
										height="360"
										loading="lazy"
										decoding="async"
										class="mt-4 h-48 w-full rounded-xl object-cover"
									/>{/if}
								<div class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
									{#each [{ label: $t('category.meat'), value: review.meatRating }, { label: $t('category.bread'), value: review.breadRating }, { label: $t('category.veggies'), value: review.veggiesRating }, { label: $t('category.sauce'), value: review.sauceRating }, { label: $t('category.flavor'), value: review.overallFlavorRating }, { label: $t('category.hygiene'), value: review.cleanlinessRating }] as metric (metric.label)}
										<div>
											<div class="mb-1 flex justify-between text-[11px] text-slate-500">
												<span>{metric.label}</span><span>{metric.value ?? '—'}</span>
											</div>
											<div class="h-1 rounded-full bg-slate-800">
												<div
													class="h-full rounded-full bg-orange-400"
													style={`width: ${barWidth(metric.value ?? 0)}`}
												></div>
											</div>
										</div>
									{/each}
								</div>
								{#if review.description}<p
										class="mt-4 rounded-xl bg-white/5 p-3 text-sm leading-relaxed text-slate-300"
									>
										“{review.description}”
									</p>{/if}
							</article>
						{/each}
					</div>

					{#if reviews.length < reviewsTotal}
						<div class="mt-4 flex justify-center">
							<button
								type="button"
								class="btn btn-sm btn-outline"
								onclick={() => loadReviews(false)}
								disabled={reviewsLoading}
							>
								{#if reviewsLoading}
									<span class="loading loading-spinner loading-xs"></span>
								{/if}
								{$t('detail.loadMoreReviews', {
									remaining: reviewsTotal - reviews.length,
								})}
							</button>
						</div>
					{/if}
				{/if}
			</div>
		{/if}
	</section>
{/if}
