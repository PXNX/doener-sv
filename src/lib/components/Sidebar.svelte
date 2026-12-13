<script lang="ts">
	import { page } from '$app/state';
	import { t } from '$lib/i18n';
	import type { Component, Snippet } from 'svelte';
	import FluentFood20Filled from '~icons/fluent/food-20-filled';
	import FluentHome24Regular from '~icons/fluent/home-24-regular';
	import FluentStar24Regular from '~icons/fluent/star-24-regular';
	import FluentAdd24Regular from '~icons/fluent/add-24-regular';
	import FluentChat24Regular from '~icons/fluent/chat-24-regular';
	import FluentShield24Regular from '~icons/fluent/shield-24-regular';
	import FluentInfo24Regular from '~icons/fluent/info-24-regular';
	import FluentHistory24Regular from '~icons/fluent/history-24-regular';
	import FluentPerson24Regular from '~icons/fluent/person-24-regular';
	import FluentSignOut24Regular from '~icons/fluent/sign-out-24-regular';
	import FluentChevronDown20Regular from '~icons/fluent/chevron-down-20-regular';

	interface Props {
		user?: { name: string; email: string; picture: string | null; isAdmin: boolean } | null;
		children: Snippet;
	}

	let { user = null, children }: Props = $props();

	interface NavItem {
		href: string;
		label: string;
		icon: Component;
		exact?: boolean;
	}

	const navItems: NavItem[] = $derived([
		{ href: '/', label: $t('nav.discover'), icon: FluentHome24Regular, exact: true },
		{ href: '/favorites', label: $t('nav.favorites'), icon: FluentStar24Regular },
		{ href: '/doener/create', label: $t('nav.addRestaurant'), icon: FluentAdd24Regular },
		...(user
			? [{ href: '/my-reviews', label: $t('nav.myReviews'), icon: FluentChat24Regular }]
			: []),
		{ href: '/about', label: $t('nav.about'), icon: FluentInfo24Regular },
		{ href: '/changelog', label: $t('nav.changelog'), icon: FluentHistory24Regular },
	]);

	function isActive(href: string, exact = false): boolean {
		const path = page.url.pathname;
		if (href === '/') return path === '/';
		if (exact) return path === href;
		return path === href || path.startsWith(href + '/');
	}

	const linkClass = (active: boolean, horizontal: boolean) =>
		`${horizontal ? 'flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs' : 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm'} font-semibold transition-colors ${
			active
				? 'bg-primary/15 text-primary ring-1 ring-primary/30'
				: 'text-base-content/70 hover:bg-base-300/70 hover:text-base-content'
		}`;
</script>

