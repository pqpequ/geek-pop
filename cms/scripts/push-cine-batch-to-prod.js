#!/usr/bin/env node
'use strict';

/**
 * Production Strapi v5 REST API Batch Uploader for WordPress Articles.
 *
 * Reads a staged batch JSON from `cms/data/batches/batch-XX.json` (`--batch=<N>`)
 * or any explicit batch JSON file (`--file=<path>`), and pushes media,
 * categories/tags, author links, and published articles directly to the
 * PRODUCTION Strapi v5 REST API.
 *
 * Supports per-article `mainCategorySlug` (defaults to `'cine'`).
 *
 * CRITICAL SAFETY GUARANTEES:
 * - Strictly targets PRODUCTION Strapi REST API only (refuses localhost/loopback).
 * - Never writes to local SQLite or local Strapi.
 * - Never logs or exposes `STRAPI_PROD_API_TOKEN`.
 * - Idempotent media uploads, category creation, and article upserts.
 * - Automatic post-push verification (HTTP 200 media checks, relations, blocks).
 * - Syncs `cms/data/cine-inventory.json` only for matched entries after live push + verification.
 *
 * Usage:
 *   node cms/scripts/push-cine-batch-to-prod.js --batch=1 --dry-run
 *   node cms/scripts/push-cine-batch-to-prod.js --batch=1
 *   node cms/scripts/push-cine-batch-to-prod.js --file=cms/data/batches/cultura-pop-extra.json --dry-run
 *   node cms/scripts/push-cine-batch-to-prod.js --batch=1 --skip-existing
 *   node cms/scripts/push-cine-batch-to-prod.js --batch=1 --verify-only
 *   node cms/scripts/push-cine-batch-to-prod.js --batch=1 --limit=1
 *   node cms/scripts/push-cine-batch-to-prod.js --batch=1 --slug=<article-slug>
 */

const fs = require('fs');
const path = require('path');

let mimeLookup = null;
try {
  // Optional: use mime-types already installed in cms/node_modules
  const mime = require('mime-types');
  mimeLookup = (filename) => mime.lookup(filename);
} catch {
  mimeLookup = null;
}

const REPO_ROOT = path.resolve(__dirname, '../..');
const CMS_DIR = path.resolve(__dirname, '..');
const ROOT_ENV_PROD_PATH = path.join(REPO_ROOT, '.env.prod');
const ENV_PROD_LOCAL_PATH = path.join(CMS_DIR, '.env.production.local');
const BATCHES_DIR = path.join(CMS_DIR, 'data', 'batches');
const INVENTORY_PATH = path.join(CMS_DIR, 'data', 'cine-inventory.json');

const DEFAULT_PROD_URL = 'https://geek-pop-cms-jnhshd7swa-uc.a.run.app';
const GCS_BUCKET_BASE_URL = 'https://storage.googleapis.com/neftis-515917-geek-pop-media';

const FALLBACK_MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
};

const INLINE_PLACEHOLDER_RE = /\{\{INLINE_IMAGE:([^}]+)\}\}/g;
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

    // Support both `KEY=value` and `KEY: value` (with optional leading `export `)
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

  // Hard guard: refuse localhost / loopback / non-HTTPS targets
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

  const tokenRequired = !args.dryRun && !args.verifyOnly;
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

// ---------- CLI Argument Parsing ----------

function printUsage() {
  console.log(`Usage:
  node cms/scripts/push-cine-batch-to-prod.js (--batch=<N> | --file=<path>) [options]

Options:
  --batch=<N>       Batch number to load from cms/data/batches/batch-XX.json
  --file=<path>     Explicit path to a batch JSON file (alternative to --batch)
  --dry-run         Validate batch JSON, media files on disk, taxonomies & payloads offline (no network/writes)
  --verify-only     Skip uploads/writes; verify all batch articles live in production Strapi
  --skip-existing   Skip PUT updates for articles whose slug already exists in production
  --limit=<N>       Process only the first N articles in the batch (useful for smoke tests)
  --slug=<slug>     Process only a single article matching <slug> from the batch
  --help, -h        Show this help message
`);
}

function parseArgs(argv) {
  const args = {
    batch: null,
    file: null,
    dryRun: false,
    verifyOnly: false,
    skipExisting: false,
    limit: null,
    slug: null,
    help: false,
  };

  for (const arg of argv.slice(2)) {
    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--dry-run') {
      args.dryRun = true;
    } else if (arg === '--verify-only') {
      args.verifyOnly = true;
    } else if (arg === '--skip-existing') {
      args.skipExisting = true;
    } else if (arg.startsWith('--batch=')) {
      const val = parseInt(arg.slice('--batch='.length), 10);
      if (Number.isNaN(val) || val < 1) {
        throw new Error(`Invalid --batch value: "${arg}" (expected positive integer)`);
      }
      args.batch = val;
    } else if (arg.startsWith('--file=')) {
      const val = arg.slice('--file='.length).trim();
      if (!val) {
        throw new Error(`Invalid --file value: "${arg}" (expected non-empty file path)`);
      }
      args.file = val;
    } else if (arg.startsWith('--limit=')) {
      const val = parseInt(arg.slice('--limit='.length), 10);
      if (Number.isNaN(val) || val < 1) {
        throw new Error(`Invalid --limit value: "${arg}" (expected positive integer)`);
      }
      args.limit = val;
    } else if (arg.startsWith('--slug=')) {
      args.slug = arg.slice('--slug='.length).trim();
    } else {
      throw new Error(`Unknown CLI argument: "${arg}". Run with --help for usage.`);
    }
  }

  return args;
}

// ---------- Helpers ----------

