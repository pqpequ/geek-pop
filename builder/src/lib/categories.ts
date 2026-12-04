import { STRAPI_DOMAIN } from '../consts';
import type { StrapiCategory } from './article';
import { fetchAllStrapiPages } from './strapi';

export const EDITORIAL_CATEGORY_SLUGS = new Set<string>([
	'cine',
	'resenas',
	'analisis',
	'entrevistas',
	'animacion',
	'libros',
	'medios-digitales',
	'periodismo',
	'cultura-pop',
	'comics',
	'series',
	'videojuegos',
	'podcast',
	'streaming',
	'eventos',
	'teatro',
	'documental',
]);

export function filterEditorialCategories<T extends StrapiCategory>(
	categories: T[],
	maxFallback = 16
): T[] {
	const editorial = categories.filter((cat) => EDITORIAL_CATEGORY_SLUGS.has(cat.slug));
	if (editorial.length > 0) {
		return editorial.sort((a, b) => a.name.localeCompare(b.name, 'es'));
	}
	return [...categories]
		.sort((a, b) => a.name.localeCompare(b.name, 'es'))
		.slice(0, maxFallback);
}

export async function fetchAll(): Promise<StrapiCategory[]> {
	const baseUrl = `${STRAPI_DOMAIN}/api/categories`;
	const sortedUrl = `${baseUrl}?sort[0]=name:asc`;
	return fetchAllStrapiPages<StrapiCategory>(sortedUrl, {
		fallbackUrl: baseUrl,
	});
}
