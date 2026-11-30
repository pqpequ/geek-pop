'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');

const STRAPI_URL = 'https://geek-pop-cms-jnhshd7swa-uc.a.run.app';
const articlesPath = path.join(__dirname, '../data/latest-10-articles.json');
const articles = JSON.parse(fs.readFileSync(articlesPath, 'utf8'));

// Read API token from terraform state if present
let apiToken = process.env.STRAPI_API_TOKEN;
if (!apiToken) {
  try {
    const tfstate = JSON.parse(fs.readFileSync(path.join(__dirname, '../../infra/terraform.tfstate'), 'utf8'));
    const tokenRes = tfstate.resources.find(r => r.name === 'strapi_api_token' && r.type === 'random_password');
    if (tokenRes && tokenRes.instances && tokenRes.instances[0]) {
      apiToken = tokenRes.instances[0].attributes.result;
    }
  } catch (e) {
    // Ignore
  }
}

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, STRAPI_URL);
    const headers = {
      'Content-Type': 'application/json',
      'User-Agent': 'MigrationScript/1.0',
    };
    if (apiToken) {
      headers['Authorization'] = `Bearer ${apiToken}`;
    }

    const req = https.request(url, { method, headers }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function updateAll() {
  console.log(`Connecting to Strapi production API at ${STRAPI_URL}...`);
  
  // 1. Fetch current articles from Strapi
  const listRes = await request('GET', '/api/articles?pagination[pageSize]=50');
  if (listRes.status !== 200 || !listRes.data || !listRes.data.data) {
    console.error('Failed to list articles from Strapi API:', listRes.status, listRes.data || listRes.raw);
    process.exit(1);
  }

  const existingDocs = listRes.data.data;
  console.log(`Found ${existingDocs.length} articles in production Strapi.`);

  for (const article of articles) {
    const doc = existingDocs.find(d => d.slug === article.slug);
    if (!doc) {
      console.warn(`Article not found in production: ${article.slug}`);
      continue;
    }

    console.log(`Updating article: "${article.title}" (${article.slug}) [docId: ${doc.documentId}]`);
    const updateRes = await request('PUT', `/api/articles/${doc.documentId}`, {
      data: {
        blocks: article.blocks
      }
    });

    if (updateRes.status >= 200 && updateRes.status < 300) {
      console.log(`  -> Successfully updated "${article.slug}"`);
    } else {
      console.error(`  -> Failed to update "${article.slug}": HTTP ${updateRes.status}`, updateRes.data);
    }
  }

  console.log('Production update finished.');
}

if (require.main === module) {
  updateAll().catch(err => {
    console.error('Error updating production Strapi:', err);
    process.exit(1);
  });
}

module.exports = { updateAll };
