import { expect, test, type Page } from '@playwright/test';

// Clicks before hydration are silently lost, and the dev server streams modules
// for a while. Waiting for the network to settle makes the page interactive.
async function open(page: Page, path: string) {
	await page.goto(path);
	await page.waitForLoadState('networkidle');
}

// The dev server signs every request in as the seeded dev user (MN_DEV_AUTH),
// and the mock database starts from the same seed for each run.
test.describe('favorites', () => {
	test.beforeEach(async ({ request }) => {
		await request.delete('/api/favorites');
	});

	test('saves a spot to the account and keeps it across reloads', async ({ page, request }) => {
		await open(page, '/doener/2');

		const addButton = page.getByRole('button', { name: 'Add to favorites' });
		await expect(addButton).toHaveAttribute('aria-pressed', 'false');
		await addButton.click();

		const removeButton = page.getByRole('button', { name: 'Remove from favorites' });
		await expect(removeButton).toHaveAttribute('aria-pressed', 'true');

		// A reload reads the state back from the account, not just page memory -
		// but the save POST must have landed first (the button is optimistic).
		await expect
			.poll(async () => (await (await request.get('/api/favorites')).json()).restaurants.length)
			.toBe(1);
		await page.reload();
		await page.waitForLoadState('networkidle');
		await expect(page.getByRole('button', { name: 'Remove from favorites' })).toHaveAttribute(
			'aria-pressed',
			'true',
		);

		await open(page, '/favorites');
		await expect(page.getByRole('link', { name: 'Open Döner Kebab Haus' })).toBeVisible();

		// Account favorites are server-rendered: the card is in the HTML before
		// any client JavaScript runs, instead of a spinner + fetch waterfall.
		const html = await (await request.get('/favorites')).text();
		expect(html).toContain('Open Döner Kebab Haus');
	});

	test('removes a spot again from the restaurant page', async ({ page, request }) => {
		await open(page, '/doener/2');
		await page.getByRole('button', { name: 'Add to favorites' }).click();
		await page.getByRole('button', { name: 'Remove from favorites' }).click();
		await expect(page.getByRole('button', { name: 'Add to favorites' })).toHaveAttribute(
			'aria-pressed',
			'false',
		);

		// The remove click is dropped while a save is still pending; wait until
		// the account agrees before reloading.
		await expect
			.poll(async () => (await (await request.get('/api/favorites')).json()).restaurants.length)
			.toBe(0);
		await page.reload();
		await page.waitForLoadState('networkidle');
		await expect(page.getByRole('button', { name: 'Add to favorites' })).toBeVisible();
	});

	test('clears all favorites from the account', async ({ page, request }) => {
		await request.post('/api/favorites', { data: { restaurantId: 2, favorite: true } });

		await open(page, '/favorites');
		await expect(page.getByRole('link', { name: 'Open Döner Kebab Haus' })).toBeVisible();

		await page.getByRole('button', { name: 'Clear all' }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('button', { name: 'Clear all' }).click();

		await expect(page.getByText('No favorites yet')).toBeVisible();

		const response = await request.get('/api/favorites');
		expect((await response.json()).restaurants).toHaveLength(0);
	});

	test('merges guest favorites into the account and clears them locally', async ({ page }) => {
		await open(page, '/');
		await page.evaluate(() => localStorage.setItem('doener_favorites', JSON.stringify([3])));

		await open(page, '/favorites');
		await expect(page.getByRole('link', { name: 'Open Hafen Döner' })).toBeVisible();

		await expect
			.poll(() => page.evaluate(() => localStorage.getItem('doener_favorites')))
			.toBeNull();
	});
});
