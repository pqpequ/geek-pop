# Site Map & URL Architecture

Official Site Map and URL architecture for the migrated **Cultura Geek & Pop** platform (`builder/` Astro frontend + `cms/` Strapi v5 headless CMS).

---

## 1. Primary Static & Landing Pages

Core standalone pages and landing hubs representing primary navigation and portfolio sections:

| Route | Template / Source | Purpose & Description | Status |
| :--- | :--- | :--- | :--- |
| `/` | `builder/src/pages/index.astro` | **Homepage / Main Portal**: Featured post slider, 3/4 dynamic article feed, 1/4 sidebar (author bio, categories, Cafecito banner), and bottom 6 quick-access navigation cards. | Live / `DONE` |
| `/all-posts` | `builder/src/pages/all-posts.astro` | **Complete Posts Archive**: Divi-style dark-gradient hero banner (`dibujo_1.jpg`), 3-column responsive post card grid. | Live / `DONE` |
| `/programas-web` | `builder/src/pages/programas-web.astro` | **Web Programs & Shows Catalog**: Divi hero banner (`hero-programas-web.jpg`), responsive 3-column grid with 5 web show cards and teal film-strip accents. | Live / `DONE` |
| `/all-largometrajes` | `builder/src/pages/all-largometrajes.astro` | **Feature Films Catalog**: Divi hero banner (`dibujo_3.jpg`), 3-column film catalog layout with simplified cards (*Rojo Sangre*, *Sangre Negra*). | Live / `DONE` |
| `/all-libros` | `builder/src/pages/all-libros.astro` | **Books & Publications Catalog**: Divi hero banner (`hero-all-libros.jpg`), vertical book showcase layout with simplified covers (*Cine Superheroico*, *BARS: 20 años*, *Crianza Consciente*). | Live / `DONE` |
| `/contacto` | `builder/src/pages/contacto.astro` | **Contact & Channels**: Divi hero banner (`hero-contacto.jpg`), 2-column layout with direct channels (email, WhatsApp, location), social links, Cafecito banner, and contact form. | Live / `DONE` |
| `/este-soy-yo` | `builder/src/pages/este-soy-yo.astro` | **About Elian Aguilar**: 1:1 Dr. Jekyll & Mr. Hyde concept: Hero banner (`hero-este-soy-yo.jpg`), Persona 1 (third-person professional bio + YouTube video), transition quote, Persona 2 (geek manifesto + 2014 Reel), and 5 "Superpoderes" skill bars. | Live / `DONE` |
| `/en-otros-medios` | `builder/src/pages/en-otros-medios.astro` | **Periodismo Geek & Pop / Media Appearances**: Divi hero banner (`hero-en-otros-medios.jpg`), 6 canonical portfolio entries (Infobae, Radio Con Vos, Paco Urondo, Radio Colmena, Revista Cine Fantástico, AMCI). | Live / `DONE` |
| `/redes` | `builder/src/pages/redes.astro` | **Social Media & Community Hub**: Hero banner (`hero-redes.jpg`), centered profile card (`perfil.jpg`), 8-channel social media grid (YouTube, Instagram, Twitter/X, Facebook, LinkedIn, WhatsApp Community, Cafecito, Email), and ecosystem quick-links bar. | Live / `DONE` |

---

## 2. Category & Taxonomy Archives

Canonical route pattern: `/category/[slug]/`

Dynamic taxonomy archive routes are generated via `builder/src/pages/category/[slug].astro` using `ContentListLayout.astro` and querying Strapi articles by category relation.

| Taxonomy Slug | Category Name | Canonical Astro Route | Strapi Category State |
| :--- | :--- | :--- | :--- |
| `cine` | Cine | `/category/cine/` | Active (Populated) |
| `resenas` | Reseñas | `/category/resenas/` | Active (Populated) |
| `medios-digitales` | Medios Digitales | `/category/medios-digitales/` | Active (Populated) |
| `libros` | Libros | `/category/libros/` | Active (Populated) |
| `periodismo` | Periodismo | `/category/periodismo/` | Active (Populated) |
| `cultura-pop` | Cultura Pop | `/category/cultura-pop/` | Cataloged |
| `analisis` | Análisis | `/category/analisis/` | Cataloged |
| `comics` | Comics | `/category/comics/` | Cataloged |
| `podcast` | Podcast | `/category/podcast/` | Cataloged |
| `series` | Series | `/category/series/` | Cataloged |
| `entrevistas` | Entrevistas | `/category/entrevistas/` | Cataloged |
| `animacion` | Animación | `/category/animacion/` | Cataloged |
| `videojuegos` | Videojuegos | `/category/videojuegos/` | Cataloged |
| `streaming` | Streaming | `/category/streaming/` | Cataloged |
| `eventos` | Eventos | `/category/eventos/` | Cataloged |
| `teatro` | Teatro | `/category/teatro/` | Cataloged |
| `documental` | Documental | `/category/documental/` | Cataloged |

