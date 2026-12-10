import { getCollection } from 'astro:content';
import rss from '@astrojs/rss';
import { SITE_DESCRIPTION, SITE_TITLE } from '../consts';
import { fetchAllPopulated, getArticleDate, sortArticlesByDateDesc } from '../lib/article';
import { getArticleUrl } from '../lib/urls';

export const prerender = true;

function parsePubDate(rawDate) {
	if (!rawDate) return undefined;
	const parsed = new Date(rawDate);
	return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export async function GET(context) {
	let items = [];
	try {
		const strapiArticles = sortArticlesByDateDesc(await fetchAllPopulated()).slice(0, 50);
		items = strapiArticles.map((article) => {
			const pubDate = parsePubDate(getArticleDate(article));
			return {
				title: article.title ?? '',
				description: article.description ?? '',
				...(pubDate ? { pubDate } : {}),
				link: getArticleUrl(article),
			};
		});
	} catch (e) {
		const posts = await getCollection('blog');
		items = posts.map((post) => {
			const pubDate = parsePubDate(post.data.pubDate);
			return {
				...post.data,
				title: post.data.title ?? '',
				description: post.data.description ?? '',
				...(pubDate ? { pubDate } : {}),
				link: `/cine/${post.id}/`,
			};
		});
	}

	return rss({
		title: SITE_TITLE,
		description: SITE_DESCRIPTION,
		site: context.site,
		items,
	});
}