function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (mimeLookup) {
    const found = mimeLookup(filename);
    if (found) return found;
  }
  return FALLBACK_MIME_BY_EXT[ext] || 'application/octet-stream';
}

function normalizeStrapiUid(slug, fallbackName = '') {
  const candidate = String(slug || '').trim();
  if (candidate && STRAPI_UID_RE.test(candidate)) {
    return candidate;
  }
  const source = candidate || String(fallbackName || 'item');
  let decoded = source;
  try {
    decoded = decodeURIComponent(source);
  } catch {
    decoded = source;
  }
  return decoded
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\-_.~]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'sin-slug';
}

function getExpectedMainCategorySlug(article) {
  return normalizeStrapiUid(article?.mainCategorySlug || 'cine', 'cine');
}

function defaultCategoryNameFromSlug(slug) {
  return (
    String(slug || '')
      .split(/[-_]+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ') || String(slug || '')
  );
}

/**
 * Combine WP categories and WP tags for an article, deduplicated case-insensitively by slug.
 * Always guarantees the article's expected mainCategorySlug (default `'cine'`) is present.
 */
function buildMergedCategoriesForArticle(article) {
  const seen = new Map(); // slugLower -> { name, slug }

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

  for (const cat of article.categories || []) addItem(cat);
  for (const tag of article.tags || []) addItem(tag);

  // Guarantee the article's expected mainCategorySlug (default 'cine') is always included
  const expectedMainCatSlug = getExpectedMainCategorySlug(article);
  const expectedMainCatKey = expectedMainCatSlug.toLowerCase();
  if (!seen.has(expectedMainCatKey)) {
    seen.set(expectedMainCatKey, {
      name: defaultCategoryNameFromSlug(expectedMainCatSlug),
      slug: expectedMainCatSlug,
    });
  }

  return [...seen.values()];
}

function normalizeUploadedMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/uploads/')) {
    return `${GCS_BUCKET_BASE_URL}/${trimmed.replace(/^\/uploads\/+/, '')}`;
  }
  if (trimmed.startsWith('/')) {
    return `${GCS_BUCKET_BASE_URL}${trimmed}`;
  }
  return `${GCS_BUCKET_BASE_URL}/${trimmed}`;
}

function resolveLocalFilePath(localPath) {
  if (!localPath) return null;
  return path.isAbsolute(localPath) ? localPath : path.resolve(REPO_ROOT, localPath);
}

/**
 * Substitute `{{INLINE_IMAGE:<filename>}}` tokens in `blocksTemplate` using exact
 * uploaded live URLs returned by Strapi `/api/upload`.
 */
function resolveArticleBlocks(article, urlByFilenameLower) {
  const sourceBlocks =
    Array.isArray(article.blocksTemplate) && article.blocksTemplate.length > 0
      ? article.blocksTemplate
      : article.blocks || [];

  const missingTokens = [];
  const resolvedBlocks = sourceBlocks.map((block) => {
    const cloned = { ...block };
    if (typeof cloned.body === 'string') {
      cloned.body = cloned.body.replace(INLINE_PLACEHOLDER_RE, (fullMatch, filename) => {
        const key = String(filename).trim().toLowerCase();
        const liveUrl = urlByFilenameLower.get(key);
        if (!liveUrl) {
          missingTokens.push(filename);
          return fullMatch;
        }
        return liveUrl;
      });
    }
    return cloned;
  });

  if (missingTokens.length > 0) {
    throw new Error(
      `Unresolved {{INLINE_IMAGE:...}} placeholder(s) for "${article.slug}": ${[...new Set(missingTokens)].join(', ')}`
    );
  }

  // Final defensive check: ensure no placeholder tokens survived
  for (let i = 0; i < resolvedBlocks.length; i++) {
    const body = resolvedBlocks[i]?.body;
    if (typeof body === 'string' && body.includes('{{INLINE_IMAGE:')) {
      throw new Error(
        `Leftover {{INLINE_IMAGE:...}} token detected in resolved blocks[${i}] of "${article.slug}"`
      );
    }
  }

  return resolvedBlocks;
}

function extractMarkdownImageUrls(blocks) {
  const urls = [];
  for (const block of blocks || []) {
    if (typeof block?.body !== 'string') continue;
    let m;
    const re = new RegExp(MARKDOWN_IMAGE_URL_RE.source, 'g');
    while ((m = re.exec(block.body)) !== null) {
      urls.push(m[1]);
    }
  }
  return urls;
}

