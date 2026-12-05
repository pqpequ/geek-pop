#!/usr/bin/env node
'use strict';

/**
 * Production Strapi v5 REST API Cleanup Script for Initial Starter/Test Content.
 *
 * Audits and (only when `--execute` is explicitly passed) removes Strapi starter
 * template articles, categories, authors, and media that do not belong to the
 * original Cultura Geek & Pop / Elian Aguilar site.
 *
 * CRITICAL SAFETY GUARANTEES:
 * - Strictly targets PRODUCTION Strapi REST API only (hard-blocks localhost/loopback/non-HTTPS).
 * - Never touches local SQLite or local Strapi.
 * - Never logs or exposes the Strapi API token.
 * - DRY-RUN BY DEFAULT: performs zero writes unless `--execute` is explicitly passed.
 * - Sequential fetching with retry/backoff on HTTP 429/500/502/503/504 for Cloud Run cold starts.
 * - Protects 100% of real Elian / WordPress articles, books, films, editorial categories,
 *   WP tags, `Elian Aguilar` + `perfil*` avatars, and ANY media referenced by kept articles,
 *   kept authors, or `global`/`about` single types.
 * - In `--execute` mode: deletes starter articles FIRST, then RE-SCANS live references
 *   from production Strapi before deleting any category, author, or media file, followed
 *   by a full post-cleanup integrity verification pass.
 *
 * Usage:
 *   node cms/scripts/cleanup-strapi-test-content-prod.js               # Dry-run audit (default)
 *   node cms/scripts/cleanup-strapi-test-content-prod.js --dry-run     # Dry-run audit (explicit)
 *   node cms/scripts/cleanup-strapi-test-content-prod.js --execute     # Execute cleanup + verify
 */

const fs = require('fs');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '../..');
const CMS_DIR = path.resolve(__dirname, '..');
const ROOT_ENV_PROD_PATH = path.join(REPO_ROOT, '.env.prod');
const ENV_PROD_LOCAL_PATH = path.join(CMS_DIR, '.env.production.local');
const STARTER_DATA_PATH = path.join(CMS_DIR, 'data', 'data.json');
const INVENTORY_PATH = path.join(CMS_DIR, 'data', 'cine-inventory.json');
const LATEST_10_PATH = path.join(CMS_DIR, 'data', 'latest-10-articles.json');

const DEFAULT_PROD_URL = 'https://geek-pop-cms-jnhshd7swa-uc.a.run.app';

// Real Elian books, films & portfolio articles unconditionally protected
const PROTECTED_ELIAN_ARTICLE_SLUGS = new Set([
  'cine-superheroico-adaptacion-de-comics-americanos',
  'buenos-aires-rojo-sangre-20-anos-de-cine-hemoglobina-y-autogestion',
  'crianza-consciente-guia-practica-era-digital',
  'rojo-sangre-10-anos-a-puro-genero',
  'sangre-negra-aldo-knodell-debe-morir',
]);

// Editorial categories from project/sitemap.md + canonical seeds unconditionally protected
const PROTECTED_EDITORIAL_CATEGORIES = new Set([
  'cine',
  'resenas',
  'medios-digitales',
  'libros',
  'periodismo',
  'cultura-pop',
  'analisis',
  'comics',
  'podcast',
  'series',
  'entrevistas',
  'animacion',
  'videojuegos',
  'streaming',
  'eventos',
  'teatro',
  'documental',
  'ficcion',
  'sociedad',
]);

// Known Strapi starter template media filename stems (only deleted if strictly unreferenced!)
const STARTER_MEDIA_STEMS = [
  'coffee-art',
  'coffee-beans',
  'beautiful-picture',
  'a-bug-is-becoming-a-meme',
  'default-image',
  'the-internet-s-own-boy',
  'this-shrimp-is-awesome',
  'we-love-pizza',
  'what-s-inside-a-black-hole',
  'david-doe',
  'daviddoe@strapi',
  'daviddoe_strapi',
  'daviddoe@strapi.io',
  'daviddoe_strapi_io',
  'sarah-baker',
  'sarahbaker@strapi',
  'sarahbaker_strapi',
  'sarahbaker@strapi.io',
  'sarahbaker_strapi_io',
  'favicon',
];

const MARKDOWN_IMAGE_URL_RE = /!\[(?:\\.|[^\]\\])*\]\(([^)\s]+)\)/g;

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

  if (!apiToken) {
    throw new Error(
      `Missing STRAPI_PROD_API_TOKEN.\n` +
        `Provide it via STRAPI_PROD_API_TOKEN / STRAPI_API_TOKEN env var, or in:\n` +
        `  - ${ROOT_ENV_PROD_PATH}\n` +
        `  - ${ENV_PROD_LOCAL_PATH}\n`
    );
  }

  return {
    strapiUrl: rawUrl,
    apiToken,
    tokenSource,
    execute: args.execute,
  };
}

// ---------- CLI Parsing ----------

