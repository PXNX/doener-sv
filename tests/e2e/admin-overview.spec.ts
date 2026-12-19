import { expect, test } from '@playwright/test';

// The dev server signs in as the admin role (see playwright.config.ts), so the
// admin area is reachable like it is for a real admin.
test.describe('admin overview', () => {
	test('shows live telemetry from the database', async ({ page }) => {
		await page.goto('/admin');

		await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
		const totals = page.getByRole('region', { name: 'Totals' });
		await expect(totals.getByText('Users', { exact: true })).toBeVisible();
		await expect(totals.getByText('Reviews', { exact: true })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Activity, last 14 days' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Top cities' })).toBeVisible();

		// Seeded data: the Berlin spot is listed under top cities.
		await expect(page.getByText('Berlin', { exact: true })).toBeVisible();

		// Every rating row of the distribution is rendered (5 down to 1).
		const ratingRows = page.locator('section[aria-label="Ratings"] ul > li');
		await expect(ratingRows).toHaveCount(5);
	});

	test('links the admin pages from the desktop sidebar', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto('/');

		await page.getByText('Admin', { exact: true }).click();
		await expect(page.getByRole('link', { name: 'Overview' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Reviews', exact: true })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Döner listings' })).toBeVisible();

		await page.getByRole('link', { name: 'Overview' }).click();
		await page.waitForURL(/\/admin$/);
		await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
	});
});
