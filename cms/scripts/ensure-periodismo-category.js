'use strict';

const { createStrapi, compileStrapi } = require('@strapi/strapi');

async function main() {
  console.log('--- Connecting to Strapi ---');
  const appContext = await compileStrapi();
  const strapi = await createStrapi(appContext).load();
  strapi.log.level = 'error';

  try {
    const categoryData = {
      name: 'Periodismo',
      slug: 'periodismo',
      description: 'Artículos, coberturas, columnas y participaciones en medios gráficos, radiales y digitales.',
    };

    let category = await strapi.documents('api::category.category').findFirst({
      filters: { slug: categoryData.slug },
    });

    if (!category) {
      console.log('Creating category "Periodismo"...');
      category = await strapi.documents('api::category.category').create({
        data: categoryData,
      });
      console.log(`Created category: ${category.name} (${category.slug}) [docId: ${category.documentId}]`);
    } else {
      console.log(`Found existing category: ${category.name} (${category.slug}) [docId: ${category.documentId}]`);
      await strapi.documents('api::category.category').update({
        documentId: category.documentId,
        data: categoryData,
      });
    }

    // Associate relevant journalistic articles with 'periodismo'
    const journalisticSlugs = ['the-internet-s-own-boy'];
    for (const slug of journalisticSlugs) {
      const article = await strapi.documents('api::article.article').findFirst({
        filters: { slug },
        status: 'published',
        populate: ['categories'],
      });

      if (article) {
        const catDocIds = (article.categories || []).map((c) => c.documentId);
        if (!catDocIds.includes(category.documentId)) {
          catDocIds.push(category.documentId);
          console.log(`Associating "Periodismo" with article: "${article.title}" (${article.slug})...`);

          const origPubDate = article.publishedAt ? new Date(article.publishedAt) : new Date();
          const origCreDate = article.createdAt ? new Date(article.createdAt) : origPubDate;

          const updated = await strapi.documents('api::article.article').update({
            documentId: article.documentId,
            data: {
              categories: catDocIds,
            },
            status: 'published',
          });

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
        }
      }
    }

    console.log('\n=== VERIFYING "Periodismo" CATEGORY ===');
    const verifiedCat = await strapi.documents('api::category.category').findFirst({
      filters: { slug: 'periodismo' },
    });
    console.log('Category:', {
      name: verifiedCat.name,
      slug: verifiedCat.slug,
      description: verifiedCat.description,
      docId: verifiedCat.documentId,
    });
  } catch (error) {
    console.error('Error ensuring periodismo category:', error);
    throw error;
  } finally {
    await strapi.destroy();
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
