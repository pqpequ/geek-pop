#!/usr/bin/env node
/**
 * Deterministically renders project/content-migration-cine.md
 * from cms/data/cine-inventory.json.
 *
 * Usage:
 *   node cms/scripts/render-cine-tracker.js
 *
 * Future batches: after refreshing cms/data/cine-inventory.json (via
 * cms/scripts/inventory-cine-articles.js) and completing review/build
 * verification for a batch, add its batch key to VERIFIED_BATCHES below
 * and re-run this script.
 */

const fs = require("fs");
const path = require("path");

const REPO_ROOT = path.resolve(__dirname, "../..");
const INPUT_PATH = path.join(REPO_ROOT, "cms/data/cine-inventory.json");
const OUTPUT_PATH = path.join(REPO_ROOT, "project/content-migration-cine.md");

// Batches that have passed post-migration review and Astro build verification.
const VERIFIED_BATCHES = new Set([
  "Batch 0 (Initial)",
  "Batch 1",
  "Batch 2",
  "Batch 3",
  "Batch 4",
  "Batch 5",
  "Batch 6",
  "Batch 7",
  "Batch 8",
  "Batch 9",
  "Batch 10",
  "Batch 11",
  "Batch 12",
  "Batch 13",
  "Batch 14",
  "Batch 15",
  "Batch 16",
  "Batch 17",
  "Batch 18",
  "Batch 19",
  "Batch 20",
  "Batch 21",
  "Batch 22",
  "Batch 23",
  "Batch 24",
  "Batch 25",
  "Batch 26",
  "Batch 27",
  "Batch 28",
  "Batch 29",
  "Batch 30",
  "Batch 31",
  "Batch 32",
]);

function escapeMdCell(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/\r?\n/g, " ")
    .replace(/\|/g, "\\|")
    .trim();
}

function formatBatchLabel(rawBatch) {
  if (rawBatch === "Batch 0 (Already Migrated)") {
    return "Batch 0 (Initial)";
  }
  return rawBatch;
}

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function getDateOnly(article) {
  return (article.date_local || article.publishedAt || "").slice(0, 10);
}

function formatNumber(n) {
  return Number(n).toLocaleString("en-US");
}

function formatPercent(part, total) {
  if (!total) return "0.0%";
  return `${((part / total) * 100).toFixed(1)}%`;
}

