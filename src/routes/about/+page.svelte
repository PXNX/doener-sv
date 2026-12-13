<!-- src/routes/about/+page.svelte -->
<script lang="ts">
	import type { Component } from 'svelte';
	import { t } from '$lib/i18n';
	import type { TranslationKey } from '$lib/i18n/messages';
	import { releases } from '$lib/changelog';
	import FluentHistory24Regular from '~icons/fluent/history-24-regular';
	import FluentFood20Filled from '~icons/fluent/food-20-filled';
	import FluentBranchFork24Regular from '~icons/fluent/branch-fork-24-regular';
	import FluentOpenRegular from '~icons/fluent/open-24-regular';
	import FluentIcons24Regular from '~icons/fluent/icons-24-regular';
	import FluentLocation24Regular from '~icons/fluent/location-24-regular';
	import FluentMap24Regular from '~icons/fluent/map-24-regular';

	const ruleKeys: TranslationKey[] = [
		'about.rule1',
		'about.rule2',
		'about.rule3',
		'about.rule4',
		'about.rule5',
		'about.rule6',
		'about.rule7',
		'about.rule8',
		'about.rule9',
		'about.rule10',
	];

	const categories: TranslationKey[] = [
		'category.meat',
		'category.bread',
		'category.veggies',
		'category.sauce',
		'category.flavor',
		'category.hygiene',
	];

	interface ProjectLink {
		title: string;
		body: string;
		link: string;
		href: string;
		icon: Component;
		tone: string;
	}

	// The changelog gets its own section on this page, so show the latest few.
	const latestReleases = releases.slice(0, 3);

	const projects: ProjectLink[] = $derived([
		{
			title: $t('about.sourceTitle'),
			body: $t('about.sourceBody'),
			link: $t('about.sourceLink'),
			href: 'https://github.com/PXNX/doener-sv',
			icon: FluentBranchFork24Regular,
			tone: 'bg-primary/15 text-primary',
		},
		{
			title: $t('about.iconsTitle'),
			body: $t('about.iconsBody'),
			link: $t('about.iconsLink'),
			href: 'https://icon-sets.iconify.design/',
			icon: FluentIcons24Regular,
			tone: 'bg-secondary/15 text-secondary',
		},
		{
			title: $t('about.geoTitle'),
			body: $t('about.geoBody'),
			link: $t('about.geoLink'),
			href: 'https://nominatim.openstreetmap.org/',
			icon: FluentLocation24Regular,
			tone: 'bg-info/15 text-info',
		},
		{
			title: $t('about.mapsTitle'),
			body: $t('about.mapsBody'),
			link: $t('about.mapsLink'),
			href: 'https://www.openstreetmap.org/',
			icon: FluentMap24Regular,
			tone: 'bg-success/15 text-success',
		},
	]);
</script>

<svelte:head>
	<title>{$t('about.title')} · {$t('app.title')}</title>
	<meta name="description" content={$t('about.meta')} />
</svelte:head>

<header class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center">
	<div
		class="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-primary-content shadow-lg shadow-primary/20"
	>
		<FluentFood20Filled class="size-8" />
	</div>
	<div class="min-w-0">
		<h1
			class="text-[clamp(1.75rem,1.15rem+2.2vw,2.75rem)] leading-tight font-black text-base-content"
		>
			{$t('about.title')}
		</h1>
		<p class="text-sm text-base-content/60 sm:text-base">{$t('sidebar.tagline')}</p>
	</div>
</header>

