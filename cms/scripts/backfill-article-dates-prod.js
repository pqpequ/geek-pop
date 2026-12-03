#!/usr/bin/env node
'use strict';

/**
 * Production Strapi v5 REST API Backfill Script for `article.date`.
 *
 * Populates the independent `date` (datetime) field on ALL existing published
 * articles in PRODUCTION Strapi so historical publication dates are preserved
 * independently of Strapi's system `publishedAt` timestamp.
 *
 * CRITICAL SAFETY GUARANTEES:
 * - Strictly targets PRODUCTION Strapi REST API only (refuses localhost/loopback).
 * - Never writes to local SQLite or local Strapi.
 * - Never logs or exposes the Strapi API token.
 * - Pre-checks draft vs published parity before every partial `PUT` so older
 *   SQL-migrated articles never lose blocks, covers, or relations on re-publish.
 * - Verifies 100% of production articles post-backfill (date accuracy + zero
 *   loss of blocks/categories/mainCategory/author/cover).
 *
 * Usage:
 *   node cms/scripts/backfill-article-dates-prod.js --dry-run
 *   node cms/scripts/backfill-article-dates-prod.js --verify-only
 *   node cms/scripts/backfill-article-dates-prod.js
 *   node cms/scripts/backfill-article-dates-prod.js --slug=<article-slug>
 *   node cms/scripts/backfill-article-dates-prod.js --limit=5
 *   node cms/scripts/backfill-article-dates-prod.js --force
 */

const fs = require('fs');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '../..');
const CMS_DIR = path.resolve(__dirname, '..');
const ROOT_ENV_PROD_PATH = path.join(REPO_ROOT, '.env.prod');
const ENV_PROD_LOCAL_PATH = path.join(CMS_DIR, '.env.production.local');
const INVENTORY_PATH = path.join(CMS_DIR, 'data', 'cine-inventory.json');
const LATEST_10_PATH = path.join(CMS_DIR, 'data', 'latest-10-articles.json');

const DEFAULT_PROD_URL = 'https://geek-pop-cms-jnhshd7swa-uc.a.run.app';

/**
 * Canonical historical dates for seed/book/film articles from:
 * - cms/scripts/seed-libros.js
 * - cms/scripts/populate-main-categories.js
 */
const CANONICAL_SEED_DATES = {
  'cine-superheroico-adaptacion-de-comics-americanos': '2011-09-01T12:00:00.000Z',
  'buenos-aires-rojo-sangre-20-anos-de-cine-hemoglobina-y-autogestion': '2019-10-31T12:00:00.000Z',
  'crianza-consciente-guia-practica-era-digital': '2021-04-15T12:00:00.000Z',
  'rojo-sangre-10-anos-a-puro-genero': '2018-02-01T00:00:00.000Z',
  'sangre-negra-aldo-knodell-debe-morir': '2018-02-01T00:00:00.000Z',
};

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

  const tokenRequired = !args.dryRun && !args.verifyOnly;
  if (tokenRequired && !apiToken) {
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
  };
}

// ---------- CLI Argument Parsing ----------

function printUsage() {
  console.log(`Usage:
  node cms/scripts/backfill-article-dates-prod.js [options]

Options:
  --dry-run       Fetch production articles (read-only) and preview target \`date\` backfill without writing
  --verify-only   Verify all production articles have \`date\` populated and matching expected dates
  --force         Re-update articles even if \`date\` already matches the resolved target date
  --slug=<slug>   Process/verify only the article matching <slug>
  --limit=<N>     Process/verify only the first N production articles
  --help, -h      Show this help message
`);
}

function parseArgs(argv) {
  const args = {
    dryRun: false,
    verifyOnly: false,
    force: false,
    slug: null,
    limit: null,
    help: false,
  };

  for (const arg of argv.slice(2)) {
    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--dry-run') {
      args.dryRun = true;
    } else if (arg === '--verify-only') {
      args.verifyOnly = true;
    } else if (arg === '--force') {
      args.force = true;
    } else if (arg.startsWith('--slug=')) {
      args.slug = arg.slice('--slug='.length).trim();
    } else if (arg.startsWith('--limit=')) {
      const val = parseInt(arg.slice('--limit='.length), 10);
      if (Number.isNaN(val) || val < 1) {
        throw new Error(`Invalid --limit value: "${arg}" (expected positive integer)`);
      }
      args.limit = val;
    } else {
      throw new Error(`Unknown CLI argument: "${arg}". Run with --help for usage.`);
    }
  }

  return args;
}

// ---------- Date Resolution Sources ----------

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

