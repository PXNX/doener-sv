import { expect, test } from '@playwright/test';

test.describe('price freshness', () => {
	test('shows when the price was last reported', async ({ page }) => {
		await page.goto('/doener/1');
		await expect(page.getByText('Typical spend:')).toBeVisible();
		await expect(page.getByText(/Price reported /)).toBeVisible();
	});
});
