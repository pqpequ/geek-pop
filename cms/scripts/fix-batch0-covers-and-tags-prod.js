#!/usr/bin/env node
'use strict';

/**
 * Production Strapi v5 REST API Repair Script for Batch 0 Articles.
 *
 * Fixes the 10 Batch 0 ("Batch 0 (Already Migrated)") articles in PRODUCTION Strapi:
 * 1. Uploads each authentic cover image from local disk (`cms/data/uploads/` with
 *    fallback to full-size files in `cms/public/uploads/`) via `POST /api/upload`
 *    so Strapi's GCS provider stores the original + all responsive formats with
 *    real `https://storage.googleapis.com/...` URLs.
 * 2. Backfills all original WordPress `categories` + `tags` (Option B, deduplicated
 *    by `slug`, preserving any manually curated categories like `medios-digitales`,
 *    always ensuring `cine` is included and `mainCategory` is `cine`).
 * 3. Preserves exact `date` (WordPress historical `publishedAt`) and uses a strict
 *    draft-vs-published snapshot guard before `PUT /api/articles/:documentId?status=published`
 *    so ZERO `blocks`, inline images, titles, descriptions, or authors can be lost.
 * 4. Verifies all 10 Batch 0 articles live (GCS cover + all cover formats HTTP 200,
 *    blocks & inline image URLs intact + HTTP 200, all WP categories+tags attached,
 *    `mainCategory.slug === 'cine'`, exact `date`).
 * 5. ONLY IF 10/10 pass verification: deletes the 10 orphaned broken local-path
 *    media records (`url` starting with `/uploads/`, verified unreferenced across
 *    articles/authors/global/about, confirming IDs 23–32) via `DELETE /api/upload/files/:id`.
 * 6. Runs a final audit over the entire production Media Library (`GET /api/upload/files`)
 *    confirming 0 relative `/uploads/...` URLs and 0 HTTP 404s.
 *
 * CRITICAL SAFETY GUARANTEES:
 * - Strictly targets PRODUCTION Strapi REST API only (hard-blocks localhost/loopback/non-HTTPS).
 * - Never touches local SQLite or local Strapi.
 * - Never logs or exposes the Strapi API token.
 *
 * Usage:
 *   node cms/scripts/fix-batch0-covers-and-tags-prod.js --dry-run
 *   node cms/scripts/fix-batch0-covers-and-tags-prod.js
 *   node cms/scripts/fix-batch0-covers-and-tags-prod.js --verify-only
 */

const fs = require('fs');
const path = require('path');

let mimeLookup = null;
try {
  const mime = require('mime-types');
  mimeLookup = (filename) => mime.lookup(filename);
} catch {
  mimeLookup = null;
}

const REPO_ROOT = path.resolve(__dirname, '../..');
const CMS_DIR = path.resolve(__dirname, '..');
const ROOT_ENV_PROD_PATH = path.join(REPO_ROOT, '.env.prod');
const ENV_PROD_LOCAL_PATH = path.join(CMS_DIR, '.env.production.local');
const INVENTORY_PATH = path.join(CMS_DIR, 'data', 'cine-inventory.json');
const LATEST_10_PATH = path.join(CMS_DIR, 'data', 'latest-10-articles.json');
const DATA_UPLOADS_DIR = path.join(CMS_DIR, 'data', 'uploads');
const PUBLIC_UPLOADS_DIR = path.join(CMS_DIR, 'public', 'uploads');

const DEFAULT_PROD_URL = 'https://geek-pop-cms-jnhshd7swa-uc.a.run.app';
const GCS_URL_PREFIX = 'https://storage.googleapis.com/';
const BATCH_0_LABEL = 'Batch 0 (Already Migrated)';

const FALLBACK_MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
};

const MARKDOWN_IMAGE_URL_RE = /!\[(?:\\.|[^\]\\])*\]\(([^)\s]+)\)/g;
const STRAPI_UID_RE = /^[A-Za-z0-9\-_.~]+$/;

// ---------- Environment & Security Guards ----------

