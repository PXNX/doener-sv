import { expect, test } from '@playwright/test';

test.describe('photo gallery', () => {
	test.beforeEach(async ({ page }) => {
		// The cookie banner overlays the bottom of the page and would swallow clicks.
		await page.addInitScript(() => {
			localStorage.setItem(
				'doener_cookie_consent',
				JSON.stringify({ analytics: false, marketing: false, savedAt: new Date().toISOString() }),
			);
		});
	});

	test('opens a photo in the lightbox and steps through it', async ({ page }) => {
		await page.goto('/doener/1');
		await page.waitForLoadState('networkidle');

		await expect(page.getByRole('heading', { name: 'Photos' })).toBeVisible();

		await page.getByRole('button', { name: 'Open photo 1' }).click();
		const dialog = page.getByRole('dialog');
		await expect(dialog).toBeVisible();
		await expect(dialog.locator('img')).toBeVisible();
		await expect(dialog.getByText('1 / 1')).toBeVisible();

		// One photo wraps around onto itself.
		await dialog.getByRole('button', { name: 'Next photo' }).click();
		await expect(dialog.getByText('1 / 1')).toBeVisible();

		// Escape closes the native modal dialog (the backdrop button is behind
		// the modal box, so it is not the reliable path).
		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
	});
});
