<script lang="ts">
	import { page } from '$app/state';
	import { locale, t } from '#lib/i18n';
	import type { Component, Snippet } from 'svelte';
	import FluentFood20Filled from '~icons/fluent/food-20-filled';
	import FluentEmojiStuffedFlatbread from '~icons/fluent-emoji/stuffed-flatbread';
	import FluentHome24Regular from '~icons/fluent/home-24-regular';
	import FluentStar24Regular from '~icons/fluent/star-24-regular';
	import FluentAdd24Regular from '~icons/fluent/add-24-regular';
	import FluentChat24Regular from '~icons/fluent/chat-24-regular';
	import FluentTrophy24Regular from '~icons/fluent/trophy-24-regular';
	import FluentLocation24Regular from '~icons/fluent/location-24-regular';
	import FluentShield24Regular from '~icons/fluent/shield-24-regular';
	import FluentInfo24Regular from '~icons/fluent/info-24-regular';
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

	// The changelog is linked from the about page, not from the navigation.
	const navItems: NavItem[] = $derived([
		{ href: '/', label: $t('nav.discover'), icon: FluentHome24Regular, exact: true },
		{ href: '/favorites', label: $t('nav.favorites'), icon: FluentStar24Regular },
		{ href: '/doener/create', label: $t('nav.addRestaurant'), icon: FluentAdd24Regular },
		...(user
			? [
					{ href: '/my-reviews', label: $t('nav.myReviews'), icon: FluentChat24Regular },
					{ href: '/my-spots', label: $t('nav.mySpots'), icon: FluentLocation24Regular },
					{ href: '/achievements', label: $t('nav.achievements'), icon: FluentTrophy24Regular },
				]
			: []),
		{ href: '/about', label: $t('nav.about'), icon: FluentInfo24Regular },
	]);

	function isActive(href: string, exact = false): boolean {
		const path = page.url.pathname;
		if (href === '/') return path === '/';
		if (exact) return path === href;
		return path === href || path.startsWith(href + '/');
	}
</script>

{#snippet navLink(item: NavItem)}
	<a
		href={item.href}
		aria-current={isActive(item.href, item.exact) ? 'page' : undefined}
		class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors {isActive(
			item.href,
			item.exact,
		)
			? 'bg-primary/15 text-primary ring-1 ring-primary/30'
			: 'text-base-content/70 hover:bg-base-300/70 hover:text-base-content'}"
	>
		<item.icon class="size-5" />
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
				{@render navLink(item)}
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
							<a href="/admin" aria-current={isActive('/admin', true) ? 'page' : undefined}>
								{$t('admin.overview')}
							</a>
						</li>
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
			<div class="mb-2 flex items-center justify-between px-2">
				<span class="text-xs font-semibold text-base-content/50">{$t('nav.language')}</span>
				<div class="join" role="group" aria-label={$t('nav.language')}>
					<a
						href="/api/language?lang=en&next={encodeURIComponent(
							page.url.pathname + page.url.search,
						)}"
						class="btn btn-xs join-item"
						class:btn-primary={$locale === 'en'}
						aria-current={$locale === 'en' ? 'true' : undefined}
					>
						EN
					</a>
					<a
						href="/api/language?lang=de&next={encodeURIComponent(
							page.url.pathname + page.url.search,
						)}"
						class="btn btn-xs join-item"
						class:btn-primary={$locale === 'de'}
						aria-current={$locale === 'de' ? 'true' : undefined}
					>
						DE
					</a>
				</div>
			</div>
			{#if user}
				<a
					href="/profile"
					aria-current={isActive('/profile') ? 'page' : undefined}
					class="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors {isActive(
						'/profile',
					)
						? 'bg-primary/15 ring-1 ring-primary/30'
						: 'hover:bg-base-300/70'}"
				>
					<div class="avatar avatar-placeholder">
						<div class="w-9 rounded-full bg-primary/20 text-primary">
							<span class="text-sm font-bold">{user.name.slice(0, 1).toUpperCase()}</span>
						</div>
					</div>
					<div class="min-w-0 flex-1">
						<p class="truncate text-sm font-semibold text-base-content">{user.name}</p>
						<p class="truncate text-xs text-base-content/50">{user.email}</p>
					</div>
				</a>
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
		<main id="main-content" tabindex="-1" class="flex-1 pb-28 focus:outline-none lg:pb-0">
			<div class="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
				{@render children()}
			</div>
		</main>
	</div>
</div>

<!-- Mobile: liquid-glass bottom bar with a raised add button. -->
<nav
	class="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] lg:hidden"
	aria-label={$t('nav.main')}
>
	<div
		class="glass mx-auto flex max-w-md items-center justify-around gap-1 rounded-full px-2 py-1.5 shadow-2xl shadow-black/40"
	>
		<a
			href="/"
			aria-label={$t('nav.discover')}
			aria-current={isActive('/') ? 'page' : undefined}
			class="flex size-12 flex-col items-center justify-center rounded-full transition-colors {isActive(
				'/',
			)
				? 'text-primary'
				: 'text-base-content/60 hover:text-base-content'}"
		>
			<FluentEmojiStuffedFlatbread class="size-6" />
		</a>

		<a
			href="/favorites"
			aria-label={$t('nav.favorites')}
			aria-current={isActive('/favorites') ? 'page' : undefined}
			class="flex size-12 flex-col items-center justify-center rounded-full transition-colors {isActive(
				'/favorites',
			)
				? 'text-primary'
				: 'text-base-content/60 hover:text-base-content'}"
		>
			<FluentStar24Regular class="size-6" />
		</a>

		<a
			href="/doener/create"
			aria-label={$t('nav.addRestaurant')}
			class="-my-5 flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-primary-content shadow-lg shadow-primary/40 ring-4 ring-base-100/50 transition-transform hover:scale-105 active:scale-95"
		>
			<FluentAdd24Regular class="size-7" />
		</a>

		<a
			href="/about"
			aria-label={$t('nav.about')}
			aria-current={isActive('/about') ? 'page' : undefined}
			class="flex size-12 flex-col items-center justify-center rounded-full transition-colors {isActive(
				'/about',
			)
				? 'text-primary'
				: 'text-base-content/60 hover:text-base-content'}"
		>
			<FluentInfo24Regular class="size-6" />
		</a>

		{#if user}
			<a
				href="/profile"
				aria-label={$t('nav.profile')}
				aria-current={isActive('/profile') ? 'page' : undefined}
				class="flex size-12 flex-col items-center justify-center rounded-full transition-colors {isActive(
					'/profile',
				)
					? 'text-primary'
					: 'text-base-content/60 hover:text-base-content'}"
			>
				<span
					class="flex size-8 items-center justify-center rounded-full bg-primary/20 text-sm font-bold text-primary"
				>
					{user.name.slice(0, 1).toUpperCase()}
				</span>
			</a>
		{:else}
			<a
				href="/auth/login"
				aria-label={$t('nav.login')}
				class="flex size-12 flex-col items-center justify-center rounded-full text-base-content/60 transition-colors hover:text-base-content"
			>
				<FluentPerson24Regular class="size-6" />
			</a>
		{/if}
	</div>
</nav>
