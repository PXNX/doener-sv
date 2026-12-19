<script lang="ts">
	import { browser } from '$app/env';
	import { invalidateAll } from '$app/navigation';
	import { onMount, type Snippet } from 'svelte';
	import CookieBanner from '#lib/components/CookieBanner.svelte';
	import Sidebar from '#lib/components/Sidebar.svelte';
	import { mergeLocalFavoritesIntoAccount } from '#lib/client/favorites';
	import { locale, setLocale, t } from '#lib/i18n';
	import type { LayoutData } from './$types';
	import '../app.css';

	interface Props {
		data: LayoutData;
		children: Snippet;
	}

	let { data, children }: Props = $props();

	$effect(() => {
		if (browser) setLocale(data.locale);
	});

	onMount(() => {
		// Guest favorites follow the account once the user is signed in. After
		// a merge, refresh the page loads so the favorites page shows them.
		if (data.user) {
			void mergeLocalFavoritesIntoAccount().then((merged) => {
				// Refresh the page loads so the favorites page shows merged spots.
				if (merged) invalidateAll().catch(() => {});
			});
		}
		return locale.subscribe((activeLocale) => {
			document.documentElement.lang = activeLocale;
		});
	});
</script>

<svelte:head>
	<title>{$t('app.title')}</title>
	<meta name="description" content={$t('app.description')} />
	<meta name="view-transition" content="same-origin" />
</svelte:head>

<Sidebar user={data.user}>
	{@render children()}
</Sidebar>

<CookieBanner />
