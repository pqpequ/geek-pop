# Original Pages & Content Inventory

Matrix linking original WordPress pages and posts to destination Astro routes and Strapi content types.

## Discovered Internal Pages from Homepage (`https://elian.neftis.tv/`)

| Original WordPress URL | Type / Category | Target Astro Route | Target Strapi Model | Status | Notes / Layout |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `https://elian.neftis.tv/` | Home Page | `/` (`src/pages/index.astro`) | Dynamic / Aggregator | `DONE` | Featured Slider + 3/4 Feed + 1/4 Sidebar + 6 Quick Access Cards |
| `https://elian.neftis.tv/all-posts/` | Archive / Blog | `/all-posts` | `article` | `DONE` | Full listing archive with Divi hero banner + 3-col grid |
| `https://elian.neftis.tv/home/all-posts` | Archive / Blog | `/all-posts` | `article` | `DONE` | Alias / 301 redirect to `/all-posts` |
| `https://elian.neftis.tv/programas-web/` | Landing / Category | `/programas-web` | `article` / `category` | `DONE` | Divi Hero banner (hero-programas-web.jpg) + 5 web show cards with teal radial gradient, film-strip motif & responsive 3-column grid |
| `https://elian.neftis.tv/all-largometrajes/` | Landing / Category | `/all-largometrajes` | `article` (cine/largometrajes) | `DONE` | Divi Hero banner (dibujo_3.jpg / hero-all-largometrajes.jpg) + 3-column Divi blog grid (ContentListLayout) with simplified cards (omitted date/categories, full-height image proportions) & 2 canonical entries: Rojo Sangre and Sangre Negra |
| `https://elian.neftis.tv/categorias/medios-digitales` | Category | `/category/medios-digitales` | `category` | `DONE` | Dynamic category archive (ContentListLayout) with `/categorias/medios-digitales` 301 alias redirect, querying Strapi category `medios-digitales` (4 articles) |
| `https://elian.neftis.tv/all-libros/` | Landing / Category | `/all-libros` | `article` (category: `libros`) | `DONE` | Divi hero banner (`hero-all-libros.jpg`), ContentListLayout with simplified vertical book cards (`showDate=false`, `showCategories=false`, `fullHeightImage=true`), querying Strapi `libros` category (3 book entries) |
| `https://elian.neftis.tv/contacto/` | Page | `/contacto` | `page` / singleton | `DONE` | Divi layout recreation (`Hero.astro` with `hero-contacto.jpg`, 2-column layout with Divi-style contact form, direct channels, social links, and Cafecito support banner) |
| `https://elian.neftis.tv/este-soy-yo/` | About Page | `/este-soy-yo` (`/about` 301 redirect) | Page / Static | `DONE` | 1:1 Divi refactor of Dr. Jekyll & Mr. Hyde concept: Hero banner (`hero-este-soy-yo.jpg` / `dibujo_4.jpg`, "¿ Quien es Elian Aguilar ?"), Persona 1 (third-person bio + presentation video `L40hrg5SX1A`), transition quote, Persona 2 (geek manifesto + 2014 Reel `h7HmMvvYCzA`), Elian badge & 5 "Superpoderes" skill progress bars, and `/about` 301 redirect |
| `https://elian.neftis.tv/en-otros-medios/` | Page | `/en-otros-medios` | `article` (category: `periodismo`) | `DONE` | Implemented with `ContentListLayout.astro` and `hero-en-otros-medios.jpg`, incorporating 6 canonical portfolio items (Infobae, Radio Con Vos, Paco Urondo, Radio Colmena, Revista Cine Fantástico, AMCI) and dynamic `/periodismo/[slug]/` routes |
| `https://elian.neftis.tv/redes/` | Page | `/redes` | `global` / page | `DONE` | Implemented `builder/src/pages/redes.astro` with `Hero.astro` (`hero-redes.jpg`), centered profile header card (`perfil.jpg`), 8-channel social media grid (YouTube, Instagram, Twitter/X, Facebook, LinkedIn, WhatsApp Community, Cafecito, Email), and ecosystem quick-links bar |
| `https://elian.neftis.tv/author/elian/` | Author Archive | `/author/elian` / `/author/[author]` | `author` | `DONE` | Implemented dynamic author archive route at `builder/src/pages/author/[author].astro` with `Hero.astro` (`hero-author.jpg`), author profile card (`perfil.jpg`, bio, social channels bar), and 3-column article archive grid with `PostCard.astro` |