function loadDateReferenceMaps() {
  const cineBySlug = new Map();
  if (fs.existsSync(INVENTORY_PATH)) {
    const inv = JSON.parse(fs.readFileSync(INVENTORY_PATH, 'utf8'));
    for (const item of inv.articles || []) {
      if (item?.slug && item?.publishedAt) {
        const iso = normalizeIsoDate(item.publishedAt);
        if (iso) {
          cineBySlug.set(String(item.slug).toLowerCase(), iso);
        }
      }
    }
  }

  const latest10BySlug = new Map();
  if (fs.existsSync(LATEST_10_PATH)) {
    const list = JSON.parse(fs.readFileSync(LATEST_10_PATH, 'utf8'));
    for (const item of Array.isArray(list) ? list : []) {
      if (item?.slug) {
        const iso = normalizeIsoDate(item.publishedAt || item.createdAt);
        if (iso) {
          latest10BySlug.set(String(item.slug).toLowerCase(), iso);
        }
      }
    }
  }

  const canonicalBySlug = new Map();
  for (const [slug, isoRaw] of Object.entries(CANONICAL_SEED_DATES)) {
    const iso = normalizeIsoDate(isoRaw);
    if (iso) canonicalBySlug.set(slug.toLowerCase(), iso);
  }

  return { cineBySlug, latest10BySlug, canonicalBySlug };
}

function resolveTargetDateForArticle(article, refs) {
  const slugKey = String(article.slug || '').toLowerCase();

  if (refs.cineBySlug.has(slugKey)) {
    return { date: refs.cineBySlug.get(slugKey), source: 'cine-inventory.json' };
  }

  if (refs.latest10BySlug.has(slugKey)) {
    return { date: refs.latest10BySlug.get(slugKey), source: 'latest-10-articles.json' };
  }

  if (refs.canonicalBySlug.has(slugKey)) {
    return { date: refs.canonicalBySlug.get(slugKey), source: 'canonical-seed' };
  }

  const fallback = normalizeIsoDate(article.date || article.publishedAt || article.createdAt);
  if (fallback) {
    return {
      date: fallback,
      source: article.date ? 'existing.date' : article.publishedAt ? 'existing.publishedAt' : 'existing.createdAt',
    };
  }

  throw new Error(`Could not resolve any valid ISO date for article "${article.slug}" (${article.documentId})`);
}

// ---------- Strapi v5 REST Client ----------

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
      'User-Agent': 'GeekPop-Prod-Date-Backfill/1.0',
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

  buildPopulateQuery(status = 'published') {
    const params = new URLSearchParams();
    params.set('status', status);
    params.set('populate[cover]', 'true');
    params.set('populate[author]', 'true');
    params.set('populate[categories]', 'true');
    params.set('populate[mainCategory]', 'true');
    params.set('populate[blocks][populate]', '*');
    return params;
  }

  async fetchAllPublishedArticlesPopulated() {
    const all = [];
    let page = 1;
    let pageCount = 1;

    while (page <= pageCount) {
      const params = this.buildPopulateQuery('published');
      params.set('pagination[pageSize]', '100');
      params.set('pagination[page]', String(page));
      params.set('sort[0]', 'createdAt:desc');

      const res = await this.requestJson('GET', `/api/articles?${params.toString()}`);
      const items = Array.isArray(res?.data) ? res.data : [];
      all.push(...items);

      const metaPageCount = res?.meta?.pagination?.pageCount;
      pageCount = typeof metaPageCount === 'number' && metaPageCount >= 1 ? metaPageCount : 1;
      page++;
    }

    return all;
  }

  async fetchArticleDraftPopulated(documentId) {
    const params = this.buildPopulateQuery('draft');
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
    coverId: article.cover?.id ?? null,
    authorDocId: article.author?.documentId ?? null,
    mainCategoryDocId: article.mainCategory?.documentId ?? null,
    mainCategorySlug: article.mainCategory?.slug ?? null,
    categoryDocIds: (article.categories || []).map((c) => c.documentId).filter(Boolean),
    categorySlugs: catSlugs,
    blocksCount: Array.isArray(article.blocks) ? article.blocks.length : 0,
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
    dSnap.coverId === pSnap.coverId &&
    dSnap.authorDocId === pSnap.authorDocId &&
    dSnap.mainCategoryDocId === pSnap.mainCategoryDocId &&
    JSON.stringify(dSnap.categorySlugs) === JSON.stringify(pSnap.categorySlugs) &&
    dSnap.serializedBlocksJson === pSnap.serializedBlocksJson
  );
}

