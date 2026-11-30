const fs = require('fs');
const path = require('path');
const https = require('https');

const postIds = [15465, 15463, 15461, 15458, 15456, 15452, 15427, 15409, 15366, 15352];
const uploadsDir = path.join(__dirname, '../data/uploads');
const outputFile = path.join(__dirname, '../data/wp-raw-10-articles.json');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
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
        fs.unlinkSync(dest);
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

async function main() {
  console.log('Fetching 10 articles from WordPress REST API...');
  let posts = [];
  try {
    const url = `https://elian.neftis.tv/wp-json/wp/v2/posts?include=${postIds.join(',')}&per_page=20`;
    posts = await fetchJson(url);
    console.log(`Fetched ${posts.length} posts via include parameter.`);
  } catch (err) {
    console.warn(`Include query failed (${err.message}). Trying individual fetches...`);
    for (const id of postIds) {
      try {
        const post = await fetchJson(`https://elian.neftis.tv/wp-json/wp/v2/posts/${id}`);
        posts.push(post);
        console.log(`Fetched post ${id}: ${post.slug}`);
      } catch (e) {
        console.error(`Failed to fetch post ${id}: ${e.message}`);
      }
    }
  }

  fs.writeFileSync(outputFile, JSON.stringify(posts, null, 2), 'utf8');
  console.log(`Saved raw WordPress posts to ${outputFile}`);

  // Scan for inline images and featured images
  console.log('\n--- Scanning and Downloading Images ---');
  const allImages = new Set();
  const articleImagesMap = {};

  for (const post of posts) {
    const slug = post.slug;
    articleImagesMap[slug] = [];
    const html = post.content?.rendered || '';

    // Regex to extract img src
    const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
    let match;
    while ((match = imgRegex.exec(html)) !== null) {
      const imgTag = match[0];
      const src = match[1];

      // Extract alt
      const altMatch = /alt=["']([^"']*)["']/i.exec(imgTag);
      const alt = altMatch ? altMatch[1] : '';

      articleImagesMap[slug].push({ src, alt, tag: imgTag });
      allImages.add(src);
    }
    console.log(`Post: "${post.title?.rendered}" (${slug}) -> ${articleImagesMap[slug].length} inline images found.`);
  }

  console.log(`\nTotal unique inline image URLs found: ${allImages.size}`);

  // Download all found images
  for (const src of allImages) {
    let cleanUrl = src.split('?')[0];
    const filename = path.basename(cleanUrl);
    const dest = path.join(uploadsDir, filename);

    if (fs.existsSync(dest)) {
      console.log(`File already exists locally: ${filename}`);
      continue;
    }

    console.log(`Downloading: ${cleanUrl} -> ${filename}`);
    try {
      await downloadFile(cleanUrl, dest);
      console.log(`Downloaded: ${filename} (${fs.statSync(dest).size} bytes)`);
    } catch (err) {
      console.error(`Failed to download ${cleanUrl}: ${err.message}`);
    }
  }

  console.log('\nScan and download complete.');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