---

## Taxonomies & Categories Discovered

| Original WordPress Category URL | Category Name | Target Astro Route | Status |
| :--- | :--- | :--- | :--- |
| `https://elian.neftis.tv/category/cine/` | Cine | `/category/cine` | `TODO` |
| `https://elian.neftis.tv/category/resenas/` | Reseñas | `/category/resenas` | `TODO` |
| `https://elian.neftis.tv/category/cultura-pop/` | Cultura Pop | `/category/cultura-pop` | `TODO` |
| `https://elian.neftis.tv/category/analisis/` | Análisis | `/category/analisis` | `TODO` |
| `https://elian.neftis.tv/category/comics/` | Comics | `/category/comics` | `TODO` |
| `https://elian.neftis.tv/category/podcast/` | Podcast | `/category/podcast` | `TODO` |
| `https://elian.neftis.tv/category/series/` | Series | `/category/series` | `TODO` |
| `https://elian.neftis.tv/category/entrevistas/` | Entrevistas | `/category/entrevistas` | `TODO` |
| `https://elian.neftis.tv/category/animacion/` | Animación | `/category/animacion` | `TODO` |
| `https://elian.neftis.tv/category/videojuegos/` | Videojuegos | `/category/videojuegos` | `TODO` |
| `https://elian.neftis.tv/category/streaming/` | Streaming | `/category/streaming` | `TODO` |
| `https://elian.neftis.tv/category/eventos/` | Eventos | `/category/eventos` | `TODO` |
| `https://elian.neftis.tv/category/teatro/` | Teatro | `/category/teatro` | `TODO` |
| `https://elian.neftis.tv/category/documental/` | Documental | `/category/documental` | `TODO` |

---

## Sample Recent Articles Discovered on Homepage

| Original Article URL | Target Route | Target Model | Status |
| :--- | :--- | :--- | :--- |
| `https://elian.neftis.tv/cine/verity-la-sombra-de-un-engano-hathaway/` | `/cine/verity-la-sombra-de-un-engano-hathaway` | `article` | `DONE` (Ingested into Strapi) |
| `https://elian.neftis.tv/cine/vertigo-2-punto-muerto-fall-2-spierig-bros/` | `/cine/vertigo-2-punto-muerto-fall-2-spierig-bros` | `article` | `DONE` (Ingested into Strapi) |
| `https://elian.neftis.tv/cine/relajadas-y-muy-peligrosas-fisher-faris-mann/` | `/cine/relajadas-y-muy-peligrosas-fisher-faris-mann` | `article` | `DONE` (Ingested into Strapi) |
| `https://elian.neftis.tv/cine/el-corazon-de-la-bestia-brad-pitt-david-ayer/` | `/cine/el-corazon-de-la-bestia-brad-pitt-david-ayer` | `article` | `DONE` (Ingested into Strapi) |
| `https://elian.neftis.tv/cine/resident-evil-noche-cero-cregger-zombies/` | `/cine/resident-evil-noche-cero-cregger-zombies` | `article` | `DONE` (Ingested into Strapi) |
| `https://elian.neftis.tv/cine/codigo-venganza-statham-ahora-en-un-barco/` | `/cine/codigo-venganza-statham-ahora-en-un-barco` | `article` | `DONE` (Ingested into Strapi) |
| `https://elian.neftis.tv/cine/zona-cero-yeon-sang-ho-gunche-zombies-corea/` | `/cine/zona-cero-yeon-sang-ho-gunche-zombies-corea` | `article` | `DONE` (Ingested into Strapi) |
| `https://elian.neftis.tv/cine/la-guerra-de-los-ultimos-the-dog-stars-elordi/` | `/cine/la-guerra-de-los-ultimos-the-dog-stars-elordi` | `article` | `DONE` (Ingested into Strapi) |
| `https://elian.neftis.tv/cine/coyote-vs-acme-animacion-dave-green/` | `/cine/coyote-vs-acme-animacion-dave-green` | `article` | `DONE` (Ingested into Strapi) |
| `https://elian.neftis.tv/cine/el-final-de-la-calle-oak-hathaway-mcgregor/` | `/cine/el-final-de-la-calle-oak-hathaway-mcgregor` | `article` | `DONE` (Ingested into Strapi) |