function buildFullPreservationPayload(pubArticle, targetIsoDate) {
  const data = {
    title: pubArticle.title,
    slug: pubArticle.slug,
    description: pubArticle.description || '',
    date: targetIsoDate,
    blocks: serializeBlocksForWrite(pubArticle.blocks || []),
  };

  if (pubArticle.cover?.id) {
    data.cover = pubArticle.cover.id;
  }
  if (pubArticle.author?.documentId) {
    data.author = { documentId: pubArticle.author.documentId };
  }
  if (pubArticle.mainCategory?.documentId) {
    data.mainCategory = { documentId: pubArticle.mainCategory.documentId };
  }
  const catDocIds = [...new Set((pubArticle.categories || []).map((c) => c.documentId).filter(Boolean))];
  if (catDocIds.length > 0) {
    data.categories = {
      set: catDocIds.map((documentId) => ({ documentId })),
    };
  }

  return { data };
}

function verifySnapshotIntegrity(beforeSnap, afterArticle, expectedIsoDate) {
  const errors = [];
  const afterSnap = takeArticleSnapshot(afterArticle);

  if (!afterArticle.publishedAt) {
    errors.push('publishedAt is null (article not published)');
  }
  if (!afterArticle.date || !datesMatch(afterArticle.date, expectedIsoDate)) {
    errors.push(`date mismatch: expected "${expectedIsoDate}", got "${afterArticle.date || 'null'}"`);
  }
  if (afterSnap.blocksCount !== beforeSnap.blocksCount) {
    errors.push(`blocks count changed: before=${beforeSnap.blocksCount}, after=${afterSnap.blocksCount}`);
  }
  if (afterSnap.serializedBlocksJson !== beforeSnap.serializedBlocksJson) {
    errors.push('blocks content changed unexpectedly after update');
  }
  if (afterSnap.coverId !== beforeSnap.coverId) {
    errors.push(`cover id changed: before=${beforeSnap.coverId}, after=${afterSnap.coverId}`);
  }
  if (afterSnap.authorDocId !== beforeSnap.authorDocId) {
    errors.push(`author changed: before=${beforeSnap.authorDocId}, after=${afterSnap.authorDocId}`);
  }
  if (afterSnap.mainCategoryDocId !== beforeSnap.mainCategoryDocId) {
    errors.push(`mainCategory changed: before=${beforeSnap.mainCategoryDocId}, after=${afterSnap.mainCategoryDocId}`);
  }
  if (JSON.stringify(afterSnap.categorySlugs) !== JSON.stringify(beforeSnap.categorySlugs)) {
    errors.push(
      `categories changed: before=[${beforeSnap.categorySlugs.join(',')}], after=[${afterSnap.categorySlugs.join(',')}]`
    );
  }

  return errors;
}

// ---------- Main Execution ----------

