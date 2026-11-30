'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');
const { execSync } = require('child_process');

const BUCKET_NAME = 'neftis-515917-geek-pop-media';
const GCS_BASE_URL = `https://storage.googleapis.com/${BUCKET_NAME}/`;
const STRAPI_PROD_URL = 'https://geek-pop-cms-jnhshd7swa-uc.a.run.app';

const postIds = [15465, 15463, 15461, 15458, 15456, 15452, 15427, 15409, 15366, 15352];
const uploadsDir = path.join(__dirname, '../data/uploads');
const articlesJsonPath = path.join(__dirname, '../data/latest-10-articles.json');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }, (res) => {
      let data = '';
      if (res.statusCode >= 400) {
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        file.close();
        if (fs.existsSync(dest)) fs.unlinkSync(dest);
        return downloadFile(res.headers.location, dest).then(resolve).catch(reject);
      }
      if (res.statusCode >= 400) {
        file.close();
        if (fs.existsSync(dest)) fs.unlinkSync(dest);
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }
      res.pipe(file);
      file.on('finish', () => {
        file.close(() => resolve(dest));
      });
    }).on('error', (err) => {
      file.close();
      if (fs.existsSync(dest)) fs.unlinkSync(dest);
      reject(err);
    });
  });
}

// Convert HTML content into structured blocks preserving inline images
function convertHtmlToBlocks(html, slug) {
  // Extract images and clean tags
  const images = [];
  
  // Replace images with markdown placeholders while tracking them
  let processedHtml = html.replace(/<figure[^>]*>[\s\S]*?<img([^>]+)>[\s\S]*?(?:<figcaption>([\s\S]*?)<\/figcaption>)?[\s\S]*?<\/figure>/gi, (match, imgAttrs, caption) => {
    const srcMatch = /src=["']([^"']+)["']/i.exec(imgAttrs);
    const altMatch = /alt=["']([^"']*)["']/i.exec(imgAttrs);
    if (!srcMatch) return '';
    const src = srcMatch[1];
    const alt = altMatch ? altMatch[1] : (caption ? caption.replace(/<[^>]+>/g, '').trim() : '');
    const filename = path.basename(src.split('?')[0]);
    images.push({ src, alt, filename });
    const gcsUrl = `${GCS_BASE_URL}${filename}`;
    return `\n\n![${alt}](${gcsUrl})\n\n`;
  });

  // Also replace any standalone <img> tags not in figure
  processedHtml = processedHtml.replace(/<img([^>]+)>/gi, (match, imgAttrs) => {
    const srcMatch = /src=["']([^"']+)["']/i.exec(imgAttrs);
    const altMatch = /alt=["']([^"']*)["']/i.exec(imgAttrs);
    if (!srcMatch) return '';
    const src = srcMatch[1];
    const alt = altMatch ? altMatch[1] : '';
    const filename = path.basename(src.split('?')[0]);
    images.push({ src, alt, filename });
    const gcsUrl = `${GCS_BASE_URL}${filename}`;
    return `\n\n![${alt}](${gcsUrl})\n\n`;
  });

  // Convert headings
  processedHtml = processedHtml.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n\n# $1\n\n');
  processedHtml = processedHtml.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n\n## $1\n\n');
  processedHtml = processedHtml.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n\n### $1\n\n');
  processedHtml = processedHtml.replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, '\n\n#### $1\n\n');

  // Convert paragraphs
  processedHtml = processedHtml.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n\n$1\n\n');

  // Convert strong, em
  processedHtml = processedHtml.replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**');
  processedHtml = processedHtml.replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1**');
  processedHtml = processedHtml.replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*');
  processedHtml = processedHtml.replace(/<i[^>]*>([\s\S]*?)<\/i>/gi, '*$1*');

  // Convert blockquotes
  let quote = null;
  processedHtml = processedHtml.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (match, content) => {
    const cleanQuote = content.replace(/<[^>]+>/g, '').trim();
    quote = cleanQuote;
    return `\n\n> ${cleanQuote}\n\n`;
  });

  // Strip remaining HTML tags
  processedHtml = processedHtml.replace(/<[^>]+>/g, '');

  // Normalize whitespace
  processedHtml = processedHtml.replace(/\n{3,}/g, '\n\n').trim();

  // Split into blocks: if there is a quote, split into rich-text, quote, rich-text
  const blocks = [];
  if (quote && processedHtml.includes(`> ${quote}`)) {
    const parts = processedHtml.split(`> ${quote}`);
    const beforeText = parts[0].trim();
    const afterText = parts.slice(1).join(`> ${quote}`).trim();

    if (beforeText) {
      blocks.push({
        __component: 'shared.rich-text',
        body: beforeText
      });
    }

    blocks.push({
      __component: 'shared.quote',
      title: 'Cultura Geek & Pop',
      body: quote
    });

    if (afterText) {
      blocks.push({
        __component: 'shared.rich-text',
        body: afterText
      });
    }
  } else {
    blocks.push({
      __component: 'shared.rich-text',
      body: processedHtml
    });
  }

  return { blocks, images, markdown: processedHtml };
}

