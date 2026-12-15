import { expect, test } from '@playwright/test';

test.describe('language switch', () => {
	test('switches to German and remembers it across visits', async ({ page }) => {
		await page.goto('/api/language?lang=de&next=/');

		await expect(page.getByRole('heading', { name: 'Döner-Bewertung' })).toBeVisible();

		// Reload: the cookie, not the browser header, decides the language now.
		await page.goto('/');
		await expect(page.getByRole('heading', { name: 'Döner-Bewertung' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Entdecken' }).first()).toBeVisible();
	});

	test('switches back to English', async ({ page }) => {
		await page.goto('/api/language?lang=de&next=/');
		await expect(page.getByRole('heading', { name: 'Döner-Bewertung' })).toBeVisible();

		await page.goto('/api/language?lang=en&next=/');
		await expect(page.getByRole('heading', { name: 'Döner Rating' })).toBeVisible();
	});

	test('ignores an off-site return target', async ({ page }) => {
		await page.goto('/api/language?lang=de&next=//example.com');
		await expect(page).toHaveURL(/localhost:5188\/$/);
	});
});
