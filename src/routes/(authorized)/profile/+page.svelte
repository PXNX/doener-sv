<!-- src/routes/(authorized)/profile/+page.svelte -->
<script lang="ts">
	import type { PageData } from './$types';
	import { locale, t } from '$lib/i18n';
	import type { TranslationKey } from '$lib/i18n/messages';
	import FluentChat24Regular from '~icons/fluent/chat-24-regular';
	import FluentLocation24Regular from '~icons/fluent/location-24-regular';
	import FluentTrophy24Regular from '~icons/fluent/trophy-24-regular';
	import FluentSignOut24Regular from '~icons/fluent/sign-out-24-regular';
	import FluentChevronRight20Regular from '~icons/fluent/chevron-right-20-regular';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	interface StatTile {
		emoji: string;
		labelKey: TranslationKey;
		value: string;
		href?: string;
	}

	const memberSince = $derived(
		data.memberSince
			? new Date(data.memberSince).toLocaleDateString('en-US', {
					month: 'long',
					year: 'numeric',
				})
			: null,
	);

	const tiles = $derived<StatTile[]>([
		{
			emoji: '🍽️',
			labelKey: 'profile.statReviews',
			value: String(data.stats.reviews),
			href: '/my-reviews',
		},
		{
			emoji: '📍',
			labelKey: 'profile.statSpots',
			value: String(data.stats.restaurantsAdded),
			href: '/my-spots',
		},
		{
			emoji: '🗺️',
			labelKey: 'profile.statCities',
			value: String(data.stats.citiesReviewed),
		},
		{
			emoji: '🌍',
			labelKey: 'profile.statCountries',
			value: String(data.stats.countriesReviewed),
		},
		{
			emoji: '❤️',
			labelKey: 'profile.statUpvotes',
			value: String(data.stats.upvotesReceived),
		},
		{
			emoji: '📸',
			labelKey: 'profile.statPhotos',
			value: String(data.stats.photoReviews),
		},
		{
			emoji: '⭐',
			labelKey: 'profile.statAverage',
			value: data.stats.averageRatingGiven !== null ? `${data.stats.averageRatingGiven}/5` : '–',
		},
		{
			emoji: '🏆',
			labelKey: 'profile.statAchievements',
			value: `${data.achievementSummary.unlocked}/${data.achievementSummary.total}`,
			href: '/achievements',
		},
	]);
</script>

<svelte:head>
	<title>{$t('nav.profile')} - {$t('app.title')}</title>
	<meta name="description" content={$t('profile.statistics')} />
</svelte:head>

<header class="mb-6 flex flex-wrap items-center gap-4">
	<div class="avatar avatar-placeholder">
		<div class="w-14 rounded-full bg-primary/20 text-primary">
			<span class="text-xl font-bold">{data.user.name.slice(0, 1).toUpperCase()}</span>
		</div>
	</div>
	<div class="min-w-0 flex-1">
		<h1 class="truncate text-2xl font-black text-base-content">{data.user.name}</h1>
		<p class="truncate text-sm text-base-content/60">{data.user.email}</p>
		{#if memberSince}
			<p class="mt-0.5 text-xs text-base-content/50">
				{$t('profile.memberSince', { date: memberSince })}
			</p>
		{/if}
	</div>
	<a
		href="/auth/logout"
		class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-base-content/60 transition-colors hover:bg-error/15 hover:text-error"
	>
		<FluentSignOut24Regular class="size-5" />
		<span class="hidden sm:inline">{$t('nav.logout')}</span>
	</a>
</header>

<section aria-labelledby="profile-statistics">
	<h2 id="profile-statistics" class="mb-3 text-lg font-bold text-base-content">
		{$t('profile.statistics')}
	</h2>
	<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
		{#each tiles as tile (tile.labelKey)}
			{#if tile.href}
				<a href={tile.href} class="card surface group transition-colors hover:border-primary/50">
					<div class="card-body gap-1 p-4">
						<span class="text-xl" aria-hidden="true">{tile.emoji}</span>
						<span class="text-2xl font-black tabular-nums text-base-content">{tile.value}</span>
						<span
							class="text-xs font-semibold text-base-content/60 transition-colors group-hover:text-primary"
						>
							{$t(tile.labelKey)}
						</span>
					</div>
				</a>
			{:else}
				<div class="card surface">
					<div class="card-body gap-1 p-4">
						<span class="text-xl" aria-hidden="true">{tile.emoji}</span>
						<span class="text-2xl font-black tabular-nums text-base-content">{tile.value}</span>
						<span class="text-xs font-semibold text-base-content/60">{$t(tile.labelKey)}</span>
					</div>
				</div>
			{/if}
		{/each}
	</div>
</section>

<section class="mt-8" aria-labelledby="profile-activity">
	<h2 id="profile-activity" class="mb-3 text-lg font-bold text-base-content">
		{$t('profile.activity')}
	</h2>
	<div class="grid gap-3 sm:grid-cols-3">
		<a href="/my-reviews" class="card surface group transition-colors hover:border-primary/50">
			<div class="card-body gap-2 p-4">
				<div class="flex items-center gap-3">
					<div
						class="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary"
					>
						<FluentChat24Regular class="size-5" />
					</div>
					<h3 class="min-w-0 flex-1 font-bold text-base-content">
						{$t('profile.activityReviews')}
					</h3>
					<FluentChevronRight20Regular
						class="size-4 shrink-0 text-base-content/40 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
					/>
				</div>
				<p class="text-sm text-base-content/60">{$t('profile.activityReviewsBody')}</p>
			</div>
		</a>

		<a href="/my-spots" class="card surface group transition-colors hover:border-primary/50">
			<div class="card-body gap-2 p-4">
				<div class="flex items-center gap-3">
					<div
						class="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary"
					>
						<FluentLocation24Regular class="size-5" />
					</div>
					<h3 class="min-w-0 flex-1 font-bold text-base-content">{$t('profile.activitySpots')}</h3>
					<FluentChevronRight20Regular
						class="size-4 shrink-0 text-base-content/40 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
					/>
				</div>
				<p class="text-sm text-base-content/60">{$t('profile.activitySpotsBody')}</p>
			</div>
		</a>

		<a href="/achievements" class="card surface group transition-colors hover:border-primary/50">
			<div class="card-body gap-2 p-4">
				<div class="flex items-center gap-3">
					<div
						class="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary"
					>
						<FluentTrophy24Regular class="size-5" />
					</div>
					<h3 class="min-w-0 flex-1 font-bold text-base-content">
						{$t('profile.activityAchievements')}
					</h3>
					<FluentChevronRight20Regular
						class="size-4 shrink-0 text-base-content/40 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
					/>
				</div>
				<p class="text-sm text-base-content/60">{$t('profile.activityAchievementsBody')}</p>
			</div>
		</a>
	</div>
</section>

<section class="mt-8" aria-labelledby="profile-language">
	<h2 id="profile-language" class="mb-3 text-lg font-bold text-base-content">
		{$t('nav.language')}
	</h2>
	<div class="join" role="group" aria-label={$t('nav.language')}>
		<a
			href="/api/language?lang=en&next=%2Fprofile"
			class="btn btn-sm join-item"
			class:btn-primary={$locale === 'en'}
			aria-current={$locale === 'en' ? 'true' : undefined}
		>
			English
		</a>
		<a
			href="/api/language?lang=de&next=%2Fprofile"
			class="btn btn-sm join-item"
			class:btn-primary={$locale === 'de'}
			aria-current={$locale === 'de' ? 'true' : undefined}
		>
			Deutsch
		</a>
	</div>
</section>
