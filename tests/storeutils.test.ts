import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPersistentState } from '../src/lib/utils/storeutils';

function createLocalStorageMock() {
	const store = new Map<string, string>();
	return {
		store,
		getItem: vi.fn((key: string) => store.get(key) ?? null),
		setItem: vi.fn((key: string, value: string) => {
			store.set(key, String(value));
		}),
		removeItem: vi.fn((key: string) => {
			store.delete(key);
		}),
		clear: vi.fn(() => store.clear()),
		key: vi.fn((index: number) => Array.from(store.keys())[index] ?? null),
		get length() {
			return store.size;
		},
	};
}

let storage: ReturnType<typeof createLocalStorageMock>;

beforeEach(() => {
	storage = createLocalStorageMock();
	vi.stubGlobal('localStorage', storage);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('createPersistentState', () => {
	it('returns the default value when nothing is stored', () => {
		const [value] = createPersistentState('theme', 'light');
		expect(value).toBe('light');
		expect(storage.getItem).toHaveBeenCalledWith('theme');
	});

	it('returns the default object identity when nothing is stored', () => {
		const fallback = { page: 1 };
		const [value] = createPersistentState('pagination', fallback);
		expect(value).toBe(fallback);
	});

	it('reads and deserializes an existing stored value', () => {
		storage.store.set('theme', JSON.stringify('dark'));
		const [value] = createPersistentState('theme', 'light');
		expect(value).toBe('dark');
	});

	it('reads an existing falsy stored value instead of the default', () => {
		storage.store.set('count', '0');
		const [value] = createPersistentState('count', 42);
		expect(value).toBe(0);
	});

	it('keeps the default when the stored value is an empty string', () => {
		storage.store.set('theme', '');
		const [value] = createPersistentState('theme', 'light');
		expect(value).toBe('light');
	});

	it('writes the serialized value under the given key', () => {
		const [, save] = createPersistentState('theme', 'light');
		save('dark');
		expect(storage.setItem).toHaveBeenCalledWith('theme', JSON.stringify('dark'));
		expect(storage.store.get('theme')).toBe(JSON.stringify('dark'));
	});

	it('persists objects so a new state reads them back', () => {
		const [, save] = createPersistentState('prefs', { sort: 'overall', page: 2 });
		save({ sort: 'distance', page: 5 });

		const [value] = createPersistentState('prefs', { sort: 'overall', page: 1 });
		expect(value).toEqual({ sort: 'distance', page: 5 });
	});

	it('uses custom serialize and deserialize functions', () => {
		const serialize = vi.fn((value: number) => `n:${value}`);
		const deserialize = vi.fn((raw: string) => Number(raw.slice(2)));

		storage.store.set('counter', 'n:7');
		const [value, save] = createPersistentState('counter', 0, serialize, deserialize);
		expect(value).toBe(7);
		expect(deserialize).toHaveBeenCalledWith('n:7');

		save(9);
		expect(serialize).toHaveBeenCalledWith(9);
		expect(storage.store.get('counter')).toBe('n:9');
	});

	it('falls back to the default when the stored JSON is corrupt', () => {
		storage.store.set('theme', '{not json');
		const [value] = createPersistentState('theme', 'light');
		expect(value).toBe('light');
	});

	it('falls back to the default when a custom deserializer throws', () => {
		storage.store.set('counter', 'garbage');
		const deserialize = () => {
			throw new Error('boom');
		};
		const [value] = createPersistentState('counter', 0, String, deserialize);
		expect(value).toBe(0);
	});

	it('falls back to the default when reading localStorage throws', () => {
		storage.getItem.mockImplementation(() => {
			throw new Error('SecurityError');
		});
		const [value] = createPersistentState('theme', 'light');
		expect(value).toBe('light');
	});

	it('warns instead of throwing when setItem hits the quota', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		storage.setItem.mockImplementation(() => {
			throw new DOMException('Quota exceeded', 'QuotaExceededError');
		});

		const [, save] = createPersistentState('theme', 'light');
		expect(() => save('dark')).not.toThrow();
		expect(warn).toHaveBeenCalledTimes(1);
		expect(warn.mock.calls[0][0]).toContain('Could not save theme');
		expect(warn.mock.calls[0][1]).toBeInstanceOf(DOMException);
	});

	it('warns instead of throwing when serialization fails', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const circular: Record<string, unknown> = {};
		circular.self = circular;
		const [, save] = createPersistentState<Record<string, unknown>>('circular', {});

		expect(() => save(circular)).not.toThrow();
		expect(warn).toHaveBeenCalledTimes(1);
		expect(storage.setItem).not.toHaveBeenCalled();
	});

	it('warns on every failed write', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		storage.setItem.mockImplementation(() => {
			throw new Error('nope');
		});
		const [, save] = createPersistentState('theme', 'light');

		save('dark');
		save('dark');
		expect(warn).toHaveBeenCalledTimes(2);
	});
});
