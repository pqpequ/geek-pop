# Development Board

Tasks covering Strapi schemas, Astro frontend components, styling, routing, and migration scripts.

## In Progress
_No tasks currently in progress._

## Todo (Functionality-Heavy Components Deferred)
- [ ] **Interactive Search modal / dropdown**: Advanced search with filtering (Deferred - placeholder input in header)
- [ ] **Social Share Bar**: Sticky social sharing buttons on articles (Deferred)
- [ ] **Comments System**: Interactive comment submission & moderation engine (Deferred)
- [ ] **Dynamic Live Feeds**: Widget `[ff id="2"]` (Deferred until RSS/social API configured)
- [ ] **Contact Form handler**: Interactive form processing for `/contacto` (Deferred)
- [ ] **Cafecito payment embed integration**: Interactive Cafecito widget (Deferred to banner link badge)

## Done
- [x] **Repository Environment & Tooling**: Astro builder + Strapi monorepo, .gitignore, .agents rules, specialized subagents (`astro-specialist`, `strapi-specialist`, `wordpress-migrator`, `migration-tracker`), and lifecycle hooks.
- [x] **Homepage Audit**: Visual structure, Divi modules, styling tokens, and internal link inventory documented.
- [x] **Header Navigation Component (`Header.astro`)**: Rebuilt sticky header with logo, responsive hamburger navigation with all 9 site links, search box, and exact styling.
- [x] **Post Slider Hero Component (`FeaturedSlider.astro`)**: Divi-style full-width post slider with background images, dark gradient overlays, autoplay, navigation arrows, dot indicators, and responsive typography.
- [x] **Blog Feed Grid Component (`BlogGrid.astro` & `PostCard.astro`)**: 2-column post grid with date badges, category tags, author metadata, read more pills, and hover lift effects.
- [x] **Sidebar Component (`Sidebar.astro`)**: Sidebar containing the Author profile ("¿Quién soy?"), social network circles, Cafecito banner, and complete category item list with counts.
- [x] **Bottom Quick Navigation Component (`QuickNavCards.astro`)**: 6-column circular icon quick access links ("PROGRAMAS WEB", "LARGOMETRAJES", "MEDIOS DIGITALES", "LIBROS", "CONTACTO", "QUIEN SOY").
- [x] **Footer Component (`Footer.astro`)**: 4-column footer with brand summary, internal links, categories grid, author contact info, social icons, and copyright.
- [x] **Homepage Assembly (`index.astro`)**: Complete page layout assembled and verified live in the Docker development environment at `http://localhost:4321`.

## Blocked
_No blocked tasks._

## Canceled
_No canceled tasks._
