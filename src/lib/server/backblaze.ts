// src/lib/server/backblaze.ts
import { randomUUID } from 'crypto';
import {
	BACKBLAZE_APPLICATION_KEY,
	BACKBLAZE_BUCKET_NAME,
	BACKBLAZE_ENDPOINT,
	BACKBLAZE_KEY_ID,
	BACKBLAZE_REGION,
	DATABASE_URL,
	MOCK_DB,
	MOCK_STORAGE,
} from '$app/env/private';
import { db } from './db';
import { inArray } from 'drizzle-orm/sql';
import { files } from './schema';
import { getMockImageUrl } from './mock/storage';

// The S3 client is created on first use so mock mode (and tests) never need
// storage credentials just to render a page.
let s3Client: Bun.S3Client | null = null;

function s3(): Bun.S3Client {
	if (!s3Client) {
		s3Client = new Bun.S3Client({
			accessKeyId: BACKBLAZE_KEY_ID,
			secretAccessKey: BACKBLAZE_APPLICATION_KEY,
			bucket: BACKBLAZE_BUCKET_NAME,
			region: BACKBLAZE_REGION,
			endpoint: BACKBLAZE_ENDPOINT,
			// Backblaze B2's S3-compatible endpoint uses path-style bucket addressing.
			virtualHostedStyle: false,
		});
	}
	return s3Client;
}

function isMockStorage(): boolean {
	return MOCK_STORAGE === '1' || MOCK_DB === '1' || DATABASE_URL?.startsWith('memory://') === true;
}

export interface UploadResult {
	success: boolean;
	key: string;
	error?: string;
}

// Images are normalized to this fixed square WebP dimension.
const IMAGE_SIZE = 1024;
// 95 was far past the visual plateau for photos and produced 2-3x larger files.
const WEBP_QUALITY = 82;
const MAX_IMAGE_PIXELS = 24_000_000;

/**
 * Convert validated image bytes to an optimized WebP buffer with Bun.Image.
 *
 * The fixed `fill` mode guarantees exactly IMAGE_SIZE × IMAGE_SIZE output.
 */
async function processImageToWebP(buffer: Buffer): Promise<Buffer> {
	return await new Bun.Image(buffer, {
		maxPixels: MAX_IMAGE_PIXELS,
		autoOrient: true,
	})
		.resize(IMAGE_SIZE, IMAGE_SIZE, { fit: 'fill' })
		.webp({ quality: WEBP_QUALITY })
		.buffer();
}

/**
 * Upload a file buffer to Backblaze B2 (optimized as WebP)
 * @param buffer - File buffer to upload
 * @returns Upload result with storage key
 */
export async function uploadFile(buffer: Buffer): Promise<UploadResult> {
	try {
		// Always process to fixed 1024x1024 WebP
		const processedBuffer = await processImageToWebP(buffer);

		// Generate unique key with .webp extension
		const uniqueKey = `${randomUUID()}.webp`;

		if (!isMockStorage()) {
			await s3().write(uniqueKey, processedBuffer, {
				type: 'image/webp',
				retry: 3,
			});
		}

		return {
			success: true,
			key: uniqueKey,
		};
	} catch (error) {
		console.error('Upload failed:', error);
		return {
			success: false,
			key: '',
			error: error instanceof Error ? error.message : 'Unknown error',
		};
	}
}

/**
 * Upload a file directly from FormData (optimized as WebP)
 * @param file - File from form input
 * @returns Upload result with storage key
 */
export async function uploadFileFromForm(file: File): Promise<UploadResult> {
	if (!file || file.size === 0) {
		return {
			success: false,
			key: '',
			error: 'No file provided or file is empty',
		};
	}

	// Validate file size (5MB limit for original)
	const maxSize = 5 * 1024 * 1024;
	if (file.size > maxSize) {
		return {
			success: false,
			key: '',
			error: 'File size exceeds 5MB limit',
		};
	}

	// Validate that it's an image
	if (!file.type.startsWith('image/')) {
		return {
			success: false,
			key: '',
			error: 'File must be an image',
		};
	}

	// Convert to buffer
	const buffer = Buffer.from(await file.arrayBuffer());

	return uploadFile(buffer);
}

export function getPresignedUploadUrl(key: string): string {
	if (isMockStorage()) return getMockImageUrl(key);
	return s3().presign(key, {
		method: 'PUT',
		type: 'image/webp',
		expiresIn: 3600,
	});
}

// A presigned URL embeds the signing time, so re-signing on every request would
// give the same image a new URL each render and defeat browser/CDN caching.
// Keys are content-addressed (a UUID per upload), so a cached URL can be reused
// until shortly before it expires. The map is per server instance and bounded.
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();
const SIGNED_URL_MAX_ENTRIES = 1000;
const SIGNED_URL_SAFETY_MARGIN_MS = 60_000;

/**
 * Get a temporary signed download URL.
 * @param key - File key in B2
 * @param expiresIn - Expiration time in seconds (default: 7 days)
 * @returns Signed URL
 */
export function getSignedDownloadUrl(
	key: string,
	expiresIn: number = 604800, // 7 days
): string {
	if (isMockStorage()) return getMockImageUrl(key);

	const cacheKey = `${key}:${expiresIn}`;
	const now = Date.now();
	const cached = signedUrlCache.get(cacheKey);
	if (cached && cached.expiresAt - SIGNED_URL_SAFETY_MARGIN_MS > now) return cached.url;

	const url = s3().presign(key, {
		method: 'GET',
		expiresIn,
	});
	signedUrlCache.set(cacheKey, { url, expiresAt: now + expiresIn * 1000 });
	if (signedUrlCache.size > SIGNED_URL_MAX_ENTRIES) {
		const oldest = signedUrlCache.keys().next().value;
		if (oldest !== undefined) signedUrlCache.delete(oldest);
	}
	return url;
}

/**
 * Resolve an image source server-side and return the provider URL directly to
 * the page, mirroring station-sv's proven photo flow. This keeps B2 byte
 * streaming out of Vercel functions while preserving the storage provider's
 * signed URL support for private buckets.
 */
export async function getImageUrl(fileId: string | null): Promise<string | null> {
	if (!fileId) return null;
	const urls = await getImageUrls([fileId]);
	return urls.get(fileId) ?? null;
}

/**
 * Resolve many file ids with a single database round trip. Direct http(s)
 * values pass through unchanged, missing files are simply absent from the map.
 */
export async function getImageUrls(
	fileIds: readonly (string | null | undefined)[],
): Promise<Map<string, string>> {
	const urls = new Map<string, string>();
	const ids = new Set<string>();

	for (const fileId of fileIds) {
		if (!fileId) continue;
		if (/^https?:\/\//.test(fileId)) urls.set(fileId, fileId);
		else ids.add(fileId);
	}

	if (ids.size === 0) return urls;

	const rows = await db.query.files.findMany({
		where: inArray(files.id, [...ids]),
	});

	for (const row of rows) {
		urls.set(row.id, isMockStorage() ? getMockImageUrl(row.key) : getSignedDownloadUrl(row.key));
	}

	// Mock mode still shows something for file rows created by uploads.
	if (isMockStorage()) {
		for (const id of ids) {
			if (!urls.has(id)) urls.set(id, getMockImageUrl(id));
		}
	}

	return urls;
}
