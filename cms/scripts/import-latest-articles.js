'use strict';

const fs = require('fs-extra');
const path = require('path');
const mime = require('mime-types');
const { createStrapi, compileStrapi } = require('@strapi/strapi');
const articlesData = require('../data/latest-10-articles.json');

async function setPublicPermissions(strapi, permissionsMap) {
  const publicRole = await strapi.query('plugin::users-permissions.role').findOne({
    where: { type: 'public' },
    populate: ['permissions'],
  });

  if (!publicRole) {
    console.warn('Public role not found, skipping permission assignment');
    return;
  }

  const existingActions = new Set((publicRole.permissions || []).map((p) => p.action));

  for (const controller of Object.keys(permissionsMap)) {
    for (const action of permissionsMap[controller]) {
      const fullAction = `api::${controller}.${controller}.${action}`;
      if (!existingActions.has(fullAction)) {
        console.log(`Granting public permission: ${fullAction}`);
        await strapi.query('plugin::users-permissions.permission').create({
          data: {
            action: fullAction,
            role: publicRole.id,
          },
        });
      }
    }
  }
}

async function ensureFileUploaded(strapi, fileName, forceUpload = true) {
  if (!fileName) return null;

  const nameWithoutExt = fileName.replace(/\.[^/.]+$/, '');
  const existingFiles = await strapi.query('plugin::upload.file').findMany({
    where: { name: nameWithoutExt },
  });

  if (forceUpload && existingFiles.length > 0) {
    for (const f of existingFiles) {
      console.log(`Replacing media file: ${f.name} (id: ${f.id}). Removing previous file...`);
      try {
        await strapi.plugin('upload').service('upload').remove(f);
      } catch (err) {
        console.warn(`Could not remove old file via service: ${err.message}. Deleting record...`);
        await strapi.query('plugin::upload.file').delete({ where: { id: f.id } });
      }
    }
  } else if (!forceUpload && existingFiles.length > 0) {
    console.log(`Media file already exists in library: ${fileName} (id: ${existingFiles[0].id})`);
    return existingFiles[0];
  }

  const filePath = path.join(__dirname, '..', 'data', 'uploads', fileName);
  if (!fs.existsSync(filePath)) {
    console.warn(`File does not exist on disk: ${filePath}`);
    return null;
  }

  const stats = fs.statSync(filePath);
  const ext = fileName.split('.').pop();
  const mimeType = mime.lookup(ext || '') || 'image/jpeg';

  const fileData = {
    filepath: filePath,
    originalFileName: fileName,
    size: stats.size,
    mimetype: mimeType,
  };

  const [uploaded] = await strapi
    .plugin('upload')
    .service('upload')
    .upload({
      files: fileData,
      data: {
        fileInfo: {
          alternativeText: nameWithoutExt,
          caption: nameWithoutExt,
          name: nameWithoutExt,
        },
      },
    });

  console.log(`Uploaded media file: ${fileName} -> id: ${uploaded.id} (${uploaded.size} KB, url: ${uploaded.url})`);
  return uploaded;
}

async function ensureAuthor(strapi, authorData) {
  let author = await strapi.documents('api::author.author').findFirst({
    filters: { name: authorData.name },
  });

  if (!author) {
    console.log(`Author "${authorData.name}" not found. Creating...`);
    author = await strapi.documents('api::author.author').create({
      data: {
        name: authorData.name,
        email: authorData.email,
        synopsis:
          'Escritor, cineasta, fanático de los comics, las peliculas y las series. Geek desde temprana edad.',
      },
    });
    console.log(`Created author "${authorData.name}" (documentId: ${author.documentId})`);
  } else {
    console.log(`Found existing author "${author.name}" (documentId: ${author.documentId})`);
  }

  return author;
}

async function ensureCategories(strapi, categoriesList) {
  const categoryDocs = [];

  for (const cat of categoriesList) {
    let category = await strapi.documents('api::category.category').findFirst({
      filters: { slug: cat.slug },
    });

    if (!category) {
      console.log(`Category "${cat.name}" (${cat.slug}) not found. Creating...`);
      category = await strapi.documents('api::category.category').create({
        data: {
          name: cat.name,
          slug: cat.slug,
          description: `Artículos y reseñas de ${cat.name}`,
        },
      });
      console.log(`Created category "${category.name}" (documentId: ${category.documentId})`);
    } else {
      console.log(`Found existing category "${category.name}" (documentId: ${category.documentId})`);
    }

    categoryDocs.push(category);
  }

  return categoryDocs;
}

