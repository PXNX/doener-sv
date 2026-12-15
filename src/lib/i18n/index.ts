import { derived, writable } from 'svelte/store';
import { translate, type Locale, type TranslationKey, type TranslationValues } from './messages';

export const locale = writable<Locale>('en');

export const t = derived(locale, ($locale) => {
	return (key: TranslationKey, values?: TranslationValues) => translate($locale, key, values);
});

export function setLocale(value: Locale): void {
	locale.set(value);
}