<div class="space-y-5">
	<!-- Intro -->
	<section class="card surface @container">
		<div class="card-body gap-4 p-5 md:p-7">
			<div class="flex items-center gap-3">
				<span class="text-3xl" aria-hidden="true">🥙</span>
				<h2 class="text-xl font-bold text-base-content">{$t('about.introTitle')}</h2>
			</div>
			<p class="leading-relaxed text-base-content/80">{$t('about.introBody')}</p>
			<div class="flex flex-wrap gap-1.5">
				{#each categories as category (category)}
					<span class="badge badge-soft badge-primary badge-sm">{$t(category)}</span>
				{/each}
			</div>
		</div>
	</section>

	<!-- Döner codex -->
	<section class="card surface @container">
		<div class="card-body gap-4 p-5 md:p-7">
			<div class="flex items-center gap-3">
				<span class="text-3xl" aria-hidden="true">📜</span>
				<h2 class="text-xl font-bold text-base-content">{$t('about.rulesTitle')}</h2>
			</div>
			<ol class="grid gap-2.5 @md:grid-cols-2">
				{#each ruleKeys as key, index (key)}
					<li class="flex gap-3 rounded-xl bg-base-200/60 p-3">
						<span class="badge badge-primary badge-sm mt-0.5 shrink-0 font-bold">{index + 1}</span>
						<span class="text-sm leading-relaxed text-base-content/80">{$t(key)}</span>
					</li>
				{/each}
			</ol>
		</div>
	</section>

	<!-- Distinction -->
	<section class="alert alert-warning items-start">
		<span class="text-2xl" aria-hidden="true">⚠️</span>
		<div class="min-w-0">
			<h2 class="font-bold">{$t('about.distinctionTitle')}</h2>
			<p class="mt-1 text-sm leading-relaxed">{$t('about.distinctionBody')}</p>
		</div>
	</section>

	<!-- Community -->
	<section class="card surface">
		<div class="card-body flex-row items-start gap-4 p-5">
			<span class="text-2xl" aria-hidden="true">🤝</span>
			<div class="min-w-0">
				<h2 class="font-bold text-base-content">{$t('about.communityTitle')}</h2>
				<p class="mt-1 text-sm leading-relaxed text-base-content/70">
					{$t('about.communityBody')}
				</p>
			</div>
		</div>
	</section>

	<!-- Projects -->
	<section class="card surface @container">
		<div class="card-body gap-4 p-5 md:p-7">
			<h2 class="text-xl font-bold text-base-content">{$t('about.projectTitle')}</h2>
			<div class="grid gap-3 @md:grid-cols-2 @3xl:grid-cols-4">
				{#each projects as project (project.href)}
					<a
						href={project.href}
						target="_blank"
						rel="noopener noreferrer"
						class="group flex flex-col gap-2 rounded-xl bg-base-200/60 p-4 ring-1 ring-transparent transition-all hover:-translate-y-0.5 hover:bg-base-200 hover:ring-primary/40"
					>
						<span class="flex size-10 items-center justify-center rounded-lg {project.tone}">
							<project.icon class="size-5" />
						</span>
						<span class="font-semibold text-base-content">{project.title}</span>
						<span class="text-xs leading-relaxed text-base-content/60">{project.body}</span>
						<span
							class="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-semibold text-primary"
						>
							{project.link}
							<FluentOpenRegular class="size-3.5" aria-hidden="true" />
						</span>
					</a>
				{/each}
			</div>
		</div>
	</section>

	<!-- Changelog -->
	<section class="card surface">
		<div class="card-body gap-3 p-5 md:p-7">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<h2 class="flex items-center gap-2 text-xl font-bold text-base-content">
					<FluentHistory24Regular class="size-5 text-primary" />
					{$t('nav.changelog')}
				</h2>
				<a href="/changelog" class="btn btn-ghost btn-sm">{$t('about.allChanges')}</a>
			</div>
			<ul class="divide-y divide-base-300/60">
				{#each latestReleases as release (release.date)}
					<li>
						<a
							href="/changelog#{release.date}"
							class="flex items-center gap-3 rounded-lg px-1 py-2.5 transition-colors hover:bg-base-200/60"
						>
							<span class="badge badge-ghost badge-sm font-mono">{release.date}</span>
							<span class="min-w-0 flex-1 truncate text-sm font-semibold">{release.title}</span>
							<span class="badge badge-primary badge-soft badge-xs">
								{release.changes.length}
							</span>
						</a>
					</li>
				{/each}
			</ul>
		</div>
	</section>

	<!-- Legal -->
	<section class="card surface">
		<div class="card-body flex-row flex-wrap items-center gap-2 p-4">
			<span class="text-sm font-semibold text-base-content">{$t('about.moreTitle')}</span>
			<div class="ml-auto flex flex-wrap gap-2">
				<a href="/privacy-policy" class="btn btn-ghost btn-sm">{$t('footer.privacy')}</a>
				<button
					type="button"
					class="btn btn-ghost btn-sm"
					onclick={() => window.dispatchEvent(new CustomEvent('doener:cookie-settings'))}
				>
					{$t('cookies.settings')}
				</button>
			</div>
		</div>
	</section>
</div>