function stripWrappingQuotes(raw) {
  let val = String(raw || '').trim();
  if (
    (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
    (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

function sanitizeParsedToken(raw, sourceLabel) {
  let token = stripWrappingQuotes(raw);
  if (/^Bearer\s+/i.test(token)) {
    token = token.replace(/^Bearer\s+/i, '').trim();
    token = stripWrappingQuotes(token);
  }
  if (!token) return '';
  if (/\s/.test(token)) {
    throw new Error(
      `Invalid Strapi API token loaded from ${sourceLabel}: token contains unexpected whitespace. ` +
        `Check the formatting of ${sourceLabel}.`
    );
  }
  return token;
}

function parseEnvOrTokenFile(filePath) {
  const vars = {};
  const rawLines = [];
  if (!fs.existsSync(filePath)) return { vars, rawToken: '' };

  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const kvMatch = line.match(
      /^(?:export\s+)?(STRAPI_PROD_API_TOKEN|STRAPI_API_TOKEN|STRAPI_TOKEN|STRAPI_PROD_URL)\s*[:=]\s*(.+)$/
    );
    if (kvMatch) {
      const key = kvMatch[1];
      let val = kvMatch[2].trim();
      if (
        (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
        (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
      ) {
        val = val.slice(1, -1);
      } else {
        const commentIdx = val.indexOf(' #');
        if (commentIdx !== -1) val = val.slice(0, commentIdx).trim();
      }
      vars[key] = val.trim();
      continue;
    }

    const genericEqMatch = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (genericEqMatch) {
      const key = genericEqMatch[1];
      let val = genericEqMatch[2].trim();
      if (
        (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
        (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
      ) {
        val = val.slice(1, -1);
      } else {
        const commentIdx = val.indexOf(' #');
        if (commentIdx !== -1) val = val.slice(0, commentIdx).trim();
      }
      vars[key] = val.trim();
    } else if (!line.includes('=') && !line.includes(':')) {
      const stripped = stripWrappingQuotes(line);
      if (stripped) rawLines.push(stripped);
    }
  }

  const rawToken = rawLines.length === 1 ? rawLines[0] : '';
  return { vars, rawToken };
}

function extractTokenFromParsedFile(parsed, sourceLabel) {
  const fromVars =
    parsed.vars.STRAPI_PROD_API_TOKEN ||
    parsed.vars.STRAPI_API_TOKEN ||
    parsed.vars.STRAPI_TOKEN ||
    '';
  const raw = (fromVars || parsed.rawToken || '').trim();
  return raw ? sanitizeParsedToken(raw, sourceLabel) : '';
}

function loadApiToken(rootEnv, localEnv) {
  const envProdToken = (process.env.STRAPI_PROD_API_TOKEN || '').trim();
  if (envProdToken) {
    return {
      apiToken: sanitizeParsedToken(envProdToken, 'env (STRAPI_PROD_API_TOKEN)'),
      tokenSource: 'env (STRAPI_PROD_API_TOKEN)',
    };
  }

  const envApiToken = (process.env.STRAPI_API_TOKEN || '').trim();
  if (envApiToken) {
    return {
      apiToken: sanitizeParsedToken(envApiToken, 'env (STRAPI_API_TOKEN)'),
      tokenSource: 'env (STRAPI_API_TOKEN)',
    };
  }

  const rootParsed = rootEnv || parseEnvOrTokenFile(ROOT_ENV_PROD_PATH);
  const rootToken = extractTokenFromParsedFile(rootParsed, '.env.prod');
  if (rootToken) {
    return { apiToken: rootToken, tokenSource: '.env.prod' };
  }

  const localParsed = localEnv || parseEnvOrTokenFile(ENV_PROD_LOCAL_PATH);
  const localToken = extractTokenFromParsedFile(localParsed, 'cms/.env.production.local');
  if (localToken) {
    return { apiToken: localToken, tokenSource: 'cms/.env.production.local' };
  }

  return { apiToken: '', tokenSource: 'none' };
}

function loadConfig(args) {
  const rootEnv = parseEnvOrTokenFile(ROOT_ENV_PROD_PATH);
  const localEnv = parseEnvOrTokenFile(ENV_PROD_LOCAL_PATH);

  const rawUrl = (
    process.env.STRAPI_PROD_URL ||
    rootEnv.vars.STRAPI_PROD_URL ||
    localEnv.vars.STRAPI_PROD_URL ||
    DEFAULT_PROD_URL
  )
    .trim()
    .replace(/\/+$/, '');

  const { apiToken, tokenSource } = loadApiToken(rootEnv, localEnv);

  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid STRAPI_PROD_URL: "${rawUrl}"`);
  }

  const host = parsedUrl.hostname.toLowerCase();
  const forbiddenHosts = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]']);
  if (forbiddenHosts.has(host) || host.endsWith('.local') || host.startsWith('127.')) {
    throw new Error(
      `SAFETY BLOCK: Refusing to connect to local/loopback host "${host}". ` +
        `This script must ONLY target the production Strapi REST API.`
    );
  }
  if (parsedUrl.protocol !== 'https:') {
    throw new Error(
      `SAFETY BLOCK: STRAPI_PROD_URL must use https:// (received "${parsedUrl.protocol}").`
    );
  }

  const tokenRequired = !args.dryRun;
  if (tokenRequired && !apiToken) {
    throw new Error(
      `Missing STRAPI_PROD_API_TOKEN.\n` +
        `Provide it via STRAPI_PROD_API_TOKEN / STRAPI_API_TOKEN env var, or in:\n` +
        `  - ${ROOT_ENV_PROD_PATH}\n` +
        `  - ${ENV_PROD_LOCAL_PATH}\n` +
        `To validate offline without a token, pass --dry-run.`
    );
  }

  return {
    strapiUrl: rawUrl,
    apiToken,
    tokenSource,
  };
}

// ---------- CLI Parsing ----------

function printUsage() {
  console.log(`Usage:
  node cms/scripts/fix-batch0-covers-and-tags-prod.js [options]

Options:
  --dry-run       Offline validation of all 10 Batch 0 records, cover files on disk,
                  WP categories+tags, dates, and payloads (no network calls, no writes)
  --verify-only   Run live verification of all 10 Batch 0 articles + full Media Library audit
  --help, -h      Show this help message
`);
}

function parseArgs(argv) {
  const args = {
    dryRun: false,
    verifyOnly: false,
    help: false,
  };
  for (const arg of argv.slice(2)) {
    if (arg === '--help' || arg === '-h') args.help = true;
    else if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--verify-only') args.verifyOnly = true;
    else throw new Error(`Unknown CLI argument: "${arg}". Run with --help for usage.`);
  }
  return args;
}

// ---------- Helpers ----------

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (mimeLookup) {
    const found = mimeLookup(filename);
    if (found) return found;
  }
  return FALLBACK_MIME_BY_EXT[ext] || 'application/octet-stream';
}

function normalizeIsoDate(raw) {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function datesMatch(a, b) {
  const isoA = normalizeIsoDate(a);
  const isoB = normalizeIsoDate(b);
  if (!isoA || !isoB) return false;
  return new Date(isoA).getTime() === new Date(isoB).getTime();
}

function normalizeStrapiUid(slug, fallbackName = '') {
  const candidate = String(slug || '').trim();
  if (candidate && STRAPI_UID_RE.test(candidate)) return candidate;
  const source = candidate || String(fallbackName || 'item');
  let decoded = source;
  try {
    decoded = decodeURIComponent(source);
  } catch {
    decoded = source;
  }
  return (
    decoded
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\-_.~]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'sin-slug'
  );
}

function buildExpectedWpCategories(invArticle) {
  const seen = new Map();
  const addItem = (item) => {
    if (!item) return;
    const slug = normalizeStrapiUid(item.slug, item.name);
    const key = slug.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, {
        name: String(item.name || slug).trim(),
        slug,
      });
    }
  };
  for (const c of invArticle.categories || []) addItem(c);
  for (const t of invArticle.tags || []) addItem(t);
  if (!seen.has('cine')) {
    seen.set('cine', { name: 'Cine', slug: 'cine' });
  }
  return [...seen.values()];
}

function extractMarkdownImageUrls(blocks) {
  const urls = [];
  for (const block of blocks || []) {
    if (typeof block?.body !== 'string') continue;
    const re = new RegExp(MARKDOWN_IMAGE_URL_RE.source, 'g');
    let m;
    while ((m = re.exec(block.body)) !== null) {
      urls.push(m[1]);
    }
  }
  return urls;
}

function locateCoverFileOnDisk(coverFilename) {
  if (!coverFilename) return null;

  // 1. Primary: cms/data/uploads/<cover.filename>
  const primaryPath = path.join(DATA_UPLOADS_DIR, coverFilename);
  if (fs.existsSync(primaryPath)) {
    const stat = fs.statSync(primaryPath);
    if (stat.size > 0) {
      return {
        absPath: primaryPath,
        relPath: path.relative(REPO_ROOT, primaryPath),
        filename: coverFilename,
        bytes: stat.size,
        source: 'cms/data/uploads',
      };
    }
  }

  // 2. Fallback: full-size (non-prefixed) matching file in cms/public/uploads/
  if (fs.existsSync(PUBLIC_UPLOADS_DIR)) {
    const stem = coverFilename
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .toLowerCase();
    const candidates = fs
      .readdirSync(PUBLIC_UPLOADS_DIR)
      .filter((f) => !/^(thumbnail|small|medium|large)_/i.test(f))
      .filter((f) => f.toLowerCase().replace(/[^a-z0-9]+/g, '_').includes(stem))
      .map((f) => {
        const abs = path.join(PUBLIC_UPLOADS_DIR, f);
        return { f, abs, size: fs.statSync(abs).size };
      })
      .filter((x) => x.size > 0)
      .sort((a, b) => b.size - a.size);

    if (candidates.length > 0) {
      const best = candidates[0];
      return {
        absPath: best.abs,
        relPath: path.relative(REPO_ROOT, best.abs),
        filename: coverFilename, // Upload using clean original cover filename
        bytes: best.size,
        source: 'cms/public/uploads',
      };
    }
  }

  return null;
}

function loadBatch0Plan() {
  if (!fs.existsSync(INVENTORY_PATH)) {
    throw new Error(`Missing inventory file: ${INVENTORY_PATH}`);
  }
  if (!fs.existsSync(LATEST_10_PATH)) {
    throw new Error(`Missing latest-10 file: ${LATEST_10_PATH}`);
  }

  const inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, 'utf8'));
  const latest10 = JSON.parse(fs.readFileSync(LATEST_10_PATH, 'utf8'));

  const batch0Inv = (inventory.articles || []).filter((a) => a.batch === BATCH_0_LABEL);
  if (batch0Inv.length !== 10) {
    throw new Error(
      `Expected exactly 10 "${BATCH_0_LABEL}" articles in cine-inventory.json, found ${batch0Inv.length}`
    );
  }

  const latestBySlug = new Map(
    (Array.isArray(latest10) ? latest10 : []).map((a) => [String(a.slug || '').toLowerCase(), a])
  );

  return batch0Inv.map((inv) => {
    const latest = latestBySlug.get(String(inv.slug || '').toLowerCase()) || null;
    const coverFilename = latest?.cover?.filename || null;
    const diskCover = locateCoverFileOnDisk(coverFilename);
    const expectedWpCategories = buildExpectedWpCategories(inv);
    const wpDate = normalizeIsoDate(inv.publishedAt || latest?.publishedAt);

    return {
      wp_id: inv.wp_id,
      slug: inv.slug,
      title: inv.title,
      wpDate,
      coverFilename,
      diskCover,
      expectedWpCategories,
      wpCategoriesCount: (inv.categories || []).length,
      wpTagsCount: (inv.tags || []).length,
    };
  });
}