async function main() {
  const args = parseArgs(process.argv);
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  const config = loadConfig(args);
  const refs = loadDateReferenceMaps();
  const client = new StrapiProdClient(config.strapiUrl, config.apiToken);

  const mode = args.dryRun ? 'DRY-RUN' : args.verifyOnly ? 'VERIFY-ONLY' : 'LIVE BACKFILL';
  console.log(`\n================ ARTICLE DATE BACKFILL (${mode}) ================`);
  console.log(`Target Prod URL:     ${config.strapiUrl}`);
  console.log(`Token present:       ${config.apiToken ? `yes (${config.tokenSource})` : 'no'}`);
  console.log(`Reference dates:     cine-inventory=${refs.cineBySlug.size}, latest-10=${refs.latest10BySlug.size}, canonical=${refs.canonicalBySlug.size}\n`);

  console.log(`Fetching all published articles from production Strapi (paginated)...`);
  let articles = await client.fetchAllPublishedArticlesPopulated();
  console.log(`Fetched ${articles.length} published article(s) in production.`);

  if (args.slug) {
    articles = articles.filter((a) => a.slug === args.slug);
    if (articles.length === 0) {
      throw new Error(`No published article found in production with slug "${args.slug}"`);
    }
  }
  if (args.limit !== null) {
    articles = articles.slice(0, args.limit);
  }

  // Build plan
  const plan = articles.map((article) => {
    const resolved = resolveTargetDateForArticle(article, refs);
    const alreadySet = datesMatch(article.date, resolved.date);
    return {
      article,
      beforeSnap: takeArticleSnapshot(article),
      targetDate: resolved.date,
      source: resolved.source,
      alreadySet,
    };
  });

  if (args.dryRun) {
    console.log(`\n---------------- DRY-RUN PLAN (${plan.length} article(s)) ----------------`);
    let needsUpdate = 0;
    for (let i = 0; i < plan.length; i++) {
      const p = plan[i];
      const action = p.alreadySet && !args.force ? 'SKIP (already set)' : 'UPDATE';
      if (action === 'UPDATE') needsUpdate++;
      console.log(
        `[${i + 1}/${plan.length}] ${action.padEnd(18)} | ${p.article.slug} | ` +
          `current.date=${p.article.date ? p.article.date.slice(0, 10) : 'NULL      '} -> ` +
          `target=${p.targetDate} (${p.source}) | ` +
          `blocks=${p.beforeSnap.blocksCount}, cats=${p.beforeSnap.categorySlugs.length}`
      );
    }
    console.log(`\nDry-run summary: ${plan.length} total, ${needsUpdate} would update, ${plan.length - needsUpdate} already match.`);
    return;
  }

  if (args.verifyOnly) {
    console.log(`\n---------------- VERIFYING ${plan.length} ARTICLE(S) ----------------`);
    let failures = 0;
    for (let i = 0; i < plan.length; i++) {
      const p = plan[i];
      const ok = Boolean(p.article.date && datesMatch(p.article.date, p.targetDate));
      if (!ok) failures++;
      console.log(
        `[${ok ? 'PASS' : 'FAIL'}] [${i + 1}/${plan.length}] ${p.article.slug} | ` +
          `live.date=${p.article.date || 'NULL'} | expected=${p.targetDate} (${p.source})`
      );
    }
    console.log(`\nVerification summary: ${plan.length - failures}/${plan.length} PASSED, ${failures} FAILED.`);
    if (failures > 0) process.exitCode = 1;
    return;
  }

  // LIVE BACKFILL
  console.log(`\n[Step 1/2] Backfilling \`date\` across ${plan.length} article(s)...`);
  let updatedCount = 0;
  let skippedCount = 0;
  let fullPreservationCount = 0;

  for (let i = 0; i < plan.length; i++) {
    const p = plan[i];
    if (p.alreadySet && !args.force) {
      skippedCount++;
      console.log(
        `[${i + 1}/${plan.length}] SKIP  ${p.article.slug} (date already ${p.article.date})`
      );
      continue;
    }

    // Check draft vs published parity before issuing partial PUT
    const draft = await client.fetchArticleDraftPopulated(p.article.documentId);
    const useMinimalPartial = draftMatchesPublished(draft, p.article);

    let payload;
    let modeLabel;
    if (useMinimalPartial) {
      payload = { data: { date: p.targetDate } };
      modeLabel = 'partial';
    } else {
      payload = buildFullPreservationPayload(p.article, p.targetDate);
      modeLabel = 'full-preserve';
      fullPreservationCount++;
      console.warn(
        `  NOTE [${p.article.slug}]: draft was ${draft ? 'diverged from published' : 'missing'} — sending full published snapshot with date to prevent any data loss.`
      );
    }

    await client.requestJson(
      'PUT',
      `/api/articles/${encodeURIComponent(p.article.documentId)}?status=published`,
      payload
    );
    updatedCount++;
    console.log(
      `[${i + 1}/${plan.length}] OK    ${p.article.slug} -> date=${p.targetDate} (${p.source}, ${modeLabel})`
    );
  }

  // Post-backfill full verification
  console.log(`\n[Step 2/2] Re-fetching all production articles to verify date & content integrity...`);
  const afterArticles = await client.fetchAllPublishedArticlesPopulated();
  const afterByDocId = new Map(afterArticles.map((a) => [a.documentId, a]));

  let verifyFailures = 0;
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i];
    const afterDoc = afterByDocId.get(p.article.documentId);
    let errors = [];
    if (!afterDoc) {
      errors.push(`Article missing from published articles after update (docId=${p.article.documentId})`);
    } else {
      errors = verifySnapshotIntegrity(p.beforeSnap, afterDoc, p.targetDate);
    }

    if (errors.length > 0) {
      verifyFailures++;
      console.error(`[FAIL] [${i + 1}/${plan.length}] ${p.article.slug}:`);
      for (const e of errors) console.error(`   ERROR: ${e}`);
    } else {
      console.log(
        `[PASS] [${i + 1}/${plan.length}] ${p.article.slug} | date=${afterDoc.date} | ` +
          `blocks=${afterDoc.blocks?.length ?? 0} | cats=${afterDoc.categories?.length ?? 0}`
      );
    }
  }

  console.log(`\n================ BACKFILL SUMMARY ================`);
  console.log(`Updated:             ${updatedCount} (minimal partial=${updatedCount - fullPreservationCount}, full-preserve=${fullPreservationCount})`);
  console.log(`Skipped:             ${skippedCount}`);
  console.log(`Post-check verified: ${plan.length - verifyFailures}/${plan.length} PASSED`);

  if (verifyFailures > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`\nFatal error: ${err.message}`);
  process.exit(1);
});
