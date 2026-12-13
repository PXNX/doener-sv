<script lang="ts">
	import { building } from '$app/env';
	import { page } from '$app/state';
	import { t } from '$lib/i18n';
	import FluentFood20Filled from '~icons/fluent/food-20-filled';
	import FluentCheckmark20Filled from '~icons/fluent/checkmark-20-filled';
	import LogosGoogleIcon from '~icons/logos/google-icon';

	// The page can be prerendered again later, so keep search params guarded.
	const next = $derived(building ? '/' : page.url.searchParams.get('next') || '/');
	const features = $derived([$t('login.feature1'), $t('login.feature2'), $t('login.feature3')]);
</script>

<svelte:head>
	<title>{$t('login.title')} · {$t('app.title')}</title>
	<meta name="description" content={$t('login.subtitle')} />
</svelte:head>

<div class="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center">
	<header class="mb-6 text-center">
		<div
			class="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-primary-content shadow-lg shadow-primary/25"
		>
			<FluentFood20Filled class="size-9" />
		</div>
		<h1 class="text-3xl font-black text-base-content">{$t('login.title')}</h1>
		<p class="mt-1 text-base-content/60">{$t('login.subtitle')}</p>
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

	<ul class="mt-6 space-y-2 text-sm text-base-content/60">
		{#each features as feature (feature)}
			<li class="flex items-center gap-2">
				<FluentCheckmark20Filled class="size-4 shrink-0 text-success" aria-hidden="true" />
				<span>{feature}</span>
			</li>
		{/each}
	</ul>
</div>
