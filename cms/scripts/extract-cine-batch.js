'use strict';

const fs = require('fs');
const path = require('path');
const { marked } = require(path.join(__dirname, '../node_modules/marked'));

const WP_BASE = 'https://elian.neftis.tv/wp-json/wp/v2';
const BUCKET_NAME = 'neftis-515917-geek-pop-media';
const GCS_BASE_URL = `https://storage.googleapis.com/${BUCKET_NAME}/`;
const INVENTORY_PATH = path.join(__dirname, '../data/cine-inventory.json');
const BATCHES_DIR = path.join(__dirname, '../data/batches');
const UPLOADS_BASE_DIR = path.join(__dirname, '../data/uploads');

// Comprehensive HTML5 named entity map (covers Spanish, typography, punctuation, symbols)
const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  shy: '',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  sbquo: '‚',
  ldquo: '“',
  rdquo: '”',
  bdquo: '„',
  laquo: '«',
  raquo: '»',
  lsaquo: '‹',
  rsaquo: '›',
  copy: '©',
  reg: '®',
  trade: '™',
  iexcl: '¡',
  iquest: '¿',
  ordf: 'ª',
  ordm: 'º',
  deg: '°',
  middot: '·',
  bull: '•',
  times: '×',
  divide: '÷',
  plusmn: '±',
  euro: '€',
  pound: '£',
  yen: '¥',
  cent: '¢',
  sect: '§',
  para: '¶',
  dagger: '†',
  Dagger: '‡',
  permil: '‰',
  prime: '′',
  Prime: '″',
  minus: '−',
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  yacute: 'ý',
  agrave: 'à',
  egrave: 'è',
  igrave: 'ì',
  ograve: 'ò',
  ugrave: 'ù',
  acirc: 'â',
  ecirc: 'ê',
  icirc: 'î',
  ocirc: 'ô',
  ucirc: 'û',
  atilde: 'ã',
  ntilde: 'ñ',
  otilde: 'õ',
  auml: 'ä',
  euml: 'ë',
  iuml: 'ï',
  ouml: 'ö',
  uuml: 'ü',
  yuml: 'ÿ',
  ccedil: 'ç',
  aelig: 'æ',
  oslash: 'ø',
  aring: 'å',
  szlig: 'ß',
  oelig: 'œ',
  Aacute: 'Á',
  Eacute: 'É',
  Iacute: 'Í',
  Oacute: 'Ó',
  Uacute: 'Ú',
  Yacute: 'Ý',
  Agrave: 'À',
  Egrave: 'È',
  Igrave: 'Ì',
  Ograve: 'Ò',
  Ugrave: 'Ù',
  Acirc: 'Â',
  Ecirc: 'Ê',
  Icirc: 'Î',
  Ocirc: 'Ô',
  Ucirc: 'Û',
  Atilde: 'Ã',
  Ntilde: 'Ñ',
  Otilde: 'Õ',
  Auml: 'Ä',
  Euml: 'Ë',
  Iuml: 'Ï',
  Ouml: 'Ö',
  Uuml: 'Ü',
  Ccedil: 'Ç',
  AElig: 'Æ',
  Oslash: 'Ø',
  Aring: 'Å',
  OElig: 'Œ',
};

function decodeHtmlEntities(str) {
  if (!str || typeof str !== 'string') return '';
  let decoded = str;
  for (let pass = 0; pass < 2; pass++) {
    const next = decoded
      .replace(/&#x([0-9a-fA-F]+);/g, (m, hex) => {
        const code = parseInt(hex, 16);
        if (Number.isNaN(code)) return m;
        return code === 0xa0 ? ' ' : String.fromCodePoint(code);
      })
      .replace(/&#(\d+);/g, (m, dec) => {
        const code = parseInt(dec, 10);
        if (Number.isNaN(code)) return m;
        return code === 0xa0 ? ' ' : String.fromCodePoint(code);
      })
      .replace(/&([a-zA-Z]+);/g, (m, name) =>
        Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, name)
          ? NAMED_ENTITIES[name]
          : m
      );
    if (next === decoded) break;
    decoded = next;
  }
  // Normalize non-breaking spaces and zero-width spaces
  return decoded.replace(/\u00A0/g, ' ').replace(/\u200B/g, '');
}

function cleanTaxonomyName(name) {
  return decodeHtmlEntities(name || '').replace(/\s+/g, ' ').trim();
}

function deriveMainCategorySlug(permalink, categories) {
  if (permalink && typeof permalink === 'string') {
    try {
      const parsed = new URL(permalink);
      const segments = parsed.pathname.split('/').filter(Boolean);
      // Permalink structure on elian.neftis.tv is `/<category-slug>/<post-slug>/`
      if (segments.length >= 2) {
        const firstSeg = decodeURIComponent(segments[0]).trim().toLowerCase();
        if (firstSeg && !/^\d{4}$/.test(firstSeg)) {
          return firstSeg;
        }
      }
    } catch {
      // Ignore malformed URL and fall back to WP categories
    }
  }
  if (Array.isArray(categories) && categories.length > 0 && categories[0]?.slug) {
    return String(categories[0].slug).trim().toLowerCase();
  }
  return 'cine';
}

function extractEmbeddedTerms(post) {
  const groups = Array.isArray(post?._embedded?.['wp:term']) ? post._embedded['wp:term'] : [];
  const categories = [];
  const tags = [];
  for (const group of groups) {
    if (!Array.isArray(group)) continue;
    for (const term of group) {
      if (!term || !term.slug) continue;
      const item = { name: cleanTaxonomyName(term.name), slug: term.slug };
      if (term.taxonomy === 'category') {
        categories.push(item);
      } else if (term.taxonomy === 'post_tag') {
        tags.push(item);
      }
    }
  }
  return { categories, tags };
}

async function resolvePostTaxonomies(post, invItem) {
  if (invItem && Array.isArray(invItem.categories) && Array.isArray(invItem.tags)) {
    return {
      categories: invItem.categories.map((c) => ({ name: cleanTaxonomyName(c.name), slug: c.slug })),
      tags: invItem.tags.map((t) => ({ name: cleanTaxonomyName(t.name), slug: t.slug })),
    };
  }
  let { categories, tags } = extractEmbeddedTerms(post);
  if (Array.isArray(post?.categories) && post.categories.length > categories.length) {
    const fetched = await fetchJsonWithRetry(
      `${WP_BASE}/categories?include=${post.categories.join(',')}&per_page=100`
    );
    categories = (fetched || []).map((c) => ({ name: cleanTaxonomyName(c.name), slug: c.slug }));
  }
  if (Array.isArray(post?.tags) && post.tags.length > tags.length) {
    const fetched = await fetchJsonWithRetry(
      `${WP_BASE}/tags?include=${post.tags.join(',')}&per_page=100`
    );
    tags = (fetched || []).map((t) => ({ name: cleanTaxonomyName(t.name), slug: t.slug }));
  }
  return { categories, tags };
}

// ---------- Lightweight HTML AST Parser ----------

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

function parseAttributes(attrString) {
  const attrs = {};
  if (!attrString) return attrs;
  const re = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(attrString)) !== null) {
    const key = m[1].toLowerCase();
    const val = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : '';
    attrs[key] = decodeHtmlEntities(val);
  }
  return attrs;
}

