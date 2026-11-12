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

export function strapi_image_url(image: StrapiCover) {
	if (image && image.url)
		return STRAPI_DOMAIN + image.url
}

export function parse_markdown(md: string) {
	return marked.parse(md)
}