function normalizeIsoDate(raw) {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

/**
 * Build the verified Strapi v5 REST API payload for POST /api/articles and PUT /api/articles/:documentId.
 *
 * Verified against Strapi 5.40.0 core internals:
 * - `date` (type: datetime) stores the original WordPress publication timestamp independently
 *   of Strapi's system `publishedAt` (which Strapi v5 overwrites on every publish/re-publish).
 * - `cover` (type: media) expects the numeric `id` from `plugin::upload.file`.
 * - `author` / `mainCategory` (manyToOne relations) use LongHand `{ documentId }` to avoid the
 *   Strapi v5 `map-relation.js` `isNumeric()` quirk when a `documentId` begins with a digit.
 * - `categories` (unidirectional oneToMany relation) uses `{ set: [{ documentId }, ...] }`
 *   for idempotent full-set assignment on both POST and PUT.
 * - `createdAt` is rejected by Strapi v5 `validateInput` as non-writable (omitted).
 * - `publishedAt` is stripped by `draftAndPublish.filterDataPublishedAt` and stamped with
 *   `new Date()` on publish via `?status=published` (omitted from body).
 */
function buildStrapiArticlePayload(
  article,
  { coverId, authorDocumentId, mainCategoryDocumentId, categoryDocumentIds, blocks }
) {
  const uniqueCategoryDocIds = [...new Set(categoryDocumentIds.filter(Boolean))];
  if (mainCategoryDocumentId && !uniqueCategoryDocIds.includes(mainCategoryDocumentId)) {
    uniqueCategoryDocIds.unshift(mainCategoryDocumentId);
  }

  const editorialDate = normalizeIsoDate(article.publishedAt || article.createdAt);

  const data = {
    title: article.title,
    slug: normalizeStrapiUid(article.slug, article.title),
    description: article.description || '',
    author: { documentId: authorDocumentId },
    mainCategory: { documentId: mainCategoryDocumentId },
    categories: {
      set: uniqueCategoryDocIds.map((documentId) => ({ documentId })),
    },
    blocks,
  };

  if (editorialDate) {
    data.date = editorialDate;
  }

  if (coverId !== null && coverId !== undefined) {
    data.cover = coverId;
  }

  return { data };
}

// ---------- Strapi v5 REST API Client ----------

class StrapiProdClient {
  constructor(baseUrl, apiToken) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.apiToken = apiToken || '';
  }

  buildHeaders(extra = {}) {
    const headers = {
      'User-Agent': 'GeekPop-Prod-Batch-Uploader/1.0',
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
          headers: this.buildHeaders(), // Let fetch set multipart Content-Type boundary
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

  async findUploadFileByName(filename) {
    const ext = path.extname(filename);
    const nameWithoutExt = ext ? filename.slice(0, -ext.length) : filename;

    const params = new URLSearchParams();
    params.set('filters[$or][0][name][$eq]', filename);
    params.set('filters[$or][1][name][$eq]', nameWithoutExt);
    params.set('pagination[pageSize]', '25');

    const res = await this.requestJson('GET', `/api/upload/files?${params.toString()}`);
    // Strapi v5 content-api upload `find` returns a raw array (not wrapped in { data })
    const files = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];

    // Prefer exact full-filename match first
    const exactMatch = files.find((f) => f.name === filename);
    if (exactMatch) return exactMatch;

    // Fallback: match base name + matching extension (e.g., files uploaded with nameWithoutExt)
    const extLower = ext.toLowerCase();
    const baseMatch = files.find(
      (f) => f.name === nameWithoutExt && String(f.ext || '').toLowerCase() === extLower
    );
    return baseMatch || null;
  }

  async findArticleBySlug(slug) {
    const q = `filters[slug][$eq]=${encodeURIComponent(slug)}&pagination[pageSize]=5`;
    // Check published first
    const pubRes = await this.requestJson('GET', `/api/articles?${q}&status=published`);
    if (Array.isArray(pubRes?.data) && pubRes.data.length > 0) {
      return { doc: pubRes.data[0], status: 'published' };
    }
    // Check draft so we don't duplicate an unpublished document
    const draftRes = await this.requestJson('GET', `/api/articles?${q}&status=draft`);
    if (Array.isArray(draftRes?.data) && draftRes.data.length > 0) {
      return { doc: draftRes.data[0], status: 'draft' };
    }
    return null;
  }

  async fetchArticleForVerification(slug) {
    const params = new URLSearchParams();
    params.set('filters[slug][$eq]', slug);
    params.set('status', 'published');
    params.set('populate[cover]', 'true');
    params.set('populate[author]', 'true');
    params.set('populate[categories]', 'true');
    params.set('populate[mainCategory]', 'true');
    params.set('populate[blocks][populate]', '*');

    const res = await this.requestJson('GET', `/api/articles?${params.toString()}`);
    const list = Array.isArray(res?.data) ? res.data : [];
    return list[0] || null;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
      // Drain/cancel body to avoid open socket leaks
      if (res.body && typeof res.body.cancel === 'function') {
        await res.body.cancel().catch(() => {});
      }
    }
    return { ok: res.status === 200, status: res.status };
  } catch (err) {
    return { ok: false, status: 0, error: err.message };
  }
}

// ---------- Dry-Run Offline Validation ----------

