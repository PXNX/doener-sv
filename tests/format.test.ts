// Pin the timezone before any date is formatted. The formatting happens when
// formatDate is called, so setting this at module load is early enough.
process.env.TZ = 'UTC';

import { describe, expect, it } from 'vitest';
import { formatDate, formatDay } from '../src/lib/utils/format';

// en-US long date + short time. ICU versions differ on whether the date and
// time are joined with "at" (newer) or a comma (older), so accept both while
// still checking the full shape.
const EN_US_SHAPE = /^[A-Z][a-z]+ \d{1,2}, \d{4}(?: at|,) \d{1,2}:\d{2} [AP]M$/;

describe('formatDate', () => {
	it('formats an ISO instant in en-US long date and short time', () => {
		expect(formatDate('2024-01-15T10:30:00Z')).toMatch(EN_US_SHAPE);
		expect(formatDate('2024-01-15T10:30:00Z')).toContain('January 15, 2024');
		expect(formatDate('2024-01-15T10:30:00Z')).toContain('10:30 AM');
	});

	it('formats an afternoon time as PM', () => {
		const formatted = formatDate('2024-07-04T18:45:00Z');
		expect(formatted).toContain('July 4, 2024');
		expect(formatted).toContain('6:45 PM');
	});

	it('formats midnight as 12 AM', () => {
		const formatted = formatDate('2024-01-15T00:05:00Z');
		expect(formatted).toContain('January 15, 2024');
		expect(formatted).toContain('12:05 AM');
	});

	it('formats noon as 12 PM', () => {
		expect(formatDate('2024-01-15T12:00:00Z')).toContain('12:00 PM');
	});

	it('honours an explicit offset instead of the wall clock in the string', () => {
		expect(formatDate('2024-01-15T10:30:00+02:00')).toContain('8:30 AM');
	});

	it('treats a date-only string as UTC midnight', () => {
		const formatted = formatDate('2024-03-01');
		expect(formatted).toContain('March 1, 2024');
		expect(formatted).toContain('12:00 AM');
	});

	it('returns "Invalid Date" for unparseable input without throwing', () => {
		expect(() => formatDate('not-a-date')).not.toThrow();
		expect(formatDate('not-a-date')).toBe('Invalid Date');
	});

	it('returns "Invalid Date" for an empty string', () => {
		expect(formatDate('')).toBe('Invalid Date');
	});

	it('returns "Invalid Date" for an out-of-range calendar date', () => {
		expect(formatDate('2024-13-45T00:00:00Z')).toBe('Invalid Date');
	});
});

describe('formatDay', () => {
	it('formats only the date, without the time', () => {
		expect(formatDay('2024-01-15T10:30:00Z')).toBe('Jan 15, 2024');
	});

	it('returns "Invalid Date" for unparseable input', () => {
		expect(formatDay('not-a-date')).toBe('Invalid Date');
	});
});
