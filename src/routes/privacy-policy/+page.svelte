<script lang="ts">
	import FluentShieldCheckmark24Regular from '~icons/fluent/shield-checkmark-24-regular';
</script>

<svelte:head>
	<title>Privacy Policy · Döner Rating</title>
	<meta
		name="description"
		content="What data Döner Rating stores, why we store it, which cookies and third parties are involved, and your rights under the GDPR."
	/>
</svelte:head>

<header class="mb-6 flex items-center gap-3">
	<div
		class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"
	>
		<FluentShieldCheckmark24Regular class="size-6" />
	</div>
	<div class="min-w-0">
		<h1 class="text-2xl font-black">Privacy Policy</h1>
		<p class="text-sm text-base-content/60">What we store, why, and your rights</p>
	</div>
</header>

<div class="max-w-3xl space-y-6">
	<section class="card surface">
		<div class="card-body p-6">
			<p class="text-sm text-base-content/60">Last updated: 12 December 2026</p>
			<p class="mt-3 leading-relaxed text-base-content/80">
				Döner Rating is a community map for finding and rating döner spots. The operator of Döner
				Rating is the data controller for the processing described here. This policy explains which
				personal data we store, why we store it, and what rights you have under the General Data
				Protection Regulation (GDPR). In short: we use your data to run the site, we do not sell it.
			</p>
		</div>
	</section>

	<section class="card surface">
		<div class="card-body p-6">
			<h2 class="mb-4 text-xl font-bold">What we store and why</h2>
			<div class="space-y-4 leading-relaxed text-base-content/80">
				<h3 class="font-semibold text-base-content">Account data</h3>
				<p>
					When you sign in with Google, we receive your email address, display name and profile
					photo. We store them with your user record so your reviews are attributed to you and so
					you can sign in again.
				</p>

				<h3 class="font-semibold text-base-content">Reviews, ratings and photos</h3>
				<p>
					Reviews you write, star ratings, restaurant details you submit and photos you upload.
					Photos are stored in Backblaze B2, the rest in our database. Reviews, ratings and photos
					are public on the site.
				</p>

				<h3 class="font-semibold text-base-content">Saved favorites</h3>
				<p>
					Spots you favorite while signed in are stored with your account, so they appear on every
					device. Favorites saved before signing in stay in localStorage and are merged into your
					account on your next sign-in.
				</p>

				<h3 class="font-semibold text-base-content">Preferences in your browser</h3>
				<p>
					Your last search term and filters and your cookie consent choice are kept in localStorage
					on your device. Favorite IDs are kept there too while you are not signed in, and are only
					sent to us to load those restaurants.
				</p>

				<p>
					We use this data to run the community döner map, to show and moderate reviews and photos,
					to keep you signed in, and to remember your settings. Moderation means admins may review
					submitted content.
				</p>
			</div>
		</div>
	</section>

	<section class="card surface">
		<div class="card-body p-6">
			<h2 class="mb-4 text-xl font-bold">Cookies and local storage</h2>
			<ul class="list-inside list-disc space-y-2 leading-relaxed text-base-content/80">
				<li>
					<strong class="text-base-content">Session cookie</strong> (<code>session</code>) after you
					sign in with Google. It keeps you logged in. Short-lived OAuth cookies are also set during
					the sign-in flow.
				</li>
				<li>
					<strong class="text-base-content">localStorage</strong> for guest favorites (<code>
						doener_favorites
					</code>), search term (<code>doener_search_term</code>), filters (<code>
						doener_search_filters
					</code>) and cookie consent choice (<code>doener_cookie_consent</code>).
				</li>
			</ul>
			<p class="mt-4 leading-relaxed text-base-content/80">
				There are no analytics or marketing scripts on the site today. The consent banner offers
				analytics and marketing toggles, but nothing optional is loaded yet. If that changes,
				optional tools will only load after you consent. You can clear cookies and local storage at
				any time in your browser settings.
			</p>
		</div>
	</section>

	<section class="card surface">
		<div class="card-body p-6">
			<h2 class="mb-4 text-xl font-bold">Third parties</h2>
			<ul class="list-inside list-disc space-y-2 leading-relaxed text-base-content/80">
				<li>
					<strong class="text-base-content">Google</strong> for sign-in via Google OAuth. Google's own
					privacy policy applies to the sign-in flow.
				</li>
				<li>
					<strong class="text-base-content">Backblaze B2</strong> for storing uploaded photos.
				</li>
				<li>
					<strong class="text-base-content">OpenStreetMap / Nominatim</strong> for turning coordinates
					or place names into city names and addresses.
				</li>
				<li>
					<strong class="text-base-content">Vercel</strong> for hosting the site. Like any host, Vercel
					processes technical request data such as IP addresses in server logs.
				</li>
			</ul>
			<p class="mt-4 leading-relaxed text-base-content/80">
				We do not sell or rent your personal data, and we do not share it beyond the services listed
				above except where the law requires it.
			</p>
		</div>
	</section>

	<section class="card surface">
		<div class="card-body p-6">
			<h2 class="mb-4 text-xl font-bold">Retention and deletion</h2>
			<p class="leading-relaxed text-base-content/80">
				Account data, reviews and photos are kept while your account or the content exists. You can
				request deletion of your account or individual content through the project's issue tracker
				or by contacting an admin. Some data may be kept longer where the law requires it.
			</p>
		</div>
	</section>

	<section class="card surface">
		<div class="card-body p-6">
			<h2 class="mb-4 text-xl font-bold">Your rights</h2>
			<p class="leading-relaxed text-base-content/80">
				Under the GDPR you have the right to access your data, to have inaccurate data corrected, to
				have your data deleted, to restrict processing, to data portability, and to object to
				processing. Where processing is based on consent, you can withdraw it at any time.
			</p>
		</div>
	</section>

	<section class="card surface">
		<div class="card-body p-6">
			<h2 class="mb-4 text-xl font-bold">Contact</h2>
			<p class="leading-relaxed text-base-content/80">
				Questions about privacy, or a request to access or delete data? Open an issue in the project
				repository:
			</p>
			<a
				href="https://github.com/PXNX/doener-sv/issues"
				target="_blank"
				rel="noopener noreferrer"
				class="link link-primary mt-2 inline-block break-all"
			>
				github.com/PXNX/doener-sv/issues
			</a>
			<p class="mt-4 text-sm leading-relaxed text-base-content/60">
				If you believe your data protection rights were violated, you can also lodge a complaint
				with your local data protection authority.
			</p>
		</div>
	</section>
</div>