function runDryRun(batchData, articles, config, batchPath) {
  const batchLabel = batchData.batch || path.basename(batchPath);
  console.log(`\n================ DRY RUN (OFFLINE VALIDATION) ================`);
  console.log(`Target Prod URL: ${config.strapiUrl} (not contacted in --dry-run)`);
  console.log(`Batch:           ${batchLabel} (${articles.length} article(s))`);
  console.log(`Source File:     ${path.relative(REPO_ROOT, batchPath)}`);
  console.log(`Token present:   ${config.apiToken ? `yes (${config.tokenSource})` : 'no (not required for --dry-run)'}\n`);

  let failureCount = 0;
  const allUniqueTaxonomies = new Map();
  let totalCoverFiles = 0;
  let totalInlineFiles = 0;

  for (let i = 0; i < articles.length; i++) {
    const article = articles[i];
    const errors = [];
    const warnings = [];

    if (!article.title || !article.title.trim()) errors.push('Missing article.title');
    if (!article.slug || !article.slug.trim()) errors.push('Missing article.slug');
    if (!STRAPI_UID_RE.test(article.slug || '')) {
      warnings.push(`Article slug "${article.slug}" will be normalized to "${normalizeStrapiUid(article.slug, article.title)}"`);
    }

    // 1. Validate cover image on disk
    if (!article.cover || !article.cover.filename || !article.cover.localPath) {
      errors.push('Missing cover metadata');
    } else {
      const absCover = resolveLocalFilePath(article.cover.localPath);
      if (!fs.existsSync(absCover)) {
        errors.push(`Cover file missing on disk: ${article.cover.localPath}`);
      } else {
        const size = fs.statSync(absCover).size;
        if (size <= 0) errors.push(`Cover file is 0 bytes: ${article.cover.localPath}`);
        else totalCoverFiles++;
      }
    }

    // 2. Validate inline images on disk + simulated URL substitution
    const simulatedUrlMap = new Map();
    for (const img of article.inlineImages || []) {
      const absImg = resolveLocalFilePath(img.localPath);
      if (!img.filename || !img.localPath) {
        errors.push(`Inline image missing filename/localPath: ${JSON.stringify(img)}`);
        continue;
      }
      if (!fs.existsSync(absImg)) {
        errors.push(`Inline image missing on disk: ${img.localPath}`);
      } else {
        const size = fs.statSync(absImg).size;
        if (size <= 0) errors.push(`Inline image is 0 bytes: ${img.localPath}`);
        else totalInlineFiles++;
      }
      simulatedUrlMap.set(
        img.filename.toLowerCase(),
        `${GCS_BUCKET_BASE_URL}/dryrun_hash_${img.filename}`
      );
    }

    // 3. Validate blocksTemplate placeholder resolution
    let resolvedBlocks = [];
    try {
      resolvedBlocks = resolveArticleBlocks(article, simulatedUrlMap);
      if (resolvedBlocks.length === 0) {
        errors.push('Resolved blocks array is empty');
      }
      const embeddedUrls = extractMarkdownImageUrls(resolvedBlocks);
      if (embeddedUrls.length !== (article.inlineImages || []).length) {
        warnings.push(
          `Embedded markdown image count (${embeddedUrls.length}) != inlineImages.length (${(article.inlineImages || []).length})`
        );
      }
    } catch (err) {
      errors.push(err.message);
    }

    // 4. Validate combined categories + tags deduplication
    const expectedMainCatSlug = getExpectedMainCategorySlug(article);
    const mergedCats = buildMergedCategoriesForArticle(article);
    for (const c of mergedCats) {
      allUniqueTaxonomies.set(c.slug.toLowerCase(), c);
    }

    // 5. Build and validate Strapi v5 payload shape
    const samplePayload = buildStrapiArticlePayload(article, {
      coverId: 9999,
      authorDocumentId: 'dryrun-author-doc-id',
      mainCategoryDocumentId: `dryrun-cat-${expectedMainCatSlug}`,
      categoryDocumentIds: mergedCats.map((c) => `dryrun-cat-${c.slug}`),
      blocks: resolvedBlocks,
    });

    if ('createdAt' in samplePayload.data || 'publishedAt' in samplePayload.data) {
      errors.push('Payload must not include non-writable timestamps (createdAt/publishedAt)');
    }
    if (!samplePayload.data.date || !normalizeIsoDate(samplePayload.data.date)) {
      errors.push('Payload missing valid ISO 8601 `date` (from article.publishedAt / article.createdAt)');
    }
    if (!samplePayload.data.mainCategory?.documentId) {
      errors.push('Payload missing mainCategory.documentId');
    }
    if (!Array.isArray(samplePayload.data.categories?.set) || samplePayload.data.categories.set.length === 0) {
      errors.push('Payload missing categories.set array');
    }

    const status = errors.length === 0 ? 'OK' : 'FAIL';
    if (errors.length > 0) failureCount++;

    const wpId = article.wp_id ?? article.wpId ?? 'N/A';
    console.log(
      `[${status}] [${i + 1}/${articles.length}] #${wpId} ${article.slug} | ` +
        `mainCat=${expectedMainCatSlug} | ` +
        `date=${samplePayload.data.date ? samplePayload.data.date.slice(0, 10) : 'MISSING'} | ` +
        `cover=${article.cover?.filename || 'NONE'} | inline=${(article.inlineImages || []).length} | ` +
        `mergedCats=${mergedCats.length} (${(article.categories || []).length} wpCats + ${(article.tags || []).length} wpTags) | ` +
        `blocks=${resolvedBlocks.length}`
    );
    for (const e of errors) console.error(`   ERROR:   ${e}`);
    for (const w of warnings) console.warn(`   WARNING: ${w}`);
  }

  console.log(`\n---------------- DRY RUN SUMMARY ----------------`);
  console.log(`Articles validated:      ${articles.length - failureCount}/${articles.length} OK`);
  console.log(`Media files verified:    ${totalCoverFiles} cover + ${totalInlineFiles} inline = ${totalCoverFiles + totalInlineFiles} files`);
  console.log(`Unique categories+tags:  ${allUniqueTaxonomies.size} (deduplicated across batch)`);
  console.log(`Strapi v5 payload check: POST/PUT /api/articles?status=published`);
  console.log(`  - date:         ISO 8601 datetime (original WordPress publishedAt)`);
  console.log(`  - cover:        numeric upload file id`);
  console.log(`  - author:       { documentId }`);
  console.log(`  - mainCategory: { documentId } (per-article mainCategorySlug, default 'cine')`);
  console.log(`  - categories:   { set: [{ documentId }, ...] }`);
  console.log(`  - blocks:       dynamic zone with live Strapi upload URLs substituted`);
  console.log(`  - timestamps:   system createdAt/publishedAt omitted (original WP date saved to 'date')`);

  if (failureCount > 0) {
    console.error(`\nDRY RUN FAILED with ${failureCount} article error(s).`);
    process.exit(1);
  }
  console.log(`\nDRY RUN PASSED. Ready for live push once STRAPI_PROD_API_TOKEN is configured.`);
}

// ---------- Live Verification ----------

