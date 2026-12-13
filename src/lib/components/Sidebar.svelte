<script lang="ts">
	import { page } from '$app/state';
	import { t } from '$lib/i18n';
	import type { Snippet } from 'svelte';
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
	import FluentNavigation24Regular from '~icons/fluent/navigation-24-regular';

	interface Props {
		user?: { name: string; email: string; picture: string | null; isAdmin: boolean } | null;
		children: Snippet;
	}

	let { user = null, children }: Props = $props();

	let open = $state(false);

	// Close the mobile drawer after any in-app navigation.
	let lastPath = $state(page.url.pathname);
	$effect(() => {
		const path = page.url.pathname;
		if (path !== lastPath) {
			lastPath = path;
			open = false;
		}
	});

	const navItems = $derived([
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
</script>

<a
	href="#main-content"
	class="sr-only rounded-lg bg-primary px-4 py-2 font-semibold text-primary-content focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
>
	{$t('a11y.skipToContent')}
</a>

<div class="drawer lg:drawer-open">
	<!-- Kept for the daisyUI drawer CSS; the visible trigger is a real button below. -->
	<input
		id="app-drawer"
		type="checkbox"
		class="drawer-toggle"
		bind:checked={open}
		tabindex="-1"
		aria-hidden="true"
	/>

	<div class="drawer-content flex min-h-dvh flex-col">
		<!-- Mobile top bar: everything sits behind the drawer to save vertical space on desktop. -->
		<header
			class="navbar sticky top-0 z-30 gap-2 border-b border-base-300 bg-base-100/90 px-3 backdrop-blur lg:hidden"
		>
			<button
				type="button"
				class="btn btn-square btn-ghost"
				aria-label={$t('nav.menu')}
				aria-expanded={open}
				aria-controls="app-navigation"
				onclick={() => (open = true)}
			>
				<FluentNavigation24Regular class="size-5" />
			</button>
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

		<main id="main-content" tabindex="-1" class="flex-1 focus:outline-none">
			<div class="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
				{@render children()}
			</div>
		</main>

		<footer class="px-4 pb-6 text-center text-xs text-base-content/50">
			<a href="/privacy-policy" class="link link-hover hover:text-base-content/70">
				{$t('footer.privacy')}
			</a>
			<span class="mx-1">·</span>
			<a href="/changelog" class="link link-hover hover:text-base-content/70">
				{$t('nav.changelog')}
			</a>
			<span class="mx-1">·</span>
			<button
				type="button"
				class="link link-hover hover:text-base-content/70"
				onclick={() => window.dispatchEvent(new CustomEvent('doener:cookie-settings'))}
			>
				{$t('cookies.settings')}
			</button>
		</footer>
	</div>

	<div class="drawer-side z-40">
		<label for="app-drawer" aria-label={$t('nav.closeMenu')} class="drawer-overlay"></label>
		<aside
			id="app-navigation"
			class="flex min-h-full w-64 flex-col border-r border-base-300 bg-base-200"
		>
			<a href="/" class="flex items-center gap-3 px-5 pt-6 pb-5">
				<span
					class="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary text-primary-content shadow-lg shadow-primary/20"
				>
					<FluentFood20Filled class="size-7" />
				</span>
				<span>
					<span class="block text-lg font-black leading-tight text-base-content">
						{$t('app.title')}
					</span>
					<span class="block text-xs text-base-content/50">
						{$t('sidebar.tagline')}
					</span>
				</span>
			</a>

			<nav class="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label={$t('nav.main')}>
				{#each navItems as item (item.href)}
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
								<a
									href="/admin/doener"
									aria-current={isActive('/admin/doener') ? 'page' : undefined}
								>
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
	</div>
</div>