// ---------- Snapshot & Safe Update Helpers ----------

function serializeBlocksForWrite(blocks) {
  return (blocks || []).map((block) => {
    const comp = block.__component;
    if (comp === 'shared.rich-text') {
      return { __component: comp, body: block.body ?? '' };
    }
    if (comp === 'shared.quote') {
      return { __component: comp, title: block.title ?? '', body: block.body ?? '' };
    }
    if (comp === 'shared.media') {
      return { __component: comp, file: block.file?.id ?? null };
    }
    if (comp === 'shared.slider') {
      return {
        __component: comp,
        files: Array.isArray(block.files) ? block.files.map((f) => f.id).filter(Boolean) : [],
      };
    }
    const { id, ...rest } = block;
    return rest;
  });
}

function takeArticleSnapshot(article) {
  const catSlugs = (article.categories || [])
    .map((c) => String(c.slug || '').toLowerCase())
    .sort();
  return {
    documentId: article.documentId,
    slug: article.slug,
    title: article.title,
    description: article.description || '',
    date: article.date || null,
    coverId: article.cover?.id ?? null,
    coverUrl: article.cover?.url ?? null,
    authorDocId: article.author?.documentId ?? null,
    mainCategoryDocId: article.mainCategory?.documentId ?? null,
    mainCategorySlug: article.mainCategory?.slug ?? null,
    categoryDocIds: (article.categories || []).map((c) => c.documentId).filter(Boolean),
    categorySlugs: catSlugs,
    blocksCount: Array.isArray(article.blocks) ? article.blocks.length : 0,
    inlineImageUrls: extractMarkdownImageUrls(article.blocks || []),
    serializedBlocksJson: JSON.stringify(serializeBlocksForWrite(article.blocks || [])),
  };
}

function draftMatchesPublished(draft, pub) {
  if (!draft) return false;
  const dSnap = takeArticleSnapshot(draft);
  const pSnap = takeArticleSnapshot(pub);
  return (
    dSnap.title === pSnap.title &&
    dSnap.slug === pSnap.slug &&
    dSnap.description === pSnap.description &&
    dSnap.coverId === pSnap.coverId &&
    dSnap.authorDocId === pSnap.authorDocId &&
    dSnap.mainCategoryDocId === pSnap.mainCategoryDocId &&
    JSON.stringify(dSnap.categorySlugs) === JSON.stringify(pSnap.categorySlugs) &&
    dSnap.serializedBlocksJson === pSnap.serializedBlocksJson
  );
}

// ---------- Strapi v5 REST API Client ----------

