<script lang="ts">
	import { browser } from '$app/env';
	import { onMount } from 'svelte';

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
	<div class="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-4" role="region" aria-label="Cookie consent">
		<div
			class="alert mx-auto flex max-w-3xl flex-col items-start gap-3 border border-primary/30 bg-base-200/95 shadow-2xl backdrop-blur-sm sm:flex-row sm:items-center"
		>
			<span class="text-2xl" aria-hidden="true">🍪</span>
			<div class="flex-1 text-sm text-base-content/80">
				We use only essential cookies to keep your session and preferences working. Optional
				analytics stay off unless you allow them.
				<a href="/privacy-policy" class="link link-primary">Privacy policy</a>
			</div>
			<div class="flex flex-wrap gap-2">
				<button class="btn btn-ghost btn-sm" onclick={() => preferences?.showModal()}>
					Preferences
				</button>
				<button
					class="btn btn-outline btn-sm"
					onclick={() => save({ analytics: false, marketing: false })}
				>
					Reject optional
				</button>
				<button
					class="btn btn-primary btn-sm"
					onclick={() => save({ analytics: true, marketing: true })}
				>
					Accept all
				</button>
			</div>
		</div>
	</div>
{/if}

<dialog bind:this={preferences} class="modal">
	<div class="modal-box">
		<h3 class="text-lg font-bold">Cookie preferences</h3>
		<p class="mt-1 text-sm text-base-content/60">
			Choose which optional cookies we may use. Essential cookies are always active.
		</p>
		<div class="mt-4 space-y-2">
			<label class="flex items-center justify-between rounded-lg bg-base-200 px-3 py-2">
				<span>
					<span class="block text-sm font-semibold">Essential</span>
					<span class="block text-xs text-base-content/50">Session, language, favorites</span>
				</span>
				<input type="checkbox" class="toggle toggle-primary toggle-sm" checked disabled />
			</label>
			<label class="flex items-center justify-between rounded-lg bg-base-200 px-3 py-2">
				<span>
					<span class="block text-sm font-semibold">Analytics</span>
					<span class="block text-xs text-base-content/50">Anonymous usage statistics</span>
				</span>
				<input type="checkbox" class="toggle toggle-primary toggle-sm" bind:checked={analytics} />
			</label>
			<label class="flex items-center justify-between rounded-lg bg-base-200 px-3 py-2">
				<span>
					<span class="block text-sm font-semibold">Marketing</span>
					<span class="block text-xs text-base-content/50">Personalized recommendations</span>
				</span>
				<input type="checkbox" class="toggle toggle-primary toggle-sm" bind:checked={marketing} />
			</label>
		</div>
		<div class="modal-action">
			<button class="btn btn-sm" onclick={() => preferences?.close()}>Cancel</button>
			<button class="btn btn-primary btn-sm" onclick={() => save({ analytics, marketing })}>
				Save choices
			</button>
		</div>
	</div>
	<form method="dialog" class="modal-backdrop">
		<button>close</button>
	</form>
</dialog>
