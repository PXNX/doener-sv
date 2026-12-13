import { describe, expect, it } from 'vitest';
import { releases, type ChangeKind } from '../src/lib/changelog';

const validKinds: ChangeKind[] = [
	'added',
	'changed',
	'fixed',
	'removed',
	'performance',
	'security',
];

describe('changelog data', () => {
	it('has at least one release', () => {
		expect(releases.length).toBeGreaterThan(0);
	});

	it('uses one entry per UTC day, newest first', () => {
		const dates = releases.map((release) => release.date);
		expect(new Set(dates).size).toBe(dates.length);

		const sorted = [...dates].sort().reverse();
		expect(dates).toEqual(sorted);
	});

	it('uses ISO dates', () => {
		for (const release of releases) {
			expect(release.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(Number.isNaN(new Date(`${release.date}T00:00:00Z`).getTime())).toBe(false);
		}
	});

	it('has a title and at least one user-facing change per release', () => {
		for (const release of releases) {
			expect(release.title.trim().length).toBeGreaterThan(0);
			expect(release.changes.length).toBeGreaterThan(0);
			for (const change of release.changes) {
				expect(change.text.trim().length).toBeGreaterThan(0);
				expect(validKinds).toContain(change.kind);
			}
		}
	});

	it('does not leak internal-only wording', () => {
		const internal = /\b(refactor|unit test|vitest|eslint|prettier|subagent|lockfile)\b/i;
		for (const release of releases) {
			for (const change of release.changes) {
				expect(change.text).not.toMatch(internal);
			}
		}
	});
});
