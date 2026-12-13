<script lang="ts">
	import { building } from '$app/env';
	import { page } from '$app/state';

	import FluentFood20Filled from '~icons/fluent/food-20-filled';
	import LogosGoogleIcon from '~icons/logos/google-icon';

	// The page is prerendered, so search params are unavailable at build time.
	const next = $derived(building ? '/' : page.url.searchParams.get('next') || '/');
</script>

<svelte:head>
	<title>Login · Döner Rating</title>
	<meta name="description" content="Sign in to rate and review döner spots" />
</svelte:head>

<div class="mx-auto flex min-h-[55vh] max-w-md flex-col justify-center">
	<header class="mb-6 flex items-center gap-4">
		<div
			class="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-primary-content shadow-lg shadow-primary/20"
		>
			<FluentFood20Filled class="size-7" />
		</div>
		<div>
			<h1 class="text-2xl font-black text-base-content">Welcome back</h1>
			<p class="text-sm text-base-content/60">Sign in to rate and review döner</p>
		</div>
	</header>

	<div class="card surface">
		<div class="card-body gap-5 p-6 md:p-8">
			<a
				class="btn border-[#e5e5e5] bg-white text-black hover:bg-neutral hover:text-neutral-content"
				href={`/auth/login/google?next=${encodeURIComponent(next)}`}
			>
				<LogosGoogleIcon class="size-5" />
				Continue with Google
			</a>

			<p class="text-center text-xs text-base-content/50">
				By signing in, you agree to our
				<a href="/privacy-policy" class="link link-primary">privacy policy</a>.
			</p>
		</div>
	</div>
</div>
