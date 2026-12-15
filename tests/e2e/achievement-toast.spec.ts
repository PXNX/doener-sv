import { expect, test } from '@playwright/test';

test.describe('achievement toast', () => {
	test('shows the achievements a review unlocked once, then clears them', async ({
		page,
		context,
	}) => {
		// The review action sets this short-lived flash cookie; seed it directly.
		await context.addCookies([
			{
				name: 'achievement_flash',
				value: 'first-bite,regular',
				url: 'http://localhost:5188',
			},
		]);

		await page.goto('/doener/2');
		await page.waitForLoadState('networkidle');

		const toast = page.getByRole('status');
		await expect(toast).toBeVisible();
		await expect(toast.getByText('First bite')).toBeVisible();
		await expect(toast.getByText('Regular')).toBeVisible();

		// The server consumed the cookie, so a reload has nothing left to show.
		await page.reload();
		await page.waitForLoadState('networkidle');
		await expect(page.getByRole('status')).toHaveCount(0);
	});

	test('can be dismissed without leaving the page', async ({ page, context }) => {
		await context.addCookies([
			{ name: 'achievement_flash', value: 'first-bite', url: 'http://localhost:5188' },
		]);

		await page.goto('/doener/2');
		await page.waitForLoadState('networkidle');

		const toast = page.getByRole('status');
		await expect(toast).toBeVisible();
		await toast.getByRole('button', { name: 'Close' }).click();
		await expect(page.getByRole('status')).toHaveCount(0);
	});
});
