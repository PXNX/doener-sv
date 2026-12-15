<script lang="ts">
	import { browser } from '$app/env';
	import { onMount, type Snippet } from 'svelte';
	import CookieBanner from '$lib/components/CookieBanner.svelte';
	import Sidebar from '$lib/components/Sidebar.svelte';
	import { mergeLocalFavoritesIntoAccount } from '$lib/client/favorites';
	import { locale, setDeviceLocale, setLocale, t } from '$lib/i18n';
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
		setDeviceLocale();
		// Guest favorites follow the account once the user is signed in.
		if (data.user) void mergeLocalFavoritesIntoAccount();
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
