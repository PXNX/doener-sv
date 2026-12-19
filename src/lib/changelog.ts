export type ChangeKind = 'added' | 'changed' | 'fixed' | 'removed' | 'performance' | 'security';

export interface Change {
	kind: ChangeKind;
	text: string;
}

export interface Release {
	/** UTC day, used as the key and anchor. */
	date: string;
	title: string;
	summary?: string;
	changes: Change[];
}

/**
 * User-facing release history. Newest first, one entry per UTC day.
 * Only list things people notice on the site; keep internal work out.
 */
export const releases: Release[] = [
	{
		date: '2026-12-19',
		title: 'Faster pages and a smoother map',
		summary: 'Less to download, less waiting, and a map that keeps up with you.',
		changes: [
			{
				kind: 'performance',
				text: 'Search results and favorites load faster: review summaries are computed in the database instead of shuffling every review through the app.',
			},
			{
				kind: 'performance',
				text: 'Your favorites appear immediately when signed in - no more spinner before the cards show up.',
			},
			{
				kind: 'performance',
				text: 'The app downloads less: the legacy font fallback and unused styles are gone.',
			},
			{
				kind: 'fixed',
				text: 'Images that were already cached could stay invisible; they now show up right away.',
			},
			{
				kind: 'changed',
				text: 'The map shows a loading indicator, jumps to a place you searched for, and keeps your position when nothing changed.',
			},
			{
				kind: 'added',
				text: 'Admins get an overview page with live numbers: users, spots and reviews (plus this week and this month), a 14-day activity chart, rating distribution, top cities and contributors, and what needs attention.',
			},
			{
				kind: 'fixed',
				text: 'The cookie banner no longer covers the last buttons of a page or the mobile navigation.',
			},
		],
	},
	{
		date: '2026-12-15',
		title: 'Achievements and your profile',
		summary: 'Your döner milestones and activity, now in one place.',
		changes: [
			{
				kind: 'added',
				text: 'Signed-in users get an achievements page with milestones for reviews, explored cities and countries, added spots, photos and community love.',
			},
			{
				kind: 'added',
				text: 'Every achievement shows its progress, so you always see what comes next.',
			},
			{
				kind: 'added',
				text: 'Your profile now has a statistics section: reviews, spots added, cities, countries, upvotes, photos and the average rating you give.',
			},
			{
				kind: 'added',
				text: 'From your profile you can jump straight to your own reviews, your spots and your achievements.',
			},
			{
				kind: 'added',
				text: 'A new My spots page lists every döner spot you have added to the map.',
			},
			{
				kind: 'added',
				text: 'You can now edit or delete your own review; editing reopens the review wizard with your previous answers.',
			},
			{
				kind: 'added',
				text: 'Search results can be shown on a map; tap a pin to open the spot.',
			},
			{
				kind: 'added',
				text: 'Restaurant links can be shared with a button, and they now carry a title, description and preview image for chat and social apps.',
			},
			{
				kind: 'added',
				text: 'Adding a spot that already exists nearby now shows the existing entry instead of creating a duplicate.',
			},
			{
				kind: 'added',
				text: 'Every spot page has a photo section with a lightbox that steps through all döner photos.',
			},
			{
				kind: 'added',
				text: 'Saving a review now celebrates the achievements it unlocked.',
			},
			{
				kind: 'added',
				text: 'The language can be switched between English and German and is remembered.',
			},
			{
				kind: 'added',
				text: 'A surprise-me button opens a random döner spot.',
			},
			{
				kind: 'added',
				text: 'Spot pages show when the price was last reported, so old prices do not look fresh.',
			},
			{
				kind: 'performance',
				text: 'Busy spot pages stay fast: the rating summary is computed in the database instead of loading every review.',
			},
			{
				kind: 'performance',
				text: 'Long review lists load page by page, with a load-more button.',
			},
			{
				kind: 'performance',
				text: 'Search stays fast as the map grows.',
			},
			{
				kind: 'performance',
				text: 'The surprise-me button picks a random spot without scanning the whole map.',
			},
			{
				kind: 'changed',
				text: 'On phones, the bottom bar opens your profile, where you can also log out.',
			},
		],
	},
	{
		date: '2026-12-13',
		title: 'Faster loading and complete translations',
		summary:
			'Less to download on the first visit, fewer round trips while browsing, and every screen speaks your language.',
		changes: [
			{
				kind: 'performance',
				text: 'The app font is compressed and preloaded, so text appears sooner.',
			},
			{
				kind: 'performance',
				text: 'The map loads only when you open the add or edit form, and is lighter than before.',
			},
			{
				kind: 'performance',
				text: 'Restaurant pages fetch their data in fewer database round trips.',
			},
			{
				kind: 'performance',
				text: 'Images are compressed better and keep the same address, so repeat visits reuse them from the cache.',
			},
			{
				kind: 'performance',
				text: 'Search results arrive with the first page response instead of after the app starts up.',
			},
			{
				kind: 'performance',
				text: 'Static pages are served as files and repeated data is cached, so revisiting a page feels instant.',
			},
			{
				kind: 'fixed',
				text: 'English and German are complete: filter chips, the cookie banner, favorites and review labels are all translated.',
			},
			{
				kind: 'fixed',
				text: 'The favorites page says so when loading fails instead of showing an empty list.',
			},
			{
				kind: 'fixed',
				text: 'Distance ranking now includes every nearby spot, not just an arbitrary slice.',
			},
			{
				kind: 'changed',
				text: 'On phones, navigation is a floating bottom bar and the add button floats above it.',
			},
			{
				kind: 'changed',
				text: 'Privacy, changelog and cookie settings links now live on the about page.',
			},
			{
				kind: 'changed',
				text: 'The installed app uses the dark blue theme color instead of orange.',
			},
			{
				kind: 'changed',
				text: 'The about page has a fresh layout and is now available in English and German.',
			},
			{
				kind: 'changed',
				text: 'The home and login pages were redesigned and are fully translated.',
			},
			{
				kind: 'changed',
				text: 'The changelog groups entries by type and no longer shows the release calendar.',
			},
			{
				kind: 'changed',
				text: 'The login page is now about contributing, with a "Hallo Chef" welcome.',
			},
			{
				kind: 'fixed',
				text: 'Sorting reviews by score applies immediately and stays correct while you upvote.',
			},
			{
				kind: 'fixed',
				text: 'Adding and editing a döner spot now saves the map pin and every selected option instead of failing.',
			},
			{
				kind: 'fixed',
				text: 'The cropped photo and gallery photos are the ones that actually get uploaded.',
			},
			{
				kind: 'fixed',
				text: 'The edit form lists what still needs fixing instead of doing nothing, and moving a spot updates its city.',
			},
			{
				kind: 'security',
				text: 'After signing in you are only ever returned to this site.',
			},
		],
	},
	{
		date: '2026-12-12',
		title: 'Desktop sidebar, changelog and a faster app',
		summary:
			'Navigation moves into a sidebar on desktop, the site gets a changelog page, and search results arrive faster.',
		changes: [
			{ kind: 'added', text: 'A persistent sidebar on desktop with every section in one place.' },
			{ kind: 'added', text: 'This changelog page, including filters by kind of change.' },
			{ kind: 'added', text: 'A mobile menu drawer for small screens.' },
			{ kind: 'changed', text: 'The cookie banner now offers granular preferences.' },
			{ kind: 'performance', text: 'Search results load much faster on large listings.' },
			{
				kind: 'performance',
				text: 'Images and icons load lazily, and the favorites counter no longer polls every second.',
			},
			{ kind: 'fixed', text: 'Layout no longer wastes vertical space on wide screens.' },
			{ kind: 'fixed', text: 'Submitting a review without a description no longer gets stuck.' },
		],
	},
	{
		date: '2026-08-26',
		title: 'Discovery and detail redesign',
		summary: 'Image-led discovery cards, five point ratings and a richer restaurant profile.',
		changes: [
			{ kind: 'added', text: 'A radar chart that breaks down the taste of every spot.' },
			{ kind: 'added', text: 'German and English, detected from your device language.' },
			{ kind: 'changed', text: 'Search results and detail pages redesigned around photos.' },
			{
				kind: 'changed',
				text: 'Rank results by overall, meat, bread, veggies, sauce or distance.',
			},
			{ kind: 'fixed', text: 'Stable image sizes and better rating contrast.' },
			{
				kind: 'performance',
				text: 'Images load straight from storage instead of through the app.',
			},
		],
	},
	{
		date: '2026-05-14',
		title: 'Detailed reviews',
		summary: 'Review the meat, bread, veggies, sauces, price and cleanliness separately.',
		changes: [
			{ kind: 'added', text: 'Category ratings for meat, bread, veggies and sauces.' },
			{ kind: 'added', text: 'Restaurant profiles summarised from all community reviews.' },
			{ kind: 'changed', text: 'The review form is split into clear sections.' },
			{ kind: 'fixed', text: 'Rating calculations and review display.' },
		],
	},
	{
		date: '2026-02-03',
		title: 'Maps, search and location',
		summary: 'Search by place, pick a location on the map and paste Google Maps links.',
		changes: [
			{ kind: 'added', text: 'An interactive map and location picker when adding a spot.' },
			{ kind: 'added', text: 'Search by city or place, and rank by distance from you.' },
			{ kind: 'added', text: 'Paste a Google Maps link to fill in the name and coordinates.' },
		],
	},
	{
		date: '2025-12-22',
		title: 'First döner',
		summary: 'The first release: browse, review and rate döner spots.',
		changes: [
			{ kind: 'added', text: 'Discover döner spots with search and filters.' },
			{ kind: 'added', text: 'Reviews with photos, ratings and tasting notes.' },
			{ kind: 'added', text: 'Sign in with Google, plus admin moderation screens.' },
			{ kind: 'added', text: 'Favorites, a privacy policy and a responsive dark layout.' },
		],
	},
];
