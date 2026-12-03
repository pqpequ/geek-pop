const fs = require('fs');
const path = require('path');

const WP_BASE = 'https://elian.neftis.tv/wp-json/wp/v2';
const STRAPI_BASE = 'https://geek-pop-cms-jnhshd7swa-uc.a.run.app/api';
const LATEST_10_PATH = path.join(__dirname, '../data/latest-10-articles.json');
const OUTPUT_PATH = path.join(__dirname, '../data/cine-inventory.json');
const SAMPLE_REPORT_PATH = path.join(__dirname, '../data/cine-html-sample-audit.json');

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00A0',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  copy: '©',
  reg: '®',
  trade: '™',
  iexcl: '¡',
  iquest: '¿',
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  ntilde: 'ñ',
  uuml: 'ü',
  Aacute: 'Á',
  Eacute: 'É',
  Iacute: 'Í',
  Oacute: 'Ó',
  Uacute: 'Ú',
  Ntilde: 'Ñ',
  Uuml: 'Ü',
  ccedil: 'ç',
  Ccedil: 'Ç',
  deg: '°',
  middot: '·',
  bull: '•',
  times: '×',
  euro: '€',
};

function decodeHtmlEntities(str) {
  if (!str || typeof str !== 'string') return '';
  let decoded = str;
  // Decode up to 2 passes to handle double-encoded entities if any
  for (let i = 0; i < 2; i++) {
    const next = decoded
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
        const code = parseInt(hex, 16);
        return Number.isNaN(code) ? _ : String.fromCodePoint(code);
      })
      .replace(/&#(\d+);/g, (_, dec) => {
        const code = parseInt(dec, 10);
        return Number.isNaN(code) ? _ : String.fromCodePoint(code);
      })
      .replace(/&([a-zA-Z]+);/g, (match, name) =>
        Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, name)
          ? NAMED_ENTITIES[name]
          : match
      );
    if (next === decoded) break;
    decoded = next;
  }
  return decoded.trim();
}