function main() {
  if (!fs.existsSync(INPUT_PATH)) {
    console.error(`Error: Inventory file not found at ${INPUT_PATH}`);
    process.exit(1);
  }

  const inventory = JSON.parse(fs.readFileSync(INPUT_PATH, "utf8"));
  const articles = inventory.articles || [];
  const summary = inventory.summary || {};
  const unmigratedTax = inventory.unmigratedTaxonomies || {};

  const totalCount = articles.length;
  const migratedCount = articles.filter((a) => a.migrated).length;
  const unmigratedCount = totalCount - migratedCount;

  // Group articles by normalized batch label while preserving order
  const batchOrder = [];
  const batchMap = new Map();
  for (const article of articles) {
    const label = formatBatchLabel(article.batch);
    if (!batchMap.has(label)) {
      batchMap.set(label, []);
      batchOrder.push(label);
    }
    batchMap.get(label).push(article);
  }

  // Sort batches: Batch 0 (Initial) first, then Batch 1..N numerically
  batchOrder.sort((a, b) => {
    const numA = Number((a.match(/Batch\s+(\d+)/i) || [])[1] ?? 9999);
    const numB = Number((b.match(/Batch\s+(\d+)/i) || [])[1] ?? 9999);
    return numA - numB;
  });

  // Count completed, verified, and remaining batches dynamically
  const completedBatchLabels = [];
  const verifiedBatchLabels = [];
  const remainingBatchLabels = [];
  for (const label of batchOrder) {
    const list = batchMap.get(label);
    const doneInBatch = list.filter((a) => a.migrated).length;
    if (doneInBatch === list.length) {
      completedBatchLabels.push(label);
      if (VERIFIED_BATCHES.has(label)) verifiedBatchLabels.push(label);
    } else {
      remainingBatchLabels.push(label);
    }
  }
  const plannedBatchCount = batchOrder.filter(
    (b) => b !== "Batch 0 (Initial)"
  ).length;
  const remainingBatchCount = remainingBatchLabels.length;

  // Compute Year Breakdown (descending by year)
  const yearStats = new Map();
  for (const a of articles) {
    const year = getDateOnly(a).slice(0, 4) || "Unknown";
    if (!yearStats.has(year)) {
      yearStats.set(year, { total: 0, migrated: 0, unmigrated: 0 });
    }
    const row = yearStats.get(year);
    row.total += 1;
    if (a.migrated) row.migrated += 1;
    else row.unmigrated += 1;
  }
  const sortedYears = [...yearStats.keys()].sort((a, b) => b.localeCompare(a));

  // Compute Category Breakdown across all 329 articles
  const catStats = new Map();
  for (const a of articles) {
    for (const c of a.categories || []) {
      if (!catStats.has(c.slug)) {
        catStats.set(c.slug, {
          id: c.id,
          name: c.name,
          slug: c.slug,
          total: 0,
          migrated: 0,
          unmigrated: 0,
        });
      }
      const row = catStats.get(c.slug);
      row.total += 1;
      if (a.migrated) row.migrated += 1;
      else row.unmigrated += 1;
    }
  }
  const sortedCategories = [...catStats.values()].sort(
    (a, b) => b.total - a.total || a.name.localeCompare(b.name)
  );

  // Compute Unique WP Tags dynamically from articles (all 329 vs currently unmigrated)
  const allUniqueTags = new Set();
  const unmigratedUniqueTags = new Set();
  for (const a of articles) {
    for (const t of a.tags || []) {
      const key = t.id != null ? String(t.id) : t.slug;
      allUniqueTags.add(key);
      if (!a.migrated) unmigratedUniqueTags.add(key);
    }
  }
  const unmigratedUniqueTagsCount = unmigratedUniqueTags.size;

  const lines = [];

  // Header
  lines.push("# Cine Content Migration Tracker (`cine/[slug]`)");
  lines.push("");
  lines.push(
    "> **Workstream Separation**: This ledger tracks **content migration** for all `cine/[slug]` articles from WordPress (`elian.neftis.tv`) to Strapi v5. It is maintained strictly independently from the engineering [Development Board](./development-board.md)."
  );
  lines.push(">");
  lines.push(
    `> **Source of Truth**: [\`cms/data/cine-inventory.json\`](../cms/data/cine-inventory.json) (snapshot generated \`${inventory.generatedAt || "N/A"}\`). Re-render deterministically after updating the inventory with \`node cms/scripts/render-cine-tracker.js\`.`
  );
  lines.push("");
  lines.push("---");
  lines.push("");

  // Section 1: Overview & Progress Summary
  lines.push("## Overview & Progress Summary");
  lines.push("");
  lines.push("| Metric | Value | Notes |");
  lines.push("| :--- | :--- | :--- |");
  lines.push(
    `| **Total \`cine/[slug]\` Articles** | **${formatNumber(totalCount)}** | Out of ${formatNumber(summary.totalWpPublishedPosts || 557)} total published WP posts (${formatNumber(summary.nestedCineUrlPostsCount || 0)} nested \`/cine/*/*\` URLs) |`
  );
  lines.push(
    `| **Migrated (\`DONE\`)** | **${formatNumber(migratedCount)}** (${formatPercent(migratedCount, totalCount)}) | ${completedBatchLabels.join(", ")} (${verifiedBatchLabels.length} verified, ${completedBatchLabels.length - verifiedBatchLabels.length} pending build check) |`
  );
  const remainingNote =
    remainingBatchCount === 0
      ? "All batches migrated (0 remaining)"
      : `Remaining across ${formatNumber(remainingBatchCount)} ${remainingBatchCount === 1 ? "batch" : "batches"} (${remainingBatchLabels[0]} – ${remainingBatchLabels[remainingBatchLabels.length - 1]})`;
  lines.push(
    `| **Unmigrated (\`TODO\`)** | **${formatNumber(unmigratedCount)}** (${formatPercent(unmigratedCount, totalCount)}) | ${remainingNote} |`
  );
  lines.push(
    `| **Total Planned Batches** | **${formatNumber(plannedBatchCount)}** (${formatNumber(remainingBatchCount)} remaining) | \`Batch 1\` – \`Batch ${plannedBatchCount}\` (plus \`Batch 0 (Initial)\`) |`
  );
  lines.push(
    `| **Unique WP Tags** | **${formatNumber(unmigratedUniqueTagsCount)}** unmigrated / **${formatNumber(allUniqueTags.size)}** total | Distinct WordPress tags referenced across unmigrated / all \`cine/[slug]\` articles |`
  );
  lines.push(
    `| **Missing Featured Media** | **${formatNumber(summary.unmigratedMissingFeaturedMediaCount || 0)}** | Every unmigrated \`cine/[slug]\` article has a WordPress featured image |`
  );
  if (typeof summary.cineCategoryWithDifferentUrlCount === "number") {
    lines.push(
      `| **Out-of-Scope \`Cine\`-Tagged Posts** | **${formatNumber(summary.cineCategoryWithDifferentUrlCount)}** | Posts with WP category \`Cine\` under non-\`/cine/\` URLs (e.g. \`/cultura-pop/\`); excluded from this ledger |`
    );
  }
  lines.push("");

  // Year Breakdown
  lines.push("### Year Breakdown");
  lines.push("");
  lines.push("| Year | Total | Migrated (`DONE`) | Unmigrated (`TODO`) | Progress |");
  lines.push("| :--- | ---: | ---: | ---: | ---: |");
  for (const year of sortedYears) {
    const r = yearStats.get(year);
    lines.push(
      `| ${year} | ${formatNumber(r.total)} | ${formatNumber(r.migrated)} | ${formatNumber(r.unmigrated)} | ${formatPercent(r.migrated, r.total)} |`
    );
  }
  lines.push(
    `| **Total** | **${formatNumber(totalCount)}** | **${formatNumber(migratedCount)}** | **${formatNumber(unmigratedCount)}** | **${formatPercent(migratedCount, totalCount)}** |`
  );
  lines.push("");

  // Category Breakdown
  lines.push("### Category Breakdown");
  lines.push("");
  lines.push(
    "> Note: Articles may belong to multiple WordPress categories (every article in this ledger has `Cine`, and most also have `Reseñas`, `Análisis`, `Entrevistas`, or `Animación`)."
  );
  lines.push("");
  lines.push(
    "| WP Category | WP ID | Slug | Total Articles | Migrated (`DONE`) | Unmigrated (`TODO`) |"
  );
  lines.push("| :--- | ---: | :--- | ---: | ---: | ---: |");
  for (const c of sortedCategories) {
    lines.push(
      `| ${escapeMdCell(c.name)} | ${c.id} | \`${escapeMdCell(c.slug)}\` | ${formatNumber(c.total)} | ${formatNumber(c.migrated)} | ${formatNumber(c.unmigrated)} |`
    );
  }
  lines.push("");
  lines.push("---");
  lines.push("");

  // Section 2: Batch Summary Table
  lines.push("## Batch Summary");
  lines.push("");
  lines.push(
    "| Batch | Articles | Date Range (Oldest → Newest) | Status | Review / Build Verification |"
  );
  lines.push("| :--- | ---: | :--- | :--- | :--- |");

  for (const label of batchOrder) {
    const list = batchMap.get(label);
    const dates = list.map(getDateOnly).filter(Boolean).sort();
    const oldest = dates[0] || "N/A";
    const newest = dates[dates.length - 1] || "N/A";
    const dateRange = oldest === newest ? oldest : `${oldest} → ${newest}`;

    const doneInBatch = list.filter((a) => a.migrated).length;
    let status;
    if (doneInBatch === list.length) status = "`DONE`";
    else if (doneInBatch > 0) status = "`IN-PROGRESS`";
    else status = "`TODO`";

    const verification = VERIFIED_BATCHES.has(label)
      ? "`VERIFIED`"
      : doneInBatch === list.length
        ? "`PENDING_BUILD_CHECK`"
        : "`PENDING`";
    const anchor = slugifyHeading(label);

    lines.push(
      `| [${label}](#${anchor}) | ${list.length} | ${dateRange} | ${status} | ${verification} |`
    );
  }
  lines.push("");
  lines.push("---");
  lines.push("");

  // Section 3: Complete Article Ledger Grouped by Batch
  lines.push("## Complete Article Ledger (Grouped by Batch)");
  lines.push("");
  lines.push(
    `All **${formatNumber(totalCount)}** \`cine/[slug]\` articles ordered chronologically from newest to oldest within each batch.`
  );
  lines.push("");

  let globalIndex = 0;
  for (const label of batchOrder) {
    const list = batchMap.get(label);
    const dates = list.map(getDateOnly).filter(Boolean).sort();
    const oldest = dates[0] || "N/A";
    const newest = dates[dates.length - 1] || "N/A";
    const dateRange = oldest === newest ? oldest : `${oldest} → ${newest}`;

    const doneInBatch = list.filter((a) => a.migrated).length;
    const batchStatus =
      doneInBatch === list.length
        ? "DONE"
        : doneInBatch > 0
          ? "IN-PROGRESS"
          : "TODO";
    const verification = VERIFIED_BATCHES.has(label)
      ? "VERIFIED"
      : doneInBatch === list.length
        ? "PENDING_BUILD_CHECK"
        : "PENDING";

    lines.push(`### ${label}`);
    lines.push("");
    lines.push(
      `- **Articles**: ${list.length} | **Date Range**: ${dateRange} | **Status**: \`${batchStatus}\` | **Review / Build Verification**: \`${verification}\``
    );
    lines.push("");
    lines.push(
      "| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |"
    );
    lines.push("| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |");

    for (const a of list) {
      globalIndex += 1;
      const dateStr = getDateOnly(a);
      const title = escapeMdCell(a.title);
      const slug = `\`${escapeMdCell(a.slug)}\``;
      const cats = (a.categories || []).map((c) => escapeMdCell(c.name)).join(", ") || "—";
      const tags = (a.tags || []).map((t) => escapeMdCell(t.name)).join(", ") || "—";
      const status = a.migrated ? "`DONE`" : "`TODO`";

      lines.push(
        `| ${globalIndex} | ${a.wp_id} | ${dateStr} | ${title} | ${slug} | ${cats} | ${tags} | ${status} |`
      );
    }

    lines.push("");
  }

  fs.writeFileSync(OUTPUT_PATH, lines.join("\n"), "utf8");

  console.log(`Rendered ${OUTPUT_PATH}`);
  console.log(
    `Verified counts: total=${globalIndex}, migrated=${migratedCount}, unmigrated=${unmigratedCount}, batches=${batchOrder.length} (${completedBatchLabels.length} DONE, ${remainingBatchCount} TODO)`
  );
}

main();
