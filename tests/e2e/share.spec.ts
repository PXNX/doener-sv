import { expect, test } from '@playwright/test';

test.describe('sharing', () => {
	test('exposes Open Graph metadata for a spot', async ({ page }) => {
		await page.goto('/doener/2');

		await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
			'content',
			'Döner Kebab Haus',
		);
		await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
		await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
			'content',
			/\/doener\/2$/,
		);
		await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
			'content',
			/Munich/,
		);
		await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', /.+/);
	});

	test('copies the spot link when the native share sheet is unavailable', async ({
		page,
		context,
	}) => {
		await context.grantPermissions(['clipboard-read', 'clipboard-write']);
		await page.addInitScript(() => {
			// Desktop headless has no share sheet to drive; force the clipboard path.
			Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
		});

		await page.goto('/doener/2');
		await page.waitForLoadState('networkidle');
		await page.getByRole('button', { name: 'Share this spot' }).click();

		await expect(page.getByRole('status')).toHaveText('Link copied');
		const clipboard = await page.evaluate(() => navigator.clipboard.readText());
		expect(clipboard).toBe('http://localhost:5188/doener/2');
	});
});