function parseHtmlToAst(html) {
  const root = { type: 'root', children: [] };
  const stack = [root];

  // Strip HTML comments (including Gutenberg <!-- wp:... --> comments)
  const cleaned = html.replace(/<!--[\s\S]*?-->/g, '');

  const tokenRe = /<(\/)?([a-zA-Z][a-zA-Z0-9:-]*)((?:\s+(?:[^>"']|"[^"]*"|'[^']*')*)?)\s*(\/)?>|([^<]+)/g;
  let m;
  while ((m = tokenRe.exec(cleaned)) !== null) {
    const [full, isClose, tagNameRaw, attrStr, selfClose, text] = m;
    const current = stack[stack.length - 1];

    if (text !== undefined) {
      current.children.push({ type: 'text', value: decodeHtmlEntities(text) });
      continue;
    }

    const tag = tagNameRaw.toLowerCase();

    if (isClose) {
      // Pop up to matching tag if found in stack
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const node = {
      type: 'element',
      tag,
      attrs: parseAttributes(attrStr),
      children: [],
    };
    current.children.push(node);

    if (!selfClose && !VOID_TAGS.has(tag)) {
      stack.push(node);
    }
  }

  return root;
}

// ---------- High-Fidelity HTML AST -> Strapi Blocks Converter ----------

function escapeMarkdownAlt(text) {
  return (text || '').replace(/[\r\n]+/g, ' ').replace(/\[/g, '\\[').replace(/\]/g, '\\]').trim();
}

function normalizeYoutubeUrl(src) {
  if (!src) return null;
  const ytMatch = src.match(/(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    return `https://www.youtube.com/watch?v=${ytMatch[1]}`;
  }
  const vimeoMatch = src.match(/player\.vimeo\.com\/video\/(\d+)/);
  if (vimeoMatch) {
    return `https://vimeo.com/${vimeoMatch[1]}`;
  }
  return src;
}

function findFirstElement(node, tagName) {
  if (!node || !node.children) return null;
  for (const child of node.children) {
    if (child.type === 'element' && child.tag === tagName) return child;
    const nested = findFirstElement(child, tagName);
    if (nested) return nested;
  }
  return null;
}

function getPlainText(node) {
  if (!node) return '';
  if (node.type === 'text') return node.value;
  if (node.type === 'element' && node.tag === 'br') return '\n';
  return (node.children || []).map(getPlainText).join('');
}

const STANDALONE_MD_IMAGE_RE = /^!\[(?:\\.|[^\]\\])*\]\([^)]+\)$/;

function wrapSingleParagraphEmphasis(marker, segment) {
  if (!segment) return '';
  if (segment.trim() === '') {
    return segment.length > 0 ? ' ' : '';
  }

  // Hoist leading whitespace AND accidental leading separator punctuation (e.g. `, ` inside <strong>, Name</strong>
  // or `. ` inside <strong><em>. Title</em></strong>) outside the opening delimiter so CommonMark left-flanking
  // rules never break (e.g. `poco**, Name**` or `Occidente***. No lo abras***`), while preserving ellipses (`...`)
  // and dot-prefixed tokens (`.NET`).
  const leadMatch = segment.match(/^(\s*(?:[,;:]+\s*|\.(?!\.)\s+)?)/);
  const lead = leadMatch ? leadMatch[1] : '';
  const afterLead = segment.slice(lead.length);

  const trailMatch = afterLead.match(/(\s*)$/);
  const trail = trailMatch ? trailMatch[1] : '';
  const core = afterLead.slice(0, afterLead.length - trail.length).trim();

  if (!core) {
    return segment;
  }

  // Never wrap standalone Markdown images (e.g. `![](https://...)` or `![]({{INLINE_IMAGE:...}})`) in emphasis
  if (STANDALONE_MD_IMAGE_RE.test(core)) {
    return segment;
  }

  // Do not wrap punctuation/symbol-only text in emphasis (e.g. accidental WYSIWYG `<em>.</em>` or `<strong>, </strong>`),
  // which is visually meaningless and breaks CommonMark flanking rules (`Alien*.*`).
  if (!/[\p{L}\p{N}]/u.test(core)) {
    return segment;
  }

  return `${lead}${marker}${core}${marker}${trail}`;
}

function wrapInlineEmphasis(marker, innerText) {
  if (!innerText) return '';
  const normalized = innerText.replace(/\u00A0/g, ' ');
  if (normalized.trim() === '') {
    return normalized.length > 0 ? ' ' : '';
  }

  // CommonMark emphasis cannot span blank-line paragraph breaks (`\n\n`, e.g. from an inline `<img>`
  // or `<br><br>` nested inside `<strong>`/`<em>`). Split on blank-line breaks and wrap each
  // non-image text paragraph independently so emphasis delimiters stay balanced on every paragraph.
  if (/\n[ \t]*\n/.test(normalized)) {
    const parts = normalized.split(/(\n[ \t]*\n(?:\s*\n)*)/);
    return parts
      .map((part, idx) => {
        if (idx % 2 === 1) return part;
        if (!part || part.trim() === '') return part;
        return wrapSingleParagraphEmphasis(marker, part);
      })
      .join('');
  }

  return wrapSingleParagraphEmphasis(marker, normalized);
}

function normalizeInlineMarkdown(md) {
  let out = md.replace(/\u00A0/g, ' ');

  // Fix adjacent identical delimiters like **** or ** ** caused by consecutive WP tags
  // Collapse `** **` -> ` ` and `* *` -> ` ` (when two consecutive same-style spans are separated only by space)
  // Be careful not to break `***` (bold+italic) or escaped `\*`
  out = out.replace(/(?<!\\)(?<!\*)\*\*( +)\*\*(?!\*)/g, '$1');
  out = out.replace(/(?<!\\)(?<!\*)\*( +)\*(?!\*)/g, '$1');

  // Collapse multiple horizontal spaces on the same line to a single space
  out = out.replace(/[ \t]{2,}/g, ' ');

  // Clean space right before newline or right after newline
  out = out.replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n');

  // Clean stray space immediately before punctuation ONLY if it wasn't intentional (e.g., `*word* ,` -> `*word*,`)
  out = out.replace(/(?<!\\)(\*+) ([.,;:!?\)])/g, '$1$2');
  // Ensure space after opening punctuation isn't weird, e.g., `( *word*` -> `(*word*`
  out = out.replace(/([(\[¿¡]) (\*+)/g, '$1$2');

  // Fix CommonMark/marked flanking failure when ASCII punctuation inside emphasis is immediately
  // adjacent to non-ASCII Unicode punctuation outside emphasis (marked only treats ASCII punct as
  // punctuation for flanking rules, leaving literal `*` in e.g. `**Name (Actor)**–` or `«**word?**»`).
  // 1) Unicode dashes (– / —): insert clean space outside the emphasis delimiter
  out = out.replace(/([!"#$%&'()+,\-./:;<=>?@[\]^_`{|}~])((?<!\\)\*{1,3})([–—])/g, '$1$2 $3');
  out = out.replace(/([–—])((?<!\\)\*{1,3})([!"#$%&'()+,\-./:;<=>?@[\]^_`{|}~¿¡«“‘])/g, '$1 $2$3');
  // 2) Unicode ellipsis (…) after ASCII-punctuated closing emphasis: use ASCII `...` so flanking succeeds
  out = out.replace(/([!"#$%&'()+,\-./:;<=>?@[\]^_`{|}~])((?<!\\)\*{1,3})…/g, '$1$2...');
  out = out.replace(/…((?<!\\)\*{1,3})([!"#$%&'()+,\-./:;<=>?@[\]^_`{|}~¿¡«“‘])/g, '...$1$2');
  // 3) Unicode opening/closing quotes or inverted marks colliding with ASCII punct across `*`
  //    Run opening-side hoist first (ignoring closing punct/whitespace after `*`), then closing-side hoist
  //    (including typo'd opening Unicode quotes `«`, `“`, `‘` used in closing position like `«*Get over here!*«,`).
  out = out.replace(/([«»“”‘’¿¡])((?<!\\)\*{1,3})([!"#$%&'()+,\-./:;<=>?@[\]^_`{|}~¿¡])(?!$|[\s.,;:!?)\]}–—])/g, '$2$1$3');
  out = out.replace(/([!"#$%&'()+,\-./:;<=>?@[\]^_`{|}~])((?<!\\)\*{1,3})([»”’])/g, '$1$3$2');
  out = out.replace(/([!"#$%&')+,\-./:;<=>?@\]^_`{|}~])((?<!\\)\*{1,3})([«“‘])(?=$|[\s.,;:!?)\]}–—])/g, '$1$3$2');

  return out.trim();
}

function convertHtmlToStrapiBlocks(html, articleSlug, allocateFilename) {
  const ast = parseHtmlToAst(html);
  const inlineImages = [];
  const rawSegments = []; // Array of { type: 'rich-text', text, templateText } | { type: 'quote', body }

  function registerImage(imgNode, captionText = '') {
    const attrs = imgNode.attrs || {};
    const rawSrc = attrs.src || attrs['data-src'] || attrs['data-lazy-src'] || '';
    if (!rawSrc) return null;

    const cleanUrl = rawSrc.split('?')[0];
    const filename = allocateFilename(cleanUrl, articleSlug);
    const alt = escapeMarkdownAlt(attrs.alt || '');
    const caption = (captionText || '').replace(/\s+/g, ' ').trim();
    const gcsUrl = `${GCS_BASE_URL}${filename}`;

    inlineImages.push({
      filename,
      originalUrl: rawSrc,
      cleanUrl,
      gcsUrl,
      alt,
      caption,
    });

    const captionSuffix = caption && caption !== alt ? `\n\n*${caption}*` : '';
    return {
      gcsMd: `![${alt}](${gcsUrl})${captionSuffix}`,
      templateMd: `![${alt}]({{INLINE_IMAGE:${filename}}})${captionSuffix}`,
    };
  }

  function canonicalInlineTag(tag) {
    if (tag === 'b' || tag === 'strong') return 'strong';
    if (tag === 'i' || tag === 'em') return 'em';
    return null;
  }

  function coalesceAdjacentInlineNodes(nodes) {
    const merged = [];
    for (const node of nodes || []) {
      const prev = merged[merged.length - 1];
      const prevCanon = prev && prev.type === 'element' ? canonicalInlineTag(prev.tag) : null;
      const currCanon = node && node.type === 'element' ? canonicalInlineTag(node.tag) : null;
      if (prevCanon && currCanon && prevCanon === currCanon) {
        merged[merged.length - 1] = {
          ...prev,
          children: [...(prev.children || []), ...(node.children || [])],
        };
      } else {
        merged.push(node);
      }
    }
    return merged;
  }

  function renderInlineNodes(nodes, mode, ctx = { strong: false, em: false, del: false }) {
    // mode: 'gcs' | 'template'
    let out = '';
    for (const node of coalesceAdjacentInlineNodes(nodes)) {
      if (node.type === 'text') {
        // Escape literal `*` in HTML text (e.g. movie title `Thunderbolts*`) so it never collides with Markdown emphasis
        out += node.value.replace(/\*/g, '\\*');
        continue;
      }
      if (node.type !== 'element') continue;

      const tag = node.tag;
      if (tag === 'script' || tag === 'style' || tag === 'noscript') continue;

      if (tag === 'br') {
        out += '  \n';
      } else if (tag === 'strong' || tag === 'b') {
        if (ctx.strong) {
          out += renderInlineNodes(node.children, mode, ctx);
        } else {
          const inner = renderInlineNodes(node.children, mode, { ...ctx, strong: true });
          out += wrapInlineEmphasis('**', inner);
        }
      } else if (tag === 'em' || tag === 'i') {
        if (ctx.em) {
          out += renderInlineNodes(node.children, mode, ctx);
        } else {
          const inner = renderInlineNodes(node.children, mode, { ...ctx, em: true });
          out += wrapInlineEmphasis('*', inner);
        }
      } else if (tag === 'del' || tag === 's' || tag === 'strike') {
        if (ctx.del) {
          out += renderInlineNodes(node.children, mode, ctx);
        } else {
          const inner = renderInlineNodes(node.children, mode, { ...ctx, del: true });
          out += wrapInlineEmphasis('~~', inner);
        }
      } else if (tag === 'code') {
        const txt = getPlainText(node).trim();
        if (txt) out += `\`${txt}\``;
      } else if (tag === 'a') {
        const href = (node.attrs?.href || '').trim();
        // Check if anchor wraps an image
        const imgChild = findFirstElement(node, 'img');
        if (imgChild && getPlainText(node).trim() === '') {
          // Handled via image token marker
          const imgRef = node.__imgRef;
          if (imgRef) {
            out += `\n\n${mode === 'gcs' ? imgRef.gcsMd : imgRef.templateMd}\n\n`;
          }
        } else {
          const inner = renderInlineNodes(node.children, mode, ctx);
          const trimmed = inner.trim();
          if (href && trimmed) {
            const lead = inner.match(/^(\s*)/)[1];
            const trail = inner.match(/(\s*)$/)[1];
            out += `${lead}[${trimmed}](${href})${trail}`;
          } else {
            out += inner;
          }
        }
      } else if (tag === 'img') {
        const imgRef = node.__imgRef;
        if (imgRef) {
          out += `\n\n${mode === 'gcs' ? imgRef.gcsMd : imgRef.templateMd}\n\n`;
        }
      } else if (tag === 'iframe') {
        const src = normalizeYoutubeUrl(node.attrs?.src || node.attrs?.['data-src'] || '');
        const title = (node.attrs?.title || '').trim();
        if (src) {
          const label = title ? `Ver video: ${title}` : `Ver video (${src})`;
          out += `\n\n[${label}](${src})\n\n`;
        }
      } else {
        out += renderInlineNodes(node.children, mode, ctx);
      }
    }
    return out;
  }

  // Pre-register any inline <img> inside a subtree (for images embedded inside <p> or <a>)
  function preRegisterInlineImages(node) {
    if (!node || node.type !== 'element') return;
    if (node.tag === 'img') {
      if (!node.__imgRef) {
        node.__imgRef = registerImage(node, '');
      }
      return;
    }
    if (node.tag === 'a') {
      const imgChild = findFirstElement(node, 'img');
      if (imgChild && getPlainText(node).trim() === '') {
        if (!imgChild.__imgRef) {
          imgChild.__imgRef = registerImage(imgChild, '');
        }
        node.__imgRef = imgChild.__imgRef;
        return;
      }
    }
    for (const child of node.children || []) {
      preRegisterInlineImages(child);
    }
  }

  function pushRichChunk(gcsText, templateText) {
    const cleanGcs = gcsText.trim();
    const cleanTpl = templateText.trim();
    if (!cleanGcs && !cleanTpl) return;
    rawSegments.push({
      type: 'rich-text',
      gcs: cleanGcs,
      template: cleanTpl,
    });
  }

  function processList(listNode, ordered, depth = 0) {
    const gcsLines = [];
    const tplLines = [];
    let idx = 1;
    const indent = '  '.repeat(depth);

    for (const child of listNode.children || []) {
      if (child.type !== 'element' || child.tag !== 'li') continue;
      preRegisterInlineImages(child);

      // Separate nested lists from inline content
      const inlineChildren = [];
      const nestedLists = [];
      for (const lc of child.children || []) {
        if (lc.type === 'element' && (lc.tag === 'ul' || lc.tag === 'ol')) {
          nestedLists.push(lc);
        } else {
          inlineChildren.push(lc);
        }
      }

      const bullet = ordered ? `${idx}. ` : '- ';
      const itemGcs = normalizeInlineMarkdown(renderInlineNodes(inlineChildren, 'gcs'));
      const itemTpl = normalizeInlineMarkdown(renderInlineNodes(inlineChildren, 'template'));

      if (itemGcs) {
        gcsLines.push(`${indent}${bullet}${itemGcs}`);
        tplLines.push(`${indent}${bullet}${itemTpl}`);
      }

      for (const nl of nestedLists) {
        const sub = processList(nl, nl.tag === 'ol', depth + 1);
        if (sub.gcs) {
          gcsLines.push(sub.gcs);
          tplLines.push(sub.template);
        }
      }
      idx++;
    }

    return { gcs: gcsLines.join('\n'), template: tplLines.join('\n') };
  }

  function processBlockNode(node) {
    if (node.type === 'text') {
      const txt = node.value.replace(/\*/g, '\\*').replace(/\s+/g, ' ').trim();
      if (txt) pushRichChunk(txt, txt);
      return;
    }
    if (node.type !== 'element') return;

    const tag = node.tag;
    if (tag === 'script' || tag === 'style' || tag === 'noscript') return;

    if (/^h[1-6]$/.test(tag)) {
      const level = Math.min(4, parseInt(tag[1], 10)); // Strapi/editorial headings h1-h4
      preRegisterInlineImages(node);
      const gcsText = normalizeInlineMarkdown(renderInlineNodes(node.children, 'gcs'));
      const tplText = normalizeInlineMarkdown(renderInlineNodes(node.children, 'template'));
      if (gcsText) {
        const prefix = '#'.repeat(level);
        pushRichChunk(`${prefix} ${gcsText}`, `${prefix} ${tplText}`);
      }
      return;
    }

    if (tag === 'figure') {
      const directFigcaption = (node.children || []).find(
        (c) => c.type === 'element' && c.tag === 'figcaption'
      );
      const outerCaptionText = directFigcaption
        ? normalizeInlineMarkdown(renderInlineNodes(directFigcaption.children, 'gcs'))
        : '';

      // Check for nested <figure> items (e.g. Gutenberg wp-block-gallery with nested wp-block-image figures)
      const nestedFigures = [];
      (function collectNestedFigures(n) {
        for (const c of n.children || []) {
          if (c.type !== 'element') continue;
          if (c.tag === 'figure') {
            nestedFigures.push(c);
          } else {
            collectNestedFigures(c);
          }
        }
      })(node);

      if (nestedFigures.length > 0) {
        const gcsParts = [];
        const tplParts = [];
        for (const fig of nestedFigures) {
          const figImgs = [];
          (function collectImgs(n) {
            if (!n) return;
            if (n.type === 'element' && n.tag === 'img') figImgs.push(n);
            for (const c of n.children || []) collectImgs(c);
          })(fig);
          const figCapNode = findFirstElement(fig, 'figcaption');
          const figCap = figCapNode
            ? normalizeInlineMarkdown(renderInlineNodes(figCapNode.children, 'gcs'))
            : '';
          figImgs.forEach((img, idx) => {
            const cap = figImgs.length === 1 || idx === figImgs.length - 1 ? figCap : '';
            const ref = registerImage(img, cap);
            if (ref) {
              gcsParts.push(ref.gcsMd);
              tplParts.push(ref.templateMd);
            }
          });
        }
        // Also collect any stray <img> directly inside the outer figure outside nested figures
        const directImgs = [];
        (function collectDirectImgs(n) {
          for (const c of n.children || []) {
            if (c.type !== 'element') continue;
            if (c.tag === 'figure') continue;
            if (c.tag === 'img') directImgs.push(c);
            else collectDirectImgs(c);
          }
        })(node);
        for (const img of directImgs) {
          const ref = registerImage(img, '');
          if (ref) {
            gcsParts.push(ref.gcsMd);
            tplParts.push(ref.templateMd);
          }
        }
        if (outerCaptionText) {
          const capMd = wrapInlineEmphasis('*', outerCaptionText);
          gcsParts.push(capMd);
          tplParts.push(capMd);
        }
        if (gcsParts.length) {
          pushRichChunk(gcsParts.join('\n\n'), tplParts.join('\n\n'));
          return;
        }
      }

      // Check if it's a single-figure or flat gallery (multiple imgs without nested <figure>)
      const allImgs = [];
      (function collectImgs(n) {
        if (!n) return;
        if (n.type === 'element' && n.tag === 'img') allImgs.push(n);
        for (const c of n.children || []) collectImgs(c);
      })(node);

      const iframeNode = findFirstElement(node, 'iframe');
      const figcaptionNode = directFigcaption || findFirstElement(node, 'figcaption');
      const captionText = figcaptionNode ? normalizeInlineMarkdown(renderInlineNodes(figcaptionNode.children, 'gcs')) : '';

      if (allImgs.length > 0) {
        const gcsParts = [];
        const tplParts = [];
        allImgs.forEach((img, i) => {
          // Attach figure-level caption only to single image (or last image of gallery)
          const cap = allImgs.length === 1 || i === allImgs.length - 1 ? captionText : '';
          const ref = registerImage(img, cap);
          if (ref) {
            gcsParts.push(ref.gcsMd);
            tplParts.push(ref.templateMd);
          }
        });
        if (gcsParts.length) {
          pushRichChunk(gcsParts.join('\n\n'), tplParts.join('\n\n'));
        }
        return;
      }

      if (iframeNode) {
        const src = normalizeYoutubeUrl(iframeNode.attrs?.src || iframeNode.attrs?.['data-src'] || '');
        const title = (iframeNode.attrs?.title || captionText || '').trim();
        if (src) {
          const label = title ? `Ver video: ${title}` : `Ver video (${src})`;
          const md = `[${label}](${src})`;
          pushRichChunk(md, md);
        }
        return;
      }

      // Fallback: process children
      for (const child of node.children || []) processBlockNode(child);
      return;
    }

    if (tag === 'blockquote') {
      // Collect paragraphs inside blockquote (preserving clean UTF-8 text and inline emphasis if any)
      const paraParts = [];
      const hasParagraphs = (node.children || []).some((c) => c.type === 'element' && c.tag === 'p');
      if (hasParagraphs) {
        for (const child of node.children || []) {
          if (child.type === 'element' && child.tag === 'p') {
            const pText = normalizeInlineMarkdown(renderInlineNodes(child.children, 'gcs'));
            if (pText) paraParts.push(pText);
          } else if (child.type === 'element' && child.tag === 'cite') {
            const cText = normalizeInlineMarkdown(renderInlineNodes(child.children, 'gcs'));
            if (cText) paraParts.push(`— ${cText}`);
          } else if (child.type === 'text' && child.value.trim()) {
            paraParts.push(child.value.replace(/\*/g, '\\*').replace(/\s+/g, ' ').trim());
          }
        }
      } else {
        const rawText = normalizeInlineMarkdown(renderInlineNodes(node.children, 'gcs'));
        if (rawText) paraParts.push(rawText);
      }

      const quoteBody = paraParts.join('\n\n').trim();
      if (quoteBody) {
        rawSegments.push({ type: 'quote', body: quoteBody });
      }
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      const listRes = processList(node, tag === 'ol', 0);
      if (listRes.gcs) {
        pushRichChunk(listRes.gcs, listRes.template);
      }
      return;
    }

    if (tag === 'hr') {
      pushRichChunk('---', '---');
      return;
    }

    if (tag === 'img') {
      const ref = registerImage(node, '');
      if (ref) pushRichChunk(ref.gcsMd, ref.templateMd);
      return;
    }

    if (tag === 'iframe') {
      const src = normalizeYoutubeUrl(node.attrs?.src || node.attrs?.['data-src'] || '');
      const title = (node.attrs?.title || '').trim();
      if (src) {
        const label = title ? `Ver video: ${title}` : `Ver video (${src})`;
        const md = `[${label}](${src})`;
        pushRichChunk(md, md);
      }
      return;
    }

    if (tag === 'p') {
      preRegisterInlineImages(node);
      const gcsText = normalizeInlineMarkdown(renderInlineNodes(node.children, 'gcs'));
      const tplText = normalizeInlineMarkdown(renderInlineNodes(node.children, 'template'));
      if (gcsText) pushRichChunk(gcsText, tplText);
      return;
    }

    // Container elements (div, section, article, span, etc.)
    const hasBlockChild = (node.children || []).some(
      (c) =>
        c.type === 'element' &&
        ['p', 'div', 'figure', 'blockquote', 'ul', 'ol', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'section', 'article', 'hr'].includes(c.tag)
    );
    if (hasBlockChild) {
      for (const child of node.children || []) processBlockNode(child);
    } else {
      preRegisterInlineImages(node);
      const gcsText = normalizeInlineMarkdown(renderInlineNodes(node.children, 'gcs'));
      const tplText = normalizeInlineMarkdown(renderInlineNodes(node.children, 'template'));
      if (gcsText) pushRichChunk(gcsText, tplText);
    }
  }

  for (const child of ast.children) {
    processBlockNode(child);
  }

  // Merge adjacent rich-text segments into single Strapi shared.rich-text blocks,
  // separated by shared.quote blocks in exact original document order.
  const blocks = [];
  const blocksTemplate = [];

  let pendingGcs = [];
  let pendingTpl = [];

  function flushPendingRichText() {
    if (pendingGcs.length === 0) return;
    blocks.push({
      __component: 'shared.rich-text',
      body: pendingGcs.join('\n\n').replace(/\n{3,}/g, '\n\n').trim(),
    });
    blocksTemplate.push({
      __component: 'shared.rich-text',
      body: pendingTpl.join('\n\n').replace(/\n{3,}/g, '\n\n').trim(),
    });
    pendingGcs = [];
    pendingTpl = [];
  }

  for (const seg of rawSegments) {
    if (seg.type === 'quote') {
      flushPendingRichText();
      blocks.push({
        __component: 'shared.quote',
        title: 'Cultura Geek & Pop',
        body: seg.body,
      });
      blocksTemplate.push({
        __component: 'shared.quote',
        title: 'Cultura Geek & Pop',
        body: seg.body,
      });
    } else {
      pendingGcs.push(seg.gcs);
      pendingTpl.push(seg.template);
    }
  }
  flushPendingRichText();

  return { blocks, blocksTemplate, inlineImages };
}

function cleanExcerpt(excerptHtml, fallbackBlocks) {
  let text = '';
  if (excerptHtml) {
    const ast = parseHtmlToAst(excerptHtml);
    text = getPlainText(ast).replace(/\s+/g, ' ').trim();
    // Clean ugly WordPress auto-excerpt suffix `[…]` or `[...]`
    text = text.replace(/\s*\[\s*(?:…|\.\.\.)\s*\]\s*$/u, '…').trim();
  }
  if (!text && fallbackBlocks && fallbackBlocks.length > 0) {
    // Fallback to first non-heading, non-image paragraph
    const firstRich = fallbackBlocks.find((b) => b.__component === 'shared.rich-text');
    if (firstRich) {
      const paras = firstRich.body
        .split('\n\n')
        .map((p) => p.trim())
        .filter((p) => p && !p.startsWith('#') && !p.startsWith('!['));
      if (paras[0]) {
        text = paras[0].replace(/\*+/g, '').trim();
      }
    }
  }
  return text;
}

// ---------- Network Helpers ----------

async function fetchJsonWithRetry(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'GeekPop-Batch-Extractor/1.0 (+https://elian.neftis.tv)',
          Accept: 'application/json',
        },
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} for ${url}: ${body.slice(0, 200)}`);
      }
      return await res.json();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, attempt * 1000));
    }
  }
}

async function downloadFileWithRetry(url, destPath, retries = 3) {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
    return { downloaded: false, size: fs.statSync(destPath).size };
  }
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'GeekPop-Batch-Extractor/1.0 (+https://elian.neftis.tv)',
        },
        redirect: 'follow',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} downloading ${url}`);
      }
      const arrayBuffer = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      if (buffer.length === 0) {
        throw new Error(`Empty response (0 bytes) downloading ${url}`);
      }
      fs.writeFileSync(destPath, buffer);
      return { downloaded: true, size: buffer.length };
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, attempt * 1000));
    }
  }
}

// ---------- Image Magic Byte Validator ----------

function validateImageFile(absPath) {
  if (!fs.existsSync(absPath)) return { ok: false, reason: 'missing on disk', size: 0 };
  const stat = fs.statSync(absPath);
  if (stat.size <= 0) return { ok: false, reason: 'empty (0 bytes)', size: 0 };

  const fd = fs.openSync(absPath, 'r');
  const buf = Buffer.alloc(12);
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);

  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isGif = buf.slice(0, 4).toString('ascii') === 'GIF8';
  const isWebp = buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP';

  if (!isJpeg && !isPng && !isGif && !isWebp) {
    return { ok: false, reason: 'unrecognized image file header', size: stat.size };
  }
  return { ok: true, size: stat.size };
}

// ---------- Quality Audit ----------

function runQualityAudit(batchData, rawWpMetaById, inventoryById) {
  const results = [];
  let totalFailures = 0;

  const rawHtmlTagRe = /<\/?[a-z][a-z0-9]*(?:\s[^>]*)?>/i;
  const rawEntityRe = /&(?:#x[0-9a-f]+|#\d+|[a-z]+);/i;
  const repoRoot = path.resolve(path.join(__dirname, '../..'));

  for (const article of batchData.articles) {
    const errors = [];
    const warnings = [];
    const inv = inventoryById.get(article.wp_id);
    const rawMeta = rawWpMetaById ? rawWpMetaById.get(article.wp_id) : null;

    // 1. Inline image count vs raw WP HTML <img> count (when available) + markdown image count parity
    const allBlocksBody = article.blocks.map((b) => b.body || '').join('\n\n');
    const allTplBody = article.blocksTemplate.map((b) => b.body || '').join('\n\n');
    const mdImgMatches = allBlocksBody.match(/!\[[^\]]*\]\([^)]+\)/g) || [];
    const tplImgMatches = allTplBody.match(/!\[[^\]]*\]\(\{\{INLINE_IMAGE:[^}]+\}\}\)/g) || [];

    if (rawMeta && article.inlineImages.length !== rawMeta.wpImgCount) {
      errors.push(
        `Inline image count mismatch: extracted=${article.inlineImages.length} vs WP HTML <img>=${rawMeta.wpImgCount}`
      );
    }
    if (mdImgMatches.length !== article.inlineImages.length) {
      errors.push(
        `Markdown image count mismatch in blocks: md=${mdImgMatches.length} vs inlineImages=${article.inlineImages.length}`
      );
    }
    if (tplImgMatches.length !== article.inlineImages.length) {
      errors.push(
        `Template image placeholder count mismatch in blocksTemplate: tpl=${tplImgMatches.length} vs inlineImages=${article.inlineImages.length}`
      );
    }

    // 2. Inline image files exist, > 0 bytes, valid image headers, and referenced in blocks & blocksTemplate
    for (const img of article.inlineImages) {
      const absPath = path.resolve(repoRoot, img.localPath);
      const check = validateImageFile(absPath);
      if (!check.ok) {
        errors.push(`Invalid inline image (${check.reason}): ${img.localPath}`);
      }
      if (!allBlocksBody.includes(img.gcsUrl)) {
        errors.push(`Inline image GCS URL missing from blocks: ${img.gcsUrl}`);
      }
      if (!allTplBody.includes(`{{INLINE_IMAGE:${img.filename}}}`)) {
        errors.push(`Inline image placeholder missing from blocksTemplate: ${img.filename}`);
      }
    }

    // 3. Cover image exists, > 0 bytes, valid image header
    if (!article.cover || !article.cover.localPath) {
      errors.push('Missing cover image metadata');
    } else {
      const absCover = path.resolve(repoRoot, article.cover.localPath);
      const check = validateImageFile(absCover);
      if (!check.ok) {
        errors.push(`Invalid cover image (${check.reason}): ${article.cover.localPath}`);
      }
    }

    // 4. Zero leftover raw HTML tags, HTML entities, or unnormalized NBSP
    const fieldsToCheck = [
      { field: 'title', val: article.title },
      { field: 'description', val: article.description },
      ...article.blocks.map((b, i) => ({ field: `blocks[${i}].body`, val: b.body || '' })),
      ...article.blocksTemplate.map((b, i) => ({ field: `blocksTemplate[${i}].body`, val: b.body || '' })),
      ...article.categories.map((c, i) => ({ field: `categories[${i}].name`, val: c.name || '' })),
      ...article.tags.map((t, i) => ({ field: `tags[${i}].name`, val: t.name || '' })),
    ];
    for (const item of fieldsToCheck) {
      const htmlHit = item.val.match(rawHtmlTagRe);
      if (htmlHit) {
        errors.push(`Raw HTML tag found in ${item.field}: ${htmlHit[0]}`);
      }
      const entHit = item.val.match(rawEntityRe);
      if (entHit) {
        errors.push(`Raw HTML entity found in ${item.field}: ${entHit[0]}`);
      }
      if (item.val.includes('\u00A0')) {
        errors.push(`Unnormalized NBSP (\\u00A0) found in ${item.field}`);
      }
    }

    // 5. Real CommonMark / marked rendering check for broken emphasis & formatting (both rich-text and quote!)
    for (let i = 0; i < article.blocks.length; i++) {
      const blk = article.blocks[i];
      if (blk.__component !== 'shared.rich-text' && blk.__component !== 'shared.quote') continue;
      const body = blk.body || '';

      // Mask intentional escaped `\*` (e.g., movie title `Thunderbolts\*`) with a sentinel for delimiter checks
      const maskedBody = body.replace(/\\\*/g, '\uE000');
      const escapedStarCount = (body.match(/\\\*/g) || []).length;

      // Check for empty/collapsed raw emphasis markers like **** or ** **
      if (/\*{4,}|(?<!\*)\*\* +\*\*(?!\*)/.test(maskedBody)) {
        errors.push(`Empty or collapsed emphasis delimiter in blocks[${i}]`);
      }

      // 1) Parse masked body through marked: ANY literal `*` remaining is guaranteed broken unescaped emphasis
      const maskedHtml = marked.parse(maskedBody);
      const maskedVisible = maskedHtml.replace(/<[^>]+>/g, '');
      const brokenStarMatches = [...maskedVisible.matchAll(/.{0,25}\*+.{0,25}/g)];
      for (const m of brokenStarMatches) {
        errors.push(`Broken emphasis (literal '*' after marked.parse) in blocks[${i}]: "${m[0].replace(/\uE000/g, '*').trim()}"`);
      }

      // 2) Also parse the real body through marked and verify visible `*` count matches intentional `\*` count
      const renderedHtml = marked.parse(body);
      const visibleText = renderedHtml.replace(/<[^>]+>/g, '');
      const visibleStarCount = (visibleText.match(/\*/g) || []).length;
      if (brokenStarMatches.length === 0 && visibleStarCount !== escapedStarCount) {
        errors.push(
          `Emphasis mismatch around escaped '\\*' in blocks[${i}]: visible '*'=${visibleStarCount} vs escaped '\\*'=${escapedStarCount}`
        );
      }

      // Check rendered <strong>/<em> elements for leading/trailing spaces or accidental leading comma/semicolon
      for (const m of renderedHtml.matchAll(/<(strong|em)>([\s\S]*?)<\/\1>/g)) {
        const innerPlain = m[2].replace(/<[^>]+>/g, '');
        if (/^\s|\s$/.test(innerPlain)) {
          errors.push(`Leading/trailing space inside rendered <${m[1]}> in blocks[${i}]: "${innerPlain}"`);
        }
        if (/^[,;:]/.test(innerPlain)) {
          errors.push(`Leading separator punctuation inside rendered <${m[1]}> in blocks[${i}]: "${innerPlain}"`);
        }
      }
    }

    // 6. Categories & Tags 100% match inventory (comparing normalized names so NBSP fixes in tags pass cleanly)
    if (inv) {
      const invCats = inv.categories.map((c) => `${c.slug}:${cleanTaxonomyName(c.name)}`).sort();
      const artCats = article.categories.map((c) => `${c.slug}:${c.name}`).sort();
      if (JSON.stringify(invCats) !== JSON.stringify(artCats)) {
        errors.push(`Category mismatch: got ${JSON.stringify(artCats)} vs WP ${JSON.stringify(invCats)}`);
      }
      const invTags = inv.tags.map((t) => `${t.slug}:${cleanTaxonomyName(t.name)}`).sort();
      const artTags = article.tags.map((t) => `${t.slug}:${t.name}`).sort();
      if (JSON.stringify(invTags) !== JSON.stringify(artTags)) {
        errors.push(`Tag mismatch: got ${JSON.stringify(artTags)} vs WP ${JSON.stringify(invTags)}`);
      }
    }

    // 7. Description sanity
    if (!article.description || article.description.length < 20) {
      warnings.push(`Short or empty description (${(article.description || '').length} chars)`);
    }
    if (/\[\s*(?:…|\.\.\.)\s*\]/.test(article.description || '')) {
      errors.push(`Uncleaned [...] suffix in description`);
    }

    if (errors.length > 0) totalFailures++;
    results.push({
      wp_id: article.wp_id,
      slug: article.slug,
      title: article.title,
      mainCategorySlug: article.mainCategorySlug || deriveMainCategorySlug(article.originalUrl, article.categories),
      wpImgCount: rawMeta ? rawMeta.wpImgCount : mdImgMatches.length,
      extractedImgCount: article.inlineImages.length,
      coverBytes: article.cover?.bytes || 0,
      blockTypes: article.blocks.map((b) => b.__component),
      categoriesCount: article.categories.length,
      tagsCount: article.tags.length,
      passed: errors.length === 0,
      errors,
      warnings,
    });
  }

  return {
    passedAll: totalFailures === 0,
    totalArticles: batchData.articles.length,
    passedCount: batchData.articles.length - totalFailures,
    failedCount: totalFailures,
    results,
  };
}

// ---------- CLI Main ----------

function parseArgs(argv) {
  const args = {
    batch: null,
    ids: null,
    out: null,
    uploadsDir: null,
    auditOnly: false,
  };
  const raw = argv.slice(2);
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    if (a === '--audit-only') {
      args.auditOnly = true;
      continue;
    }
    const batchMatch = a.match(/^--batch=(\d+)$/);
    if (batchMatch) {
      args.batch = parseInt(batchMatch[1], 10);
      continue;
    }
    if (a === '--batch' && raw[i + 1] && /^\d+$/.test(raw[i + 1])) {
      args.batch = parseInt(raw[++i], 10);
      continue;
    }
    const idsMatch = a.match(/^--ids=(.+)$/);
    if (idsMatch || (a === '--ids' && raw[i + 1])) {
      const val = idsMatch ? idsMatch[1] : raw[++i];
      const tokens = val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const ids = [];
      const seen = new Set();
      for (const token of tokens) {
        if (!/^\d+$/.test(token)) {
          throw new Error(`Invalid WP post ID in --ids: "${token}"`);
        }
        const n = parseInt(token, 10);
        if (n < 1) throw new Error(`Invalid WP post ID in --ids: "${token}"`);
        if (!seen.has(n)) {
          seen.add(n);
          ids.push(n);
        }
      }
      if (ids.length === 0) {
        throw new Error('--ids requires at least one numeric WordPress post ID');
      }
      args.ids = ids;
      continue;
    }
    const outMatch = a.match(/^--out=(.+)$/);
    if (outMatch) {
      args.out = outMatch[1];
      continue;
    }
    if (a === '--out' && raw[i + 1]) {
      args.out = raw[++i];
      continue;
    }
    const uploadsMatch = a.match(/^--uploads-dir=(.+)$/);
    if (uploadsMatch) {
      args.uploadsDir = uploadsMatch[1];
      continue;
    }
    if (a === '--uploads-dir' && raw[i + 1]) {
      args.uploadsDir = raw[++i];
      continue;
    }
  }
  return args;
}

function resolvePathsAndMode(args) {
  const hasBatch = args.batch !== null && args.batch >= 1;
  const hasIds = Array.isArray(args.ids) && args.ids.length > 0;
  const hasAuditOut = args.auditOnly && Boolean(args.out);

  if (!hasBatch && !hasIds && !hasAuditOut) {
    return null;
  }

  let outputPath;
  let uploadsDir;
  let batchNum = hasBatch ? args.batch : null;
  let batchLabel;

  if (hasBatch) {
    const batchPadded = String(args.batch).padStart(2, '0');
    outputPath = args.out ? path.resolve(args.out) : path.join(BATCHES_DIR, `batch-${batchPadded}.json`);
    const defaultUploadsName = args.out
      ? path.basename(outputPath, path.extname(outputPath))
      : `batch-${batchPadded}`;
    uploadsDir = args.uploadsDir
      ? path.resolve(args.uploadsDir)
      : path.join(UPLOADS_BASE_DIR, defaultUploadsName);
    batchLabel = `Batch ${args.batch}`;
  } else {
    outputPath = args.out ? path.resolve(args.out) : path.join(BATCHES_DIR, 'batch-custom.json');
    const outBase = path.basename(outputPath, path.extname(outputPath));
    uploadsDir = args.uploadsDir
      ? path.resolve(args.uploadsDir)
      : path.join(UPLOADS_BASE_DIR, outBase);
    const numMatch = outBase.match(/^batch-(\d+)$/i);
    if (numMatch) {
      batchNum = parseInt(numMatch[1], 10);
      batchLabel = `Batch ${batchNum}`;
    } else {
      batchNum = null;
      batchLabel = outBase;
    }
  }

  return { hasBatch, hasIds, outputPath, uploadsDir, batchNum, batchLabel };
}

function printAuditReport(audit) {
  for (const r of audit.results) {
    const status = r.passed ? 'PASS' : 'FAIL';
    console.log(
      `[${status}] #${r.wp_id} ${r.slug} | mainCat=${r.mainCategorySlug} | cover=${r.coverBytes}B | imgs=${r.extractedImgCount}/${r.wpImgCount} | cats=${r.categoriesCount} | tags=${r.tagsCount} | blocks=[${r.blockTypes.join(',')}]`
    );
    for (const err of r.errors) console.log(`   ERROR:   ${err}`);
    for (const warn of r.warnings) console.log(`   WARNING: ${warn}`);
  }
  console.log(`\nAudit summary: ${audit.passedCount}/${audit.totalArticles} PASSED, ${audit.failedCount} FAILED.`);
}

async function main() {
  const args = parseArgs(process.argv);
  const resolved = resolvePathsAndMode(args);
  if (!resolved) {
    console.error(
      'Usage:\n' +
        '  node cms/scripts/extract-cine-batch.js --batch=<number> [--out=<path>] [--uploads-dir=<path>] [--audit-only]\n' +
        '  node cms/scripts/extract-cine-batch.js --ids=<id1,id2,...> [--out=<path>] [--uploads-dir=<path>] [--audit-only]\n' +
        '  node cms/scripts/extract-cine-batch.js --audit-only --out=<path>'
    );
    process.exit(1);
  }

  const { hasBatch, hasIds, outputPath, uploadsDir, batchNum, batchLabel } = resolved;

  let inventory = null;
  let allInventoryById = new Map();
  if (fs.existsSync(INVENTORY_PATH)) {
    inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, 'utf8'));
    allInventoryById = new Map((inventory.articles || []).map((a) => [a.wp_id, a]));
  }

  if (args.auditOnly) {
    if (!fs.existsSync(outputPath)) {
      throw new Error(`Batch file not found at ${outputPath}. Run extraction first.`);
    }
    const batchPayload = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    const displayLabel = batchPayload.batch || batchLabel;
    console.log(`=== Offline Quality Audit for ${displayLabel} (${outputPath}) ===\n`);
    const audit = runQualityAudit(batchPayload, null, allInventoryById);
    printAuditReport(audit);
    if (!audit.passedAll) process.exitCode = 1;
    return;
  }

  let targetItems;
  if (hasIds) {
    targetItems = args.ids.map((wpId) => allInventoryById.get(wpId) || { wp_id: wpId });
  } else {
    if (!inventory) {
      throw new Error(`Inventory not found at ${INVENTORY_PATH}. Run inventory-cine-articles.js first.`);
    }
    targetItems = inventory.articles.filter((a) => a.batch === batchLabel);
    if (targetItems.length === 0) {
      throw new Error(`No articles found for "${batchLabel}" in ${INVENTORY_PATH}`);
    }
  }

  fs.mkdirSync(uploadsDir, { recursive: true });
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  console.log(`=== Extracting ${batchLabel} (${targetItems.length} articles) ===`);
  console.log(`Uploads directory: ${uploadsDir}`);
  console.log(`Output file:       ${outputPath}\n`);

  // Filename collision tracker per batch (maps lowercase filename -> original clean URL)
  const usedFilenames = new Map();
  function allocateFilename(cleanUrl, articleSlug) {
    const rawBase = decodeURIComponent(path.basename(cleanUrl)).replace(/[^a-zA-Z0-9._-]/g, '-');
    const key = rawBase.toLowerCase();
    if (!usedFilenames.has(key) || usedFilenames.get(key) === cleanUrl) {
      usedFilenames.set(key, cleanUrl);
      return rawBase;
    }
    // Collision with a different URL: prefix with article slug (and numeric suffix if still colliding)
    let candidate = `${articleSlug}-${rawBase}`;
    let counter = 2;
    while (
      usedFilenames.has(candidate.toLowerCase()) &&
      usedFilenames.get(candidate.toLowerCase()) !== cleanUrl
    ) {
      const ext = path.extname(rawBase);
      const stem = rawBase.slice(0, rawBase.length - ext.length);
      candidate = `${articleSlug}-${stem}-${counter}${ext}`;
      counter++;
    }
    usedFilenames.set(candidate.toLowerCase(), cleanUrl);
    return candidate;
  }

  const extractedArticles = [];
  const rawWpMetaById = new Map();
  const repoRoot = path.resolve(path.join(__dirname, '../..'));

  for (let i = 0; i < targetItems.length; i++) {
    const target = targetItems[i];
    const invItem = allInventoryById.get(target.wp_id) || null;
    console.log(
      `[${i + 1}/${targetItems.length}] Fetching WP #${target.wp_id}${target.slug ? `: ${target.slug}` : ''}`
    );

    const post = await fetchJsonWithRetry(`${WP_BASE}/posts/${target.wp_id}?_embed`);
    const contentHtml = post.content?.rendered || '';
    const excerptHtml = post.excerpt?.rendered || '';

    const slug = invItem?.slug || post.slug || String(target.wp_id);
    const originalUrl = post.link || invItem?.link || '';
    const publishedAt =
      invItem?.publishedAt ||
      (post.date_gmt
        ? new Date(post.date_gmt.endsWith('Z') ? post.date_gmt : `${post.date_gmt}Z`).toISOString()
        : post.date
        ? new Date(post.date).toISOString()
        : new Date().toISOString());

    // Count raw <img> tags in WP HTML for audit verification
    const wpImgCount = (contentHtml.match(/<img\b[^>]*>/gi) || []).length;
    rawWpMetaById.set(target.wp_id, { wpImgCount });

    // 1. Cover image from _embed['wp:featuredmedia'] (fallback to /media/:id)
    let featuredMedia = post._embedded?.['wp:featuredmedia']?.[0];
    if ((!featuredMedia || !featuredMedia.source_url) && post.featured_media) {
      featuredMedia = await fetchJsonWithRetry(`${WP_BASE}/media/${post.featured_media}`);
    }

    let cover = null;
    if (featuredMedia && featuredMedia.source_url) {
      const coverOriginalUrl = featuredMedia.source_url;
      const coverCleanUrl = coverOriginalUrl.split('?')[0];
      const coverFilename = allocateFilename(coverCleanUrl, slug);
      const coverAbsPath = path.join(uploadsDir, coverFilename);
      const dl = await downloadFileWithRetry(coverOriginalUrl, coverAbsPath);
      cover = {
        filename: coverFilename,
        localPath: path.relative(repoRoot, coverAbsPath),
        originalUrl: coverOriginalUrl,
        gcsUrl: `${GCS_BASE_URL}${coverFilename}`,
        alt: decodeHtmlEntities(featuredMedia.alt_text || '').trim(),
        bytes: dl.size,
      };
      console.log(`    Cover: ${coverFilename} (${dl.size} bytes${dl.downloaded ? ', downloaded' : ', cached'})`);
    } else {
      console.warn(`    WARNING: No featured media found for WP #${target.wp_id}`);
    }

    // 2. Convert HTML -> Strapi blocks + inlineImages
    const { blocks, blocksTemplate, inlineImages } = convertHtmlToStrapiBlocks(
      contentHtml,
      slug,
      allocateFilename
    );

    // 3. Download all inline images
    for (const img of inlineImages) {
      const imgAbsPath = path.join(uploadsDir, img.filename);
      const dl = await downloadFileWithRetry(img.originalUrl, imgAbsPath);
      img.localPath = path.relative(repoRoot, imgAbsPath);
      img.bytes = dl.size;
      delete img.cleanUrl;
    }

    // 4. Taxonomies & mainCategorySlug
    const { categories, tags } = await resolvePostTaxonomies(post, invItem);
    const mainCategorySlug = deriveMainCategorySlug(originalUrl, categories);

    console.log(
      `    Slug: ${slug} | mainCat: ${mainCategorySlug} | Inline images: ${inlineImages.length} (WP raw: ${wpImgCount}) | Blocks: ${blocks
        .map((b) => b.__component.replace('shared.', ''))
        .join(', ')}`
    );

    // 5. Clean title & description
    const cleanTitle = decodeHtmlEntities(post.title?.rendered || invItem?.title || '').trim();
    const description = cleanExcerpt(excerptHtml, blocks);

    // 6. Author metadata
    const embeddedAuthor = post._embedded?.author?.[0];
    const authorName = decodeHtmlEntities(embeddedAuthor?.name || invItem?.author?.name || 'Elian Aguilar').trim();

    extractedArticles.push({
      wp_id: target.wp_id,
      title: cleanTitle,
      slug,
      originalUrl,
      mainCategorySlug,
      publishedAt,
      createdAt: publishedAt,
      author: {
        name: authorName,
        email: authorName === 'Elian Aguilar' ? 'elian_aguilar@yahoo.com' : '',
      },
      categories,
      tags,
      description,
      cover,
      inlineImages,
      blocks,
      blocksTemplate,
    });
  }

  const batchPayload = {
    batch: batchLabel,
    batchNumber: batchNum,
    generatedAt: new Date().toISOString(),
    gcsBaseUrl: GCS_BASE_URL,
    uploadsDir: path.relative(repoRoot, uploadsDir),
    articleCount: extractedArticles.length,
    articles: extractedArticles,
  };

  fs.writeFileSync(outputPath, JSON.stringify(batchPayload, null, 2), 'utf8');
  console.log(`\nSaved batch JSON to ${outputPath}`);

  // Run automated Quality Audit
  console.log('\n================ QUALITY AUDIT ================');
  const audit = runQualityAudit(batchPayload, rawWpMetaById, allInventoryById);
  printAuditReport(audit);

  if (!audit.passedAll) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
