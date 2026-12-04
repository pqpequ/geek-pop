import { STRAPI_DOMAIN } from '../consts.ts'
import { marked } from "marked";

// Default public GCS bucket base URL for Geek-Pop
const GCS_MEDIA_URL = (typeof import.meta !== 'undefined' && import.meta.env?.GCS_MEDIA_URL) || 'https://storage.googleapis.com/neftis-515917-geek-pop-media';

interface StrapiCover {
	id: number;
	documentId: string;
	name: string;
	url: string;
	width: number;
	height: number;
}

export function strapi_image_url(image: any) {
	if (!image) return undefined;
	const url = typeof image === "string" ? image : image.url;
	if (!url) return undefined;
	if (url.startsWith("http://") || url.startsWith("https://")) {
		return url;
	}
	// If the media path was imported as a local /uploads/... path, route it to the GCS bucket in production
	if (url.startsWith("/uploads/")) {
		const filename = url.replace(/^\/uploads\//, '');
		return `${GCS_MEDIA_URL}/${filename}`;
	}
	return STRAPI_DOMAIN + url;
}

export function parse_markdown(md: string) {
	return marked.parse(md)
}

export interface FetchAllStrapiPagesOptions {
	pageSize?: number;
	fallbackUrl?: string;
	cacheTtlMs?: number;
}

interface StrapiPageCacheEntry<T = any> {
	expiresAt: number;
	promise: Promise<T[]>;
}

const strapiPageCache = new Map<string, StrapiPageCacheEntry>();

function appendQueryParams(url: string, params: string): string {
	return url.includes('?') ? `${url}&${params}` : `${url}?${params}`;
}

function deduplicateStrapiItems<T>(items: T[]): T[] {
	const seen = new Set<string | number>();
	const result: T[] = [];
	for (const item of items) {
		const record = item as Record<string, any> | null | undefined;
		const key = record?.documentId ?? record?.id;
		if (key !== undefined && key !== null) {
			if (seen.has(key)) continue;
			seen.add(key);
		}
		result.push(item);
	}
	return result;
}

export async function fetchAllStrapiPages<T = any>(
	baseUrl: string,
	options: FetchAllStrapiPagesOptions = {}
): Promise<T[]> {
	const { pageSize = 100, fallbackUrl, cacheTtlMs = 60_000 } = options;
	const cacheKey = `${baseUrl}|${pageSize}|${fallbackUrl ?? ''}`;
	const now = Date.now();

	if (cacheTtlMs > 0) {
		const cached = strapiPageCache.get(cacheKey);
		if (cached && cached.expiresAt > now) {
			return cached.promise as Promise<T[]>;
		}
	}

	const fetchPromise = (async (): Promise<T[]> => {
		let activeBaseUrl = baseUrl;
		const firstPageUrl = appendQueryParams(
			activeBaseUrl,
			`pagination[page]=1&pagination[pageSize]=${pageSize}`
		);

		let res = await fetch(firstPageUrl);
		if (res.status === 400 && fallbackUrl) {
			activeBaseUrl = fallbackUrl;
			res = await fetch(
				appendQueryParams(
					activeBaseUrl,
					`pagination[page]=1&pagination[pageSize]=${pageSize}`
				)
			);
		}

		if (!res.ok) {
			throw new Error(
				`Failed to fetch Strapi page 1 from '${activeBaseUrl}': ${res.status} ${res.statusText}`
			);
		}

		const firstJson = await res.json();
		const allItems: T[] = Array.isArray(firstJson?.data) ? [...firstJson.data] : [];
		const pageCount = Number(firstJson?.meta?.pagination?.pageCount) || 1;

		for (let page = 2; page <= pageCount; page++) {
			const pageUrl = appendQueryParams(
				activeBaseUrl,
				`pagination[page]=${page}&pagination[pageSize]=${pageSize}`
			);
			const pageRes = await fetch(pageUrl);
			if (!pageRes.ok) {
				throw new Error(
					`Failed to fetch Strapi page ${page}/${pageCount} from '${activeBaseUrl}': ${pageRes.status} ${pageRes.statusText}`
				);
			}
			const pageJson = await pageRes.json();
			if (Array.isArray(pageJson?.data)) {
				allItems.push(...pageJson.data);
			}
		}

		return deduplicateStrapiItems(allItems);
	})();

	if (cacheTtlMs > 0) {
		strapiPageCache.set(cacheKey, {
			expiresAt: now + cacheTtlMs,
			promise: fetchPromise,
		});
		fetchPromise.catch(() => {
			const current = strapiPageCache.get(cacheKey);
			if (current?.promise === fetchPromise) {
				strapiPageCache.delete(cacheKey);
			}
		});
	}

	return fetchPromise;
}
