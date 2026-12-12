<script lang="ts">
	import { browser } from '$app/env';
	import { onMount, type Snippet } from 'svelte';
	import CookieBanner from '$lib/components/CookieBanner.svelte';
	import Sidebar from '$lib/components/Sidebar.svelte';
	import { locale, setDeviceLocale, setLocale } from '$lib/i18n';
	import { translate } from '$lib/i18n/messages';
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
		return locale.subscribe((activeLocale) => {
			document.documentElement.lang = activeLocale;
		});
	});
</script>

<svelte:head>
	<title>{translate(data.locale, 'app.title')}</title>
	<meta name="description" content={translate(data.locale, 'app.description')} />
	<meta name="view-transition" content="same-origin" />
</svelte:head>

<Sidebar user={data.user}>
	{@render children()}
</Sidebar>

<CookieBanner />
