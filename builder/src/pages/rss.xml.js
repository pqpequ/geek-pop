import { getCollection } from 'astro:content';
import rss from '@astrojs/rss';
import { SITE_DESCRIPTION, SITE_TITLE } from '../consts';
import { fetchAllPopulated, getArticleDate, sortArticlesByDateDesc } from '../lib/article';
import { getArticleUrl } from '../lib/urls';

export const prerender = true;

export async function GET(context) {
	let items = [];
	try {
		const strapiArticles = sortArticlesByDateDesc(await fetchAllPopulated()).slice(0, 50);
		items = strapiArticles.map((article) => ({
			title: article.title,
			description: article.description,
			pubDate: getArticleDate(article),
			link: getArticleUrl(article),
		}));
	} catch (e) {
		const posts = await getCollection('blog');
		items = posts.map((post) => ({
			...post.data,
			link: `/cine/${post.id}/`,
		}));
	}

	return rss({
		title: SITE_TITLE,
		description: SITE_DESCRIPTION,
		site: context.site,
		items,
	});
}