class StrapiProdClient {
  constructor(baseUrl, apiToken) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.apiToken = apiToken || '';
  }

  buildHeaders(extra = {}) {
    const headers = {
      'User-Agent': 'GeekPop-Prod-Batch0-Repair/1.0',
      Accept: 'application/json',
      ...extra,
    };
    if (this.apiToken) {
      headers.Authorization = `Bearer ${this.apiToken}`;
    }
    return headers;
  }

  async requestJson(method, endpoint, body = null, { retries = 3, timeoutMs = 30000 } = {}) {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const isRetryableStatus = (s) => s === 429 || s === 500 || s === 502 || s === 503 || s === 504;

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const init = {
          method,
          headers: this.buildHeaders(body !== null ? { 'Content-Type': 'application/json' } : {}),
          signal: AbortSignal.timeout(timeoutMs),
        };
        if (body !== null) {
          init.body = JSON.stringify(body);
        }

        const res = await fetch(url, init);
        const text = await res.text();
        let json = null;
        try {
          json = text ? JSON.parse(text) : null;
        } catch {
          json = null;
        }

        if (!res.ok) {
          if (isRetryableStatus(res.status) && attempt < retries) {
            await sleep(attempt * 1500);
            continue;
          }
          const detail = json?.error
            ? `${json.error.name || 'Error'}: ${json.error.message || JSON.stringify(json.error)}`
            : text.slice(0, 300);
          const err = new Error(`Strapi API ${method} ${endpoint} failed with HTTP ${res.status}: ${detail}`);
          err.status = res.status;
          err.payload = json;
          throw err;
        }

        return json;
      } catch (err) {
        if (err.status && !isRetryableStatus(err.status)) {
          throw err;
        }
        if (attempt === retries) throw err;
        await sleep(attempt * 1500);
      }
    }
  }

  async uploadMultipartFile(fileAbsPath, filename, fileInfo, { retries = 3, timeoutMs = 60000 } = {}) {
    const url = `${this.baseUrl}/api/upload`;
    const buffer = fs.readFileSync(fileAbsPath);
    const mimeType = getMimeType(filename);
    const isRetryableStatus = (s) => s === 429 || s === 500 || s === 502 || s === 503 || s === 504;

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const form = new FormData();
        const blob = new Blob([buffer], { type: mimeType });
        form.append('files', blob, filename);
        if (fileInfo) {
          form.append('fileInfo', JSON.stringify(fileInfo));
        }

        const res = await fetch(url, {
          method: 'POST',
          headers: this.buildHeaders(),
          body: form,
          signal: AbortSignal.timeout(timeoutMs),
        });

        const text = await res.text();
        let json = null;
        try {
          json = text ? JSON.parse(text) : null;
        } catch {
          json = null;
        }

        if (!res.ok) {
          if (isRetryableStatus(res.status) && attempt < retries) {
            await sleep(attempt * 1500);
            continue;
          }
          const detail = json?.error
            ? `${json.error.name || 'Error'}: ${json.error.message || JSON.stringify(json.error)}`
            : text.slice(0, 300);
          const err = new Error(`Strapi upload for "${filename}" failed with HTTP ${res.status}: ${detail}`);
          err.status = res.status;
          err.payload = json;
          throw err;
        }

        const uploaded = Array.isArray(json) ? json[0] : json;
        if (!uploaded || !uploaded.id || !uploaded.url) {
          throw new Error(
            `Unexpected upload response for "${filename}": ${JSON.stringify(json).slice(0, 300)}`
          );
        }
        return uploaded;
      } catch (err) {
        if (err.status && !isRetryableStatus(err.status)) {
          throw err;
        }
        if (attempt === retries) throw err;
        await sleep(attempt * 1500);
      }
    }
  }

  async fetchAllPaginated(endpointBase) {
    const all = [];
    let page = 1;
    let pageCount = 1;
    const sep = endpointBase.includes('?') ? '&' : '?';

    while (page <= pageCount) {
      const res = await this.requestJson(
        'GET',
        `${endpointBase}${sep}pagination[pageSize]=100&pagination[page]=${page}`
      );
      const items = Array.isArray(res?.data) ? res.data : [];
      all.push(...items);
      const metaPageCount = res?.meta?.pagination?.pageCount;
      pageCount = typeof metaPageCount === 'number' && metaPageCount >= 1 ? metaPageCount : 1;
      page++;
    }
    return all;
  }

  async fetchAllUploadFiles() {
    const all = [];
    const pageSize = 100;
    let start = 0;
    const seenIds = new Set();

    while (true) {
      const params = new URLSearchParams();
      params.set('pagination[start]', String(start));
      params.set('pagination[limit]', String(pageSize));
      params.set('sort', 'id:asc');

      const res = await this.requestJson('GET', `/api/upload/files?${params.toString()}`);
      const batch = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];

      let added = 0;
      for (const f of batch) {
        if (f && f.id !== undefined && !seenIds.has(f.id)) {
          seenIds.add(f.id);
          all.push(f);
          added++;
        }
      }

      if (batch.length < pageSize || added === 0) break;
      start += pageSize;
    }

    return all;
  }

  buildArticlePopulateQuery(status = 'published') {
    const params = new URLSearchParams();
    params.set('status', status);
    params.set('populate[cover]', 'true');
    params.set('populate[author]', 'true');
    params.set('populate[categories]', 'true');
    params.set('populate[mainCategory]', 'true');
    params.set('populate[blocks][populate]', '*');
    return params;
  }

  async fetchArticleBySlugPopulated(slug, status = 'published') {
    const params = this.buildArticlePopulateQuery(status);
    params.set('filters[slug][$eq]', slug);
    const res = await this.requestJson('GET', `/api/articles?${params.toString()}`);
    const list = Array.isArray(res?.data) ? res.data : [];
    return list[0] || null;
  }

  async fetchArticleDraftByDocId(documentId) {
    const params = this.buildArticlePopulateQuery('draft');
    try {
      const res = await this.requestJson(
        'GET',
        `/api/articles/${encodeURIComponent(documentId)}?${params.toString()}`
      );
      return res?.data || null;
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  }

  async deleteUploadFile(fileId) {
    return this.requestJson('DELETE', `/api/upload/files/${encodeURIComponent(fileId)}`);
  }
}

async function checkUrlHttp200(url, { timeoutMs = 20000 } = {}) {
  try {
    let res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status === 405 || res.status === 403) {
      res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.body && typeof res.body.cancel === 'function') {
        await res.body.cancel().catch(() => {});
      }
    }
    return { ok: res.status === 200, status: res.status };
  } catch (err) {
    return { ok: false, status: 0, error: err.message };
  }
}

async function mapWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;
  async function runner() {
    while (nextIdx < items.length) {
      const i = nextIdx++;
      results[i] = await worker(items[i], i);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => runner());
  await Promise.all(workers);
  return results;
}

// ---------- Dry-Run Offline Validation ----------

