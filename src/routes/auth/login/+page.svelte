<script lang="ts">
	import { building } from '$app/env';
	import { page } from '$app/state';
	import { t } from '$lib/i18n';
	import FluentFood20Filled from '~icons/fluent/food-20-filled';
	import FluentAdd24Regular from '~icons/fluent/add-24-regular';
	import FluentStar24Regular from '~icons/fluent/star-24-regular';
	import FluentHeart24Regular from '~icons/fluent/heart-24-regular';
	import LogosGoogleIcon from '~icons/logos/google-icon';

	// The page can be prerendered again later, so keep search params guarded.
	const next = $derived(building ? '/' : page.url.searchParams.get('next') || '/');

	const features = $derived([
		{ icon: FluentAdd24Regular, label: $t('login.feature1') },
		{ icon: FluentStar24Regular, label: $t('login.feature2') },
		{ icon: FluentHeart24Regular, label: $t('login.feature3') },
	]);
</script>

<svelte:head>
	<title>{$t('login.title')} · {$t('app.title')}</title>
	<meta name="description" content={$t('login.subtitle')} />
</svelte:head>

<div class="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center">
	<header class="mb-6">
		<div class="mb-4 flex items-center gap-4">
			<div
				class="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-primary-content shadow-lg shadow-primary/25"
			>
				<FluentFood20Filled class="size-8" />
			</div>
			<span class="badge badge-primary badge-soft">{$t('login.badge')}</span>
		</div>
		<h1 class="text-4xl font-black text-base-content">{$t('login.title')}</h1>
		<p class="mt-2 leading-relaxed text-base-content/60">{$t('login.subtitle')}</p>
	</header>

	<div class="card surface">
		<div class="card-body gap-5 p-6">
			<a
				class="btn btn-lg w-full gap-3 border-[#e5e5e5] bg-white text-black hover:bg-neutral hover:text-neutral-content"
				href={`/auth/login/google?next=${encodeURIComponent(next)}`}
			>
				<LogosGoogleIcon class="size-6" />
				{$t('login.google')}
			</a>

			<p class="text-center text-xs text-base-content/50">
				{$t('login.agree')}
				<a href="/privacy-policy" class="link link-primary">{$t('footer.privacy')}</a>.
			</p>
		</div>
	</div>

	<section class="mt-8" aria-labelledby="how-you-help">
		<h2
			id="how-you-help"
			class="mb-3 text-xs font-bold tracking-wide text-base-content/50 uppercase"
		>
			{$t('login.howTitle')}
		</h2>
		<ul class="grid gap-2 sm:grid-cols-3">
			{#each features as feature (feature.label)}
				<li
					class="flex items-start gap-2 rounded-xl bg-base-200/60 p-3 text-sm text-base-content/80"
				>
					<feature.icon class="mt-0.5 size-4 shrink-0 text-primary" />
					<span>{feature.label}</span>
				</li>
			{/each}
		</ul>
	</section>
</div>
