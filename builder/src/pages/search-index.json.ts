import type { APIRoute } from 'astro';
import { fetchAllPopulated, getArticleDate } from '@lib/article';
import { EDITORIAL_CATEGORY_SLUGS } from '@lib/categories';
import {
	formatDateBadge,
	prioritizeCategories,
	type SearchCategory,
	type SearchIndexItem,
	type SearchIndexPayload,
} from '@lib/search';
import { strapi_image_url } from '@lib/strapi';
import { getArticleUrl } from '@lib/urls';

export const prerender = true;

export const GET: APIRoute = async () => {
	const articles = await fetchAllPopulated();

	const items: SearchIndexItem[] = articles.map((article) => {
		const rawDate = getArticleDate(article) || '';
		const parsedDate = rawDate ? new Date(rawDate) : null;
		const isoDate =
			parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : '';

		const mainCategory: SearchCategory | null = article.mainCategory?.slug
			? {
					name: article.mainCategory.name,
					slug: article.mainCategory.slug,
				}
			: null;

		const allCategoryEntries: SearchCategory[] = [];
		const seenSlugs = new Set<string>();

		if (mainCategory) {
			seenSlugs.add(mainCategory.slug);
			allCategoryEntries.push(mainCategory);
		}
		for (const cat of article.categories || []) {
			if (!cat?.slug || seenSlugs.has(cat.slug)) continue;
			seenSlugs.add(cat.slug);
			allCategoryEntries.push({ name: cat.name, slug: cat.slug });
		}

		const displayCategories = prioritizeCategories(
			allCategoryEntries,
			mainCategory,
			2,
			EDITORIAL_CATEGORY_SLUGS
		);

		const editorialSlugs = allCategoryEntries
			.map((cat) => cat.slug)
			.filter((slug) => EDITORIAL_CATEGORY_SLUGS.has(slug));

		const allTermsSet = new Set<string>();
		for (const cat of allCategoryEntries) {
			const trimmedName = cat.name?.trim();
			if (trimmedName) {
				allTermsSet.add(trimmedName);
			}
		}

		const coverUrl = article.cover ? strapi_image_url(article.cover) ?? null : null;

		return {
			title: article.title ?? '',
			description: article.description ?? '',
			slug: article.slug ?? '',
			url: getArticleUrl(article),
			date: isoDate,
			dateBadge: formatDateBadge(rawDate),
			coverUrl,
			authorName: article.author?.name?.trim() || 'Elian Aguilar',
			mainCategory,
			displayCategories,
			editorialSlugs,
			allTerms: Array.from(allTermsSet),
		};
	});

	const payload: SearchIndexPayload = {
		generatedAt: new Date().toISOString(),
		total: items.length,
		items,
	};

	return new Response(JSON.stringify(payload), {
		status: 200,
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
		},
	});
};