async function fetchWithRetry(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'GeekPop-Migration-Inventory/1.0 (+https://elian.neftis.tv)',
          Accept: 'application/json',
        },
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} for ${url}: ${body.slice(0, 200)}`);
      }
      const data = await res.json();
      return { data, headers: res.headers };
    } catch (err) {
      if (attempt === retries) throw err;
      const delay = attempt * 1000;
      console.warn(`Attempt ${attempt} failed for ${url} (${err.message}). Retrying in ${delay}ms...`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

async function fetchAllWpCollection(endpoint, extraParams = {}) {
  const all = [];
  let page = 1;
  let totalPages = 1;
  let totalItems = null;

  while (page <= totalPages) {
    const params = new URLSearchParams({
      per_page: '100',
      page: String(page),
      ...extraParams,
    });
    const url = `${WP_BASE}/${endpoint}?${params.toString()}`;
    const { data, headers } = await fetchWithRetry(url);
    const hdrTotalPages = parseInt(headers.get('x-wp-totalpages') || '1', 10);
    const hdrTotal = parseInt(headers.get('x-wp-total') || String(data.length), 10);

    if (page === 1) {
      totalPages = Number.isNaN(hdrTotalPages) ? 1 : hdrTotalPages;
      totalItems = Number.isNaN(hdrTotal) ? data.length : hdrTotal;
      console.log(`[WP /${endpoint}] Total reported: ${totalItems} across ${totalPages} page(s)`);
    }

    all.push(...data);
    if (page < totalPages) {
      console.log(`  Fetched /${endpoint} page ${page}/${totalPages} (${all.length}/${totalItems})`);
    }
    page++;
  }

  console.log(`[WP /${endpoint}] Collected ${all.length} items.`);
  return { items: all, totalReported: totalItems };
}

async function fetchAllStrapiArticles() {
  const all = [];
  let page = 1;
  let pageCount = 1;

  while (page <= pageCount) {
    const url = `${STRAPI_BASE}/articles?pagination[pageSize]=100&pagination[page]=${page}&fields[0]=slug&fields[1]=title`;
    const { data } = await fetchWithRetry(url);
    const items = Array.isArray(data?.data) ? data.data : [];
    const pagination = data?.meta?.pagination || {};
    pageCount = pagination.pageCount || 1;
    all.push(...items);
    page++;
  }

  console.log(`[Strapi /api/articles] Collected ${all.length} published articles.`);
  return all;
}

function inspectHtml(html) {
  const findings = {
    length: html.length,
    imgCount: 0,
    lazyDataSrcCount: 0,
    srcsetCount: 0,
    figureCount: 0,
    figcaptionCount: 0,
    wpCaptionCount: 0,
    galleryCount: 0,
    diviShortcodeMatches: [],
    diviClassMatches: [],
    otherShortcodes: [],
    iframeSrcs: [],
    oembedBlocks: 0,
    blockquoteCount: 0,
    headings: {},
    ulCount: 0,
    olCount: 0,
    linkCount: 0,
    internalLinkCount: 0,
    externalLinkCount: 0,
    htmlEntities: [],
    spacingIssues: [],
    gutenbergBlocks: [],
    inlineStylesCount: 0,
    nbspCount: 0,
    brCount: 0,
    hrCount: 0,
    tableCount: 0,
    audioVideoCount: 0,
    scriptCount: 0,
    sampleImgTags: [],
    sampleBlockquotes: [],
  };

  // Images
  const imgMatches = html.match(/<img\b[^>]*>/gi) || [];
  findings.imgCount = imgMatches.length;
  findings.sampleImgTags = imgMatches.slice(0, 3);
  for (const tag of imgMatches) {
    if (/\bdata-(?:lazy-)?src\s*=/i.test(tag)) findings.lazyDataSrcCount++;
    if (/\bsrcset\s*=/i.test(tag)) findings.srcsetCount++;
  }

  findings.figureCount = (html.match(/<figure\b/gi) || []).length;
  findings.figcaptionCount = (html.match(/<figcaption\b/gi) || []).length;
  findings.wpCaptionCount = (html.match(/wp-caption/gi) || []).length;
  findings.galleryCount = (html.match(/gallery|wp-block-gallery|blocks-gallery/gi) || []).length;

  // Divi shortcodes & classes
  const diviSc = html.match(/\[\/?et_pb_[a-z0-9_]+[^\]]*\]/gi) || [];
  findings.diviShortcodeMatches = [...new Set(diviSc.map((s) => s.match(/\[\/?(et_pb_[a-z0-9_]+)/i)[1]))];

  const diviCls = html.match(/\bet_pb_[a-z0-9_-]+/gi) || [];
  findings.diviClassMatches = [...new Set(diviCls)].slice(0, 20);

  // Other shortcodes like [caption], [gallery], [embed], etc.
  const otherSc = html.match(/\[[a-z][a-z0-9_-]{1,25}(?:\s[^\]]+)?\]/gi) || [];
  findings.otherShortcodes = [...new Set(
    otherSc
      .map((s) => s.match(/^\[([a-z][a-z0-9_-]+)/i)[1])
      .filter((name) => !name.startsWith('et_pb_'))
  )];

  // Gutenberg block comments or classes
  const wpBlocks = html.match(/wp-block-[a-z0-9-]+/gi) || [];
  findings.gutenbergBlocks = [...new Set(wpBlocks)];

  // Iframes
  const iframeRegex = /<iframe\b[^>]*>/gi;
  let m;
  while ((m = iframeRegex.exec(html)) !== null) {
    const srcM = m[0].match(/\b(?:data-)?src=["']([^"']+)["']/i);
    findings.iframeSrcs.push(srcM ? srcM[1] : m[0].slice(0, 120));
  }
  findings.oembedBlocks = (html.match(/wp-block-embed|fluid-width-video-wrapper|video-container|youtube\.com|youtu\.be|vimeo\.com|twitter-tweet|instagram-media|tiktok-embed|spotify\.com/gi) || []).length;

  // Blockquotes
  const bqMatches = html.match(/<blockquote\b[^>]*>[\s\S]*?<\/blockquote>/gi) || [];
  findings.blockquoteCount = bqMatches.length;
  findings.sampleBlockquotes = bqMatches.slice(0, 2).map((b) => b.slice(0, 260));

  // Headings
  for (let lvl = 1; lvl <= 6; lvl++) {
    const c = (html.match(new RegExp(`<h${lvl}\\b`, 'gi')) || []).length;
    if (c > 0) findings.headings[`h${lvl}`] = c;
  }

  findings.ulCount = (html.match(/<ul\b/gi) || []).length;
  findings.olCount = (html.match(/<ol\b/gi) || []).length;

  // Links
  const aRegex = /<a\b[^>]*href=["']([^"']+)["']/gi;
  while ((m = aRegex.exec(html)) !== null) {
    findings.linkCount++;
    if (m[1].includes('elian.neftis.tv') || m[1].startsWith('/')) {
      findings.internalLinkCount++;
    } else {
      findings.externalLinkCount++;
    }
  }

  // Entities
  const entMatches = html.match(/&(?:#x[0-9a-f]+|#\d+|[a-z]+);/gi) || [];
  findings.htmlEntities = [...new Set(entMatches)];
  findings.nbspCount = (html.match(/&nbsp;|&#160;/gi) || []).length;

  // Bold/italic edge-space issues that break Markdown conversion: e.g. <em> word</em> or <em>word </em> or <strong> word</strong> or adjacent </em><em>
  const spacingPatterns = [
    { name: 'leading_space_in_em_or_i', regex: /<(?:em|i)\b[^>]*>\s+[^<\s]/gi },
    { name: 'trailing_space_in_em_or_i', regex: /[^>\s]\s+<\/(?:em|i)>/gi },
    { name: 'leading_space_in_strong_or_b', regex: /<(?:strong|b)\b[^>]*>\s+[^<\s]/gi },
    { name: 'trailing_space_in_strong_or_b', regex: /[^>\s]\s+<\/(?:strong|b)>/gi },
    { name: 'no_space_before_inline_tag', regex: /[a-zA-ZáéíóúñÁÉÍÓÚÑ0-9]<(?:em|i|strong|b)\b[^>]*>\s+/gi },
    { name: 'nested_em_strong', regex: /<(?:em|i)><(?:strong|b)>|<(?:strong|b)><(?:em|i)>/gi },
    { name: 'empty_inline_tag', regex: /<(?:em|i|strong|b)\b[^>]*>\s*<\/(?:em|i|strong|b)>/gi },
  ];
  for (const pat of spacingPatterns) {
    const hits = html.match(pat.regex) || [];
    if (hits.length > 0) {
      findings.spacingIssues.push({
        type: pat.name,
        count: hits.length,
        examples: hits.slice(0, 3),
      });
    }
  }

  findings.inlineStylesCount = (html.match(/\bstyle=["'][^"']+["']/gi) || []).length;
  findings.brCount = (html.match(/<br\s*\/?>/gi) || []).length;
  findings.hrCount = (html.match(/<hr\b/gi) || []).length;
  findings.tableCount = (html.match(/<table\b/gi) || []).length;
  findings.audioVideoCount = (html.match(/<(?:audio|video)\b/gi) || []).length;
  findings.scriptCount = (html.match(/<script\b/gi) || []).length;

  return findings;
}

async function main() {
  console.log('=== Starting WordPress Cine Article Inventory ===\n');

  // 1. Fetch WP taxonomies, users, and ALL published posts
  const [catRes, tagRes, userRes, postRes] = await Promise.all([
    fetchAllWpCollection('categories'),
    fetchAllWpCollection('tags'),
    fetchAllWpCollection('users'),
    fetchAllWpCollection('posts', {
      status: 'publish',
      _fields: 'id,slug,title,link,date,date_gmt,author,categories,tags,featured_media',
    }),
  ]);

  const catMap = new Map(
    catRes.items.map((c) => [
      c.id,
      { id: c.id, name: decodeHtmlEntities(c.name), slug: c.slug, count: c.count, parent: c.parent },
    ])
  );
  const tagMap = new Map(
    tagRes.items.map((t) => [
      t.id,
      { id: t.id, name: decodeHtmlEntities(t.name), slug: t.slug, count: t.count },
    ])
  );
  const userMap = new Map(
    userRes.items.map((u) => [u.id, { id: u.id, name: decodeHtmlEntities(u.name), slug: u.slug }])
  );

  const allPosts = postRes.items;
  const cineCat = [...catMap.values()].find((c) => c.slug === 'cine');
  const cineCatId = cineCat ? cineCat.id : null;

  // Analyze URL prefixes across all posts
  const urlPrefixCounts = {};
  for (const p of allPosts) {
    try {
      const u = new URL(p.link);
      const seg = u.pathname.split('/').filter(Boolean)[0] || '(root)';
      urlPrefixCounts[seg] = (urlPrefixCounts[seg] || 0) + 1;
    } catch {
      urlPrefixCounts['(invalid)'] = (urlPrefixCounts['(invalid)'] || 0) + 1;
    }
  }

  // Filter posts whose link starts with https://elian.neftis.tv/cine/
  const cineUrlPosts = allPosts.filter(
    (p) => typeof p.link === 'string' && p.link.startsWith('https://elian.neftis.tv/cine/')
  );

  // Check if any cineUrlPosts have deeper nested paths (/cine/sub/slug)
  const nestedCineUrlPosts = cineUrlPosts.filter((p) => {
    const u = new URL(p.link);
    const parts = u.pathname.split('/').filter(Boolean);
    return parts.length !== 2; // expected ['cine', slug]
  });

  // Check posts in 'cine' category whose link does NOT start with https://elian.neftis.tv/cine/
  const cineCatDifferentUrlPosts = cineCatId
    ? allPosts.filter(
        (p) =>
          Array.isArray(p.categories) &&
          p.categories.includes(cineCatId) &&
          !(typeof p.link === 'string' && p.link.startsWith('https://elian.neftis.tv/cine/'))
      )
    : [];

  // 2. Fetch Strapi production articles & cross-check with latest-10-articles.json
  const strapiArticles = await fetchAllStrapiArticles();
  const strapiSlugSet = new Set(strapiArticles.map((a) => a.slug));

  let latest10 = [];
  if (fs.existsSync(LATEST_10_PATH)) {
    latest10 = JSON.parse(fs.readFileSync(LATEST_10_PATH, 'utf8'));
  }
  const latest10SlugSet = new Set(latest10.map((a) => a.slug));
  const latest10WpIdSet = new Set(latest10.map((a) => a.wp_id));

  console.log('\n--- Strapi vs latest-10-articles.json Cross-Check ---');
  console.log(`Strapi production article count: ${strapiArticles.length}`);
  console.log(`latest-10-articles.json count: ${latest10.length}`);
  const inLatest10NotStrapi = [...latest10SlugSet].filter((s) => !strapiSlugSet.has(s));
  const inStrapiNotLatest10 = [...strapiSlugSet].filter((s) => !latest10SlugSet.has(s));
  console.log(`In latest-10-articles.json but NOT in Strapi: ${inLatest10NotStrapi.length}`, inLatest10NotStrapi);
  console.log(`In Strapi but NOT in latest-10-articles.json: ${inStrapiNotLatest10.length}`, inStrapiNotLatest10);

  // 3. Transform, decode, and sort cine/[slug] posts newest-to-oldest by date_gmt
  const sortedCinePosts = [...cineUrlPosts].sort((a, b) => {
    const da = new Date(a.date_gmt.endsWith('Z') ? a.date_gmt : `${a.date_gmt}Z`).getTime();
    const db = new Date(b.date_gmt.endsWith('Z') ? b.date_gmt : `${b.date_gmt}Z`).getTime();
    if (db !== da) return db - da;
    return b.id - a.id;
  });

  // 4. Mark migrated & assign batches of 10 to unmigrated
  let unmigratedIndex = 0;
  const inventoryArticles = sortedCinePosts.map((p) => {
    const isMigrated = strapiSlugSet.has(p.slug);
    let batch;
    if (isMigrated) {
      batch = 'Batch 0 (Already Migrated)';
    } else {
      const batchNum = Math.floor(unmigratedIndex / 10) + 1;
      batch = `Batch ${batchNum}`;
      unmigratedIndex++;
    }

    const publishedAt = p.date_gmt
      ? new Date(p.date_gmt.endsWith('Z') ? p.date_gmt : `${p.date_gmt}Z`).toISOString()
      : p.date;

    const authorObj = userMap.get(p.author) || { id: p.author, name: `Unknown (${p.author})` };
    const categories = (p.categories || []).map((cid) => {
      const c = catMap.get(cid);
      return c ? { id: c.id, name: c.name, slug: c.slug } : { id: cid, name: `Unknown (${cid})`, slug: `unknown-${cid}` };
    });
    const tags = (p.tags || []).map((tid) => {
      const t = tagMap.get(tid);
      return t ? { id: t.id, name: t.name, slug: t.slug } : { id: tid, name: `Unknown (${tid})`, slug: `unknown-${tid}` };
    });

    return {
      wp_id: p.id,
      slug: p.slug,
      title: decodeHtmlEntities(p.title?.rendered || ''),
      link: p.link,
      publishedAt,
      date_local: p.date,
      date_gmt: p.date_gmt,
      migrated: isMigrated,
      in_latest_10_json: latest10SlugSet.has(p.slug) || latest10WpIdSet.has(p.id),
      batch,
      author: { id: authorObj.id, name: authorObj.name },
      categories,
      tags,
      featured_media: p.featured_media || 0,
    };
  });

  const migratedArticles = inventoryArticles.filter((a) => a.migrated);
  const unmigratedArticles = inventoryArticles.filter((a) => !a.migrated);
  const totalBatches = Math.ceil(unmigratedArticles.length / 10);

  // Taxonomy counts across unmigrated cine/[slug] posts
  const unmigratedCatCounts = new Map();
  const unmigratedTagCounts = new Map();
  const unmigratedYearCounts = {};
  const unmigratedNoFeaturedMedia = [];

  for (const a of unmigratedArticles) {
    const yr = a.publishedAt.slice(0, 4);
    unmigratedYearCounts[yr] = (unmigratedYearCounts[yr] || 0) + 1;
    if (!a.featured_media) unmigratedNoFeaturedMedia.push({ wp_id: a.wp_id, slug: a.slug, title: a.title });

    for (const c of a.categories) {
      const prev = unmigratedCatCounts.get(c.slug) || { ...c, articleCount: 0 };
      prev.articleCount++;
      unmigratedCatCounts.set(c.slug, prev);
    }
    for (const t of a.tags) {
      const prev = unmigratedTagCounts.get(t.slug) || { ...t, articleCount: 0 };
      prev.articleCount++;
      unmigratedTagCounts.set(t.slug, prev);
    }
  }

  const uniqueUnmigratedCategories = [...unmigratedCatCounts.values()].sort(
    (a, b) => b.articleCount - a.articleCount
  );
  const uniqueUnmigratedTags = [...unmigratedTagCounts.values()].sort(
    (a, b) => b.articleCount - a.articleCount
  );

  // Build batch summary
  const batchSummary = {};
  for (const a of inventoryArticles) {
    batchSummary[a.batch] = (batchSummary[a.batch] || 0) + 1;
  }

  // 5. Save inventory JSON
  const inventoryOutput = {
    generatedAt: new Date().toISOString(),
    source: 'https://elian.neftis.tv/wp-json/wp/v2/',
    strapiProductionUrl: STRAPI_BASE,
    summary: {
      totalWpPublishedPosts: allPosts.length,
      totalWpPostsReportedByHeader: postRes.totalReported,
      urlPrefixBreakdown: urlPrefixCounts,
      totalCineUrlPosts: cineUrlPosts.length,
      nestedCineUrlPostsCount: nestedCineUrlPosts.length,
      nestedCineUrlExamples: nestedCineUrlPosts.slice(0, 10).map((p) => p.link),
      cineCategoryWithDifferentUrlCount: cineCatDifferentUrlPosts.length,
      cineCategoryWithDifferentUrlSamples: cineCatDifferentUrlPosts.slice(0, 15).map((p) => ({
        wp_id: p.id,
        slug: p.slug,
        link: p.link,
        title: decodeHtmlEntities(p.title?.rendered || ''),
      })),
      strapiProductionTotalArticles: strapiArticles.length,
      strapiProductionArticlesList: strapiArticles.map((a) => ({ slug: a.slug, title: a.title })),
      alreadyMigratedCineCount: migratedArticles.length,
      unmigratedCineCount: unmigratedArticles.length,
      totalUnmigratedBatchesOf10: totalBatches,
      unmigratedYearBreakdown: unmigratedYearCounts,
      unmigratedMissingFeaturedMediaCount: unmigratedNoFeaturedMedia.length,
      batchSummary,
    },
    unmigratedTaxonomies: {
      categoriesCount: uniqueUnmigratedCategories.length,
      categories: uniqueUnmigratedCategories,
      tagsCount: uniqueUnmigratedTags.length,
      tags: uniqueUnmigratedTags,
    },
    articles: inventoryArticles,
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(inventoryOutput, null, 2), 'utf8');
  console.log(`\nSaved full inventory to ${OUTPUT_PATH}`);

  // 6. Sample 10 unmigrated cine/[slug] articles across different years (recent, mid-archive, oldest)
  console.log('\n=== Sampling 10 Unmigrated Cine Articles Across Archive Years ===');
  const sampleTargets = [];
  if (unmigratedArticles.length > 0) {
    // Pick ~10 evenly spaced indices from newest (0) to oldest (length - 1), ensuring first 2 (Batch 1), mid years, and oldest
    const n = unmigratedArticles.length;
    const desiredCount = Math.min(10, n);
    const pickedIndices = new Set();
    // Always include indices 0, 1 (top of Batch 1) and n-1 (oldest)
    pickedIndices.add(0);
    if (n > 1) pickedIndices.add(1);
    if (n > 2) pickedIndices.add(n - 1);
    for (let i = 1; i < desiredCount - 1; i++) {
      const idx = Math.round((i * (n - 1)) / (desiredCount - 1));
      pickedIndices.add(idx);
    }
    const sortedIndices = [...pickedIndices].sort((a, b) => a - b);
    for (const idx of sortedIndices) {
      sampleTargets.push(unmigratedArticles[idx]);
    }
  }

  const sampleIds = sampleTargets.map((a) => a.wp_id);
  const sampleResults = [];
  for (const target of sampleTargets) {
    const { data: fullPost } = await fetchWithRetry(
      `${WP_BASE}/posts/${target.wp_id}?_fields=id,slug,title,date_gmt,link,content,excerpt,featured_media`
    );
    const html = fullPost.content?.rendered || '';
    const audit = inspectHtml(html);
    sampleResults.push({
      wp_id: target.wp_id,
      slug: target.slug,
      title: target.title,
      publishedAt: target.publishedAt,
      batch: target.batch,
      excerpt_length: (fullPost.excerpt?.rendered || '').length,
      audit,
    });
    console.log(
      `Sample [${target.publishedAt.slice(0, 10)}] (${target.batch}) #${target.wp_id} ${target.slug}: ` +
        `len=${audit.length}, imgs=${audit.imgCount} (lazy=${audit.lazyDataSrcCount}), fig=${audit.figureCount}, ` +
        `iframes=${audit.iframeSrcs.length}, bq=${audit.blockquoteCount}, diviSC=${audit.diviShortcodeMatches.length}, ` +
        `diviCls=${audit.diviClassMatches.length}, spacingIssues=${audit.spacingIssues.length}`
    );
  }

  fs.writeFileSync(SAMPLE_REPORT_PATH, JSON.stringify(sampleResults, null, 2), 'utf8');
  console.log(`Saved HTML sample audit to ${SAMPLE_REPORT_PATH}`);

  // Print concise console summary
  console.log('\n================ SUMMARY ================');
  console.log(`Total WP published posts:             ${allPosts.length}`);
  console.log(`URL prefix breakdown:                 ${JSON.stringify(urlPrefixCounts)}`);
  console.log(`Posts with /cine/ URL prefix:         ${cineUrlPosts.length}`);
  console.log(`  of which nested (/cine/a/b/...):    ${nestedCineUrlPosts.length}`);
  console.log(`In 'cine' category w/ diff URL:       ${cineCatDifferentUrlPosts.length}`);
  console.log(`Already migrated (in Strapi prod):    ${migratedArticles.length}`);
  console.log(`Remaining unmigrated /cine/ posts:    ${unmigratedArticles.length}`);
  console.log(`Batches of 10 remaining:              ${totalBatches}`);
  console.log(`Unmigrated by year:                   ${JSON.stringify(unmigratedYearCounts)}`);
  console.log(`Unmigrated unique categories:         ${uniqueUnmigratedCategories.length}`);
  console.log(`Unmigrated unique tags:               ${uniqueUnmigratedTags.length}`);
  console.log(`Unmigrated missing featured_media:    ${unmigratedNoFeaturedMedia.length}`);

  console.log('\n--- BATCH 1 (First 10 Unmigrated) ---');
  for (const a of unmigratedArticles.slice(0, 10)) {
    console.log(
      `- [${a.wp_id}] ${a.publishedAt.slice(0, 10)} | ${a.title} | slug: ${a.slug} | cats: ${a.categories
        .map((c) => c.slug)
        .join(', ')} | tags: ${a.tags.map((t) => t.slug).join(', ')}`
    );
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
