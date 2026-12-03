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
	date?: string | null;
	createdAt: string;
	updatedAt: string;
	publishedAt: string;
	cover?: any;
	author?: StrapiAuthor;
	categories?: StrapiCategory[];
	mainCategory?: StrapiCategory | null;
	blocks?: any[];
}

export function getArticleDate(article: {
	date?: string | null;
	publishedAt?: string | null;
	createdAt?: string | null;
}): string | undefined {
	return article.date || article.publishedAt || article.createdAt || undefined;
}

export function sortArticlesByDateDesc<
	T extends { date?: string | null; publishedAt?: string | null; createdAt?: string | null }
>(articles: T[]): T[] {
	return [...articles].sort((a, b) => {
		const timeA = new Date(getArticleDate(a) || 0).getTime();
		const timeB = new Date(getArticleDate(b) || 0).getTime();
		return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA);
	});
}

export async function fetchAllArticles(): Promise<StrapiArticle[]> {
	const baseUrl = `${STRAPI_DOMAIN}/api/articles`;
	const sortedUrl = `${baseUrl}?sort[0]=date:desc&sort[1]=publishedAt:desc`;
	let res = await fetch(sortedUrl);
	if (res.status === 400) {
		res = await fetch(baseUrl);
	}
	if (!res.ok) {
		throw new Error(`Failed to fetch articles from Strapi: ${res.status} ${res.statusText}`);
	}
	const json = await res.json();
	return sortArticlesByDateDesc(json.data || []);
}

export const fetchAll = fetchAllArticles;

export async function fetchAllPopulated(): Promise<StrapiArticle[]> {
	const baseUrl = `${STRAPI_DOMAIN}/api/articles?populate[cover]=true&populate[author][populate][avatar]=true&populate[categories]=true&populate[mainCategory]=true`;
	const sortedUrl = `${baseUrl}&sort[0]=date:desc&sort[1]=publishedAt:desc`;
	let res = await fetch(sortedUrl);
	if (res.status === 400) {
		res = await fetch(baseUrl);
	}
	if (!res.ok) {
		throw new Error(`Failed to fetch populated articles from Strapi: ${res.status} ${res.statusText}`);
	}
	const json = await res.json();
	return sortArticlesByDateDesc(json.data || []);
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
