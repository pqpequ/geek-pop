export function getArticleUrl(article: {
	slug: string;
	mainCategory?: { slug: string } | null;
	categories?: Array<{ slug: string }> | null;
}): string {
	const categorySlug = article.mainCategory?.slug || article.categories?.[0]?.slug || 'cine';
	return `/${categorySlug}/${article.slug}`;
}
