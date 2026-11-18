import { STRAPI_DOMAIN } from '../consts';

export interface StrapiCategory {
	id: number;
	documentId: string;
	name: string;
	slug: string;
	description?: string | null;
}

export interface StrapiAuthor {
	id: number;
	name: string;
	email?: string;
	avatar?: any;
}

export interface StrapiArticle {
	id: number;
	documentId: string;
	title: string;
	description: string;
	slug: string;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	cover?: any;
	author?: StrapiAuthor;
	categories?: StrapiCategory[];
	mainCategory?: StrapiCategory | null;
	blocks?: any[];
}

export async function fetchAllArticles(): Promise<StrapiArticle[]> {
	const res = await fetch(`${STRAPI_DOMAIN}/api/articles`);
	if (!res.ok) {
		throw new Error(`Failed to fetch articles from Strapi: ${res.status} ${res.statusText}`);
	}
	const json = await res.json();
	return json.data || [];
}

export const fetchAll = fetchAllArticles;

export async function fetchAllPopulated(): Promise<StrapiArticle[]> {
	const url = `${STRAPI_DOMAIN}/api/articles?populate[cover]=true&populate[author][populate][avatar]=true&populate[categories]=true&populate[mainCategory]=true`;
	const res = await fetch(url);
	if (!res.ok) {
		throw new Error(`Failed to fetch populated articles from Strapi: ${res.status} ${res.statusText}`);
	}
	const json = await res.json();
	return json.data || [];
}

export async function fetchOne(slug: string): Promise<StrapiArticle | undefined> {
	const url = `${STRAPI_DOMAIN}/api/articles?filters[slug]=${slug}&populate[cover]=true&populate[author][populate][avatar]=true&populate[categories]=true&populate[mainCategory]=true&populate[blocks][populate]=*`;
	const res = await fetch(url);
	if (!res.ok) {
		throw new Error(`Failed to fetch article '${slug}' from Strapi: ${res.status} ${res.statusText}`);
	}
	const json = await res.json();
	if (json.data && json.data.length > 0) {
		return json.data[0];
	}
	return undefined;
}
