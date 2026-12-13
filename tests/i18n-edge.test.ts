import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { resolveLocale, translate, type TranslationKey } from '../src/lib/i18n/messages';

function placeholders(text: string): string[] {
	return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

describe('resolveLocale', () => {
	it('selects German for a German region tag', () => {
		expect(resolveLocale('de-DE')).toBe('de');
	});

	it('selects German for the bare German language tag', () => {
		expect(resolveLocale('de')).toBe('de');
	});

	it('selects German when it appears anywhere in a language list', () => {
		expect(resolveLocale(['fr', 'de-AT'])).toBe('de');
	});

	it('selects German from an Accept-Language header string', () => {
		expect(resolveLocale('de-DE,de;q=0.9,en;q=0.8')).toBe('de');
	});

	it('selects German from an iterable that is not an array', () => {
		expect(resolveLocale(new Set(['it-IT', 'de-CH']))).toBe('de');
	});

	it('is case insensitive', () => {
		expect(resolveLocale('DE-de')).toBe('de');
	});

	it('falls back to English for English tags', () => {
		expect(resolveLocale('en-US')).toBe('en');
	});

	it('falls back to English for unsupported languages', () => {
		expect(resolveLocale(['fr', 'it'])).toBe('en');
	});

	it('falls back to English for null', () => {
		expect(resolveLocale(null)).toBe('en');
	});

	it('falls back to English when called without arguments', () => {
		expect(resolveLocale()).toBe('en');
	});

	it('falls back to English for an empty string', () => {
		expect(resolveLocale('')).toBe('en');
	});

	it('falls back to English for an empty list', () => {
		expect(resolveLocale([])).toBe('en');
	});
});

describe('translate', () => {
	it('returns English copy for English', () => {
		expect(translate('en', 'search.find')).toBe('Find döner');
		expect(translate('en', 'app.title')).toBe('Döner Rating');
	});

	it('returns German copy for German', () => {
		expect(translate('de', 'search.find')).toBe('Döner finden');
		expect(translate('de', 'app.title')).toBe('Döner-Bewertung');
	});

	it('interpolates a single placeholder in both locales', () => {
		expect(translate('en', 'card.openRestaurant', { name: 'Berlin Döner' })).toBe(
			'Open Berlin Döner',
		);
		expect(translate('de', 'card.openRestaurant', { name: 'Berlin Döner' })).toBe(
			'Berlin Döner öffnen',
		);
	});

	it('ignores extra values that the template does not use', () => {
		expect(translate('en', 'search.resultsFound', { count: 3, extra: 'unused' })).toBe(
			'3 döner spots found',
		);
	});

	it('renders numeric values, including zero', () => {
		expect(translate('en', 'search.resultsFound', { count: 0 })).toBe('0 döner spots found');
		expect(translate('de', 'search.resultFound', { count: 1 })).toBe('1 Dönerladen gefunden');
	});

	it('keeps the placeholder when a value is missing', () => {
		expect(translate('en', 'card.openRestaurant')).toBe('Open {name}');
		expect(translate('de', 'search.rankedBy', {})).toBe('Sortiert nach {ranking}');
	});

	it('keeps a placeholder when only other values are provided', () => {
		expect(translate('en', 'search.rankedBy', { other: 'x' })).toBe('Ranked by {ranking}');
	});

	it('does not interpret replacement patterns in values', () => {
		expect(translate('en', 'card.openRestaurant', { name: '$& Döner' })).toBe('Open $& Döner');
	});
});

describe('translation coverage', () => {
	const representativeKeys: TranslationKey[] = [
		'app.title',
		'nav.login',
		'search.resultsFound',
		'card.openRestaurant',
		'detail.average',
		'size.large',
	];

	it('has a non-empty German translation for representative keys', () => {
		for (const key of representativeKeys) {
			expect(translate('en', key), key).toBeTruthy();
			expect(translate('de', key), key).toBeTruthy();
		}
	});

	it('keeps the same placeholders in both locales', () => {
		for (const key of representativeKeys) {
			expect(placeholders(translate('de', key)), key).toEqual(placeholders(translate('en', key)));
		}
	});

	// The messages objects are not exported, so read the source to enumerate
	// every English key and prove that German has an entry for each one.
	it('has a German entry for every English key', () => {
		const source = readFileSync(new URL('../src/lib/i18n/messages.ts', import.meta.url), 'utf8');
		const englishBlock = source.slice(
			source.indexOf('const english = {'),
			source.indexOf('} as const;'),
		);
		const keys = [...englishBlock.matchAll(/^\s*'([^']+)':/gm)].map((match) => match[1]);

		expect(keys.length).toBeGreaterThan(50);
		expect(new Set(keys).size).toBe(keys.length);

		for (const key of keys) {
			const english = translate('en', key as TranslationKey);
			const german = translate('de', key as TranslationKey);
			expect(english, key).toBeTruthy();
			expect(german, key).toBeTruthy();
			expect(placeholders(german), key).toEqual(placeholders(english));
		}
	});
});
