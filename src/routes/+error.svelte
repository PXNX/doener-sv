<script lang="ts">
	import { goto } from '$app/navigation';
	import FluentEmojiCrossMark from '~icons/fluent-emoji/cross-mark';
	import FluentEmojiFaceWithRaisedEyebrow from '~icons/fluent-emoji/face-with-raised-eyebrow';
	import FluentEmojiMagnifyingGlassTiltedLeft from '~icons/fluent-emoji/magnifying-glass-tilted-left';
	import FluentEmojiWarning from '~icons/fluent-emoji/warning';
	import FluentEmojiSos from '~icons/fluent-emoji/sos-button';
	import FluentArrowLeft24Regular from '~icons/fluent/arrow-left-24-regular';
	import FluentHome24Regular from '~icons/fluent/home-24-regular';
	import { page } from '$app/state';

	const status = $derived(page.status);
	const errorMessage = $derived(page.error?.message || 'An unexpected error occurred');
	const isSpotNotFound = $derived(status === 404 && errorMessage.includes('Restaurant'));

	function goHome() {
		goto('/');
	}

	function goBack() {
		// history.back() does nothing when the error page was opened directly.
		if (window.history.length > 1) window.history.back();
		else goto('/');
	}

	// Determine which icon to show based on error type
	const ErrorIcon = $derived.by(() => {
		if (isSpotNotFound) return FluentEmojiMagnifyingGlassTiltedLeft;
		if (status === 404) return FluentEmojiFaceWithRaisedEyebrow;
		if (status === 400) return FluentEmojiWarning;
		if (status >= 500) return FluentEmojiSos;
		return FluentEmojiCrossMark;
	});

	// Determine error title
	const errorTitle = $derived.by(() => {
		if (isSpotNotFound) return 'Spot Not Found';
		if (status === 404) return 'Page Not Found';
		if (status === 400) return 'Bad Request';
		if (status >= 500) return 'Server Error';
		return 'Error';
	});

	// Determine helpful message
	const helpMessage = $derived.by(() => {
		if (isSpotNotFound)
			return "The döner spot you're looking for doesn't exist in our database yet. Try searching for it or check the ID.";
		if (status === 404)
			return "The page you're looking for doesn't exist. It might have been moved or deleted.";
		if (status === 400)
			return 'There was a problem with your request. Please check your input and try again.';
		if (status >= 500)
			return 'Something went wrong on our end. Please try again later or contact support if the problem persists.';
		return 'An unexpected error occurred. Please try again.';
	});
</script>

<svelte:head>
	<title>{errorTitle} · Error {status}</title>
	<meta name="description" content="Error {status}: {errorMessage}" />
</svelte:head>

<div class="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center">
	<div class="card surface w-full">
		<div class="card-body items-center gap-4 p-8 text-center md:p-12">
			<div class="rounded-full bg-error/15 p-5 ring-4 ring-error/10">
				<ErrorIcon class="size-16" aria-hidden="true" />
			</div>

			<p class="text-6xl font-black text-base-content/80">{status}</p>
			<h1 class="text-3xl font-bold text-base-content">{errorTitle}</h1>
			<p class="text-lg text-base-content/70">{errorMessage}</p>
			<p class="text-sm text-base-content/50">{helpMessage}</p>

			<div class="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-center">
				<button onclick={goBack} class="btn btn-ghost gap-2">
					<FluentArrowLeft24Regular class="size-5" />
					<span>Go Back</span>
				</button>

				<button onclick={goHome} class="btn btn-primary gap-2">
					<FluentHome24Regular class="size-5" />
					<span>Go Home</span>
				</button>
			</div>
		</div>
	</div>
</div>
