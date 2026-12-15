import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, path: string) {
	await page.goto(path);
	await page.waitForLoadState('networkidle');
}

async function search(page: Page, term: string) {
	await page.getByLabel('Search location').fill(term);
	await page.getByRole('button', { name: 'Find döner' }).click();
	await page.waitForLoadState('networkidle');
	await expect(page.getByRole('heading', { name: /döner spots? found/ })).toBeVisible();
}

test.describe('discovery map', () => {
	test.beforeEach(async ({ page }) => {
		// The cookie banner overlays the bottom of the page and would swallow clicks.
		await page.addInitScript(() => {
			localStorage.setItem(
				'doener_cookie_consent',
				JSON.stringify({ analytics: false, marketing: false, savedAt: new Date().toISOString() }),
			);
		});
	});

	test('shows the search results on a map and opens a spot from a pin', async ({ page }) => {
		await open(page, '/');
		await search(page, 'Döner');

		await page.getByRole('button', { name: 'Map', exact: true }).click();
		await expect(page.locator('[data-testid="discovery-map"]')).toBeVisible();

		// The seed has five spots whose name contains "Döner".
		const pins = page.locator('.doener-map-pin');
		await expect(pins).toHaveCount(5);

		await pins.first().click();
		const popupLink = page.getByRole('link', { name: 'Open spot' });
		await expect(popupLink).toBeVisible();
		await popupLink.click();
		await page.waitForURL(/\/doener\/\d+$/);
	});

	test('switches back from the map to the card list', async ({ page }) => {
		await open(page, '/');
		await search(page, 'Döner');

		await page.getByRole('button', { name: 'Map', exact: true }).click();
		await expect(page.locator('[data-testid="discovery-map"]')).toBeVisible();

		await page.getByRole('button', { name: 'List', exact: true }).click();
		await expect(page.locator('[data-testid="discovery-map"]')).toHaveCount(0);
		await expect(page.getByRole('link', { name: /^Open / })).toHaveCount(5);
	});
});
