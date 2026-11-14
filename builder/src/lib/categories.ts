import { STRAPI_DOMAIN } from '../consts';
import type { StrapiCategory } from './article';

export async function fetchAll(): Promise<StrapiCategory[]> {
	const res = await fetch(`${STRAPI_DOMAIN}/api/categories`);
	if (!res.ok) {
		throw new Error(`Failed to fetch categories from Strapi: ${res.status} ${res.statusText}`);
	}
	const json = await res.json();
	return json.data || [];
}
