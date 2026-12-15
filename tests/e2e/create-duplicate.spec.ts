import { expect, test } from '@playwright/test';

test.describe('adding a spot', () => {
	test.beforeEach(async ({ page }) => {
		// The cookie banner overlays the submit button at the bottom of the form.
		await page.addInitScript(() => {
			localStorage.setItem(
				'doener_cookie_consent',
				JSON.stringify({ analytics: false, marketing: false, savedAt: new Date().toISOString() }),
			);
		});
	});

	test('warns when the spot already exists at the same place', async ({ page }) => {
		// The form accepts prefilled coordinates and a name from the URL.
		await page.goto(
			'/doener/create?lat=52.5034&lon=13.3983&name=Mustafa%20Gem%C3%BCse%20D%C3%B6ner',
		);
		await page.waitForLoadState('networkidle');

		await page.getByRole('button', { name: /Add & Review/ }).click();

		await expect(page.getByText('This spot may already exist')).toBeVisible();
		await expect(page.getByRole('link', { name: /Mustafa Gemüse Döner/ })).toHaveAttribute(
			'href',
			'/doener/1',
		);
	});
});
