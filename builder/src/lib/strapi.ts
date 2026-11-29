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
