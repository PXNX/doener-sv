import { expect, test } from '@playwright/test';

test.describe('reviews API', () => {
	test('pages reviews without losing or repeating any', async ({ request }) => {
		const first = await (await request.get('/doener/1/reviews?limit=2&offset=0')).json();
		expect(first.reviews).toHaveLength(2);
		expect(first.total).toBe(3);
		expect(first.limit).toBe(2);
		expect(first.offset).toBe(0);

		const second = await (await request.get('/doener/1/reviews?limit=2&offset=2')).json();
		expect(second.reviews).toHaveLength(1);

		const ids = [...first.reviews, ...second.reviews].map((review) => review.id);
		expect(new Set(ids).size).toBe(3);
	});

	test('sorts by score on the server so pages stay ordered', async ({ request }) => {
		const highest = await (await request.get('/doener/1/reviews?sort=highest')).json();
		const highestScores = highest.reviews.map(
			(review: { overallRating: number }) => review.overallRating,
		);
		expect(highestScores).toEqual([...highestScores].sort((a, b) => b - a));

		const lowest = await (await request.get('/doener/1/reviews?sort=lowest')).json();
		const lowestScores = lowest.reviews.map(
			(review: { overallRating: number }) => review.overallRating,
		);
		expect(lowestScores).toEqual([...lowestScores].sort((a, b) => a - b));
	});

	test('caps the page size', async ({ request }) => {
		const response = await request.get('/doener/1/reviews?limit=5000');
		expect(response.ok()).toBe(true);
		expect((await response.json()).limit).toBe(50);
	});
});