async function importLatestArticles() {
  console.log('--- Initializing Strapi instance ---');
  const appContext = await compileStrapi();
  const strapi = await createStrapi(appContext).load();
  strapi.log.level = 'error';

  try {
    console.log('\n--- Ensuring Public Permissions ---');
    await setPublicPermissions(strapi, {
      article: ['find', 'findOne'],
      category: ['find', 'findOne'],
      author: ['find', 'findOne'],
    });

    console.log('\n--- Ensuring Categories ("Cine", "Reseñas", "Medios Digitales") ---');
    const requiredCategories = [
      { name: 'Cine', slug: 'cine' },
      { name: 'Reseñas', slug: 'resenas' },
      {
        name: 'Medios Digitales',
        slug: 'medios-digitales',
        description:
          'Artículos, crónicas de periodismo digital, análisis de medios online, podcasts y producciones para plataformas de streaming.',
      },
    ];
    await ensureCategories(strapi, requiredCategories);

    console.log('\n--- Ensuring Author ("Elian Aguilar") ---');
    const defaultAuthor = await ensureAuthor(strapi, {
      name: 'Elian Aguilar',
      email: 'elian_aguilar@yahoo.com',
    });

    console.log(`\n--- Ingesting ${articlesData.length} Articles ---`);
    let importedCount = 0;

    for (const article of articlesData) {
      console.log(`\nProcessing article: "${article.title}" (${article.slug})`);

      // 1. Cover Image
      let coverFile = null;
      if (article.cover && article.cover.filename) {
        coverFile = await ensureFileUploaded(strapi, article.cover.filename);
      }

      // 2. Author
      let authorDoc = defaultAuthor;
      if (article.author && article.author.name && article.author.name !== defaultAuthor.name) {
        authorDoc = await ensureAuthor(strapi, article.author);
      }

      // 3. Categories
      const catList = article.categories || requiredCategories;
      const categoryDocs = await ensureCategories(strapi, catList);
      const categoryDocIds = categoryDocs.map((c) => c.documentId);

      // 4. Remove any existing article with this slug
      const existingDocs = await strapi.documents('api::article.article').findMany({
        filters: { slug: article.slug },
      });

      for (const doc of existingDocs) {
        console.log(`Article "${article.slug}" already exists (documentId: ${doc.documentId}). Removing...`);
        try {
          await strapi.documents('api::article.article').delete({
            documentId: doc.documentId,
          });
        } catch (delErr) {
          // Ignore if already deleted
        }
      }

      // Ensure any orphaned rows in db table for this slug are cleaned up
      await strapi.db.query('api::article.article').deleteMany({
        where: { slug: article.slug },
      });

      // 5. Create published article
      const mainCat = categoryDocs.find((c) => c.slug === 'cine') || categoryDocs[0];

      const created = await strapi.documents('api::article.article').create({
        data: {
          title: article.title,
          slug: article.slug,
          description: article.description,
          cover: coverFile ? coverFile.id : null,
          author: authorDoc.documentId,
          categories: categoryDocIds,
          mainCategory: mainCat ? mainCat.documentId : null,
          blocks: article.blocks || [],
        },
        status: 'published',
      });

      // 6. Update exact dates in database table
      const pubDate = new Date(article.publishedAt || Date.now());
      const creDate = new Date(article.createdAt || article.publishedAt || Date.now());
      
      // Update the published row
      await strapi.db.query('api::article.article').update({
        where: { id: created.id },
        data: {
          publishedAt: pubDate,
          createdAt: creDate,
        },
      });

      // Ensure the draft row has publishedAt: null and matching createdAt
      await strapi.db.query('api::article.article').updateMany({
        where: {
          documentId: created.documentId,
          id: { $ne: created.id },
        },
        data: {
          publishedAt: null,
          createdAt: creDate,
        },
      });

      console.log(`-> Successfully ingested & published: "${created.title}" [id: ${created.id}, docId: ${created.documentId}]`);
      importedCount++;
    }

    console.log(`\n==========================================`);
    console.log(`Finished! Successfully ingested & published ${importedCount} articles.`);
    console.log(`==========================================\n`);
  } catch (error) {
    console.error('Error during article migration:', error);
    throw error;
  } finally {
    await strapi.destroy();
  }
}

importLatestArticles()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
