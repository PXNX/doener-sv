<!-- src/routes/(authorized)/achievements/+page.svelte -->
<script lang="ts">
	import type { PageData } from './$types';
	import { t } from '$lib/i18n';
	import type { TranslationKey } from '$lib/i18n/messages';
	import type { AchievementCategory } from '$lib/server/achievements';
	import FluentTrophy24Regular from '~icons/fluent/trophy-24-regular';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	const CATEGORY_ORDER: AchievementCategory[] = [
		'reviews',
		'exploration',
		'contribution',
		'community',
	];

	const CATEGORY_KEYS: Record<AchievementCategory, TranslationKey> = {
		reviews: 'achievements.category.reviews',
		exploration: 'achievements.category.exploration',
		contribution: 'achievements.category.contribution',
		community: 'achievements.category.community',
	};

	const groups = $derived(
		CATEGORY_ORDER.map((category) => ({
			category,
			items: data.achievements.filter((achievement) => achievement.category === category),
		})).filter((group) => group.items.length > 0),
	);
</script>

<svelte:head>
	<title>{$t('achievements.title')} - {$t('app.title')}</title>
	<meta name="description" content={$t('achievements.subtitle')} />
</svelte:head>

<header class="mb-6 flex flex-wrap items-center gap-3">
	<div class="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
		<FluentTrophy24Regular class="size-6" />
	</div>
	<div class="min-w-0 flex-1">
		<h1 class="text-2xl font-black text-base-content">{$t('achievements.title')}</h1>
		<p class="text-sm text-base-content/60">{$t('achievements.subtitle')}</p>
	</div>
	<span class="badge badge-lg badge-primary gap-1">
		{data.summary.unlocked}/{data.summary.total}
	</span>
</header>

<div class="card surface mb-6">
	<div class="card-body gap-2 p-4">
		<div class="flex items-center justify-between gap-3 text-sm">
			<span class="font-semibold text-base-content">
				{$t('achievements.progress', {
					unlocked: data.summary.unlocked,
					total: data.summary.total,
				})}
			</span>
			<span class="text-base-content/60">{data.summary.percent}%</span>
		</div>
		<progress
			class="progress progress-primary w-full"
			value={data.summary.unlocked}
			max={data.summary.total}
			aria-label={$t('achievements.progress', {
				unlocked: data.summary.unlocked,
				total: data.summary.total,
			})}
		></progress>
	</div>
</div>

{#each groups as group (group.category)}
	<section class="mb-6 last:mb-0" aria-labelledby={`achievements-${group.category}`}>
		<h2 id={`achievements-${group.category}`} class="mb-3 text-lg font-bold text-base-content">
			{$t(CATEGORY_KEYS[group.category])}
		</h2>
		<div class="grid gap-3 sm:grid-cols-2">
			{#each group.items as achievement (achievement.id)}
				<article class="card surface {achievement.unlocked ? '' : 'opacity-70'}">
					<div class="card-body gap-3 p-4">
						<div class="flex items-start gap-3">
							<div
								class="flex size-11 shrink-0 items-center justify-center rounded-xl text-2xl {achievement.unlocked
									? 'bg-primary/15'
									: 'bg-base-200 grayscale'}"
								aria-hidden="true"
							>
								{achievement.emoji}
							</div>
							<div class="min-w-0 flex-1">
								<h3 class="font-bold text-base-content">{$t(achievement.titleKey)}</h3>
								<p class="text-sm text-base-content/60">{$t(achievement.descriptionKey)}</p>
							</div>
							{#if achievement.unlocked}
								<span class="badge badge-success badge-sm shrink-0">
									{$t('achievements.unlocked')}
								</span>
							{/if}
						</div>
						<div class="flex items-center gap-2">
							<progress
								class="progress flex-1 {achievement.unlocked
									? 'progress-success'
									: 'progress-primary'}"
								value={achievement.progress}
								max={achievement.target}
								aria-label={$t(achievement.titleKey)}
							></progress>
							<span class="w-10 text-right text-xs tabular-nums text-base-content/60">
								{achievement.progress}/{achievement.target}
							</span>
						</div>
					</div>
				</article>
			{/each}
		</div>
	</section>
{/each}
