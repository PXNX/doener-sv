// src/lib/utils/format.ts
export function formatDate(dateString: string) {
	return new Date(dateString).toLocaleString('en-US', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	});
}

/** Date without the time, for "last reported" hints. */
export function formatDay(dateString: string) {
	return new Date(dateString).toLocaleDateString('en-US', {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
	});
}
