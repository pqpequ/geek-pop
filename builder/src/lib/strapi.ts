import { STRAPI_DOMAIN } from '../consts.ts'
import { marked } from "marked";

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
	return STRAPI_DOMAIN + url;
}

export function parse_markdown(md: string) {
	return marked.parse(md)
}
