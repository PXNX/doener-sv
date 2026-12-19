import { expect, test, type Page } from '@playwright/test';

// The dev server signs in as admin (playwright.config.ts), so every screen -
// including the admin area - is reachable. Viewports are set explicitly per
// test, so the Mobile Chrome project would only duplicate the work.
const dedupeProjects = (testInfo: { project: { name: string } }) =>
	test.skip(testInfo.project.name !== 'chromium', 'viewports are set explicitly');

const PEOPLE_SCREENS: { name: string; path: string }[] = [
	{ name: 'home', path: '/' },
	{ name: 'search results', path: '/?location=Berlin' },
	{ name: 'detail', path: '/doener/1' },
	{ name: 'review wizard', path: '/doener/1/review' },
	{ name: 'create spot', path: '/doener/create' },
	{ name: 'edit spot', path: '/doener/1/edit' },
	{ name: 'favorites', path: '/favorites' },
	{ name: 'my reviews', path: '/my-reviews' },
	{ name: 'my spots', path: '/my-spots' },
	{ name: 'achievements', path: '/achievements' },
	{ name: 'profile', path: '/profile' },
	{ name: 'admin overview', path: '/admin' },
	{ name: 'admin listings', path: '/admin/doener' },
	{ name: 'admin reviews', path: '/admin/reviews' },
	{ name: 'about', path: '/about' },
	{ name: 'changelog', path: '/changelog' },
	{ name: 'login', path: '/auth/login' },
	{ name: 'privacy policy', path: '/privacy-policy' },
];

const WIDTHS = [
	{ name: 'phone', width: 320, height: 720 },
	{ name: 'phone landscape', width: 720, height: 320 },
	{ name: 'tablet', width: 768, height: 1024 },
	{ name: 'desktop', width: 1280, height: 800 },
];

async function open(page: Page, path: string, width: number, height: number) {
	await page.setViewportSize({ width, height });
	await page.addInitScript(() => {
		// The cookie banner overlays the bottom of every screen; pre-answer it.
		localStorage.setItem(
			'doener_cookie_consent',
			JSON.stringify({ analytics: false, marketing: false, savedAt: new Date().toISOString() }),
		);
	});
	const response = await page.goto(path);
	expect(response?.status(), `${path} responds`).toBeLessThan(400);
	await page.waitForLoadState('networkidle');
}

for (const viewport of WIDTHS) {
	test.describe(`layout at ${viewport.name} (${viewport.width}px)`, () => {
		for (const screen of PEOPLE_SCREENS) {
			test(`${screen.name} has no horizontal overflow`, async ({ page }, testInfo) => {
				dedupeProjects(testInfo);
				await open(page, screen.path, viewport.width, viewport.height);

				const overflow = await page.evaluate(
					() => document.documentElement.scrollWidth - window.innerWidth,
				);
				expect(overflow, `${screen.path} overflows by ${overflow}px`).toBeLessThanOrEqual(0);
			});
		}
	});
}

test('every screen renders without console errors or uncaught exceptions', async ({
	page,
}, testInfo) => {
	dedupeProjects(testInfo);

	const problems: string[] = [];
	page.on('pageerror', (error) => problems.push(`${page.url()}: pageerror: ${error.message}`));
	page.on('console', (message) => {
		if (message.type() === 'error') problems.push(`${page.url()}: console: ${message.text()}`);
	});

	for (const screen of PEOPLE_SCREENS) {
		await open(page, screen.path, 1280, 800);
	}

	expect(problems).toEqual([]);
});

test('deferred list items stay reachable with the keyboard', async ({ page }, testInfo) => {
	dedupeProjects(testInfo);
	await open(page, '/?location=Berlin', 1280, 800);

	// Cards use `content-visibility: auto`; off-screen ones must still be
	// focusable and enter the tab order instead of being skipped.
	const card = page.locator('a[href^="/doener/"]').first();
	await card.focus();
	await expect(card).toBeFocused();

	const reached = new Set<string>();
	for (let press = 0; press < 40; press++) {
		await page.keyboard.press('Tab');
		const href = await page.evaluate(() => {
			const active = document.activeElement;
			return active instanceof HTMLAnchorElement ? active.getAttribute('href') : null;
		});
		if (href?.startsWith('/doener/')) reached.add(href);
	}

	expect(reached.size).toBeGreaterThanOrEqual(1);
});
