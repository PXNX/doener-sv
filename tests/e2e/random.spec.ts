import { expect, test } from '@playwright/test';

test.describe('random spot', () => {
	test('opens a random spot', async ({ page }) => {
		await page.goto('/random');
		await expect(page).toHaveURL(/\/doener\/\d+$/);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	});

	test('the home page links to it', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('link', { name: /Surprise me/ }).click();
		await expect(page).toHaveURL(/\/doener\/\d+$/);
	});
});