{#snippet navLink(item: NavItem, horizontal: boolean)}
	<a
		href={item.href}
		aria-current={isActive(item.href, item.exact) ? 'page' : undefined}
		class={linkClass(isActive(item.href, item.exact), horizontal)}
	>
		<item.icon class={horizontal ? 'size-4' : 'size-5'} />
		<span>{item.label}</span>
	</a>
{/snippet}

<a
	href="#main-content"
	class="sr-only rounded-lg bg-primary px-4 py-2 font-semibold text-primary-content focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
>
	{$t('a11y.skipToContent')}
</a>

<div class="flex min-h-dvh">
	<!-- Desktop rail: persistent navigation that frees up vertical space. -->
	<aside
		class="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-base-300 bg-base-200 lg:flex"
	>
		<a href="/" class="flex items-center gap-3 px-5 pt-6 pb-5">
			<span
				class="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary text-primary-content shadow-lg shadow-primary/20"
			>
				<FluentFood20Filled class="size-7" />
			</span>
			<span>
				<span class="block text-lg leading-tight font-black text-base-content">
					{$t('app.title')}
				</span>
				<span class="block text-xs text-base-content/50">
					{$t('sidebar.tagline')}
				</span>
			</span>
		</a>

		<nav class="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label={$t('nav.main')}>
			{#each navItems as item (item.href)}
				{@render navLink(item, false)}
			{/each}

			{#if user?.isAdmin}
				<details class="dropdown w-full">
					<summary
						class="flex w-full cursor-pointer list-none items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors {isActive(
							'/admin',
						)
							? 'bg-primary/15 text-primary ring-1 ring-primary/30'
							: 'text-base-content/70 hover:bg-base-300/70 hover:text-base-content'}"
					>
						<FluentShield24Regular class="size-5" />
						<span>{$t('nav.admin')}</span>
						<FluentChevronDown20Regular class="ml-auto size-4" />
					</summary>
					<ul
						class="menu dropdown-content z-50 mt-1 w-full rounded-box bg-base-100 p-2 shadow-xl ring-1 ring-base-300"
					>
						<li>
							<a
								href="/admin/reviews"
								aria-current={isActive('/admin/reviews') ? 'page' : undefined}
							>
								{$t('admin.reviews')}
							</a>
						</li>
						<li>
							<a href="/admin/doener" aria-current={isActive('/admin/doener') ? 'page' : undefined}>
								{$t('admin.doener')}
							</a>
						</li>
					</ul>
				</details>
			{/if}
		</nav>

		<div class="border-t border-base-300 p-3">
			{#if user}
				<div class="flex items-center gap-3 rounded-lg px-2 py-2">
					<div class="avatar avatar-placeholder">
						<div class="w-9 rounded-full bg-primary/20 text-primary">
							<span class="text-sm font-bold">{user.name.slice(0, 1).toUpperCase()}</span>
						</div>
					</div>
					<div class="min-w-0 flex-1">
						<p class="truncate text-sm font-semibold text-base-content">{user.name}</p>
						<p class="truncate text-xs text-base-content/50">{user.email}</p>
					</div>
				</div>
				<a
					href="/auth/logout"
					class="mt-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-base-content/60 transition-colors hover:bg-error/15 hover:text-error"
				>
					<FluentSignOut24Regular class="size-5" />
					{$t('nav.logout')}
				</a>
			{:else}
				<a href="/auth/login" class="btn btn-primary btn-sm w-full gap-2">
					<FluentPerson24Regular class="size-4" />
					{$t('nav.login')}
				</a>
			{/if}
		</div>
	</aside>

	<div class="flex min-w-0 flex-1 flex-col">
		<!-- Mobile top bar -->
		<header
			class="navbar sticky top-0 z-30 gap-2 border-b border-base-300 bg-base-100/90 px-3 backdrop-blur lg:hidden"
		>
			<a href="/" class="flex items-center gap-2 font-bold text-base-content">
				<span
					class="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-secondary text-primary-content"
				>
					<FluentFood20Filled class="size-5" />
				</span>
				<span>{$t('app.title')}</span>
			</a>
			<div class="ml-auto">
				{#if user}
					<a href="/auth/logout" class="btn btn-ghost btn-square" aria-label={$t('nav.logout')}>
						<FluentSignOut24Regular class="size-5" />
					</a>
				{:else}
					<a href="/auth/login" class="btn btn-ghost btn-square" aria-label={$t('nav.login')}>
						<FluentPerson24Regular class="size-5" />
					</a>
				{/if}
			</div>
		</header>

		<!-- Mobile navigation: one scrollable row instead of a drawer. -->
		<nav
			class="flex items-center gap-1 overflow-x-auto border-b border-base-300 bg-base-200/60 px-2 py-1.5 lg:hidden"
			aria-label={$t('nav.main')}
		>
			{#each navItems as item (item.href)}
				{@render navLink(item, true)}
			{/each}
			{#if user?.isAdmin}
				<a
					href="/admin/reviews"
					aria-current={isActive('/admin/reviews') ? 'page' : undefined}
					class={linkClass(isActive('/admin/reviews'), true)}
				>
					<FluentShield24Regular class="size-4" />
					<span>{$t('admin.reviews')}</span>
				</a>
				<a
					href="/admin/doener"
					aria-current={isActive('/admin/doener') ? 'page' : undefined}
					class={linkClass(isActive('/admin/doener'), true)}
				>
					<FluentShield24Regular class="size-4" />
					<span>{$t('admin.doener')}</span>
				</a>
			{/if}
		</nav>

		<main id="main-content" tabindex="-1" class="flex-1 focus:outline-none">
			<div class="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
				{@render children()}
			</div>
		</main>
	</div>
</div>
