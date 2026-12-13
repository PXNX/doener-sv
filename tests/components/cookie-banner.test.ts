// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import CookieBanner from '../../src/lib/components/CookieBanner.svelte';

vi.mock('$app/env', () => ({ browser: true, dev: false, building: false }));

const STORAGE_KEY = 'doener_cookie_consent';

describe('CookieBanner', () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it('shows the banner when no choice was stored', async () => {
		const { findByText } = render(CookieBanner);
		expect(await findByText(/We use only essential cookies/)).toBeInTheDocument();
	});

	it('stays hidden when a choice already exists', async () => {
		localStorage.setItem(STORAGE_KEY, JSON.stringify({ analytics: true, marketing: false }));
		const { queryByText, container } = render(CookieBanner);
		await Promise.resolve();
		expect(queryByText(/We use only essential cookies/)).not.toBeInTheDocument();
		expect(container.querySelector('.alert')).toBeNull();
	});

	it('stores the rejected choice and hides itself', async () => {
		const { findByText, queryByText } = render(CookieBanner);
		(await findByText('Reject optional')).click();
		await Promise.resolve();

		expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')).toMatchObject({
			analytics: false,
			marketing: false,
		});
		expect(queryByText(/We use only essential cookies/)).not.toBeInTheDocument();
	});

	it('stores a full acceptance', async () => {
		const { findByText } = render(CookieBanner);
		(await findByText('Accept all')).click();
		await Promise.resolve();

		expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')).toMatchObject({
			analytics: true,
			marketing: true,
		});
	});

	it('keeps working when storage throws', async () => {
		const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('quota');
		});
		const { findByText, queryByText } = render(CookieBanner);
		(await findByText('Accept all')).click();
		await Promise.resolve();

		expect(queryByText(/We use only essential cookies/)).not.toBeInTheDocument();
		setItem.mockRestore();
	});
});