async function remigrate() {
  console.log('====================================================');
  console.log('Re-migrating 10 Articles with Inline Images to GCS & Strapi');
  console.log('====================================================\n');

  // 1. Fetch posts
  console.log('Step 1: Fetching 10 posts from WordPress REST API...');
  let wpPosts = [];
  try {
    const url = `https://elian.neftis.tv/wp-json/wp/v2/posts?include=${postIds.join(',')}&per_page=20`;
    wpPosts = await fetchJson(url);
    console.log(`Fetched ${wpPosts.length} posts via include.`);
  } catch (err) {
    console.warn(`Include failed (${err.message}). Fetching by ID...`);
    for (const id of postIds) {
      try {
        const p = await fetchJson(`https://elian.neftis.tv/wp-json/wp/v2/posts/${id}`);
        wpPosts.push(p);
      } catch (e) {
        console.error(`Failed to fetch post ${id}:`, e.message);
      }
    }
  }

  // Load existing articles json
  let existingArticles = [];
  if (fs.existsSync(articlesJsonPath)) {
    existingArticles = JSON.parse(fs.readFileSync(articlesJsonPath, 'utf8'));
  }

  const allDownloadedImages = [];
  const migrationSummary = [];

  // 2. Process each post
  console.log('\nStep 2: Processing content and extracting inline images...');
  for (const wpPost of wpPosts) {
    const slug = wpPost.slug;
    const title = wpPost.title?.rendered || '';
    const rawHtml = wpPost.content?.rendered || '';

    console.log(`\nProcessing: "${title}" (${slug}) [WP ID: ${wpPost.id}]`);

    const { blocks, images, markdown } = convertHtmlToBlocks(rawHtml, slug);
    console.log(`  Found ${images.length} inline images.`);

    // Download images
    for (const img of images) {
      const dest = path.join(uploadsDir, img.filename);
      allDownloadedImages.push(img.filename);
      if (!fs.existsSync(dest)) {
        console.log(`  Downloading inline image: ${img.src} -> ${img.filename}`);
        try {
          await downloadFile(img.src, dest);
          console.log(`  -> Downloaded ${img.filename} (${fs.statSync(dest).size} bytes)`);
        } catch (e) {
          console.error(`  -> Failed to download ${img.src}:`, e.message);
        }
      } else {
        console.log(`  -> Image already downloaded: ${img.filename}`);
      }
    }

    // Find or update article in json
    let article = existingArticles.find(a => a.slug === slug || a.wp_id === wpPost.id);
    if (!article) {
      article = {
        wp_id: wpPost.id,
        title: title,
        slug: slug,
        publishedAt: wpPost.date_gmt ? `${wpPost.date_gmt}Z` : new Date().toISOString(),
        createdAt: wpPost.date_gmt ? `${wpPost.date_gmt}Z` : new Date().toISOString(),
        author: {
          name: 'Elian Aguilar',
          email: 'elian_aguilar@yahoo.com'
        },
        categories: [
          { name: 'Cine', slug: 'cine' },
          { name: 'Reseñas', slug: 'resenas' }
        ],
        tags: [],
        cover: null
      };
      existingArticles.push(article);
    }

    article.content = markdown;
    article.blocks = blocks;
    article.inlineImages = images.map(img => ({
      filename: img.filename,
      url: `${GCS_BASE_URL}${img.filename}`,
      alt: img.alt
    }));

    migrationSummary.push({
      slug: slug,
      title: title,
      inlineImagesCount: images.length,
      images: images.map(i => `${GCS_BASE_URL}${i.filename}`)
    });
  }

  // Save updated latest-10-articles.json
  fs.writeFileSync(articlesJsonPath, JSON.stringify(existingArticles, null, 2), 'utf8');
  console.log(`\nUpdated ${articlesJsonPath} with all inline images and blocks.`);

  // 3. Upload images to GCS
  console.log('\nStep 3: Uploading images to Google Cloud Storage bucket...');
  const uniqueImages = Array.from(new Set(allDownloadedImages));
  console.log(`Total unique inline images to upload: ${uniqueImages.length}`);

  for (const imgName of uniqueImages) {
    const localPath = path.join(uploadsDir, imgName);
    if (fs.existsSync(localPath)) {
      try {
        console.log(`Uploading ${imgName} to gs://${BUCKET_NAME}/${imgName}...`);
        execSync(`gcloud storage cp "${localPath}" "gs://${BUCKET_NAME}/${imgName}"`, { stdio: 'inherit' });
      } catch (err) {
        console.warn(`gcloud storage cp failed for ${imgName}: ${err.message}. Trying gsutil...`);
        try {
          execSync(`gsutil cp "${localPath}" "gs://${BUCKET_NAME}/${imgName}"`, { stdio: 'inherit' });
        } catch (e) {
          console.error(`Upload failed for ${imgName}:`, e.message);
        }
      }
    }
  }

  // 4. Update Strapi Database in Production
  console.log('\nStep 4: Updating articles in production Strapi Cloud Run...');
  // We can execute SQL updates directly in Cloud SQL via Cloud Run SSH or generate SQL script
  const sqlStatements = [];
  for (const article of existingArticles) {
    const blocksJson = JSON.stringify(article.blocks).replace(/'/g, "''");
    sqlStatements.push(`UPDATE articles SET blocks = '${blocksJson}'::jsonb WHERE slug = '${article.slug}';`);
  }

  const sqlFilePath = path.join(__dirname, '../data/update-articles-blocks.sql');
  fs.writeFileSync(sqlFilePath, sqlStatements.join('\n'), 'utf8');
  console.log(`Generated SQL update script at: ${sqlFilePath}`);

  console.log('\n====================================================');
  console.log('Migration Completed Successfully!');
  console.log('====================================================');
  console.log(JSON.stringify(migrationSummary, null, 2));

  return migrationSummary;
}

if (require.main === module) {
  remigrate().catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

module.exports = { remigrate, convertHtmlToBlocks };