function runDryRun(plan, config) {
  console.log(`\n================ DRY RUN (OFFLINE VALIDATION) ================`);
  console.log(`Target Prod URL: ${config.strapiUrl} (not contacted in --dry-run)`);
  console.log(`Token present:   ${config.apiToken ? `yes (${config.tokenSource})` : 'no (not required for --dry-run)'}`);
  console.log(`Batch 0 records: ${plan.length}\n`);

  let failures = 0;
  const allUniqueCats = new Map();

  for (let i = 0; i < plan.length; i++) {
    const item = plan[i];
    const errors = [];

    if (!item.slug) errors.push('Missing slug');
    if (!item.wpDate) errors.push('Missing valid WordPress publishedAt date');
    if (!item.coverFilename) errors.push('Missing cover filename in latest-10-articles.json');
    if (!item.diskCover) {
      errors.push(`Cover file not found on disk for "${item.coverFilename}"`);
    } else if (item.diskCover.bytes <= 0) {
      errors.push(`Cover file is 0 bytes: ${item.diskCover.relPath}`);
    }
    if (item.expectedWpCategories.length === 0) {
      errors.push('No expected WP categories+tags found');
    }

    for (const c of item.expectedWpCategories) {
      allUniqueCats.set(c.slug.toLowerCase(), c);
    }

    const ok = errors.length === 0;
    if (!ok) failures++;

    console.log(
      `[${ok ? 'OK  ' : 'FAIL'}] [${i + 1}/${plan.length}] #${item.wp_id} ${item.slug} | ` +
        `date=${item.wpDate ? item.wpDate.slice(0, 10) : 'MISSING'} | ` +
        `cover=${item.diskCover ? `${item.diskCover.relPath} (${item.diskCover.bytes}B)` : 'MISSING'} | ` +
        `wpTax=${item.expectedWpCategories.length} (${item.wpCategoriesCount} cats + ${item.wpTagsCount} tags)`
    );
    for (const e of errors) console.error(`   ERROR: ${e}`);
  }

  console.log(`\n---------------- DRY RUN SUMMARY ----------------`);
  console.log(`Batch 0 articles validated: ${plan.length - failures}/${plan.length} OK`);
  console.log(`Authentic cover files:      ${plan.filter((p) => p.diskCover && p.diskCover.bytes > 0).length}/10 verified on disk`);
  console.log(`Unique WP categories+tags:  ${allUniqueCats.size} (deduplicated across Batch 0)`);
  console.log(`Planned live actions:`);
  console.log(`  1. Ensure all ${allUniqueCats.size} WP categories+tags exist in production Strapi`);
  console.log(`  2. Upload 10 authentic cover images to GCS via POST /api/upload`);
  console.log(`  3. Update 10 Batch 0 articles (cover + merged categories + mainCategory=cine + date) with draft-vs-published snapshot guard`);
  console.log(`  4. Verify 10/10 covers + cover.formats (GCS HTTP 200), blocks + inline images (HTTP 200), categories, and dates`);
  console.log(`  5. Only if 10/10 pass: delete unreferenced broken /uploads/... media records (verifying IDs 23–32)`);
  console.log(`  6. Audit entire production Media Library: confirm 0 relative /uploads/... URLs and 0 HTTP 404s`);

  if (failures > 0) {
    console.error(`\nDRY RUN FAILED with ${failures} error(s).`);
    process.exit(1);
  }
  console.log(`\nDRY RUN PASSED. Ready for live execution.`);
}

// ---------- Verification & Media Library Audit ----------

async function verifyBatch0Articles(client, plan, preSnapshotsBySlug = null) {
  console.log(`\n================ VERIFYING 10 BATCH 0 ARTICLES IN PRODUCTION ================`);
  const urlCache = new Map();

  async function verifyUrl200(url) {
    if (urlCache.has(url)) return urlCache.get(url);
    const res = await checkUrlHttp200(url);
    urlCache.set(url, res);
    return res;
  }

  const results = [];

  for (let i = 0; i < plan.length; i++) {
    const item = plan[i];
    const errors = [];
    const doc = await client.fetchArticleBySlugPopulated(item.slug, 'published');

    if (!doc) {
      errors.push(`Published article not found in production for slug "${item.slug}"`);
    } else {
      const snap = takeArticleSnapshot(doc);
      const preSnap = preSnapshotsBySlug ? preSnapshotsBySlug.get(item.slug) : null;

      // 1. Cover URL & all cover.formats must be absolute GCS URLs returning HTTP 200
      if (!doc.cover || !doc.cover.url) {
        errors.push(`Missing cover image`);
      } else {
        if (!doc.cover.url.startsWith(GCS_URL_PREFIX)) {
          errors.push(`cover.url is not a GCS URL: "${doc.cover.url}"`);
        } else {
          const r = await verifyUrl200(doc.cover.url);
          if (!r.ok) {
            errors.push(`cover.url returned HTTP ${r.status} (${r.error || 'not 200'}): ${doc.cover.url}`);
          }
        }

        const formats = doc.cover.formats || {};
        for (const [fmtKey, fmtObj] of Object.entries(formats)) {
          const fmtUrl = fmtObj?.url;
          if (!fmtUrl) continue;
          if (!fmtUrl.startsWith(GCS_URL_PREFIX)) {
            errors.push(`cover.formats.${fmtKey}.url is not a GCS URL: "${fmtUrl}"`);
          } else {
            const r = await verifyUrl200(fmtUrl);
            if (!r.ok) {
              errors.push(
                `cover.formats.${fmtKey}.url returned HTTP ${r.status} (${r.error || 'not 200'}): ${fmtUrl}`
              );
            }
          }
        }
      }

      // 2. Blocks & inline image URLs intact vs pre-update snapshot + HTTP 200
      if (snap.blocksCount === 0) {
        errors.push(`Article has 0 blocks`);
      }
      if (preSnap) {
        if (snap.blocksCount !== preSnap.blocksCount) {
          errors.push(`blocks count changed: before=${preSnap.blocksCount}, after=${snap.blocksCount}`);
        }
        if (snap.serializedBlocksJson !== preSnap.serializedBlocksJson) {
          errors.push(`blocks content changed unexpectedly`);
        }
        if (snap.authorDocId !== preSnap.authorDocId) {
          errors.push(`author changed: before=${preSnap.authorDocId}, after=${snap.authorDocId}`);
        }
      }
      const uniqueInlineUrls = [...new Set(snap.inlineImageUrls)];
      for (const imgUrl of uniqueInlineUrls) {
        if (!/^https?:\/\//i.test(imgUrl)) {
          errors.push(`Non-absolute inline image URL in blocks: ${imgUrl}`);
          continue;
        }
        const r = await verifyUrl200(imgUrl);
        if (!r.ok) {
          errors.push(`Inline image URL returned HTTP ${r.status} (${r.error || 'not 200'}): ${imgUrl}`);
        }
      }

      // 3. mainCategory === 'cine' & all expected WP categories+tags attached
      if (doc.mainCategory?.slug !== 'cine') {
        errors.push(`mainCategory mismatch: expected "cine", got "${doc.mainCategory?.slug || 'null'}"`);
      }
      const liveCatSlugs = new Set(snap.categorySlugs);
      const missingWpSlugs = item.expectedWpCategories
        .map((c) => c.slug.toLowerCase())
        .filter((s) => !liveCatSlugs.has(s));
      if (missingWpSlugs.length > 0) {
        errors.push(`Missing ${missingWpSlugs.length} expected WP category/tag slug(s): [${missingWpSlugs.join(', ')}]`);
      }

      // 4. Exact WordPress date
      if (!doc.date || !datesMatch(doc.date, item.wpDate)) {
        errors.push(`date mismatch: expected "${item.wpDate}", got "${doc.date || 'null'}"`);
      }
    }

    const passed = errors.length === 0;
    results.push({ slug: item.slug, documentId: doc?.documentId || null, coverId: doc?.cover?.id || null, passed, errors });

    const fmtCount = doc?.cover?.formats ? Object.keys(doc.cover.formats).length : 0;
    console.log(
      `[${passed ? 'PASS' : 'FAIL'}] [${i + 1}/${plan.length}] ${item.slug} | ` +
        `coverId=${doc?.cover?.id ?? 'N/A'} (formats=${fmtCount}) | ` +
        `cats=${doc?.categories?.length ?? 0}/${item.expectedWpCategories.length}+ | ` +
        `blocks=${doc?.blocks?.length ?? 0} | date=${doc?.date ? doc.date.slice(0, 10) : 'NULL'}`
    );
    for (const e of errors) console.error(`   VERIFY ERROR: ${e}`);
  }

  const passedCount = results.filter((r) => r.passed).length;
  console.log(`\nBatch 0 verification summary: ${passedCount}/${results.length} PASSED, ${results.length - passedCount} FAILED.`);
  return { passedAll: passedCount === results.length, passedCount, results };
}