async function verifyArticlesInProd(client, articles) {
  console.log(`\n================ VERIFYING ${articles.length} ARTICLE(S) IN PRODUCTION ================`);
  const results = [];
  const urlCheckCache = new Map(); // url -> { ok, status, error }

  async function verifyMediaUrl(url) {
    if (urlCheckCache.has(url)) return urlCheckCache.get(url);
    const res = await checkUrlHttp200(url);
    urlCheckCache.set(url, res);
    return res;
  }

  for (let i = 0; i < articles.length; i++) {
    const article = articles[i];
    const errors = [];
    const expectedMainCatSlug = getExpectedMainCategorySlug(article);
    const expectedCats = buildMergedCategoriesForArticle(article);
    const expectedSlugs = expectedCats.map((c) => c.slug.toLowerCase());

    let doc = null;
    try {
      doc = await client.fetchArticleForVerification(article.slug);
    } catch (err) {
      errors.push(`Failed to fetch published article: ${err.message}`);
    }

    if (!doc) {
      errors.push(`Published article not found in production for slug "${article.slug}"`);
    } else {
      // 1. Published check
      if (!doc.publishedAt) {
        errors.push(`Article has null publishedAt (not published)`);
      }

      // 1b. Editorial `date` matches original WordPress publishedAt
      const expectedDateIso = normalizeIsoDate(article.publishedAt || article.createdAt);
      const actualDateIso = normalizeIsoDate(doc.date);
      if (!actualDateIso) {
        errors.push(`Missing or invalid custom 'date' field on published article (expected ${expectedDateIso || 'ISO datetime'})`);
      } else if (expectedDateIso && new Date(actualDateIso).getTime() !== new Date(expectedDateIso).getTime()) {
        errors.push(
          `Editorial 'date' mismatch: expected "${expectedDateIso}", got "${actualDateIso}"`
        );
      }

      // 2. mainCategory matches expected mainCategorySlug (default 'cine')
      if (doc.mainCategory?.slug !== expectedMainCatSlug) {
        errors.push(
          `mainCategory mismatch: expected "${expectedMainCatSlug}", got "${doc.mainCategory?.slug || 'null'}"`
        );
      }

      // 3. Author attached
      if (!doc.author || !doc.author.documentId) {
        errors.push(`Missing author relation on published article`);
      }

      // 4. Cover URL returns HTTP 200
      if (!doc.cover || !doc.cover.url) {
        errors.push(`Missing cover image on published article`);
      } else {
        const coverUrl = normalizeUploadedMediaUrl(doc.cover.url);
        const coverRes = await verifyMediaUrl(coverUrl);
        if (!coverRes.ok) {
          errors.push(`Cover URL returned HTTP ${coverRes.status} (${coverRes.error || 'not 200'}): ${coverUrl}`);
        }
      }

      // 5. Blocks & inline image URLs return HTTP 200
      const liveBlocks = Array.isArray(doc.blocks) ? doc.blocks : [];
      if (liveBlocks.length === 0) {
        errors.push(`Published article has 0 blocks`);
      }
      for (const b of liveBlocks) {
        if (typeof b.body === 'string' && b.body.includes('{{INLINE_IMAGE:')) {
          errors.push(`Unreplaced {{INLINE_IMAGE:...}} placeholder found in live block`);
        }
      }

      const liveImgUrls = extractMarkdownImageUrls(liveBlocks);
      const expectedInlineCount = (article.inlineImages || []).length;
      if (liveImgUrls.length < expectedInlineCount) {
        errors.push(
          `Missing inline image URLs in live blocks: found ${liveImgUrls.length}, expected at least ${expectedInlineCount}`
        );
      }

      const uniqueLiveImgUrls = [...new Set(liveImgUrls)];
      for (const imgUrl of uniqueLiveImgUrls) {
        if (!/^https?:\/\//i.test(imgUrl)) {
          errors.push(`Non-absolute inline image URL in live blocks: ${imgUrl}`);
          continue;
        }
        const imgRes = await verifyMediaUrl(imgUrl);
        if (!imgRes.ok) {
          errors.push(`Inline image URL returned HTTP ${imgRes.status} (${imgRes.error || 'not 200'}): ${imgUrl}`);
        }
      }

      // 6. All expected WP categories + WP tags attached in `categories`
      const liveCatSlugs = new Set(
        (doc.categories || []).map((c) => String(c.slug || '').toLowerCase())
      );
      const missingCatSlugs = expectedSlugs.filter((s) => !liveCatSlugs.has(s));
      if (missingCatSlugs.length > 0) {
        errors.push(
          `Missing ${missingCatSlugs.length} expected category/tag slug(s): [${missingCatSlugs.join(', ')}]`
        );
      }
    }

    const passed = errors.length === 0;
    const wpId = article.wp_id ?? article.wpId ?? null;
    results.push({
      wp_id: wpId,
      wpId,
      slug: article.slug,
      documentId: doc?.documentId || null,
      publishedAt: doc?.publishedAt || null,
      passed,
      errors,
    });

    const tag = passed ? 'PASS' : 'FAIL';
    console.log(
      `[${tag}] [${i + 1}/${articles.length}] ${article.slug} ` +
        `(docId=${doc?.documentId || 'N/A'}, date=${doc?.date ? doc.date.slice(0, 10) : 'MISSING'}, ` +
        `mainCat=${doc?.mainCategory?.slug || 'N/A'}, ` +
        `cats=${doc?.categories?.length ?? 0}/${expectedSlugs.length}, ` +
        `inlineImgs=${doc ? extractMarkdownImageUrls(doc.blocks).length : 0}/${(article.inlineImages || []).length})`
    );
    for (const e of errors) console.error(`   VERIFY ERROR: ${e}`);
  }

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.length - passedCount;
  console.log(`\nVerification summary: ${passedCount}/${results.length} PASSED, ${failedCount} FAILED.`);
  return { passedAll: failedCount === 0, passedCount, failedCount, results };
}

// ---------- Inventory Sync ----------

