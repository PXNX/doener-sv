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
