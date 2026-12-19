<script lang="ts">
	import { browser } from '$app/env';
	import { onMount } from 'svelte';
	import { t } from '#lib/i18n';

	const STORAGE_KEY = 'doener_cookie_consent';

	let visible = $state(false);
	let analytics = $state(false);
	let marketing = $state(false);
	let preferences: HTMLDialogElement | undefined = $state();

	onMount(() => {
		if (!browser) return;
		try {
			visible = localStorage.getItem(STORAGE_KEY) === null;
		} catch {
			visible = true;
		}

		// Consent can be revisited from the footer even after it was saved.
		const openSettings = () => preferences?.showModal();
		window.addEventListener('doener:cookie-settings', openSettings);
		return () => window.removeEventListener('doener:cookie-settings', openSettings);
	});

	// The banner floats over the bottom of the page; reserve space for it so it
	// never covers the last buttons of a form or the mobile navigation.
	$effect(() => {
		document.body.classList.toggle('cookie-banner-open', visible);
		return () => document.body.classList.remove('cookie-banner-open');
	});

	function save(choice: { analytics: boolean; marketing: boolean }) {
		try {
			localStorage.setItem(
				STORAGE_KEY,
				JSON.stringify({ ...choice, savedAt: new Date().toISOString() }),
			);
		} catch {
			// Storage can be unavailable (private mode); the banner simply shows again next visit.
		}
		visible = false;
		preferences?.close();
	}
</script>

{#if visible}
	<div
		class="fixed inset-x-0 bottom-0 z-50 p-3 transition-[translate,opacity] duration-300 ease-out starting:translate-y-4 starting:opacity-0 motion-reduce:transition-none sm:p-4"
		role="region"
		aria-label={$t('cookies.region')}
	>
		<div
			class="alert mx-auto flex max-w-3xl flex-col items-start gap-3 border border-primary/30 bg-base-200/95 shadow-2xl backdrop-blur-sm sm:flex-row sm:items-center"
		>
			<span class="text-2xl" aria-hidden="true">🍪</span>
			<div class="flex-1 text-sm text-base-content/80">
				{$t('cookies.message')}
				<a href="/privacy-policy" class="link link-primary">{$t('footer.privacy')}</a>
			</div>
			<div class="flex flex-wrap gap-2">
				<button class="btn btn-ghost btn-sm" onclick={() => preferences?.showModal()}>
					{$t('cookies.preferences')}
				</button>
				<button
					class="btn btn-outline btn-sm"
					onclick={() => save({ analytics: false, marketing: false })}
				>
					{$t('cookies.reject')}
				</button>
				<button
					class="btn btn-primary btn-sm"
					onclick={() => save({ analytics: true, marketing: true })}
				>
					{$t('cookies.accept')}
				</button>
			</div>
		</div>
	</div>
{/if}

<dialog bind:this={preferences} class="modal" aria-labelledby="cookie-preferences-title">
	<div class="modal-box">
		<h3 id="cookie-preferences-title" class="text-lg font-bold">{$t('cookies.title')}</h3>
		<p class="mt-1 text-sm text-base-content/60">
			{$t('cookies.body')}
		</p>
		<div class="mt-4 space-y-2">
			<label class="flex items-center justify-between rounded-lg bg-base-200 px-3 py-2">
				<span>
					<span class="block text-sm font-semibold">{$t('cookies.essential')}</span>
					<span class="block text-xs text-base-content/50">{$t('cookies.essentialDesc')}</span>
				</span>
				<input type="checkbox" class="toggle toggle-primary toggle-sm" checked disabled />
			</label>
			<label class="flex items-center justify-between rounded-lg bg-base-200 px-3 py-2">
				<span>
					<span class="block text-sm font-semibold">{$t('cookies.analytics')}</span>
					<span class="block text-xs text-base-content/50">{$t('cookies.analyticsDesc')}</span>
				</span>
				<input type="checkbox" class="toggle toggle-primary toggle-sm" bind:checked={analytics} />
			</label>
			<label class="flex items-center justify-between rounded-lg bg-base-200 px-3 py-2">
				<span>
					<span class="block text-sm font-semibold">{$t('cookies.marketing')}</span>
					<span class="block text-xs text-base-content/50">{$t('cookies.marketingDesc')}</span>
				</span>
				<input type="checkbox" class="toggle toggle-primary toggle-sm" bind:checked={marketing} />
			</label>
		</div>
		<div class="modal-action">
			<button class="btn btn-sm" onclick={() => preferences?.close()}>
				{$t('common.cancel')}
			</button>
			<button class="btn btn-primary btn-sm" onclick={() => save({ analytics, marketing })}>
				{$t('cookies.save')}
			</button>
		</div>
	</div>
	<form method="dialog" class="modal-backdrop">
		<button>{$t('common.close')}</button>
	</form>
</dialog>