async function auditEntireMediaLibrary(client) {
  console.log(`\n================ FINAL PRODUCTION MEDIA LIBRARY AUDIT ================`);
  const allFiles = await client.fetchAllUploadFiles();
  console.log(`Total media files in production Strapi: ${allFiles.length}`);

  const relativeFiles = [];
  const urlsToCheck = [];

  for (const f of allFiles) {
    const url = String(f.url || '');
    if (url.startsWith('/uploads/') || !/^https?:\/\//i.test(url)) {
      relativeFiles.push({ id: f.id, name: f.name, url, scope: 'main' });
    } else {
      urlsToCheck.push({ id: f.id, name: f.name, url, scope: 'main' });
    }

    for (const [fmtKey, fmtObj] of Object.entries(f.formats || {})) {
      const fmtUrl = String(fmtObj?.url || '');
      if (!fmtUrl) continue;
      if (fmtUrl.startsWith('/uploads/') || !/^https?:\/\//i.test(fmtUrl)) {
        relativeFiles.push({ id: f.id, name: f.name, url: fmtUrl, scope: `formats.${fmtKey}` });
      }
    }
  }

  console.log(`Checking HTTP 200 on all ${urlsToCheck.length} main media URL(s) (concurrency=10)...`);
  const checked = await mapWithConcurrency(urlsToCheck, 10, async (entry) => {
    const res = await checkUrlHttp200(entry.url);
    return { ...entry, ...res };
  });

  const brokenHttp = checked.filter((c) => !c.ok);

  if (relativeFiles.length > 0) {
    console.error(`\nFound ${relativeFiles.length} relative/non-absolute URL(s) in Media Library:`);
    for (const rf of relativeFiles) {
      console.error(`  - id=${rf.id} (${rf.name}) [${rf.scope}]: ${rf.url}`);
    }
  }
  if (brokenHttp.length > 0) {
    console.error(`\nFound ${brokenHttp.length} non-200 HTTP media URL(s) in Media Library:`);
    for (const bh of brokenHttp) {
      console.error(`  - id=${bh.id} (${bh.name}) HTTP ${bh.status} (${bh.error || 'failed'}): ${bh.url}`);
    }
  }

  console.log(`\nMedia Library Audit Summary:`);
  console.log(`  Total files audited:       ${allFiles.length}`);
  console.log(`  Relative /uploads/ URLs:   ${relativeFiles.length}`);
  console.log(`  HTTP non-200 URLs:         ${brokenHttp.length}`);

  return {
    totalFiles: allFiles.length,
    relativeCount: relativeFiles.length,
    brokenHttpCount: brokenHttp.length,
    passed: relativeFiles.length === 0 && brokenHttp.length === 0,
  };
}

// ---------- Reference Collector for Safe Orphan Deletion ----------

async function collectAllReferencedFileIds(client) {
  const refIds = new Set();

  function addMediaId(media) {
    if (media && typeof media.id === 'number') refIds.add(media.id);
  }

  function scanArticle(article) {
    addMediaId(article?.cover);
    for (const b of article?.blocks || []) {
      if (b?.__component === 'shared.media') addMediaId(b.file);
      if (b?.__component === 'shared.slider' && Array.isArray(b.files)) {
        for (const f of b.files) addMediaId(f);
      }
    }
  }

  // 1. All published articles
  const pubArticles = await client.fetchAllPaginated(
    '/api/articles?status=published&populate[cover]=true&populate[blocks][populate]=*'
  );
  for (const a of pubArticles) scanArticle(a);

  // 2. All draft articles
  const draftArticles = await client.fetchAllPaginated(
    '/api/articles?status=draft&populate[cover]=true&populate[blocks][populate]=*'
  );
  for (const a of draftArticles) scanArticle(a);

  // 3. All authors (avatar)
  const authors = await client.fetchAllPaginated('/api/authors?populate[avatar]=true');
  for (const au of authors) addMediaId(au?.avatar);

  // 4. Single types: global & about (ignore 404 if absent)
  for (const singleEp of [
    '/api/global?populate[favicon]=true&populate[defaultSeo][populate][shareImage]=true',
    '/api/about?populate[blocks][populate]=*',
  ]) {
    try {
      const res = await client.requestJson('GET', singleEp);
      const d = res?.data;
      if (d) {
        addMediaId(d.favicon);
        addMediaId(d.defaultSeo?.shareImage);
        for (const b of d.blocks || []) {
          if (b?.__component === 'shared.media') addMediaId(b.file);
          if (b?.__component === 'shared.slider' && Array.isArray(b.files)) {
            for (const f of b.files) addMediaId(f);
          }
        }
      }
    } catch (err) {
      if (err.status !== 404 && err.status !== 403) throw err;
    }
  }

  return refIds;
}

// ---------- Live Repair Pipeline ----------

