'use strict';

const { createStrapi, compileStrapi } = require('@strapi/strapi');

async function main() {
  console.log('--- Connecting to Strapi ---');
  const appContext = await compileStrapi();
  const strapi = await createStrapi(appContext).load();
  strapi.log.level = 'error';

  try {
    // 1. Ensure category 'medios-digitales' exists
    let category = await strapi.documents('api::category.category').findFirst({
      filters: { slug: 'medios-digitales' },
    });

    const categoryData = {
      name: 'Medios Digitales',
      slug: 'medios-digitales',
      description:
        'Artículos, crónicas de periodismo digital, análisis de medios online, podcasts y producciones para plataformas de streaming.',
    };

    if (!category) {
      console.log('Creating category "Medios Digitales"...');
      category = await strapi.documents('api::category.category').create({
        data: categoryData,
      });
      console.log(`Created category: ${category.name} (${category.slug}) [docId: ${category.documentId}]`);
    } else {
      console.log(`Found existing category: ${category.name} (${category.slug}) [docId: ${category.documentId}]`);
      // Update description if needed
      await strapi.documents('api::category.category').update({
        documentId: category.documentId,
        data: categoryData,
      });
    }

    // Target articles to associate with 'medios-digitales'
    const targetArticles = [
      {
        slug: 'coyote-vs-acme-animacion-dave-green',
        reason: 'Shelving by Warner Bros for streaming tax write-off and digital release controversy',
      },
      {
        slug: 'a-bug-is-becoming-a-meme-on-the-internet',
        reason: 'Viral internet culture, social media memes, and online developer discourse',
      },
      {
        slug: 'relajadas-y-muy-peligrosas-fisher-faris-mann',
        reason: 'Comedy feature produced for digital and streaming platforms',
      },
      {
        slug: 'the-internet-s-own-boy',
        reason: 'Documentary analysis on internet freedom, open access, and digital activism (Aaron Swartz)',
        publishIfDraft: true,
      },
    ];

    console.log('\n--- Associating articles with "Medios Digitales" ---');

    for (const target of targetArticles) {
      // Find article (published or draft)
      let article = await strapi.documents('api::article.article').findFirst({
        filters: { slug: target.slug },
        status: 'published',
        populate: ['categories'],
      });

      let wasDraft = false;
      if (!article) {
        article = await strapi.documents('api::article.article').findFirst({
          filters: { slug: target.slug },
          status: 'draft',
          populate: ['categories'],
        });
        wasDraft = true;
      }

      if (!article) {
        console.warn(`Article with slug "${target.slug}" not found.`);
        continue;
      }

      const originalPublishedAt = article.publishedAt || new Date('2026-04-01T12:00:00.000Z');
      const originalCreatedAt = article.createdAt || originalPublishedAt;

      // Extract existing categories
      const categoryDocIds = (article.categories || []).map((c) => c.documentId);
      if (!categoryDocIds.includes(category.documentId)) {
        categoryDocIds.push(category.documentId);
      }

      console.log(`Updating "${article.title}" (${article.slug})...`);
      console.log(`  Reason: ${target.reason}`);

      const updated = await strapi.documents('api::article.article').update({
        documentId: article.documentId,
        data: {
          categories: categoryDocIds,
        },
        status: 'published',
      });

      // Preserve original dates in DB
      await strapi.db.query('api::article.article').update({
        where: { id: updated.id },
        data: {
          publishedAt: new Date(originalPublishedAt),
          createdAt: new Date(originalCreatedAt),
        },
      });

      // Keep draft row publishedAt as null
      await strapi.db.query('api::article.article').updateMany({
        where: {
          documentId: updated.documentId,
          id: { $ne: updated.id },
        },
        data: {
          publishedAt: null,
          createdAt: new Date(originalCreatedAt),
        },
      });

      console.log(`  -> Successfully updated categories: [${categoryDocIds.length} categories attached]`);
    }

    // Verification
    console.log('\n=== VERIFYING "Medios Digitales" ARTICLES ===');
    const articlesInCat = await strapi.documents('api::article.article').findMany({
      filters: {
        categories: {
          slug: { $eq: 'medios-digitales' },
        },
      },
      status: 'published',
      populate: ['categories', 'cover', 'author'],
    });

    console.log(`Found ${articlesInCat.length} published articles associated with "Medios Digitales":`);
    articlesInCat.forEach((art, i) => {
      console.log(`\n[${i + 1}] Title: ${art.title}`);
      console.log(`    Slug: ${art.slug}`);
      console.log(`    PublishedAt: ${art.publishedAt}`);
      console.log(`    Cover: ${art.cover?.url || 'none'}`);
      console.log(`    Categories: ${art.categories?.map((c) => c.name).join(', ')}`);
    });

    console.log('\nCategory "medios-digitales" setup completed successfully!');
  } catch (error) {
    console.error('Error assigning category:', error);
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
