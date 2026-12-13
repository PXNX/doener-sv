<!-- src/routes/about/+page.svelte -->
<script lang="ts">
	import FluentFood20Filled from '~icons/fluent/food-20-filled';
	import FluentBranchFork24Regular from '~icons/fluent/branch-fork-24-regular';
	import FluentOpenRegular from '~icons/fluent/open-24-regular';
	import FluentIcons24Regular from '~icons/fluent/icons-24-regular';
</script>

<svelte:head>
	<title>About · Döner Rating</title>
	<meta
		name="description"
		content="What Döner Rating is, the rules of a good döner, and the open source projects behind it."
	/>
</svelte:head>

<header class="mb-6 flex items-center gap-3">
	<div
		class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"
	>
		<FluentFood20Filled class="size-6" />
	</div>
	<div class="min-w-0">
		<h1 class="text-2xl font-black">About Döner Ratings</h1>
		<p class="text-sm text-base-content/60">The real truth about döner</p>
	</div>
</header>

<div class="max-w-3xl space-y-6">
	<!-- Project Overview -->
	<section class="card surface">
		<div class="card-body p-6">
			<div class="mb-4 flex items-center gap-3">
				<span class="text-3xl" aria-hidden="true">🥙</span>
				<h2 class="text-xl font-bold">What is this?</h2>
			</div>
			<div class="space-y-4 leading-relaxed text-base-content/80">
				<p>
					This platform helps you find authentic döner spots based on real experiences from real
					people. We're here to document what matters: the bread, the meat, the spice, the sauces.
					No bullshit, no fake reviews, just honest döner feedback.
				</p>
				<p>
					Whether you're looking for that perfect crispy bread, properly layered meat, or the right
					balance of yoghurt and garlic sauce, our community has you covered. Rate, review, and help
					others find genuine döner experiences.
				</p>
			</div>
		</div>
	</section>

	<!-- Important Distinction -->
	<section class="card surface">
		<div class="card-body p-6">
			<div class="mb-4 flex items-center gap-3">
				<span class="text-3xl" aria-hidden="true">⚠️</span>
				<h2 class="text-xl font-bold">Important Distinction</h2>
			</div>
			<div class="space-y-4 leading-relaxed text-base-content/80">
				<p class="font-semibold text-warning">
					Let's be clear: Döner is NOT to be confused with Persian Kebap.
				</p>
				<p>
					Persian Kebap is superior to Döner anyway. It's a different league. Proper charcoal
					grilling, better spices, real technique. If you want the best, go Persian. But we're not
					here for that.
				</p>
				<p>
					This site is about <strong class="text-base-content">genuine döner</strong>. Not some
					hipster "gourmet döner experience" with truffle oil and artisan bullshit. Not some fancy
					place trying to be something it shouldn't be. Just real döner. The kind you get at 2am.
					The kind that hits right after a long night. The kind that costs what it should cost.
				</p>
				<p class="font-medium text-base-content">
					Döner should taste genuine. No hishi. No pretending. Just proper bread, proper meat,
					proper sauce.
				</p>
			</div>
		</div>
	</section>

	<!-- Döner Rules -->
	<section class="card surface">
		<div class="card-body p-6">
			<div class="mb-4 flex items-center gap-3">
				<span class="text-3xl" aria-hidden="true">📜</span>
				<h2 class="text-xl font-bold">Rules for Döner adventures</h2>
			</div>

			<ol
				class="list-inside list-decimal space-y-3 leading-relaxed text-base-content/80 marker:font-bold marker:text-primary"
			>
				<li>
					The bread must be fresh. Sesame seeds are a must. Fluffy on the inside, crispy on the
					outside, and stable despite the sauce and fat. And please, in a shape that isn't annoying
					when eating.
				</li>
				<li>
					Layered meat is better than minced meat. As long as it's not a phosphate bomb, either is
					fine.
				</li>
				<li>
					Mixed meat (chicken + beef) is fine. Pure chicken is fine. Pure beef is fine. Preferably
					grilled until very crispy.
				</li>
				<li>
					The balance of sauces is important. Yogurt + garlic is classic. Not too garlicky, not too
					runny. Cocktail sauce is rubbish.
				</li>
				<li>Onions and red cabbage belong in a Döner, but not too pungent in taste.</li>
				<li>Spicy or mild is a matter of taste. Both are fine. Order what you want.</li>
				<li>
					Price is important. If you pay more than €10 for a Döner, it had better be exceptional.
					€7-8 is the sweet spot. I know, it hurts.
				</li>
				<li>
					Don't trust Döner at train stations. Rule 10 of
					<a
						class="link link-primary"
						href="https://station-sv.vercel.app"
						target="_blank"
						rel="noopener noreferrer"
					>
						rail adventures
					</a>
					also applies here: “Don't buy a kebab at the train station; it's expensive and often inedible.”
				</li>
				<li>The best Döner stands often don't look fancy.</li>
				<li>
					If stands go overboard with “premium” ingredients and fancy presentation, it's no longer a
					real puristic Döner.
				</li>
			</ol>
		</div>
	</section>

	<!-- Project Info -->
	<section class="card surface">
		<div class="card-body p-6">
			<h2 class="mb-4 text-xl font-bold">Project Info</h2>
			<div class="space-y-4">
				<!-- GitHub -->
				<div class="flex items-start gap-4 rounded-xl bg-base-200/60 p-4">
					<div
						class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"
					>
						<FluentBranchFork24Regular class="size-6" aria-hidden="true" />
					</div>
					<div class="min-w-0 grow">
						<h3 class="mb-1 font-semibold">Source Code</h3>
						<p class="mb-2 text-sm text-base-content/70">
							This project is open source and available on GitHub. Contributions, bug reports, and
							feature requests are welcome. Help us build the best döner database.
						</p>
						<a
							href="https://github.com/PXNX/doener-sv"
							target="_blank"
							rel="noopener noreferrer"
							class="link link-primary inline-flex items-center gap-2 text-sm"
						>
							<span>View on GitHub</span>
							<FluentOpenRegular class="size-4" aria-hidden="true" />
						</a>
					</div>
				</div>

				<!-- Iconify -->
				<div class="flex items-start gap-4 rounded-xl bg-base-200/60 p-4">
					<div
						class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary/15 text-secondary"
					>
						<FluentIcons24Regular class="size-6" aria-hidden="true" />
					</div>
					<div class="min-w-0 grow">
						<h3 class="mb-1 font-semibold">Icons & Design</h3>
						<p class="mb-2 text-sm text-base-content/70">
							All icons used in this project are provided by Iconify, offering access to thousands
							of open source icon sets including Fluent and Fluent Emoji. Making döner search look
							good.
						</p>
						<a
							href="https://icon-sets.iconify.design/"
							target="_blank"
							rel="noopener noreferrer"
							class="link link-primary inline-flex items-center gap-2 text-sm"
						>
							<span>Visit Iconify</span>
							<FluentOpenRegular class="size-4" aria-hidden="true" />
						</a>
					</div>
				</div>

				<!-- Geocoding -->
				<div class="flex items-start gap-4 rounded-xl bg-base-200/60 p-4">
					<div
						class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-info/15 text-info"
					>
						<span class="text-2xl" aria-hidden="true">🗺️</span>
					</div>
					<div class="min-w-0 grow">
						<h3 class="mb-1 font-semibold">Location Services</h3>
						<p class="mb-2 text-sm text-base-content/70">
							City names are automatically determined from GPS coordinates using OpenStreetMap's
							Nominatim reverse geocoding service. Free and open source.
						</p>
						<a
							href="https://nominatim.openstreetmap.org/"
							target="_blank"
							rel="noopener noreferrer"
							class="link link-primary inline-flex items-center gap-2 text-sm"
						>
							<span>Learn about Nominatim</span>
							<FluentOpenRegular class="size-4" aria-hidden="true" />
						</a>
					</div>
				</div>
			</div>
		</div>
	</section>

	<!-- Legal -->
	<section class="card surface">
		<div class="card-body p-6">
			<h2 class="mb-4 text-xl font-bold">Legal</h2>
			<div class="flex flex-wrap items-center gap-3">
				<a href="/privacy-policy" class="btn btn-outline btn-sm">Privacy policy</a>
				<a href="/changelog" class="btn btn-outline btn-sm">Changelog</a>
				<button
					type="button"
					class="btn btn-ghost btn-sm"
					onclick={() => window.dispatchEvent(new CustomEvent('doener:cookie-settings'))}
				>
					Cookie settings
				</button>
			</div>
		</div>
	</section>

	<!-- Community Note -->
	<section class="card surface">
		<div class="card-body p-6">
			<div class="mb-4 flex items-center gap-3">
				<span class="text-3xl" aria-hidden="true">🤝</span>
				<h2 class="text-xl font-bold">Community Project</h2>
			</div>
			<div class="space-y-3 leading-relaxed text-base-content/80">
				<p>
					This is a community-driven project. Every review matters. Every photo helps. Every honest
					rating guides someone to better döner.
				</p>
				<p class="font-medium text-warning">
					Keep it real. Keep it honest. Help others find genuine döner.
				</p>
			</div>
		</div>
	</section>
</div>