function syncCineInventory(verifiedResults) {
  if (!fs.existsSync(INVENTORY_PATH)) {
    console.warn(`WARNING: Inventory file not found at ${INVENTORY_PATH}; skipping inventory sync.`);
    return 0;
  }

  const inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, 'utf8'));
  const byWpId = new Map();
  const bySlug = new Map();
  for (const item of inventory.articles || []) {
    const itemWpId = item.wp_id ?? item.wpId;
    if (itemWpId !== undefined && itemWpId !== null) {
      byWpId.set(itemWpId, item);
    }
    if (item.slug) {
      bySlug.set(item.slug, item);
    }
  }

  const migratedAt = new Date().toISOString();
  let updatedCount = 0;
  let unmatchedCount = 0;

  for (const r of verifiedResults) {
    if (!r.passed || !r.documentId) continue;
    const rWpId = r.wp_id ?? r.wpId;
    const entry =
      (rWpId !== undefined && rWpId !== null ? byWpId.get(rWpId) : null) ||
      (r.slug ? bySlug.get(r.slug) : null);
    if (!entry) {
      unmatchedCount++;
      continue;
    }
    entry.migrated = true;
    entry.strapiDocumentId = r.documentId;
    entry.migratedAt = migratedAt;
    updatedCount++;
  }

  if (updatedCount === 0) {
    console.log(
      `\nSkipping ${path.relative(REPO_ROOT, INVENTORY_PATH)} sync: 0 verified article(s) matched entries in cine-inventory.json.`
    );
    return 0;
  }

  // Keep summary counts consistent with articles array
  if (inventory.summary && Array.isArray(inventory.articles)) {
    const migratedTotal = inventory.articles.filter((a) => a.migrated).length;
    inventory.summary.alreadyMigratedCineCount = migratedTotal;
    inventory.summary.unmigratedCineCount = inventory.articles.length - migratedTotal;
  }

  const tmpPath = `${INVENTORY_PATH}.tmp`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(inventory, null, 2)}\n`, 'utf8');
  fs.renameSync(tmpPath, INVENTORY_PATH);

  console.log(
    `\nSynced ${updatedCount} verified article(s) to ${path.relative(REPO_ROOT, INVENTORY_PATH)}` +
      (unmatchedCount > 0 ? ` (${unmatchedCount} article(s) not in cine-inventory.json skipped).` : '.')
  );
  console.log(`Run \`node cms/scripts/render-cine-tracker.js\` to refresh project/content-migration-cine.md.`);
  return updatedCount;
}

// ---------- Live Push Pipeline ----------

