'use strict';

const { createStrapi, compileStrapi } = require('@strapi/strapi');

async function ensureCategory(strapi, catData) {
  let cat = await strapi.documents('api::category.category').findFirst({
    filters: { slug: catData.slug },
  });

  if (!cat) {
    console.log(`Creating category "${catData.name}" (${catData.slug})...`);
    cat = await strapi.documents('api::category.category').create({
      data: catData,
    });
  }

  return cat;
}

const canonicalFilms = [
  {
    title: 'Rojo Sangre: 10 años a puro género',
    slug: 'rojo-sangre-10-anos-a-puro-genero',
    description:
      'Largometraje Documental sobre el cine de género en Argentina. A modo de registro de los primeros diez años del festival Buenos Aires Rojo Sangre...',
    categorySlugs: ['cine', 'documental'],
    mainCategorySlug: 'cine',
    publishedAt: '2018-02-01T00:00:00.000Z',
    blocks: [
      {
        __component: 'shared.rich-text',
        body: '## 10 Años a puro género\n\nLargometraje documental sobre el cine de género en Argentina, a modo de registro histórico de la primera década del festival Buenos Aires Rojo Sangre.',
      },
    ],
  },
  {
    title: 'Sangre Negra: Aldo Knodell debe morir',
    slug: 'sangre-negra-aldo-knodell-debe-morir',
    description:
      'Franco, Hernán, Milagros y Daniel enfrentarán a Aldo Knodell, un demonio peligroso que amenaza con destruir todo...',
    categorySlugs: ['cine', 'ficcion'],
    mainCategorySlug: 'cine',
    publishedAt: '2018-02-01T00:00:00.000Z',
    blocks: [
      {
        __component: 'shared.rich-text',
        body: '## Sangre Negra: Aldo Knodell debe morir\n\nLargometraje de ficción independiente donde un grupo de jóvenes se enfrenta a fuerzas demoníacas ancestrales.',
      },
    ],
  },
];

async function ensureCanonicalFilms(strapi, authorDoc, categoryMap, defaultCover) {
  for (const film of canonicalFilms) {
    let existing = await strapi.documents('api::article.article').findFirst({
      filters: { slug: film.slug },
    });

    if (!existing) {
      console.log(`Seeding canonical film: "${film.title}" (${film.slug})...`);
      const catIds = [];
      for (const s of film.categorySlugs) {
        if (!categoryMap[s]) {
          const newCat = await ensureCategory(strapi, {
            name: s.charAt(0).toUpperCase() + s.slice(1),
            slug: s,
          });
          categoryMap[s] = newCat;
        }
        catIds.push(categoryMap[s].documentId);
      }

      const mainCat = categoryMap[film.mainCategorySlug];

      const created = await strapi.documents('api::article.article').create({
        data: {
          title: film.title,
          slug: film.slug,
          description: film.description,
          author: authorDoc.documentId,
          categories: catIds,
          mainCategory: mainCat ? mainCat.documentId : null,
          cover: defaultCover ? defaultCover.id : null,
          blocks: film.blocks,
        },
        status: 'published',
      });

      const pubDate = new Date(film.publishedAt);
      await strapi.db.query('api::article.article').update({
        where: { id: created.id },
        data: { publishedAt: pubDate, createdAt: pubDate },
      });
      await strapi.db.query('api::article.article').updateMany({
        where: { documentId: created.documentId, id: { $ne: created.id } },
        data: { publishedAt: null, createdAt: pubDate },
      });

      console.log(`  -> Created and published: "${film.title}" [docId: ${created.documentId}]`);
    }
  }
}