> [!NOTE]
> All legacy category URLs using the Spanish plural `/categorias/[slug]` are permanently 301-redirected to the canonical English-standard `/category/[slug]/` via `builder/src/pages/categorias/[slug].astro` and `astro.config.mjs`.

---

## 3. Dynamic Article & Detail Routing

Canonical route pattern: `/[category]/[slug]/`

Articles in Astro follow a hierarchical 2-segment URL structure determined by the article's `mainCategory` in Strapi. URL generation is centralized in `builder/src/lib/urls.ts` (`getArticleUrl()`), rendering via `builder/src/pages/[category]/[slug].astro`.

### Routing Structure by Section

- **Cine Articles**: `/cine/[slug]/` (e.g. `/cine/verity-la-sombra-de-un-engano-hathaway/`)
- **Libros & Publications**: `/libros/[slug]/` (e.g. `/libros/cine-superheroico/`)
- **Medios Digitales**: `/medios-digitales/[slug]/` (e.g. `/medios-digitales/paco-urondo-entrevista/`)
- **Periodismo & Appearances**: `/periodismo/[slug]/` (e.g. `/periodismo/infobae-columnas/`)
- **Other Categories**: `/[category]/[slug]/` fallback dynamically generated based on Strapi relations.

> [!IMPORTANT]
> Legacy single-segment `/blog/[...slug]` routes are permanently 301-redirected to `/[category]/[slug]/` via `builder/src/pages/blog/[...slug].astro`.

---

## 4. Author Archives

Canonical route pattern: `/author/[author]/`

Generated via `builder/src/pages/author/[author].astro`:
- `/author/elian/` — Elian Aguilar profile header, bio statement, social channels, and paginated/filtered written article grid.
- Dynamic support for multiple contributors via Strapi `author` schema.

---

## 5. Feeds & Technical Endpoints

| Endpoint | Generator / Source | Description |
| :--- | :--- | :--- |
| `/sitemap-index.xml` | `@astrojs/sitemap` | Automated XML Sitemap index for search engine crawlers. |
| `/sitemap-0.xml` | `@astrojs/sitemap` | Standard sub-sitemap detailing all generated static routes. |
| `/rss.xml` | `builder/src/pages/rss.xml.js` | RSS 2.0 Syndication Feed containing latest published articles. |

---

## 6. Redirects & Canonical Aliases Matrix

The following permanent (301) redirects are actively configured in `astro.config.mjs` and dedicated Astro redirect pages to prevent link rot and preserve SEO equity from the original WordPress site:

| Original / Legacy URL | Target Canonical Destination | HTTP Status | Implementation Mechanism |
| :--- | :--- | :--- | :--- |
| `https://elian.neftis.tv/home/all-posts` | `/all-posts` | `301 Moved Permanently` | `astro.config.mjs` redirects |
| `https://elian.neftis.tv/about` | `/este-soy-yo` | `301 Moved Permanently` | `astro.config.mjs` & `builder/src/pages/about.astro` |
| `https://elian.neftis.tv/about/` | `/este-soy-yo` | `301 Moved Permanently` | `astro.config.mjs` & `builder/src/pages/about.astro` |
| `https://elian.neftis.tv/categorias/medios-digitales` | `/category/medios-digitales` | `301 Moved Permanently` | `astro.config.mjs` redirects |
| `https://elian.neftis.tv/categorias/[slug]` | `/category/[slug]/` | `301 Moved Permanently` | `builder/src/pages/categorias/[slug].astro` |
| `https://elian.neftis.tv/blog/` | `/all-posts` | `301 Moved Permanently` | `builder/src/pages/blog/index.astro` |
| `https://elian.neftis.tv/blog/[slug]` | `/[category]/[slug]/` | `301 Moved Permanently` | `builder/src/pages/blog/[...slug].astro` |
