// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import {
	clearLocalFavorites,
	readLocalFavorites,
	writeLocalFavorites,
} from '../src/lib/client/favorites';

const KEY = 'doener_favorites';

beforeEach(() => localStorage.clear());

describe('guest favorites in localStorage', () => {
	it('round-trips saved ids', () => {
		writeLocalFavorites([3, 1, 2]);
		expect(readLocalFavorites()).toEqual([3, 1, 2]);
	});

	it('returns nothing when nothing was saved', () => {
		expect(readLocalFavorites()).toEqual([]);
	});

	it('survives corrupt JSON instead of throwing', () => {
		localStorage.setItem(KEY, '{not json');
		expect(readLocalFavorites()).toEqual([]);
	});

	it('ignores values that are not arrays', () => {
		localStorage.setItem(KEY, JSON.stringify({ ids: [1] }));
		expect(readLocalFavorites()).toEqual([]);
	});

	it('keeps only positive integer ids', () => {
		// Number() would turn "2" into 2, 3.5 stays fractional, null becomes 0
		// and "x" becomes NaN - only real restaurant ids survive.
		localStorage.setItem(KEY, JSON.stringify([1, '2', 3.5, 'x', null, -4]));
		expect(readLocalFavorites()).toEqual([1, 2]);
	});

	it('clears the stored ids', () => {
		writeLocalFavorites([1, 2]);
		clearLocalFavorites();
		expect(localStorage.getItem(KEY)).toBeNull();
		expect(readLocalFavorites()).toEqual([]);
	});
});