function printUsage() {
  console.log(`Usage:
  node cms/scripts/cleanup-strapi-test-content-prod.js [options]

Options:
  --dry-run   Read-only audit of production Strapi (default when --execute is omitted)
  --execute   Actually delete verified starter/test content and run post-cleanup verification
  --help, -h  Show this help message
`);
}

function parseArgs(argv) {
  const args = {
    execute: false,
    dryRun: true,
    help: false,
  };
  for (const arg of argv.slice(2)) {
    if (arg === '--help' || arg === '-h') args.help = true;
    else if (arg === '--dry-run') {
      args.dryRun = true;
      args.execute = false;
    } else if (arg === '--execute') {
      args.execute = true;
      args.dryRun = false;
    } else {
      throw new Error(`Unknown CLI argument: "${arg}". Run with --help for usage.`);
    }
  }
  return args;
}

// ---------- Reference Knowledge Base Loader ----------

function loadReferenceSets() {
  // 1. Strapi starter template seed (`cms/data/data.json`)
  const starterArticleSlugs = new Set();
  const starterCategorySlugs = new Set();
  const starterAuthorNames = new Set();
  const starterAuthorEmails = new Set();
  const starterMediaStems = new Set(STARTER_MEDIA_STEMS.map((s) => s.toLowerCase()));

  if (fs.existsSync(STARTER_DATA_PATH)) {
    const starter = JSON.parse(fs.readFileSync(STARTER_DATA_PATH, 'utf8'));
    for (const a of starter.articles || []) {
      if (a?.slug) {
        starterArticleSlugs.add(String(a.slug).toLowerCase());
        starterMediaStems.add(String(a.slug).toLowerCase());
      }
      for (const b of a?.blocks || []) {
        if (typeof b?.file === 'string') {
          starterMediaStems.add(stripExt(b.file).toLowerCase());
        }
        if (Array.isArray(b?.files)) {
          for (const fn of b.files) {
            if (typeof fn === 'string') starterMediaStems.add(stripExt(fn).toLowerCase());
          }
        }
      }
    }
    for (const c of starter.categories || []) {
      if (c?.slug) starterCategorySlugs.add(String(c.slug).toLowerCase());
    }
    for (const au of starter.authors || []) {
      if (au?.name) starterAuthorNames.add(String(au.name).trim().toLowerCase());
      if (au?.email) starterAuthorEmails.add(String(au.email).trim().toLowerCase());
      if (typeof au?.avatar === 'string') starterMediaStems.add(stripExt(au.avatar).toLowerCase());
    }
    for (const b of starter.about?.blocks || []) {
      if (typeof b?.file === 'string') starterMediaStems.add(stripExt(b.file).toLowerCase());
    }
  }

  // 2. Real WordPress articles, categories, and tags (`cms/data/cine-inventory.json` + `latest-10-articles.json`)
  const protectedArticleSlugs = new Set([...PROTECTED_ELIAN_ARTICLE_SLUGS]);
  const protectedCategorySlugs = new Set([...PROTECTED_EDITORIAL_CATEGORIES]);

  if (fs.existsSync(INVENTORY_PATH)) {
    const inv = JSON.parse(fs.readFileSync(INVENTORY_PATH, 'utf8'));
    for (const a of inv.articles || []) {
      if (a?.slug) protectedArticleSlugs.add(String(a.slug).toLowerCase());
      for (const c of a?.categories || []) {
        if (c?.slug) protectedCategorySlugs.add(String(c.slug).toLowerCase());
      }
      for (const t of a?.tags || []) {
        if (t?.slug) protectedCategorySlugs.add(String(t.slug).toLowerCase());
      }
    }
  }

  if (fs.existsSync(LATEST_10_PATH)) {
    const latest10 = JSON.parse(fs.readFileSync(LATEST_10_PATH, 'utf8'));
    for (const a of Array.isArray(latest10) ? latest10 : []) {
      if (a?.slug) protectedArticleSlugs.add(String(a.slug).toLowerCase());
      for (const c of a?.categories || []) {
        if (c?.slug) protectedCategorySlugs.add(String(c.slug).toLowerCase());
      }
    }
  }

  return {
    starterArticleSlugs,
    starterCategorySlugs,
    starterAuthorNames,
    starterAuthorEmails,
    starterMediaStems,
    protectedArticleSlugs,
    protectedCategorySlugs,
  };
}

function stripExt(filename) {
  return String(filename || '').replace(/\.[^/.]+$/, '');
}

function normalizeForStemMatch(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9@]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isStarterMediaFile(file, starterMediaStems) {
  const nameRaw = String(file?.name || '').toLowerCase();
  const nameStem = stripExt(nameRaw);
  const hashRaw = String(file?.hash || '').toLowerCase();
  const normName = normalizeForStemMatch(nameStem);
  const normHash = normalizeForStemMatch(hashRaw);

  for (const stem of starterMediaStems) {
    const normStem = normalizeForStemMatch(stem);
    if (!normStem) continue;
    if (
      nameStem === stem ||
      normName === normStem ||
      normName.startsWith(`${normStem}-`) ||
      normHash === normStem ||
      normHash.startsWith(`${normStem}-`)
    ) {
      return stem;
    }
  }
  return null;
}