async function runLiveRepair(client, plan) {
  console.log(`\n================ LIVE BATCH 0 REPAIR IN PRODUCTION ================`);
  console.log(`Target Prod URL: ${client.baseUrl}`);
  console.log(`Batch 0 count:   ${plan.length}\n`);

  // Verify every authentic cover file exists on disk before touching prod
  for (const item of plan) {
    if (!item.diskCover || item.diskCover.bytes <= 0) {
      throw new Error(`Aborting: authentic cover file missing on disk for "${item.slug}" (${item.coverFilename})`);
    }
    if (!item.wpDate) {
      throw new Error(`Aborting: missing valid WordPress date for "${item.slug}"`);
    }
  }

  // Step 1: Fetch all existing production categories and create any missing WP categories+tags
  console.log(`[Step 1/6] Loading production categories & creating missing Batch 0 WP tags...`);
  const existingCategories = await client.fetchAllPaginated('/api/categories');
  const categoryCache = new Map();
  for (const c of existingCategories) {
    if (c?.slug) categoryCache.set(String(c.slug).toLowerCase(), c);
  }
  console.log(`  Loaded ${categoryCache.size} existing production categories.`);

  const neededTax = new Map();
  neededTax.set('cine', { name: 'Cine', slug: 'cine' });
  for (const item of plan) {
    for (const c of item.expectedWpCategories) {
      const key = c.slug.toLowerCase();
      if (!neededTax.has(key)) neededTax.set(key, c);
    }
  }

  let createdCatCount = 0;
  for (const [slugLower, tax] of neededTax.entries()) {
    if (categoryCache.has(slugLower)) continue;
    try {
      const created = await client.requestJson('POST', '/api/categories', {
        data: { name: tax.name, slug: tax.slug },
      });
      const catDoc = created?.data;
      if (!catDoc?.documentId) {
        throw new Error(`Unexpected response creating category "${tax.slug}"`);
      }
      categoryCache.set(slugLower, catDoc);
      createdCatCount++;
      console.log(`  + Created category "${tax.name}" (${tax.slug}) [docId=${catDoc.documentId}]`);
    } catch (err) {
      if (err.status === 400) {
        const lookup = await client.requestJson(
          'GET',
          `/api/categories?filters[slug][$eq]=${encodeURIComponent(tax.slug)}`
        );
        const found = lookup?.data?.[0];
        if (found?.documentId) {
          categoryCache.set(slugLower, found);
          console.log(`  = Reused category "${found.name}" (${found.slug}) [docId=${found.documentId}]`);
          continue;
        }
      }
      throw err;
    }
  }
  console.log(`  Categories ready: ${neededTax.size} needed (${createdCatCount} newly created).`);

  const cineCategory = categoryCache.get('cine');
  if (!cineCategory?.documentId) {
    throw new Error(`Critical: "cine" category not found in production Strapi.`);
  }

  // Step 2: Snapshot all 10 Batch 0 articles & record broken old cover IDs
  console.log(`\n[Step 2/6] Snapshotting all 10 Batch 0 articles (published + draft parity check)...`);
  const preSnapshotsBySlug = new Map();
  const liveArticlesBySlug = new Map();
  const replacedBrokenCoverRecords = new Map(); // id -> { id, url, slug }

  for (const item of plan) {
    const pubDoc = await client.fetchArticleBySlugPopulated(item.slug, 'published');
    if (!pubDoc) {
      throw new Error(`Batch 0 article "${item.slug}" not found in production Strapi!`);
    }
    const snap = takeArticleSnapshot(pubDoc);
    preSnapshotsBySlug.set(item.slug, snap);
    liveArticlesBySlug.set(item.slug, pubDoc);

    if (pubDoc.cover?.id && String(pubDoc.cover.url || '').startsWith('/uploads/')) {
      replacedBrokenCoverRecords.set(pubDoc.cover.id, {
        id: pubDoc.cover.id,
        url: pubDoc.cover.url,
        slug: item.slug,
      });
    }
    console.log(
      `  Snapshot ${item.slug}: docId=${pubDoc.documentId} | oldCoverId=${snap.coverId} (${snap.coverUrl || 'NONE'}) | ` +
        `blocks=${snap.blocksCount} | inlineImgs=${snap.inlineImageUrls.length} | existingCats=${snap.categorySlugs.length}`
    );
  }
  console.log(
    `  Recorded ${replacedBrokenCoverRecords.size} broken relative-path cover record(s) to clean up after verification: [${[...replacedBrokenCoverRecords.keys()].sort((a, b) => a - b).join(', ')}]`
  );

  // Step 3: Upload authentic GCS cover + update each of the 10 Batch 0 articles
  console.log(`\n[Step 3/6] Uploading 10 authentic covers to GCS & updating Batch 0 articles...`);

  for (let i = 0; i < plan.length; i++) {
    const item = plan[i];
    const pubDoc = liveArticlesBySlug.get(item.slug);
    const snap = preSnapshotsBySlug.get(item.slug);

    console.log(`\n[${i + 1}/${plan.length}] Repairing "${item.title}" (${item.slug})`);

    // 3a. Upload cover to GCS (skip re-uploading only if current cover is ALREADY valid GCS + HTTP 200)
    let targetCoverId = pubDoc.cover?.id || null;
    const currentCoverIsValidGcs =
      pubDoc.cover?.url &&
      pubDoc.cover.url.startsWith(GCS_URL_PREFIX) &&
      (await checkUrlHttp200(pubDoc.cover.url)).ok;

    if (currentCoverIsValidGcs) {
      console.log(`  Cover already valid GCS: id=${pubDoc.cover.id} url=${pubDoc.cover.url}`);
    } else {
      const uploaded = await client.uploadMultipartFile(item.diskCover.absPath, item.diskCover.filename, {
        name: item.diskCover.filename,
        alternativeText: item.title.slice(0, 255),
        caption: '',
      });
      if (!String(uploaded.url || '').startsWith(GCS_URL_PREFIX)) {
        throw new Error(
          `Uploaded cover for "${item.slug}" did not receive a GCS URL: got "${uploaded.url}"`
        );
      }
      targetCoverId = uploaded.id;
      const fmtCount = uploaded.formats ? Object.keys(uploaded.formats).length : 0;
      console.log(
        `  Cover uploaded to GCS: id=${uploaded.id} (formats=${fmtCount}) url=${uploaded.url}`
      );
    }

    // 3b. Merge existing attached categories (preserving e.g. `medios-digitales`) + all WP categories & tags
    const mergedCategoryDocIds = new Set();
    mergedCategoryDocIds.add(cineCategory.documentId);
    for (const existingCat of pubDoc.categories || []) {
      if (existingCat?.documentId) mergedCategoryDocIds.add(existingCat.documentId);
    }
    for (const wpTax of item.expectedWpCategories) {
      const cached = categoryCache.get(wpTax.slug.toLowerCase());
      if (!cached?.documentId) {
        throw new Error(`Missing cached category documentId for "${wpTax.slug}"`);
      }
      mergedCategoryDocIds.add(cached.documentId);
    }
    const finalCatDocIds = [...mergedCategoryDocIds];

    // 3c. Draft-vs-published parity guard before PUT
    const draftDoc = await client.fetchArticleDraftByDocId(pubDoc.documentId);
    const parityOk = draftMatchesPublished(draftDoc, pubDoc);

    let payload;
    let modeLabel;
    if (parityOk) {
      payload = {
        data: {
          cover: targetCoverId,
          mainCategory: { documentId: cineCategory.documentId },
          categories: {
            set: finalCatDocIds.map((documentId) => ({ documentId })),
          },
          date: item.wpDate,
        },
      };
      modeLabel = 'partial';
    } else {
      modeLabel = 'full-preserve';
      console.warn(
        `  NOTE: draft was ${draftDoc ? 'diverged from published' : 'missing'} — sending full published snapshot to guarantee zero data loss.`
      );
      const data = {
        title: pubDoc.title,
        slug: pubDoc.slug,
        description: pubDoc.description || '',
        date: item.wpDate,
        cover: targetCoverId,
        mainCategory: { documentId: cineCategory.documentId },
        categories: {
          set: finalCatDocIds.map((documentId) => ({ documentId })),
        },
        blocks: serializeBlocksForWrite(pubDoc.blocks || []),
      };
      if (pubDoc.author?.documentId) {
        data.author = { documentId: pubDoc.author.documentId };
      }
      payload = { data };
    }

    const updated = await client.requestJson(
      'PUT',
      `/api/articles/${encodeURIComponent(pubDoc.documentId)}?status=published`,
      payload
    );

    if (!updated?.data?.documentId) {
      throw new Error(`Unexpected response updating "${item.slug}": ${JSON.stringify(updated)}`);
    }

    console.log(
      `  -> UPDATED & PUBLISHED (${modeLabel}): docId=${pubDoc.documentId} | coverId=${targetCoverId} | ` +
        `cats=${finalCatDocIds.length} (was ${snap.categorySlugs.length}) | date=${item.wpDate}`
    );
  }

  // Step 4: Verify all 10 Batch 0 articles before touching any old media records
  console.log(`\n[Step 4/6] Running strict post-repair verification on all 10 Batch 0 articles...`);
  const verification = await verifyBatch0Articles(client, plan, preSnapshotsBySlug);

  if (!verification.passedAll) {
    throw new Error(
      `STOPPING BEFORE ORPHAN CLEANUP: Only ${verification.passedCount}/10 Batch 0 articles passed verification. ` +
        `No old media records were deleted.`
    );
  }

  // Step 5: Delete orphaned broken /uploads/... media records (ONLY after 10/10 verified!)
  console.log(`\n[Step 5/6] 10/10 Batch 0 verified! Checking for orphaned broken /uploads/... media records...`);
  const allMediaBeforeCleanup = await client.fetchAllUploadFiles();
  const referencedFileIds = await collectAllReferencedFileIds(client);
  console.log(`  Collected ${referencedFileIds.size} referenced media file ID(s) across all articles/authors/single-types.`);

  const brokenRelativeMedia = allMediaBeforeCleanup.filter((f) =>
    String(f.url || '').startsWith('/uploads/')
  );
  console.log(
    `  Found ${brokenRelativeMedia.length} media record(s) with relative /uploads/... URL: [${brokenRelativeMedia.map((f) => f.id).join(', ')}]`
  );

  // Confirm expected Batch 0 old cover IDs 23..32 status
  const expectedLegacyIds = [23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
  const brokenIdSet = new Set(brokenRelativeMedia.map((f) => f.id));
  const legacyPresent = expectedLegacyIds.filter((id) => brokenIdSet.has(id));
  console.log(`  Legacy IDs 23–32 present among relative /uploads/... records: [${legacyPresent.join(', ')}]`);

  let deletedCount = 0;
  let skippedReferenced = 0;
  for (const media of brokenRelativeMedia) {
    if (referencedFileIds.has(media.id)) {
      skippedReferenced++;
      console.error(
        `  REFUSED to delete id=${media.id} (${media.name}, url=${media.url}): still referenced by a CMS entry!`
      );
      continue;
    }
    await client.deleteUploadFile(media.id);
    deletedCount++;
    console.log(`  - Deleted orphaned broken media record: id=${media.id} (${media.name}, url=${media.url})`);
  }
  console.log(`  Orphan cleanup complete: deleted=${deletedCount}, refused(still referenced)=${skippedReferenced}.`);

  // Step 6: Final Media Library audit across ALL production files
  console.log(`\n[Step 6/6] Running final full production Media Library audit...`);
  const audit = await auditEntireMediaLibrary(client);

  console.log(`\n================ REPAIR COMPLETE SUMMARY ================`);
  console.log(`Batch 0 verified:          ${verification.passedCount}/10 PASSED`);
  console.log(`Broken /uploads/ deleted:  ${deletedCount}`);
  console.log(`Final Media Library total: ${audit.totalFiles}`);
  console.log(`Remaining /uploads/ URLs:  ${audit.relativeCount}`);
  console.log(`HTTP non-200 URLs:         ${audit.brokenHttpCount}`);

  if (!audit.passed || skippedReferenced > 0) {
    process.exitCode = 1;
  }
}

// ---------- Main ----------

async function main() {
  const args = parseArgs(process.argv);
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  const config = loadConfig(args);
  const plan = loadBatch0Plan();

  if (args.dryRun) {
    runDryRun(plan, config);
    return;
  }

  const client = new StrapiProdClient(config.strapiUrl, config.apiToken);

  if (args.verifyOnly) {
    const verification = await verifyBatch0Articles(client, plan, null);
    const audit = await auditEntireMediaLibrary(client);
    if (!verification.passedAll || !audit.passed) {
      process.exitCode = 1;
    }
    return;
  }

  await runLiveRepair(client, plan);
}

main().catch((err) => {
  console.error(`\nFatal error: ${err.message}`);
  process.exit(1);
});
