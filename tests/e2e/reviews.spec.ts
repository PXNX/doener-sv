import { expect, test, type Page } from '@playwright/test';

// Clicks before hydration are silently lost; wait until the dev server settled.
async function open(page: Page, path: string) {
	await page.goto(path);
	await page.waitForLoadState('networkidle');
}

/**
 * The wizard renders every step up front and hides the inactive ones. Clicking
 * Next can land before hydration attached the handler, so retry until the last
 * step (with the submit button) is actually visible.
 */
async function goToLastStep(page: Page) {
	const next = page.getByRole('button', { name: 'Next →' });
	for (let attempt = 0; attempt < 20 && (await next.isVisible()); attempt++) {
		await next.click();
		await page.waitForTimeout(100);
	}
	await expect(page.getByRole('button', { name: /Submit review|Update review/ })).toBeVisible();
}

test.describe('reviews', () => {
	test.beforeEach(async ({ page }) => {
		// The cookie banner overlays the wizard's footer buttons; pre-answer it.
		await page.addInitScript(() => {
			localStorage.setItem(
				'doener_cookie_consent',
				JSON.stringify({ analytics: false, marketing: false, savedAt: new Date().toISOString() }),
			);
		});
	});

	test('edits an existing review through the prefilled wizard', async ({ page, request }) => {
		await open(page, '/doener/1');
		await page.getByRole('link', { name: 'Edit your tasting note' }).click();
		await page.waitForLoadState('networkidle');

		await expect(page.getByRole('heading', { name: 'Edit your review' })).toBeVisible();

		// The wizard keeps every step in the DOM; walk to the last one.
		await goToLastStep(page);

		const description = page.locator('textarea[name="description"]');
		const updated = `Updated tasting note ${Date.now()}`;
		await description.fill(updated);
		await page.getByRole('button', { name: 'Update review' }).click();

		// The redirect lands on the restaurant page again.
		await page.waitForURL(/\/doener\/1$/);

		// The endpoint is paginated: it returns { reviews, total, limit, offset }.
		const { reviews } = await (await request.get('/doener/1/reviews')).json();
		expect(reviews.some((review: { description: string }) => review.description === updated)).toBe(
			true,
		);
	});

	test('creates a review and deletes it again from my reviews', async ({ page, request }) => {
		const before = (await (await request.get('/doener/4/reviews')).json()).total;

		await open(page, '/doener/4/review');

		await goToLastStep(page);
		await page.getByRole('button', { name: 'Submit review' }).click();
		await page.waitForURL(/\/doener\/4$/);

		await open(page, '/my-reviews');
		await page.getByRole('button', { name: 'Delete: Wiener Döner Eck' }).click();

		const dialog = page.getByRole('dialog');
		await expect(dialog).toBeVisible();
		await dialog.getByRole('button', { name: 'Remove' }).click();

		await expect(page.getByRole('button', { name: 'Delete: Wiener Döner Eck' })).toHaveCount(0);

		const after = (await (await request.get('/doener/4/reviews')).json()).total;
		expect(after).toBe(before);
	});
});