async function populateMainCategories() {
  console.log('--- Initializing Strapi ---');
  const appContext = await compileStrapi();
  const strapi = await createStrapi(appContext).load();
  strapi.log.level = 'error';

  try {
    // 1. Fetch all categories and build map
    const allCategories = await strapi.documents('api::category.category').findMany();
    const categoryMap = {};
    allCategories.forEach((c) => {
      categoryMap[c.slug] = c;
    });

    // Ensure essential categories exist
    const essentialCategories = [
      { name: 'Cine', slug: 'cine' },
      { name: 'Libros', slug: 'libros' },
      { name: 'Medios Digitales', slug: 'medios-digitales' },
      { name: 'Reseñas', slug: 'resenas' },
      { name: 'Cómics', slug: 'comics' },
      { name: 'Documental', slug: 'documental' },
      { name: 'Ficción', slug: 'ficcion' },
      {
        name: 'Periodismo',
        slug: 'periodismo',
        description: 'Artículos, coberturas, columnas y participaciones en medios gráficos, radiales y digitales.',
      },
    ];

    for (const ec of essentialCategories) {
      if (!categoryMap[ec.slug]) {
        categoryMap[ec.slug] = await ensureCategory(strapi, ec);
      }
    }

    // Default author & cover
    const author = await strapi.documents('api::author.author').findFirst({
      filters: { name: 'Elian Aguilar' },
    });
    const defaultCover = await strapi.query('plugin::upload.file').findOne({
      where: { name: 'default-image' },
    });

    // 2. Ensure canonical films are present
    console.log('\n--- Ensuring Canonical Films ---');
    await ensureCanonicalFilms(strapi, author, categoryMap, defaultCover);

    // 3. Populate mainCategory across all published articles
    console.log('\n--- Populating mainCategory across all articles ---');
    const articles = await strapi.documents('api::article.article').findMany({
      status: 'published',
      populate: ['categories', 'mainCategory'],
    });

    console.log(`Found ${articles.length} published articles to inspect/update.`);

    let updatedCount = 0;
    for (const article of articles) {
      const slug = article.slug;
      const catSlugs = (article.categories || []).map((c) => c.slug);

      // Determine mainCategorySlug based on business rules
      let targetCatSlug = null;

      // Rule A: The 3 books
      if (
        [
          'cine-superheroico-adaptacion-de-comics-americanos',
          'buenos-aires-rojo-sangre-20-anos-de-cine-hemoglobina-y-autogestion',
          'crianza-consciente-guia-practica-era-digital',
        ].includes(slug) ||
        catSlugs.includes('libros')
      ) {
        targetCatSlug = 'libros';
      }
      // Rule B: The 2 films
      else if (
        ['rojo-sangre-10-anos-a-puro-genero', 'sangre-negra-aldo-knodell-debe-morir'].includes(slug)
      ) {
        targetCatSlug = 'cine';
      }
      // Rule C: Digital media posts
      else if (
        ['the-internet-s-own-boy', 'a-bug-is-becoming-a-meme-on-the-internet'].includes(slug)
      ) {
        targetCatSlug = 'medios-digitales';
      }
      // Rule D: Other articles with category cine
      else if (catSlugs.includes('cine')) {
        targetCatSlug = 'cine';
      }
      // Rule E: Other articles with medios-digitales
      else if (catSlugs.includes('medios-digitales')) {
        targetCatSlug = 'medios-digitales';
      }
      // Rule F: Fallback to first existing category
      else if (catSlugs.length > 0) {
        targetCatSlug = catSlugs[0];
      } else {
        targetCatSlug = 'cine';
      }

      const targetCategory = categoryMap[targetCatSlug];
      if (!targetCategory) {
        console.warn(`Category "${targetCatSlug}" not found in categoryMap!`);
        continue;
      }

      // Check if already correct
      if (article.mainCategory?.slug === targetCatSlug) {
        console.log(`[OK] "${article.title}" already has mainCategory: ${targetCatSlug}`);
        continue;
      }

      console.log(`Updating "${article.title}" (${article.slug}) -> mainCategory: ${targetCatSlug} (${targetCategory.name})`);

      const origPubDate = article.publishedAt ? new Date(article.publishedAt) : new Date();
      const origCreDate = article.createdAt ? new Date(article.createdAt) : origPubDate;

      const updated = await strapi.documents('api::article.article').update({
        documentId: article.documentId,
        data: {
          mainCategory: targetCategory.documentId,
        },
        status: 'published',
      });

      // Preserve publishedAt and createdAt in database
      await strapi.db.query('api::article.article').update({
        where: { id: updated.id },
        data: {
          publishedAt: origPubDate,
          createdAt: origCreDate,
        },
      });

      await strapi.db.query('api::article.article').updateMany({
        where: {
          documentId: updated.documentId,
          id: { $ne: updated.id },
        },
        data: {
          publishedAt: null,
          createdAt: origCreDate,
        },
      });

      updatedCount++;
    }

    console.log(`\n==========================================`);
    console.log(`Successfully populated mainCategory on ${updatedCount} articles!`);
    console.log(`==========================================\n`);

    // 4. Verify all articles have mainCategory
    console.log('=== VERIFICATION SUMMARY ===');
    const verifiedArticles = await strapi.documents('api::article.article').findMany({
      status: 'published',
      populate: ['categories', 'mainCategory'],
    });

    console.log(`Total verified published articles: ${verifiedArticles.length}`);
    verifiedArticles.forEach((a, idx) => {
      console.log(
        `[${idx + 1}] ${a.title} (${a.slug})\n    mainCategory: ${a.mainCategory?.name} [${a.mainCategory?.slug}] | allCategories: [${a.categories?.map((c) => c.slug).join(', ')}]`
      );
    });
  } catch (error) {
    console.error('Error populating main categories:', error);
    throw error;
  } finally {
    await strapi.destroy();
  }
}

populateMainCategories()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