function isProtectedProfileMedia(file) {
  const nameLower = String(file?.name || '').toLowerCase();
  const hashLower = String(file?.hash || '').toLowerCase();
  return nameLower.startsWith('perfil') || hashLower.startsWith('perfil');
}

function extractMarkdownImageUrls(blocks) {
  const urls = [];
  for (const b of blocks || []) {
    if (typeof b?.body !== 'string') continue;
    const re = new RegExp(MARKDOWN_IMAGE_URL_RE.source, 'g');
    let m;
    while ((m = re.exec(b.body)) !== null) {
      urls.push(m[1]);
    }
  }
  return urls;
}

// ---------- Resilient Sequential Strapi v5 REST Client ----------

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class StrapiProdClient {
  constructor(baseUrl, apiToken) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.apiToken = apiToken || '';
  }

  buildHeaders(extra = {}) {
    const headers = {
      'User-Agent': 'GeekPop-Prod-Starter-Cleanup/1.0',
      Accept: 'application/json',
      ...extra,
    };
    if (this.apiToken) {
      headers.Authorization = `Bearer ${this.apiToken}`;
    }
    return headers;
  }

  async requestJson(method, endpoint, body = null, { retries = 5, timeoutMs = 45000 } = {}) {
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
            const backoffMs = attempt * 2000;
            console.warn(
              `  [retry ${attempt}/${retries}] ${method} ${endpoint} returned HTTP ${res.status}; waiting ${backoffMs}ms...`
            );
            await sleep(backoffMs);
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
        const backoffMs = attempt * 2000;
        console.warn(
          `  [retry ${attempt}/${retries}] ${method} ${endpoint} error (${err.message}); waiting ${backoffMs}ms...`
        );
        await sleep(backoffMs);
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

  async fetchSingleTypeSafe(endpoint) {
    try {
      const res = await this.requestJson('GET', endpoint);
      return res?.data || null;
    } catch (err) {
      if (err.status === 404 || err.status === 403) return null;
      throw err;
    }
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

// ---------- Production State Snapshot (Strictly Sequential) ----------

async function fetchProductionState(client) {
  const articlePopulate =
    'populate[cover]=true&populate[author]=true&populate[categories]=true&populate[mainCategory]=true&populate[blocks][populate]=*';

  console.log(`  1/6 Fetching published articles...`);
  const publishedArticles = await client.fetchAllPaginated(
    `/api/articles?status=published&${articlePopulate}`
  );
  console.log(`      -> ${publishedArticles.length} published article(s)`);

  console.log(`  2/6 Fetching draft articles...`);
  const draftArticles = await client.fetchAllPaginated(
    `/api/articles?status=draft&${articlePopulate}`
  );
  console.log(`      -> ${draftArticles.length} draft article(s)`);

  console.log(`  3/6 Fetching categories...`);
  const categories = await client.fetchAllPaginated('/api/categories');
  console.log(`      -> ${categories.length} category/tag record(s)`);

  console.log(`  4/6 Fetching authors...`);
  const authors = await client.fetchAllPaginated('/api/authors?populate[avatar]=true');
  console.log(`      -> ${authors.length} author(s)`);

  console.log(`  5/6 Fetching single types (global, about)...`);
  const globalDoc = await client.fetchSingleTypeSafe(
    '/api/global?populate[favicon]=true&populate[defaultSeo][populate][shareImage]=true'
  );
  const aboutDoc = await client.fetchSingleTypeSafe('/api/about?populate[blocks][populate]=*');
  console.log(`      -> global=${globalDoc ? 'present' : 'absent'}, about=${aboutDoc ? 'present' : 'absent'}`);

  console.log(`  6/6 Fetching Media Library files...`);
  const mediaFiles = await client.fetchAllUploadFiles();
  console.log(`      -> ${mediaFiles.length} media file(s)`);

  // Merge articles by documentId so draft-only starter docs are also visible
  const articlesByDocId = new Map();
  for (const a of publishedArticles) {
    articlesByDocId.set(a.documentId, {
      documentId: a.documentId,
      slug: a.slug,
      title: a.title,
      published: a,
      draft: null,
    });
  }
  for (const a of draftArticles) {
    const existing = articlesByDocId.get(a.documentId);
    if (existing) {
      existing.draft = a;
    } else {
      articlesByDocId.set(a.documentId, {
        documentId: a.documentId,
        slug: a.slug,
        title: a.title,
        published: null,
        draft: a,
      });
    }
  }

  return {
    publishedArticles,
    draftArticles,
    articleDocs: [...articlesByDocId.values()],
    categories,
    authors,
    globalDoc,
    aboutDoc,
    mediaFiles,
  };
}

// ---------- Reference Extraction ----------

function collectMediaRefsFromArticleVersion(article, mediaIdMap, mediaUrlSet) {
  if (!article) return;
  const label = `article:${article.slug}`;
  const addId = (id, field) => {
    if (typeof id !== 'number') return;
    if (!mediaIdMap.has(id)) mediaIdMap.set(id, []);
    mediaIdMap.get(id).push(`${label}.${field}`);
  };

  addId(article.cover?.id, 'cover');
  for (const b of article.blocks || []) {
    if (b?.__component === 'shared.media') addId(b.file?.id, 'blocks.media');
    if (b?.__component === 'shared.slider' && Array.isArray(b.files)) {
      for (const f of b.files) addId(f?.id, 'blocks.slider');
    }
  }
  for (const url of extractMarkdownImageUrls(article.blocks || [])) {
    mediaUrlSet.add(url);
  }
}

function collectReferences(articleDocs, keptAuthors, globalDoc, aboutDoc) {
  const referencedCategoryDocIds = new Map(); // docId -> [article slugs]
  const referencedAuthorDocIds = new Map(); // docId -> [article slugs]
  const referencedMediaIds = new Map(); // numeric id -> [reasons]
  const referencedMediaUrls = new Set();

  const addRef = (map, key, val) => {
    if (!key) return;
    if (!map.has(key)) map.set(key, []);
    const list = map.get(key);
    if (!list.includes(val)) list.push(val);
  };

  for (const doc of articleDocs) {
    for (const ver of [doc.published, doc.draft].filter(Boolean)) {
      if (ver.mainCategory?.documentId) {
        addRef(referencedCategoryDocIds, ver.mainCategory.documentId, doc.slug);
      }
      for (const c of ver.categories || []) {
        if (c?.documentId) addRef(referencedCategoryDocIds, c.documentId, doc.slug);
      }
      if (ver.author?.documentId) {
        addRef(referencedAuthorDocIds, ver.author.documentId, doc.slug);
      }
      collectMediaRefsFromArticleVersion(ver, referencedMediaIds, referencedMediaUrls);
    }
  }

  for (const au of keptAuthors || []) {
    if (typeof au?.avatar?.id === 'number') {
      addRef(referencedMediaIds, au.avatar.id, `author:${au.name}`);
    }
  }

  if (globalDoc) {
    if (typeof globalDoc.favicon?.id === 'number') {
      addRef(referencedMediaIds, globalDoc.favicon.id, 'global.favicon');
    }
    if (typeof globalDoc.defaultSeo?.shareImage?.id === 'number') {
      addRef(referencedMediaIds, globalDoc.defaultSeo.shareImage.id, 'global.defaultSeo.shareImage');
    }
  }

  if (aboutDoc) {
    for (const b of aboutDoc.blocks || []) {
      if (b?.__component === 'shared.media' && typeof b.file?.id === 'number') {
        addRef(referencedMediaIds, b.file.id, 'about.blocks.media');
      }
      if (b?.__component === 'shared.slider' && Array.isArray(b.files)) {
        for (const f of b.files) {
          if (typeof f?.id === 'number') addRef(referencedMediaIds, f.id, 'about.blocks.slider');
        }
      }
    }
    for (const url of extractMarkdownImageUrls(aboutDoc.blocks || [])) {
      referencedMediaUrls.add(url);
    }
  }

  return {
    referencedCategoryDocIds,
    referencedAuthorDocIds,
    referencedMediaIds,
    referencedMediaUrls,
  };
}

function isMediaReferencedByUrl(file, referencedMediaUrls) {
  if (!file || referencedMediaUrls.size === 0) return false;
  const candidateUrls = new Set();
  if (file.url) candidateUrls.add(file.url);
  for (const fmt of Object.values(file.formats || {})) {
    if (fmt?.url) candidateUrls.add(fmt.url);
  }
  for (const u of candidateUrls) {
    if (referencedMediaUrls.has(u)) return true;
  }
  // Also check by unique Strapi file hash embedded in any markdown URL
  if (file.hash && file.hash.length >= 6) {
    for (const u of referencedMediaUrls) {
      if (u.includes(file.hash)) return true;
    }
  }
  return false;
}

// ---------- Classification Engine ----------

function classifyProductionState(state, refs) {
  // 1. Classify Articles
  const articlesDelete = [];
  const articlesProtect = [];
  const articlesReview = [];

  for (const doc of state.articleDocs) {
    const slugLower = String(doc.slug || '').toLowerCase();
    if (refs.protectedArticleSlugs.has(slugLower)) {
      articlesProtect.push({ doc, reason: 'real-site-article' });
    } else if (refs.starterArticleSlugs.has(slugLower)) {
      articlesDelete.push({ doc, reason: 'strapi-starter-template (data.json)' });
    } else {
      articlesReview.push({
        doc,
        reason: 'not in cine-inventory/protected list and not in starter data.json',
      });
    }
  }

  const keptArticleDocs = [...articlesProtect, ...articlesReview].map((x) => x.doc);
  const deletedArticleDocs = articlesDelete.map((x) => x.doc);

  // Compute references from DELETED starter articles (to identify starter-only media)
  const deletedArticleRefs = collectReferences(deletedArticleDocs, [], null, null);

  // Compute references from KEPT articles (for author & category classification)
  const keptArticleOnlyRefs = collectReferences(keptArticleDocs, [], state.globalDoc, state.aboutDoc);

  // 2. Classify Authors
  const authorsDelete = [];
  const authorsProtect = [];
  const authorsReview = [];

  for (const au of state.authors) {
    const nameLower = String(au.name || '').trim().toLowerCase();
    const emailLower = String(au.email || '').trim().toLowerCase();
    const keptRefs = keptArticleOnlyRefs.referencedAuthorDocIds.get(au.documentId) || [];

    if (nameLower === 'elian aguilar') {
      authorsProtect.push({ author: au, reason: 'primary-site-author', refCount: keptRefs.length });
    } else if (
      refs.starterAuthorNames.has(nameLower) ||
      (emailLower && refs.starterAuthorEmails.has(emailLower))
    ) {
      if (keptRefs.length === 0) {
        authorsDelete.push({ author: au, reason: 'strapi-starter-author (0 remaining refs)' });
      } else {
        authorsReview.push({
          author: au,
          reason: `starter author still referenced by ${keptRefs.length} kept article(s): [${keptRefs.join(', ')}]`,
        });
      }
    } else if (keptRefs.length > 0) {
      authorsProtect.push({ author: au, reason: `referenced by ${keptRefs.length} kept article(s)`, refCount: keptRefs.length });
    } else {
      authorsReview.push({ author: au, reason: 'non-starter author with 0 article refs' });
    }
  }

  const keptAuthors = [...authorsProtect, ...authorsReview].map((x) => x.author);
  const deletedAuthors = authorsDelete.map((x) => x.author);

  // Full references after keeping KEPT articles + KEPT authors + global + about
  const projectedKeptRefs = collectReferences(keptArticleDocs, keptAuthors, state.globalDoc, state.aboutDoc);
  const deletedAuthorMediaIds = new Set(
    deletedAuthors.map((au) => au?.avatar?.id).filter((id) => typeof id === 'number')
  );

  // 3. Classify Categories
  const categoriesDelete = [];
  const categoriesProtect = [];
  const categoriesReview = [];

  for (const cat of state.categories) {
    const slugLower = String(cat.slug || '').toLowerCase();
    const keptRefs = projectedKeptRefs.referencedCategoryDocIds.get(cat.documentId) || [];
    const isStarter = refs.starterCategorySlugs.has(slugLower);
    const isProtectedTax = refs.protectedCategorySlugs.has(slugLower);

    if (isProtectedTax) {
      categoriesProtect.push({ category: cat, reason: 'wp/editorial-taxonomy', refCount: keptRefs.length });
    } else if (isStarter) {
      if (keptRefs.length === 0) {
        categoriesDelete.push({ category: cat, reason: 'strapi-starter-category (0 remaining refs)' });
      } else {
        categoriesReview.push({
          category: cat,
          reason: `starter category still referenced by ${keptRefs.length} kept article(s): [${keptRefs.join(', ')}]`,
        });
      }
    } else if (keptRefs.length === 0) {
      categoriesDelete.push({ category: cat, reason: 'unreferenced non-WP/non-editorial category (0 refs)' });
    } else {
      categoriesReview.push({
        category: cat,
        reason: `non-WP category still referenced by ${keptRefs.length} kept article(s): [${keptRefs.join(', ')}]`,
      });
    }
  }

  // 4. Classify Media Files
  const mediaDelete = [];
  const mediaProtect = [];
  const mediaReview = [];

  for (const file of state.mediaFiles) {
    const idRefs = projectedKeptRefs.referencedMediaIds.get(file.id) || [];
    const urlRefd = isMediaReferencedByUrl(file, projectedKeptRefs.referencedMediaUrls);
    const isPerfil = isProtectedProfileMedia(file);
    const starterStemHit = isStarterMediaFile(file, refs.starterMediaStems);
    const usedByDeletedStarter =
      deletedArticleRefs.referencedMediaIds.has(file.id) || deletedAuthorMediaIds.has(file.id);

    if (idRefs.length > 0 || urlRefd || isPerfil) {
      const reasons = [];
      if (idRefs.length > 0) reasons.push(...idRefs);
      if (urlRefd) reasons.push('blocks.body-url');
      if (isPerfil) reasons.push('perfil-avatar');
      mediaProtect.push({
        file,
        reason: reasons.slice(0, 3).join(', ') + (reasons.length > 3 ? ` (+${reasons.length - 3} more)` : ''),
        starterStemHit,
      });
    } else if (starterStemHit || usedByDeletedStarter) {
      const reason = starterStemHit
        ? `starter media ("${starterStemHit}", 0 remaining refs)`
        : 'referenced only by deleted starter article/author (0 remaining refs)';
      mediaDelete.push({ file, reason });
    } else {
      mediaReview.push({
        file,
        reason: 'unreferenced non-starter media (kept untouched for manual review)',
      });
    }
  }

  return {
    articles: { delete: articlesDelete, protect: articlesProtect, review: articlesReview },
    categories: { delete: categoriesDelete, protect: categoriesProtect, review: categoriesReview },
    authors: { delete: authorsDelete, protect: authorsProtect, review: authorsReview },
    media: { delete: mediaDelete, protect: mediaProtect, review: mediaReview },
  };
}

// ---------- Audit Printer ----------

function printAuditReport(plan, modeLabel) {
  console.log(`\n==================== AUDIT REPORT (${modeLabel}) ====================`);

  // Articles
  console.log(
    `\n[ARTICLES] DELETE=${plan.articles.delete.length} | PROTECT=${plan.articles.protect.length} | REVIEW=${plan.articles.review.length}`
  );
  if (plan.articles.delete.length === 0) {
    console.log(`  (none to delete)`);
  } else {
    for (const x of plan.articles.delete) {
      const statusStr = [x.doc.published ? 'published' : null, x.doc.draft ? 'draft' : null]
        .filter(Boolean)
        .join('+');
      console.log(
        `  - DELETE  docId=${x.doc.documentId} | slug="${x.doc.slug}" | title="${x.doc.title}" [${statusStr}] (${x.reason})`
      );
    }
  }
  for (const x of plan.articles.review) {
    console.log(
      `  ? REVIEW  docId=${x.doc.documentId} | slug="${x.doc.slug}" | title="${x.doc.title}" (${x.reason})`
    );
  }

  // Categories
  console.log(
    `\n[CATEGORIES] DELETE=${plan.categories.delete.length} | PROTECT=${plan.categories.protect.length} | REVIEW=${plan.categories.review.length}`
  );
  if (plan.categories.delete.length === 0) {
    console.log(`  (none to delete)`);
  } else {
    for (const x of plan.categories.delete) {
      console.log(
        `  - DELETE  docId=${x.category.documentId} | slug="${x.category.slug}" | name="${x.category.name}" (${x.reason})`
      );
    }
  }
  for (const x of plan.categories.review) {
    console.log(
      `  ? REVIEW  docId=${x.category.documentId} | slug="${x.category.slug}" | name="${x.category.name}" (${x.reason})`
    );
  }

  // Authors
  console.log(
    `\n[AUTHORS] DELETE=${plan.authors.delete.length} | PROTECT=${plan.authors.protect.length} | REVIEW=${plan.authors.review.length}`
  );
  if (plan.authors.delete.length === 0) {
    console.log(`  (none to delete)`);
  } else {
    for (const x of plan.authors.delete) {
      console.log(
        `  - DELETE  docId=${x.author.documentId} | name="${x.author.name}" | email="${x.author.email || ''}" (${x.reason})`
      );
    }
  }
  for (const x of plan.authors.protect) {
    console.log(
      `  + PROTECT docId=${x.author.documentId} | name="${x.author.name}" (${x.reason}, refs=${x.refCount})`
    );
  }
  for (const x of plan.authors.review) {
    console.log(
      `  ? REVIEW  docId=${x.author.documentId} | name="${x.author.name}" (${x.reason})`
    );
  }

  // Media
  console.log(
    `\n[MEDIA] DELETE=${plan.media.delete.length} | PROTECT=${plan.media.protect.length} | REVIEW=${plan.media.review.length}`
  );
  if (plan.media.delete.length === 0) {
    console.log(`  (none to delete)`);
  } else {
    for (const x of plan.media.delete) {
      console.log(
        `  - DELETE  id=${x.file.id} | name="${x.file.name}" | url="${x.file.url}" (${x.reason})`
      );
    }
  }
  // Highlight any starter-named media that is PROTECTED because it's still referenced (e.g. default-image, favicon, coffee-art)
  const protectedStarterMedia = plan.media.protect.filter((x) => x.starterStemHit);
  if (protectedStarterMedia.length > 0) {
    console.log(`  Starter-named media PROTECTED (still referenced — NOT deleted):`);
    for (const x of protectedStarterMedia) {
      console.log(
        `  + PROTECT id=${x.file.id} | name="${x.file.name}" | url="${x.file.url}" (referenced by: ${x.reason})`
      );
    }
  }
  if (plan.media.review.length > 0) {
    console.log(`  Unreferenced non-starter media FLAGGED FOR REVIEW (NOT auto-deleted):`);
    for (const x of plan.media.review) {
      console.log(
        `  ? REVIEW  id=${x.file.id} | name="${x.file.name}" | url="${x.file.url}" (${x.reason})`
      );
    }
  }
}

// ---------- Execute Cleanup + Post-Cleanup Verification ----------

async function executeCleanup(client, initialPlan, refs) {
  console.log(`\n==================== EXECUTING PRODUCTION CLEANUP ====================`);
  const summary = {
    articlesDeleted: 0,
    categoriesDeleted: 0,
    authorsDeleted: 0,
    mediaDeleted: 0,
    skippedAtSafetyRecheck: 0,
  };

  // Phase 1: Delete starter articles FIRST
  console.log(`\n[Phase 1/5] Deleting ${initialPlan.articles.delete.length} starter article(s)...`);
  for (const item of initialPlan.articles.delete) {
    await client.requestJson(
      'DELETE',
      `/api/articles/${encodeURIComponent(item.doc.documentId)}`
    );
    summary.articlesDeleted++;
    console.log(`  - Deleted article: "${item.doc.title}" (${item.doc.slug}) [docId=${item.doc.documentId}]`);
    await sleep(100);
  }

  // Phase 2: Re-scan LIVE production state after deleting starter articles
  console.log(`\n[Phase 2/5] Re-scanning LIVE production references after article deletion...`);
  const liveState = await fetchProductionState(client);
  const liveRefs = collectReferences(
    liveState.articleDocs,
    liveState.authors,
    liveState.globalDoc,
    liveState.aboutDoc
  );

  // Phase 3: Delete verified-unreferenced categories
  console.log(`\n[Phase 3/5] Deleting ${initialPlan.categories.delete.length} unreferenced category/categories...`);
  for (const item of initialPlan.categories.delete) {
    const docId = item.category.documentId;
    const stillRefd = liveRefs.referencedCategoryDocIds.get(docId) || [];
    if (stillRefd.length > 0) {
      summary.skippedAtSafetyRecheck++;
      console.warn(
        `  ! SAFETY SKIP category "${item.category.slug}" [${docId}]: still referenced by [${stillRefd.join(', ')}]`
      );
      continue;
    }
    await client.requestJson('DELETE', `/api/categories/${encodeURIComponent(docId)}`);
    summary.categoriesDeleted++;
    console.log(`  - Deleted category: "${item.category.name}" (${item.category.slug}) [docId=${docId}]`);
    await sleep(100);
  }

  // Phase 4: Delete verified-unreferenced starter authors
  console.log(`\n[Phase 4/5] Deleting ${initialPlan.authors.delete.length} unreferenced starter author(s)...`);
  for (const item of initialPlan.authors.delete) {
    const docId = item.author.documentId;
    const stillRefd = liveRefs.referencedAuthorDocIds.get(docId) || [];
    if (stillRefd.length > 0) {
      summary.skippedAtSafetyRecheck++;
      console.warn(
        `  ! SAFETY SKIP author "${item.author.name}" [${docId}]: still referenced by [${stillRefd.join(', ')}]`
      );
      continue;
    }
    await client.requestJson('DELETE', `/api/authors/${encodeURIComponent(docId)}`);
    summary.authorsDeleted++;
    console.log(`  - Deleted author: "${item.author.name}" [docId=${docId}]`);
    await sleep(100);
  }

  // Re-collect live media references excluding now-deleted authors!
  const remainingAuthors = liveState.authors.filter(
    (au) => !initialPlan.authors.delete.some((d) => d.author.documentId === au.documentId)
  );
  const postAuthorRefs = collectReferences(
    liveState.articleDocs,
    remainingAuthors,
    liveState.globalDoc,
    liveState.aboutDoc
  );

  // Phase 5: Delete verified-unreferenced starter media files
  console.log(`\n[Phase 5/5] Deleting ${initialPlan.media.delete.length} unreferenced starter media file(s)...`);
  for (const item of initialPlan.media.delete) {
    const f = item.file;
    const idRefs = postAuthorRefs.referencedMediaIds.get(f.id) || [];
    const urlRefd = isMediaReferencedByUrl(f, postAuthorRefs.referencedMediaUrls);
    if (idRefs.length > 0 || urlRefd || isProtectedProfileMedia(f)) {
      summary.skippedAtSafetyRecheck++;
      console.warn(
        `  ! SAFETY SKIP media id=${f.id} ("${f.name}"): still referenced (${idRefs.join(', ') || 'url/perfil'})`
      );
      continue;
    }
    await client.requestJson('DELETE', `/api/upload/files/${encodeURIComponent(f.id)}`);
    summary.mediaDeleted++;
    console.log(`  - Deleted media: id=${f.id} ("${f.name}", url=${f.url})`);
    await sleep(100);
  }

  // Post-Cleanup Verification
  console.log(`\n==================== POST-CLEANUP VERIFICATION ====================`);
  const finalState = await fetchProductionState(client);
  const verifyErrors = [];

  const remainingStarterArticles = finalState.articleDocs.filter((d) =>
    refs.starterArticleSlugs.has(String(d.slug || '').toLowerCase())
  );
  if (remainingStarterArticles.length > 0) {
    verifyErrors.push(
      `${remainingStarterArticles.length} starter article(s) still present: [${remainingStarterArticles.map((d) => d.slug).join(', ')}]`
    );
  }

  const remainingStarterCats = finalState.categories.filter((c) =>
    refs.starterCategorySlugs.has(String(c.slug || '').toLowerCase())
  );
  if (remainingStarterCats.length > 0) {
    verifyErrors.push(
      `${remainingStarterCats.length} starter category/categories still present: [${remainingStarterCats.map((c) => c.slug).join(', ')}]`
    );
  }

  // Check every remaining published article's cover URL (HTTP 200) and mainCategory/author
  const checkedUrls = new Map();
  let coverFailures = 0;
  for (const a of finalState.publishedArticles) {
    if (!a.mainCategory?.slug) {
      verifyErrors.push(`Published article "${a.slug}" is missing mainCategory`);
    }
    if (!a.author?.documentId) {
      verifyErrors.push(`Published article "${a.slug}" is missing author`);
    }
    if (a.cover?.url) {
      if (!/^https?:\/\//i.test(a.cover.url)) {
        coverFailures++;
        verifyErrors.push(`Published article "${a.slug}" has non-absolute cover URL: ${a.cover.url}`);
      } else {
        if (!checkedUrls.has(a.cover.url)) {
          checkedUrls.set(a.cover.url, await checkUrlHttp200(a.cover.url));
        }
        const r = checkedUrls.get(a.cover.url);
        if (!r.ok) {
          coverFailures++;
          verifyErrors.push(
            `Published article "${a.slug}" cover URL returned HTTP ${r.status}: ${a.cover.url}`
          );
        }
      }
    }
  }

  // Check Media Library for any relative /uploads/... URLs
  const relativeMedia = finalState.mediaFiles.filter(
    (f) => String(f.url || '').startsWith('/uploads/') || !/^https?:\/\//i.test(String(f.url || ''))
  );
  if (relativeMedia.length > 0) {
    verifyErrors.push(
      `${relativeMedia.length} media record(s) still have relative/non-absolute URLs: [${relativeMedia.map((f) => f.id).join(', ')}]`
    );
  }

  console.log(`\n---------------- FINAL CLEANUP SUMMARY ----------------`);
  console.log(`Deleted:`);
  console.log(`  Articles deleted:   ${summary.articlesDeleted}`);
  console.log(`  Categories deleted: ${summary.categoriesDeleted}`);
  console.log(`  Authors deleted:    ${summary.authorsDeleted}`);
  console.log(`  Media deleted:      ${summary.mediaDeleted}`);
  console.log(`  Safety skips:       ${summary.skippedAtSafetyRecheck}`);
  console.log(`Remaining in production Strapi:`);
  console.log(`  Published articles: ${finalState.publishedArticles.length}`);
  console.log(`  Draft articles:     ${finalState.draftArticles.length}`);
  console.log(`  Categories:         ${finalState.categories.length}`);
  console.log(`  Authors:            ${finalState.authors.length}`);
  console.log(`  Media files:        ${finalState.mediaFiles.length}`);
  console.log(`  Broken covers:      ${coverFailures}`);
  console.log(`  Relative media:     ${relativeMedia.length}`);

  if (verifyErrors.length > 0) {
    console.error(`\nPOST-CLEANUP VERIFICATION FOUND ${verifyErrors.length} ISSUE(S):`);
    for (const e of verifyErrors) console.error(`  - ${e}`);
    process.exitCode = 1;
  } else {
    console.log(`\nPOST-CLEANUP VERIFICATION PASSED (0 broken references, 0 starter remnants).`);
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
  const refs = loadReferenceSets();
  const client = new StrapiProdClient(config.strapiUrl, config.apiToken);

  const modeLabel = config.execute ? 'EXECUTE' : 'DRY-RUN (READ-ONLY)';
  console.log(`\n================ STRAPI PROD TEST-CONTENT CLEANUP (${modeLabel}) ================`);
  console.log(`Target Prod URL:     ${config.strapiUrl}`);
  console.log(`Token present:       yes (${config.tokenSource})`);
  console.log(
    `Knowledge base:      starterArticles=${refs.starterArticleSlugs.size}, starterCats=${refs.starterCategorySlugs.size}, ` +
      `starterAuthors=${refs.starterAuthorNames.size}, protectedArticles=${refs.protectedArticleSlugs.size}, protectedTax=${refs.protectedCategorySlugs.size}\n`
  );

  console.log(`Fetching current production Strapi state sequentially...`);
  const state = await fetchProductionState(client);
  const plan = classifyProductionState(state, refs);

  printAuditReport(plan, modeLabel);

  if (!config.execute) {
    console.log(
      `\nDRY-RUN COMPLETE — zero changes were made to production Strapi.\n` +
        `Review the DELETE and REVIEW lists above. When ready, run with --execute.`
    );
    return;
  }

  await executeCleanup(client, plan, refs);
}

main().catch((err) => {
  console.error(`\nFatal error: ${err.message}`);
  process.exit(1);
});