async function runLivePush(client, batchData, articles, args, batchPath) {
  const batchLabel = batchData.batch || path.basename(batchPath);
  console.log(`\n================ LIVE PUSH TO PRODUCTION STRAPI ================`);
  console.log(`Target Prod URL: ${client.baseUrl}`);
  console.log(`Batch:           ${batchLabel} (${articles.length} article(s))`);
  console.log(`Source File:     ${path.relative(REPO_ROOT, batchPath)}`);
  console.log(`Skip existing:   ${args.skipExisting ? 'yes' : 'no'}`);
  console.log(
    `Note:            Original WordPress dates are persisted to the custom 'date' field (independent of Strapi's system publishedAt).\n`
  );

  // 1. Pre-load all existing categories into cache: slugLower -> category
  console.log(`[Step 1/4] Fetching existing production categories (paginated)...`);
  const existingCategories = await client.fetchAllPaginated('/api/categories');
  const categoryCache = new Map();
  for (const cat of existingCategories) {
    if (cat?.slug) {
      categoryCache.set(String(cat.slug).toLowerCase(), cat);
    }
  }
  console.log(`  Loaded ${categoryCache.size} existing category/tag entries.`);

  // Ensure every needed category + tag (including each article's mainCategorySlug) exists in production
  const neededTaxonomies = new Map();
  for (const article of articles) {
    for (const item of buildMergedCategoriesForArticle(article)) {
      const key = item.slug.toLowerCase();
      if (!neededTaxonomies.has(key)) {
        neededTaxonomies.set(key, item);
      }
    }
  }

  let createdCatCount = 0;
  for (const [slugLower, tax] of neededTaxonomies.entries()) {
    if (categoryCache.has(slugLower)) continue;
    try {
      const created = await client.requestJson('POST', '/api/categories', {
        data: {
          name: tax.name,
          slug: tax.slug,
        },
      });
      const catDoc = created?.data;
      if (!catDoc?.documentId) {
        throw new Error(`Unexpected response creating category "${tax.slug}": ${JSON.stringify(created)}`);
      }
      categoryCache.set(slugLower, catDoc);
      createdCatCount++;
      console.log(`  + Created category "${tax.name}" (${tax.slug}) [docId=${catDoc.documentId}]`);
    } catch (err) {
      // Handle race/existing UID defensively by re-querying once
      if (err.status === 400) {
        const lookup = await client.requestJson(
          'GET',
          `/api/categories?filters[slug][$eq]=${encodeURIComponent(tax.slug)}`
        );
        const found = lookup?.data?.[0];
        if (found?.documentId) {
          categoryCache.set(slugLower, found);
          console.log(`  = Reused existing category "${found.name}" (${found.slug}) [docId=${found.documentId}]`);
          continue;
        }
      }
      throw err;
    }
  }
  console.log(`  Categories ready: ${neededTaxonomies.size} required (${createdCatCount} newly created).`);

  for (const article of articles) {
    const expectedMainCatSlug = getExpectedMainCategorySlug(article);
    const mainCat = categoryCache.get(expectedMainCatSlug.toLowerCase());
    if (!mainCat?.documentId) {
      throw new Error(
        `Critical: mainCategory "${expectedMainCatSlug}" for article "${article.slug}" not found or failed to create in production Strapi.`
      );
    }
  }

  // 2. Pre-load authors into cache: nameLower -> author
  console.log(`\n[Step 2/4] Fetching existing production authors...`);
  const existingAuthors = await client.fetchAllPaginated('/api/authors');
  const authorCache = new Map();
  for (const author of existingAuthors) {
    if (author?.name) {
      authorCache.set(String(author.name).trim().toLowerCase(), author);
    }
  }
  console.log(`  Loaded ${authorCache.size} existing author(s).`);

  async function ensureAuthor(authorInfo) {
    const name = String(authorInfo?.name || 'Elian Aguilar').trim();
    const key = name.toLowerCase();
    if (authorCache.has(key)) return authorCache.get(key);

    const payload = {
      data: {
        name,
        ...(authorInfo?.email ? { email: authorInfo.email } : {}),
      },
    };
    const created = await client.requestJson('POST', '/api/authors', payload);
    const authorDoc = created?.data;
    if (!authorDoc?.documentId) {
      throw new Error(`Failed to create author "${name}": ${JSON.stringify(created)}`);
    }
    authorCache.set(key, authorDoc);
    console.log(`  + Created author "${name}" [docId=${authorDoc.documentId}]`);
    return authorDoc;
  }

  // 3. Idempotent media upload helper with in-run cache
  const mediaCache = new Map(); // filenameLower -> uploadedFile

  async function ensureMediaUploaded({ filename, localPath, alt = '', caption = '' }) {
    const key = filename.toLowerCase();
    if (mediaCache.has(key)) {
      return { file: mediaCache.get(key), status: 'cached' };
    }

    // Check production Media Library first (idempotency)
    const existing = await client.findUploadFileByName(filename);
    if (existing && existing.id && existing.url) {
      const normalized = { ...existing, url: normalizeUploadedMediaUrl(existing.url) };
      mediaCache.set(key, normalized);
      return { file: normalized, status: 'reused' };
    }

    const absPath = resolveLocalFilePath(localPath);
    if (!absPath || !fs.existsSync(absPath)) {
      throw new Error(`Media file not found on disk: ${localPath}`);
    }
    const stat = fs.statSync(absPath);
    if (stat.size <= 0) {
      throw new Error(`Media file is empty (0 bytes): ${localPath}`);
    }

    const ext = path.extname(filename);
    const nameWithoutExt = ext ? filename.slice(0, -ext.length) : filename;
    const uploaded = await client.uploadMultipartFile(absPath, filename, {
      name: filename,
      alternativeText: (alt || nameWithoutExt).slice(0, 255),
      caption: (caption || '').slice(0, 255),
    });

    const normalized = { ...uploaded, url: normalizeUploadedMediaUrl(uploaded.url) };
    mediaCache.set(key, normalized);
    return { file: normalized, status: 'uploaded' };
  }

  // 4. Process each article
  console.log(`\n[Step 3/4] Uploading media & pushing ${articles.length} article(s)...`);
  const pushOutcomes = [];

  for (let i = 0; i < articles.length; i++) {
    const article = articles[i];
    const wpId = article.wp_id ?? article.wpId ?? 'N/A';
    const expectedMainCatSlug = getExpectedMainCategorySlug(article);
    console.log(
      `\n[${i + 1}/${articles.length}] WP #${wpId}: "${article.title}" (${article.slug}) [mainCategory=${expectedMainCatSlug}]`
    );

    // Check existing article
    const existingArticle = await client.findArticleBySlug(article.slug);
    if (existingArticle && args.skipExisting) {
      console.log(
        `  -> SKIPPED (--skip-existing): already exists [docId=${existingArticle.doc.documentId}, status=${existingArticle.status}]`
      );
      pushOutcomes.push({
        wp_id: article.wp_id ?? article.wpId ?? null,
        slug: article.slug,
        action: 'skipped',
        documentId: existingArticle.doc.documentId,
      });
      continue;
    }

    // 4a. Upload cover image
    let coverFile = null;
    if (article.cover && article.cover.filename && article.cover.localPath) {
      const coverRes = await ensureMediaUploaded({
        filename: article.cover.filename,
        localPath: article.cover.localPath,
        alt: article.cover.alt || article.title,
        caption: '',
      });
      coverFile = coverRes.file;
      console.log(
        `  Cover [${coverRes.status}]: id=${coverFile.id} url=${coverFile.url}`
      );
    } else {
      console.warn(`  WARNING: Article "${article.slug}" has no cover metadata`);
    }

    // 4b. Upload every inline image & build filename -> live URL map
    const inlineUrlMap = new Map();
    for (const img of article.inlineImages || []) {
      const imgRes = await ensureMediaUploaded({
        filename: img.filename,
        localPath: img.localPath,
        alt: img.alt || '',
        caption: img.caption || '',
      });
      inlineUrlMap.set(img.filename.toLowerCase(), imgRes.file.url);
      console.log(
        `  Inline [${imgRes.status}]: ${img.filename} -> id=${imgRes.file.id} url=${imgRes.file.url}`
      );
    }

    // 4c. Substitute {{INLINE_IMAGE:<filename>}} tokens with exact live URLs
    const resolvedBlocks = resolveArticleBlocks(article, inlineUrlMap);

    // 4d. Resolve author, mainCategory, & combined categories+tags documentIds
    const authorDoc = await ensureAuthor(article.author);
    const mainCategoryDoc = categoryCache.get(expectedMainCatSlug.toLowerCase());
    if (!mainCategoryDoc?.documentId) {
      throw new Error(`Missing cached mainCategory documentId for "${expectedMainCatSlug}"`);
    }
    const mergedCats = buildMergedCategoriesForArticle(article);
    const categoryDocIds = mergedCats.map((c) => {
      const cached = categoryCache.get(c.slug.toLowerCase());
      if (!cached?.documentId) {
        throw new Error(`Missing cached category documentId for "${c.slug}"`);
      }
      return cached.documentId;
    });

    // 4e. Build Strapi v5 REST payload and POST or PUT
    const payload = buildStrapiArticlePayload(article, {
      coverId: coverFile ? coverFile.id : null,
      authorDocumentId: authorDoc.documentId,
      mainCategoryDocumentId: mainCategoryDoc.documentId,
      categoryDocumentIds: categoryDocIds,
      blocks: resolvedBlocks,
    });

    let savedDoc;
    let action;
    if (existingArticle) {
      const res = await client.requestJson(
        'PUT',
        `/api/articles/${encodeURIComponent(existingArticle.doc.documentId)}?status=published`,
        payload
      );
      savedDoc = res?.data;
      action = 'updated';
    } else {
      const res = await client.requestJson('POST', '/api/articles?status=published', payload);
      savedDoc = res?.data;
      action = 'created';
    }

    if (!savedDoc?.documentId) {
      throw new Error(
        `Unexpected response after ${action} article "${article.slug}": ${JSON.stringify(savedDoc)}`
      );
    }

    console.log(
      `  -> ${action.toUpperCase()} & PUBLISHED: docId=${savedDoc.documentId} | ` +
        `date=${savedDoc.date || payload.data.date || 'N/A'} | ` +
        `mainCategory=${expectedMainCatSlug} | categories=${categoryDocIds.length} | blocks=${resolvedBlocks.length}`
    );

    pushOutcomes.push({
      wp_id: article.wp_id ?? article.wpId ?? null,
      slug: article.slug,
      action,
      documentId: savedDoc.documentId,
    });
  }

  // 5. Post-push verification
  console.log(`\n[Step 4/4] Running post-push verification against production Strapi...`);
  const verification = await verifyArticlesInProd(client, articles);

  // 6. Sync cms/data/cine-inventory.json for verified articles
  const passedResults = verification.results.filter((r) => r.passed);
  if (passedResults.length > 0) {
    syncCineInventory(passedResults);
  }

  console.log(`\n================ PUSH SUMMARY ================`);
  const createdCount = pushOutcomes.filter((o) => o.action === 'created').length;
  const updatedCount = pushOutcomes.filter((o) => o.action === 'updated').length;
  const skippedCount = pushOutcomes.filter((o) => o.action === 'skipped').length;
  console.log(`Articles processed: ${pushOutcomes.length} (created=${createdCount}, updated=${updatedCount}, skipped=${skippedCount})`);
  console.log(`Verification:       ${verification.passedCount}/${verification.results.length} PASSED`);

  if (!verification.passedAll) {
    process.exitCode = 1;
  }
}

