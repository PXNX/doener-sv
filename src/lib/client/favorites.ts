/**
 * Favorites for guests live in localStorage; signed-in users keep them in the
 * account. These helpers bridge the two so a login never loses saved spots.
 */
const FAVORITES_KEY = 'doener_favorites';

export function readLocalFavorites(): number[] {
	if (typeof localStorage === 'undefined') return [];
	try {
		const stored = localStorage.getItem(FAVORITES_KEY);
		if (!stored) return [];
		const parsed: unknown = JSON.parse(stored);
		if (!Array.isArray(parsed)) return [];
		return parsed.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0);
	} catch {
		return [];
	}
}

export function writeLocalFavorites(ids: number[]): void {
	if (typeof localStorage === 'undefined') return;
	try {
		localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
	} catch {
		// Storage can be full or disabled; favorites then stay for this page only.
	}
}

export function clearLocalFavorites(): void {
	if (typeof localStorage === 'undefined') return;
	try {
		localStorage.removeItem(FAVORITES_KEY);
	} catch {
		// Storage can be disabled; there is nothing left to clear then.
	}
}

/**
 * Push guest favorites into the account once. Safe to call from several
 * places: the local list is cleared only after the server accepted it.
 * Returns true when there was something to merge.
 */
export async function mergeLocalFavoritesIntoAccount(): Promise<boolean> {
	const ids = readLocalFavorites();
	if (ids.length === 0) return false;
	try {
		const response = await fetch('/api/favorites', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ merge: ids }),
		});
		if (response.ok) {
			clearLocalFavorites();
			return true;
		}
	} catch {
		// Keep them locally; the next signed-in visit tries again.
	}
	return false;
}
