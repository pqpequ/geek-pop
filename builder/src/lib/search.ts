export interface SearchCategory {
	name: string;
	slug: string;
}

export interface SearchIndexItem {
	title: string;
	description: string;
	slug: string;
	url: string;
	date: string;
	dateBadge: string;
	coverUrl: string | null;
	authorName: string;
	mainCategory: SearchCategory | null;
	displayCategories: SearchCategory[];
	editorialSlugs: string[];
	allTerms: string[];
}

export interface SearchIndexPayload {
	generatedAt: string;
	total: number;
	items: SearchIndexItem[];
}

export const EDITORIAL_CATEGORY_LABELS: Record<string, string> = {
	cine: 'Cine',
	resenas: 'Reseñas',
	analisis: 'Análisis',
	entrevistas: 'Entrevistas',
	animacion: 'Animación',
	libros: 'Libros',
	'medios-digitales': 'Medios Digitales',
	periodismo: 'Periodismo',
	'cultura-pop': 'Cultura Pop',
	comics: 'Cómics',
	series: 'Series',
	videojuegos: 'Videojuegos',
	podcast: 'Podcast',
	streaming: 'Streaming',
	eventos: 'Eventos',
	teatro: 'Teatro',
	documental: 'Documental',
	ficcion: 'Ficción',
};

export function normalizeSearchText(str: string): string {
	if (!str) return '';
	return str
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.trim();
}

export function formatDateBadge(dateStr?: string | null): string {
	if (!dateStr) return '';
	if (/^\d{2}\/\d{2}\/\d{2}$/.test(dateStr)) {
		return dateStr;
	}
	const dateObj = new Date(dateStr);
	if (Number.isNaN(dateObj.getTime())) {
		return '';
	}
	const dd = String(dateObj.getDate()).padStart(2, '0');
	const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
	const yy = String(dateObj.getFullYear()).slice(-2);
	return `${dd}/${mm}/${yy}`;
}

export function prioritizeCategories(
	categories: SearchCategory[],
	mainCategory?: SearchCategory | null,
	maxCategories = 2,
	editorialSlugs?: ReadonlySet<string>
): SearchCategory[] {
	if (!categories || categories.length === 0) return [];
	const deduped: SearchCategory[] = [];
	const seen = new Set<string>();
	for (const cat of categories) {
		if (!cat?.slug || seen.has(cat.slug)) continue;
		seen.add(cat.slug);
		deduped.push({ name: cat.name, slug: cat.slug });
	}
	const isEditorial = (slug: string): boolean =>
		editorialSlugs ? editorialSlugs.has(slug) : slug in EDITORIAL_CATEGORY_LABELS;
	const priority = (cat: SearchCategory): number => {
		if (cat.slug === 'cine') return 0;
		if (mainCategory?.slug && cat.slug === mainCategory.slug) return 1;
		if (isEditorial(cat.slug)) return 2;
		return 3;
	};
	return deduped.sort((a, b) => priority(a) - priority(b)).slice(0, maxCategories);
}

function escapeRegExp(str: string): string {
	return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseTimestamp(dateStr: string): number {
	if (!dateStr) return 0;
	const ts = new Date(dateStr).getTime();
	return Number.isNaN(ts) ? 0 : ts;
}

export function searchArticles(
	items: SearchIndexItem[],
	query: string,
	categorySlug?: string
): SearchIndexItem[] {
	const activeCat = categorySlug?.trim().toLowerCase();
	const filteredByCategory =
		activeCat && activeCat !== 'all'
			? items.filter(
					(item) =>
						item.editorialSlugs.includes(activeCat) ||
						item.mainCategory?.slug === activeCat ||
						item.displayCategories.some((cat) => cat.slug === activeCat)
				)
			: items;

	const normalizedQuery = normalizeSearchText(query);
	if (!normalizedQuery) {
		return [...filteredByCategory].sort(
			(a, b) => parseTimestamp(b.date) - parseTimestamp(a.date)
		);
	}

	const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
	const tokenWordRegexes = tokens.map(
		(token) => new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(token)}(?:[^a-z0-9]|$)`)
	);

	const scored: Array<{ item: SearchIndexItem; score: number; timestamp: number }> = [];

	for (const item of filteredByCategory) {
		const normTitle = normalizeSearchText(item.title);
		const normDesc = normalizeSearchText(item.description);
		const normAuthor = normalizeSearchText(item.authorName);
		const normSlug = normalizeSearchText(item.slug);
		const normTerms = item.allTerms.map(normalizeSearchText).filter(Boolean);

		let allTokensMatch = true;
		let score = 0;

		if (normTitle.includes(normalizedQuery)) {
			score += 100;
			if (normTitle.startsWith(normalizedQuery)) {
				score += 40;
			}
		}

		if (tokens.length > 1 && normTerms.some((term) => term === normalizedQuery)) {
			score += 15;
		}

		for (let i = 0; i < tokens.length; i++) {
			const token = tokens[i];
			const inTitle = normTitle.includes(token);
			const inDesc = normDesc.includes(token);
			const inAuthor = normAuthor.includes(token);
			const inSlug = normSlug.includes(token);
			const exactTerm = normTerms.some((term) => term === token);
			const inTerms = exactTerm || normTerms.some((term) => term.includes(token));

			if (!inTitle && !inDesc && !inTerms && !inAuthor && !inSlug) {
				allTokensMatch = false;
				break;
			}

			if (inTitle) {
				score += 25;
				if (tokenWordRegexes[i].test(normTitle)) {
					score += 15;
				}
			}
			if (exactTerm) {
				score += 15;
			}
			if (inTerms) {
				score += 12;
			}
			if (inDesc) {
				score += 6;
			}
			if (inAuthor) {
				score += 4;
			}
		}

		if (allTokensMatch) {
			scored.push({
				item,
				score,
				timestamp: parseTimestamp(item.date),
			});
		}
	}

	scored.sort((a, b) => {
		if (b.score !== a.score) return b.score - a.score;
		return b.timestamp - a.timestamp;
	});

	return scored.map((entry) => entry.item);
}

let cachedIndexPromise: Promise<SearchIndexPayload> | null = null;

export function loadSearchIndex(): Promise<SearchIndexPayload> {
	if (!cachedIndexPromise) {
		cachedIndexPromise = fetch('/search-index.json')
			.then((res) => {
				if (!res.ok) {
					throw new Error(`Failed to fetch search index (${res.status})`);
				}
				return res.json() as Promise<SearchIndexPayload>;
			})
			.catch((err) => {
				cachedIndexPromise = null;
				throw err;
			});
	}
	return cachedIndexPromise;
}