// ---------- Main Entry Point ----------

function resolveBatchFilePath(fileArg) {
  if (path.isAbsolute(fileArg)) return fileArg;
  const fromCwd = path.resolve(process.cwd(), fileArg);
  if (fs.existsSync(fromCwd)) return fromCwd;
  const fromRepoRoot = path.resolve(REPO_ROOT, fileArg);
  if (fs.existsSync(fromRepoRoot)) return fromRepoRoot;
  return fromCwd;
}

async function main() {
  const args = parseArgs(process.argv);
  if (args.help) {
    printUsage();
    process.exit(0);
  }
  if (args.batch && args.file) {
    printUsage();
    throw new Error('Cannot specify both --batch=<N> and --file=<path>. Choose one.');
  }
  if (!args.batch && !args.file) {
    printUsage();
    throw new Error('Missing required flag: --batch=<N> or --file=<path>');
  }

  const config = loadConfig(args);
  let batchPath;
  if (args.file) {
    batchPath = resolveBatchFilePath(args.file);
    if (!fs.existsSync(batchPath)) {
      throw new Error(`Batch file not found: ${batchPath}`);
    }
  } else {
    const batchPadded = String(args.batch).padStart(2, '0');
    batchPath = path.join(BATCHES_DIR, `batch-${batchPadded}.json`);
    if (!fs.existsSync(batchPath)) {
      throw new Error(
        `Batch file not found: ${batchPath}\n` +
          `Run \`node cms/scripts/extract-cine-batch.js --batch=${args.batch}\` first.`
      );
    }
  }

  const batchData = JSON.parse(fs.readFileSync(batchPath, 'utf8'));
  let articles = Array.isArray(batchData.articles) ? batchData.articles : [];

  if (args.slug) {
    articles = articles.filter((a) => a.slug === args.slug);
    if (articles.length === 0) {
      throw new Error(`No article with slug "${args.slug}" found in ${path.basename(batchPath)}`);
    }
  }
  if (args.limit !== null) {
    articles = articles.slice(0, args.limit);
  }
  if (articles.length === 0) {
    throw new Error(`Batch file ${path.basename(batchPath)} contains 0 articles to process.`);
  }

  if (args.dryRun) {
    runDryRun(batchData, articles, config, batchPath);
    return;
  }

  const client = new StrapiProdClient(config.strapiUrl, config.apiToken);

  if (args.verifyOnly) {
    if (!config.apiToken) {
      console.warn(
        `Note: Running --verify-only without STRAPI_PROD_API_TOKEN (using public read endpoints).`
      );
    }
    const verification = await verifyArticlesInProd(client, articles);
    if (!verification.passedAll) {
      process.exitCode = 1;
    }
    return;
  }

  await runLivePush(client, batchData, articles, args, batchPath);
}

main().catch((err) => {
  console.error(`\nFatal error: ${err.message}`);
  process.exit(1);
});
