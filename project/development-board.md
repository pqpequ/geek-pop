# Development Board

Tasks covering Strapi schemas, Astro frontend components, styling, routing, and migration scripts.

## In Progress
_No tasks currently in progress._

## Todo (Functionality-Heavy Components Deferred)
- [ ] **Interactive Search modal / dropdown**: Advanced search with filtering (Deferred - placeholder input in header)
- [ ] **Social Share Bar**: Sticky social sharing buttons on articles (Deferred)
- [ ] **Comments System**: Interactive comment submission & moderation engine (Deferred)
- [ ] **Dynamic Live Feeds**: Widget `[ff id="2"]` (Deferred until RSS/social API configured)
- [ ] **Cafecito payment embed integration**: Interactive Cafecito widget (Deferred to banner link badge)

## Done
- [x] **Repository Environment & Tooling**: Astro builder + Strapi monorepo, .gitignore, .agents rules, specialized subagents (`astro-specialist`, `strapi-specialist`, `wordpress-migrator`, `migration-tracker`), and lifecycle hooks.
- [x] **Host Environment Migration**: Removed Docker containers and Dockerfile/docker-compose configs; configured host NVM Node v24.11 runner in `start-dev.sh`.
- [x] **Homepage Audit**: Visual structure, Divi modules, styling tokens, and internal link inventory documented.
- [x] **Header Navigation Component (`Header.astro`)**: Rebuilt sticky header with logo, responsive hamburger navigation with all 9 site links, search box, and exact styling.
- [x] **Post Slider Hero Component (`FeaturedSlider.astro`)**: Divi-style full-width post slider with background images, dark gradient overlays, autoplay, navigation arrows, dot indicators, responsive typography, and strict Strapi binding.
- [x] **Blog Feed Grid Component (`BlogGrid.astro` & `PostCard.astro`)**: 2-column post grid with date badges, category tags, author metadata, read more pills, hover lift effects, and strict Strapi binding.
- [x] **Sidebar Component (`Sidebar.astro`)**: Sidebar containing the Author profile ("¿Quién soy?"), social network circles, Cafecito banner, and Strapi categories list with counts.
- [x] **Bottom Quick Navigation Component (`QuickNavCards.astro`)**: 6-column circular icon quick access links ("PROGRAMAS WEB", "LARGOMETRAJES", "MEDIOS DIGITALES", "LIBROS", "CONTACTO", "QUIEN SOY").
- [x] **Footer Component (`Footer.astro`)**: 4-column footer with brand summary, internal links, Strapi categories grid, author contact info, social icons, and copyright.
- [x] **Homepage Assembly & Strict Data Binding (`index.astro`)**: Complete page layout assembled and strictly bound to live Strapi data. All synthetic mock fallbacks removed to ensure no false positives occur when Strapi is offline. Verified with successful static build against local Strapi instance.
- [x] **All Posts Archive Page (`/all-posts` & `/home/all-posts`)**: Migrated Divi archive page featuring custom dark-gradient fullwidth hero banner with `dibujo_1.jpg` (`hero-all-posts.jpg`), `#DA1D54` bold title shadow, 3-column responsive post card grid, and `/home/all-posts` 301 alias redirect.
- [x] **Web Shows Catalog Page (`/programas-web`)**: Divi blurb grid recreation with 5 show cards, film-strip accents, hero banner, and responsive 3-column layout.
- [x] **Feature Films Catalog Page (`/all-largometrajes`)**: Divi blog grid layout recreation with ContentListLayout, hero banner (dibujo_3.jpg), PostCard components, simplified card presentation (`showDate=false`, `showCategories=false`, `fullHeightImage=true`), and 2 canonical film entries.
- [x] **Strapi Ingestion & Schema Optimization**: Loosened description maxLength constraint on article schema, created reproducible import script (cms/scripts/import-latest-articles.js), ingested 10 real articles with media assets into Strapi v5, and verified unique authentic cover images (Media IDs 23–32) directly from elian.neftis.tv with responsive formats.
- [x] **Article Routing & Defensive Rendering Bugfix**: Updated article routing from legacy `/blog/[slug]` to canonical `/cine/[slug]` across `PostCard.astro`, `index.astro`, `rss.xml.js`, and `blog/index.astro`. Configured `/blog/[...slug].astro` as 301 permanent redirects to `/cine/[slug]/`. Hardened defensive rendering for missing or partial Strapi data in `StrapiImage.astro`, `Author.astro`, and `Categories.astro`. Verified clean production build across 37 pages.
- [x] **Digital Media Category Archive (`/category/medios-digitales` & `/categorias/medios-digitales`)**: Created `Medios Digitales` category in Strapi with 4 associated articles. Implemented dynamic category archive at `builder/src/pages/category/[slug].astro` using `ContentListLayout`, and established 301 permanent redirects in `astro.config.mjs` and `builder/src/pages/categorias/[slug].astro`.
- [x] **Books Catalog Page (`/all-libros`)**: Created `Libros` category and ingested 3 book articles (*Cine Superheroico*, *Buenos Aires Rojo Sangre: 20 años*, *Crianza Consciente*) via `cms/scripts/seed-libros.js`. Implemented `builder/src/pages/all-libros.astro` using `ContentListLayout.astro` and `hero-all-libros.jpg` with simplified vertical book cards (`showDate={false}`, `showCategories={false}`, `fullHeightImage={true}`). Verified clean production build across 57 pages.
- [x] **Main Category Architecture & Routing Refactor**: Added `mainCategory` (manyToOne relation to `category`) to article schema in Strapi and populated all 18 articles (books -> `libros`, films -> `cine`, digital media -> `medios-digitales`, etc.) via `cms/scripts/populate-main-categories.js`. In Astro, created `builder/src/lib/urls.ts` (`getArticleUrl()`), replaced static `cine/[slug].astro` with dynamic `builder/src/pages/[category]/[slug].astro`, and updated `PostCard.astro`, `BlogGrid.astro`, `FeaturedSlider.astro`, `all-libros.astro`, `all-largometrajes.astro`, and `rss.xml.js`. Verified clean production build with 74 pages generated.
- [x] **Contact Page (`/contacto`)**: Implemented `builder/src/pages/contacto.astro` using `Hero.astro` with `hero-contacto.jpg`, 2-column layout with Divi-style contact form, direct channels (email, WhatsApp, location), social media links, and Cafecito support banner. Verified clean production build generating `dist/contacto/index.html`.
- [x] **About Page (`/este-soy-yo` & `/about`)**: Refactored `builder/src/pages/este-soy-yo.astro` to 1:1 match original Divi Dr. Jekyll & Mr. Hyde concept: Hero banner (`hero-este-soy-yo.jpg` / `dibujo_4.jpg`, "¿ Quien es Elian Aguilar ?"), Persona 1 (third-person professional bio + YouTube presentation `L40hrg5SX1A`), transition quote, Persona 2 (first-person geek manifesto + YouTube Reel 2014 `h7HmMvvYCzA`), profile card badge, and 5 "Superpoderes" skill progress bars (Flash reading 100%, battery drain 100%, writing 90%, debate/teach 80%, devour comics 100%). Added 301 redirect from `/about` to `/este-soy-yo`. Verified clean production build generating `dist/este-soy-yo/index.html` and `dist/about/index.html`.
- [x] **In Other Media Page (`/en-otros-medios`)**: Created `Periodismo` category in Strapi (`slug: periodismo`) and associated digital journalism articles via `cms/scripts/ensure-periodismo-category.js`. Implemented `builder/src/pages/en-otros-medios.astro` with `ContentListLayout.astro` and `hero-en-otros-medios.jpg`, incorporating 6 canonical portfolio items (Infobae, Radio Con Vos, Paco Urondo, Radio Colmena, Revista Cine Fantástico, AMCI). Updated `[category]/[slug].astro` to generate `/periodismo/[slug]/` detail routes. Verified clean production build generating 84 pages.
- [x] **Social Link Tree Page (`/redes`)**: Implemented `builder/src/pages/redes.astro` with `Hero.astro` (`hero-redes.jpg`), centered profile header card (`perfil.jpg`), 8-channel social media grid (YouTube, Instagram, Twitter/X, Facebook, LinkedIn, WhatsApp Community, Cafecito, Email), and ecosystem quick-links bar. Verified clean production build generating `dist/redes/index.html` across 85 pages.
- [x] **Author Archive Page (`/author/elian` / `/author/[author]`)**: Implemented dynamic author archive route at `builder/src/pages/author/[author].astro` with `Hero.astro` (`hero-author.jpg`), author profile card (`perfil.jpg`, bio, social channels bar), and 3-column article archive grid with `PostCard.astro`. Aligned `Author.astro` and `PostCard.astro` bylines to link to `/author/[slug]`. Verified clean production build generating `dist/author/elian/index.html` across 87 pages.
- [x] **GCP Option 2 Hybrid Deployment Setup**: Configured Astro with `@astrojs/node` standalone server adapter, added `export const prerender = true` across all 87 static routes, created `/api/contacto` server endpoint with validation and Strapi forwarding, connected `/contacto` form to `/api/contacto`, added production multi-stage Dockerfiles for `builder/` and `cms/`, installed `pg` in `cms/`, created `contact-submission` Strapi schema, and authored `project/gcp-deployment-guide.md`. Verified clean hybrid build with 0 errors.

## Blocked
_No blocked tasks._

## Canceled
_No canceled tasks._
