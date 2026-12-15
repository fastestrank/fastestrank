#!/usr/bin/env node

/**
 * resolve-cannibalization.mjs
 *
 * Automated CLI utility to detect duplicate Target Primary Keyword assignments
 * in SEO/public_website_seo_tracking.csv and resolve cannibalization collision clusters
 * using the strict 1:1 Query Ownership Rule established in
 * SEO/technical_seo_audit_and_cannibalization_matrix.md.
 *
 * Usage:
 *   node resolve-cannibalization.mjs --audit
 *   node resolve-cannibalization.mjs --apply [--dry-run]
 *   node resolve-cannibalization.mjs --help
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Root of repository is 4 levels up from .agents/skills/seo-cannibalization-resolver/scripts/
const REPO_ROOT = path.resolve(__dirname, '../../../../');
const DEFAULT_CSV_PATH = path.join(REPO_ROOT, 'SEO/public_website_seo_tracking.csv');

/**
 * Authoritative 1:1 Query Ownership Map
 * Grounded in SEO/technical_seo_audit_and_cannibalization_matrix.md (Section 4 & Section 3).
 * Every URL receives a strictly unique semantic lane to eliminate cannibalization.
 */
export const QUERY_OWNERSHIP_MAP = {
  // --------------------------------------------------------------------------
  // 4.1. Ranking Drop & Forensic Diagnosis Cluster
  // --------------------------------------------------------------------------
  '/ranking-diagnosis/': {
    primary: 'ranking drop diagnosis service',
    secondary: 'diagnose ranking drops; contractor ranking drop audit; seo ranking diagnostic',
    intent: 'Commercial / Service'
  },
  '/blog/why-did-my-rankings-drop/': {
    primary: 'why did my rankings drop',
    secondary: 'how can i check why my rankings dropped; sudden ranking drop causes; why website rankings fell',
    intent: 'Informational (Comprehensive)'
  },
  '/blog/ranking-drop-checklist/': {
    primary: 'website ranking drop checklist',
    secondary: 'ranking drop audit checklist; seo ranking drop checklist; 20 point ranking drop audit',
    intent: 'Informational (Checklist)'
  },
  '/blog/isolate-ranking-drop-root-cause/': {
    primary: 'how to diagnose ranking drops',
    secondary: 'ranking drop root cause analysis; seo ranking troubleshooting workflow',
    intent: 'Informational (Process)'
  },
  '/blog/google-core-update-ranking-drop/': {
    primary: 'google core update ranking drop',
    secondary: 'lost rankings after google core update; core update recovery guide; algorithm drop diagnosis',
    intent: 'Informational (Algo)'
  },
  '/blog/why-rankings-drop-after-google-algorithm-updates/': {
    primary: 'why rankings drop after algorithm updates',
    secondary: 'google algorithm update volatility; serp recalibration vs penalty',
    intent: 'Informational (Algo)'
  },
  '/blog/lost-rankings-after-website-redesign/': {
    primary: 'lost rankings after website redesign',
    secondary: 'redesign traffic drop recovery; seo migration audit after redesign; fixing redesign ranking drops',
    intent: 'Informational (Technical)'
  },
  '/blog/content-decay-why-old-pages-stop-ranking/': {
    primary: 'content decay seo',
    secondary: 'why old pages stop ranking; identifying content decay; reoptimizing decaying blog posts',
    intent: 'Informational (Content)'
  },
  '/blog/how-to-find-out-why-website-lost-traffic/': {
    primary: 'how to find out why website lost traffic',
    secondary: 'website lost organic traffic; analytics traffic drop vs search console; traffic loss triage',
    intent: 'Informational (Analytics)'
  },
  '/blog/core-web-vitals-and-ranking-drops-page-experience/': {
    primary: 'core web vitals ranking drop',
    secondary: 'page experience ranking impact; inp cls ranking drops; technical seo ranking drop',
    intent: 'Informational (Technical)'
  },
  '/features/site-audit/': {
    primary: 'automated seo audit tool',
    secondary: 'website seo audit tool; seo site audit software; crawl and index audit platform',
    intent: 'Commercial Investigation'
  },
  '/library/site-audit/': {
    primary: 'technical seo audit strategy',
    secondary: 'site audit framework; how to run a technical seo audit; website audit strategy library',
    intent: 'Informational Hub'
  },
  '/library/site-audit/index-bloat/': {
    primary: 'how to fix index bloat',
    secondary: 'index bloat audit; clean up google indexed pages; pruning low quality index pages',
    intent: 'Informational (Technical)'
  },
  '/library/site-audit/technical-seo-audit-checklist/': {
    primary: 'technical seo audit checklist',
    secondary: 'turn audit findings into checked tasks; crawl defect triage; technical issue checklist',
    intent: 'Informational'
  },
  '/library/rank-tracking/keyword-ranking-report/': {
    primary: 'keyword ranking report template',
    secondary: 'how to build an seo ranking report; executive ranking drop report; decision based ranking report',
    intent: 'Informational (Reporting)'
  },

  // --------------------------------------------------------------------------
  // 4.2. Backlinks & Lead Magnet Cluster
  // --------------------------------------------------------------------------
  '/shop/backlinks-sheet-for-free/': {
    primary: 'backlinks sheet download',
    secondary: 'free backlinks sheet download; free backlink sheet excel; verified backlinks list download',
    intent: 'Transactional / Lead Magnet'
  },
  '/shop/': {
    primary: 'fastestrank shop and technical resources',
    secondary: 'seo digital products; seo spreadsheets shop; link building sheets store',
    intent: 'Commercial Hub'
  },
  '/blog/': {
    primary: 'seo diagnostics and ranking insights blog',
    secondary: 'fastestrank blog; ranking drop guides; technical seo articles',
    intent: 'Informational Hub'
  },
  '/docs/': {
    primary: 'fastestrank documentation',
    secondary: 'fastestrank mcp docs; ai agent seo setup guide; seo skills documentation',
    intent: 'Technical / Navigational'
  },
  '/features/': {
    primary: 'fastestrank platform features',
    secondary: 'seo intelligence software; rank tracking platform; automated seo audit tool',
    intent: 'Commercial Overview'
  },
  '/library/': {
    primary: 'seo strategy library',
    secondary: 'technical seo guides; link building strategies; ai agent seo workflows',
    intent: 'Informational Hub'
  },
  '/project/': {
    primary: 'seo engineering case studies',
    secondary: 'technical seo results; web development case studies; fastestrank portfolio',
    intent: 'Commercial Proof'
  },
  '/blog/lost-backlinks-why-rankings-fall-when-links-disappear/': {
    primary: 'lost backlinks ranking impact',
    secondary: 'why rankings fall when links disappear; how to recover lost backlinks; lost link reclamation',
    intent: 'Informational'
  },
  '/library/link-building/backlink-audit/': {
    primary: 'how to conduct a backlink audit',
    secondary: 'backlink profile audit; evaluating backlink quality; toxic link analysis',
    intent: 'Informational (Guide)'
  },
  '/library/link-building/how-to-get-backlinks/': {
    primary: 'how to earn backlinks',
    secondary: 'organic backlink acquisition; editorial link building tactics; digital pr link building',
    intent: 'Informational (How-To)'
  },

  // --------------------------------------------------------------------------
  // 4.3. Website Maintenance & Regional Geo Cluster
  // --------------------------------------------------------------------------
  '/website-maintenance-service/doha-qatar/': {
    primary: 'website maintenance qatar',
    secondary: 'website maintenance doha; web maintenance services qatar; doha website support company',
    intent: 'Commercial / Local'
  },
  '/website-maintenance-service/kuwait-city-kuwait/': {
    primary: 'website maintenance kuwait city',
    secondary: 'website maintenance services kuwait; kuwait web maintenance support',
    intent: 'Commercial / Local'
  },
  '/website-maintenance-service/lagos-nigeria/': {
    primary: 'website maintenance services lagos nigeria',
    secondary: 'website maintenance company lagos; web support retainer nigeria',
    intent: 'Commercial / Local'
  },
  '/website-maintenance-service/': {
    primary: 'website maintenance services',
    secondary: 'website maintenance packages; ongoing website support; website upkeep retainer',
    intent: 'Commercial Pillar'
  },
  '/shop/website-maintenance/': {
    primary: 'monthly website maintenance retainer',
    secondary: 'buy website maintenance plan; 199 monthly website support; website maintenance subscription',
    intent: 'Transactional'
  },
  '/blog/website-maintenance-checklist/': {
    primary: 'website maintenance checklist',
    secondary: 'website maintenance schedule template; weekly website maintenance checklist; website audit checklist',
    intent: 'Informational'
  },
  '/blog/website-maintenance-cost-guide/': {
    primary: 'website maintenance cost',
    secondary: 'how much does website maintenance cost; website maintenance pricing guide; monthly website maintenance rates',
    intent: 'Commercial Investigation'
  },
  '/blog/enterprise-website-maintenance-sla/': {
    primary: 'enterprise website maintenance sla',
    secondary: 'website maintenance service level agreement; website uptime sla response times',
    intent: 'B2B Informational'
  },
  '/blog/website-maintenance-packages-scope/': {
    primary: 'what is included in website maintenance',
    secondary: 'website maintenance package scope; website maintenance deliverables; website maintenance inclusions',
    intent: 'Informational'
  },
  '/blog/website-security-maintenance/': {
    primary: 'website security maintenance',
    secondary: 'website security patching; malware prevention website maintenance; hardening website security',
    intent: 'Informational (Technical)'
  },

  // --------------------------------------------------------------------------
  // 4.4. Google Search Console & MCP Cluster
  // --------------------------------------------------------------------------
  '/google-search-console-mcp/': {
    primary: 'google search console mcp server',
    secondary: 'gsc mcp server; google search console mcp no cloud setup; search console for claude',
    intent: 'Commercial / Tool'
  },
  '/features/mcp/': {
    primary: 'seo mcp server for ai agents',
    secondary: 'mcp server for seo; fastestrank mcp; model context protocol search tools',
    intent: 'Commercial Investigation'
  },
  '/docs/mcp/': {
    primary: 'fastestrank mcp setup guide',
    secondary: 'how to install fastestrank mcp; configure mcp for cursor and claude; mcp server json config',
    intent: 'Technical Documentation'
  },
  '/blog/search-console-vs-google-analytics-traffic-drop/': {
    primary: 'search console vs google analytics traffic drop',
    secondary: 'why gsc and ga data disagree; google analytics vs search console for traffic drops',
    intent: 'Informational'
  },
  '/blog/uncovering-search-console-dark-queries/': {
    primary: 'search console dark queries',
    secondary: 'hidden search console queries; anonymized queries in google search console; gsc hidden search terms',
    intent: 'Informational (Advanced)'
  },
  '/library/keyword-research/gsc-programmatic-discovery/': {
    primary: 'programmatic keyword discovery using search console',
    secondary: 'find striking distance keywords in gsc; uncover existing ranking queries in search console',
    intent: 'Informational (Strategic)'
  },
  '/library/keyword-research/intent-beyond-google/': {
    primary: 'search intent research beyond google',
    secondary: 'reddit and forum intent mining; customer search language discovery',
    intent: 'Informational'
  },

  // --------------------------------------------------------------------------
  // 4.5. Local SEO, Regional Terms & Purged Collisions
  // --------------------------------------------------------------------------
  '/blog/seo-companies-in-kochi/': {
    primary: 'seo companies in kochi',
    secondary: 'best seo company in kochi; top seo agency kochi; seo firms in cochin kerala',
    intent: 'Commercial Investigation'
  },
  '/local-seo-search-engine-optimization-service-to-rank-nearby/': {
    primary: 'local seo services',
    secondary: 'google maps seo service; rank nearby local seo; local business optimization',
    intent: 'Commercial Service'
  },
  '/services/': {
    primary: 'fastestrank seo services directory',
    secondary: 'full service seo agency; technical search engine optimization services',
    intent: 'Commercial Hub'
  },
  '/blog/exploring-the-best-e-commerce-seo-agency-to-help-your-website-rank-higher/': {
    primary: 'how to evaluate ecommerce seo agencies',
    secondary: 'best ecommerce seo agency criteria; hiring an ecommerce seo company',
    intent: 'Commercial Investigation'
  },
  '/blog/prompting-claude-code-for-seo/': {
    primary: 'prompting claude code for seo',
    secondary: 'claude code seo prompts; ai assisted seo workflows; prompt engineering for search audits',
    intent: 'Informational (Technical)'
  },
  '/docs/skills/local-seo/': {
    primary: 'local seo agent skill documentation',
    secondary: 'fastestrank local seo skill; ai agent local citation skill',
    intent: 'Documentation'
  },
  '/library/ai-agent-seo/run-seo-from-your-ai-assistant/': {
    primary: 'run seo research from ai assistant',
    secondary: 'mcp seo workflows; executing keyword research with claude',
    intent: 'Informational (Technical)'
  },
  '/library/ai-agent-seo/skills-memory-and-the-trace/': {
    primary: 'seo agent memory and execution trace',
    secondary: 'agentic seo memory; reproducible search workflows',
    intent: 'Informational (Technical)'
  },
  '/library/link-building/': {
    primary: 'link building strategy library',
    secondary: 'authoritative link building tactics; sustainable off page seo',
    intent: 'Informational Hub'
  },
  '/online-reputation-management-service/': {
    primary: 'online reputation management services',
    secondary: 'serp reputation repair; remove negative search results; brand reputation monitoring',
    intent: 'Commercial / Service'
  },
  '/backlink-checker/': {
    primary: 'free backlink checker',
    secondary: 'check backlinks free; website backlink checker online; free referring domain checker',
    intent: 'Transactional / Tool'
  },
  '/features/backlink-checker/': {
    primary: 'backlink monitoring tool',
    secondary: 'backlink analysis software; fastestrank backlink tracker; lost backlink monitor',
    intent: 'Commercial Investigation'
  },

  // --------------------------------------------------------------------------
  // Additional Clusters from Section 3 Cannibalization Matrix
  // --------------------------------------------------------------------------
  '/features/ai-brand-visibility/': {
    primary: 'ai brand visibility tool',
    secondary: 'ai brand visibility; brand visibility tool; monitor brand mentions in llms',
    intent: 'Commercial Investigation'
  },
  '/library/competitive-analysis/backlink-gap-analysis/': {
    primary: 'backlink gap analysis guide',
    secondary: 'how to run backlink gap analysis; competitor backlink comparison; identify linking domains',
    intent: 'Informational'
  },
  '/library/competitive-analysis/keyword-gap-analysis/': {
    primary: 'keyword gap analysis guide',
    secondary: 'competitor keyword gap audit; uncover missed search rankings; organic search gap template',
    intent: 'Informational'
  },
  '/features/rank-tracking/': {
    primary: 'daily rank tracking software',
    secondary: 'daily rank tracking; term rank tracking; keyword rank tracker desktop mobile',
    intent: 'Commercial Investigation'
  },
  '/library/rank-tracking/': {
    primary: 'rank tracking strategy library',
    secondary: 'rank tracking methodologies; serp tracking guides; measuring keyword movements',
    intent: 'Informational Hub'
  },
  '/library/rank-tracking/local-rank-tracking/': {
    primary: 'local rank tracking by location',
    secondary: 'geo grid rank tracking; local search ranking volatility; tracking local pack rankings',
    intent: 'Informational'
  },
  '/library/rank-tracking/which-keywords-to-track/': {
    primary: 'which keywords to track for seo',
    secondary: 'keyword tracking selection; high value search terms; tracking commercial vs informational',
    intent: 'Informational'
  },
  '/blog/ranking-for-the-wrong-audience/': {
    primary: 'ranking for the wrong audience',
    secondary: 'search intent mismatch; auditing keyword audience type; aligning organic traffic with buyers',
    intent: 'Informational'
  },
  '/library/ai-agent-seo/human-in-the-loop-content/': {
    primary: 'human in the loop content creation',
    secondary: 'ai content editing workflows; human oversight for ai generated seo; editorial brief guidelines',
    intent: 'Informational'
  },
  '/reddit-marketing-service/': {
    primary: 'reddit marketing service',
    secondary: 'reddit community seo; authentic reddit brand mentions; reddit marketing campaigns',
    intent: 'Commercial Service'
  },
  '/shop/reddit-comment-service/': {
    primary: 'buy reddit comment service',
    secondary: 'reddit comment replacement guarantee; high karma reddit comments; buy reddit comments',
    intent: 'Transactional / Commercial'
  },
  '/project/html-web3-0-blockchain-website/': {
    primary: 'web3 blockchain website development case study',
    secondary: 'crypto web development; decentralized app frontend; high performance blockchain web architecture',
    intent: 'Commercial Proof'
  },
  '/project/website-development-for-dentist-website/': {
    primary: 'dental clinic website development case study',
    secondary: 'dental website design; healthcare patient conversion; local dental seo case study',
    intent: 'Commercial Proof'
  },
  '/blog/attract-a-younger-audience-to-your-brand/': {
    primary: 'how to reach a younger audience',
    secondary: 'marketing to gen z; younger demographics brand engagement; visual discovery and social search',
    intent: 'Informational'
  },
  '/blog/competitors-outranking-you-how-serp-displacement-works/': {
    primary: 'competitors outranking you serp displacement',
    secondary: 'serp displacement mechanics; competitor outranking diagnosis; search result volatility analysis',
    intent: 'Informational'
  }
};

/** RFC 4180 compliant CSV parser */
export function parseCSV(csvText) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  let i = 0;

  while (i < csvText.length) {
    const char = csvText[i];
    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < csvText.length && csvText[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        } else {
          inQuotes = false;
          i++;
          continue;
        }
      } else {
        cell += char;
        i++;
        continue;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
        i++;
        continue;
      } else if (char === ',') {
        row.push(cell);
        cell = '';
        i++;
        continue;
      } else if (char === '\r') {
        if (i + 1 < csvText.length && csvText[i + 1] === '\n') i++;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
        continue;
      } else if (char === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
        continue;
      } else {
        cell += char;
        i++;
        continue;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

/** RFC 4180 compliant CSV serializer */
export function serializeCSV(rows) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const str = cell == null ? '' : String(cell);
          if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        })
        .join(',')
    )
    .join('\n') + '\n';
}

/** Normalize URL path / slug to ensure leading and trailing slash */
export function normalizeSlug(slug) {
  if (!slug) return '/';
  let s = slug.trim();
  if (!s.startsWith('/')) s = '/' + s;
  if (!s.endsWith('/')) s = s + '/';
  return s;
}

/** Audit CSV rows for duplicate primary keyword assignments */
export function auditCannibalization(rows) {
  if (!rows || rows.length <= 1) {
    return { clusters: [], totalCollidingUrls: 0, uniqueKeywords: 0, totalUrls: 0 };
  }

  const header = rows[0];
  const slugIdx = header.indexOf('Slug');
  const kwIdx = header.indexOf('Target Primary Keyword');
  const catIdx = header.indexOf('Page Category / Route Group');
  const rankIdx = header.indexOf('GSC Average Position');
  const impIdx = header.indexOf('GSC Impressions (Last 3M)');

  const kwToRows = new Map();
  const allUrls = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const slug = normalizeSlug(row[slugIdx]);
    const rawKw = (row[kwIdx] || '').trim();
    const kwKey = rawKw.toLowerCase();

    allUrls.push(slug);

    if (!kwKey) continue;

    if (!kwToRows.has(kwKey)) {
      kwToRows.set(kwKey, {
        keyword: rawKw,
        entries: []
      });
    }

    kwToRows.get(kwKey).entries.push({
      slug,
      category: row[catIdx] || 'unclassified',
      rank: row[rankIdx] || '-',
      impressions: row[impIdx] || '0'
    });
  }

  const clusters = [];
  const collidingUrlsSet = new Set();

  for (const [, data] of kwToRows.entries()) {
    if (data.entries.length > 1) {
      clusters.push({
        keyword: data.keyword,
        count: data.entries.length,
        entries: data.entries
      });
      data.entries.forEach((e) => collidingUrlsSet.add(e.slug));
    }
  }

  // Sort clusters by count descending
  clusters.sort((a, b) => b.count - a.count);

  return {
    clusters,
    totalCollidingUrls: collidingUrlsSet.size,
    uniqueKeywords: kwToRows.size,
    totalUrls: allUrls.length
  };
}

/** Apply 1:1 Query Ownership Map to rows */
export function applyQueryOwnership(rows, { dryRun = false } = {}) {
  const header = rows[0];
  const slugIdx = header.indexOf('Slug');
  const kwIdx = header.indexOf('Target Primary Keyword');
  const secIdx = header.indexOf('Secondary Keywords');
  const intentIdx = header.indexOf('Search Intent');
  const lastModIdx = header.indexOf('Last Modified Date');

  const today = new Date().toISOString().slice(0, 10);
  const reassignments = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const rawSlug = row[slugIdx];
    const slug = normalizeSlug(rawSlug);

    const mapping = QUERY_OWNERSHIP_MAP[slug];
    if (mapping) {
      const oldPrimary = (row[kwIdx] || '').trim();
      const newPrimary = mapping.primary;

      if (oldPrimary.toLowerCase() !== newPrimary.toLowerCase()) {
        reassignments.push({
          slug,
          oldPrimary: oldPrimary || '(empty)',
          newPrimary,
          secondary: mapping.secondary,
          intent: mapping.intent
        });

        if (!dryRun) {
          row[kwIdx] = newPrimary;
          if (secIdx !== -1 && mapping.secondary != null) {
            row[secIdx] = mapping.secondary;
          }
          if (intentIdx !== -1 && mapping.intent != null) {
            row[intentIdx] = mapping.intent;
          }
          if (lastModIdx !== -1) {
            row[lastModIdx] = today;
          }
        }
      }
    }
  }

  return reassignments;
}

function printHelp() {
  console.log(`
seo-cannibalization-resolver — Audit & resolve keyword cannibalization collision clusters

USAGE:
  node resolve-cannibalization.mjs --audit [options]
  node resolve-cannibalization.mjs --apply [options]

OPTIONS:
  --audit             Inspect CSV and print all keyword collision clusters & competing URLs
  --apply             Reassign unique primary keywords based on Section 4 Query Ownership Map
  --dry-run           Preview keyword reassignments without modifying the CSV file
  --csv <path>        Path to public_website_seo_tracking.csv (default: SEO/public_website_seo_tracking.csv)
  -h, --help          Show this help message

COLLISION RESOLUTION LOGIC:
  Enforces the 1:1 Query Ownership Rule from SEO/technical_seo_audit_and_cannibalization_matrix.md:
  - 1 Commercial Pillar per query intent
  - 1 Informational Educational Pillar per topic
  - Differentiated satellite guides and feature landings
  - Automatic purging of scraper artifacts and geographic pollution
`);
}

/** CLI entry point */
export async function main() {
  const args = process.argv.slice(2);
  let mode = null;
  let dryRun = false;
  let csvPath = DEFAULT_CSV_PATH;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    } else if (arg === '--audit') {
      mode = 'audit';
    } else if (arg === '--apply') {
      mode = 'apply';
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--csv' && i + 1 < args.length) {
      csvPath = path.resolve(process.cwd(), args[++i]);
    }
  }

  if (!mode) {
    console.error('Error: Please specify either --audit or --apply.');
    printHelp();
    process.exit(1);
  }

  if (!fs.existsSync(csvPath)) {
    console.error(`Error: CSV tracking file not found at: ${csvPath}`);
    process.exit(1);
  }

  const csvRaw = fs.readFileSync(csvPath, 'utf8');
  const rows = parseCSV(csvRaw);

  if (mode === 'audit') {
    console.log(`\n================================================================`);
    console.log(`🔍 FastestRank SEO Cannibalization & Query Collision Audit`);
    console.log(`Target CSV: ${path.relative(REPO_ROOT, csvPath)}`);
    console.log(`================================================================\n`);

    const result = auditCannibalization(rows);

    if (result.clusters.length === 0) {
      console.log(`✔ ZERO KEYWORD COLLISIONS DETECTED!`);
      console.log(`  All ${result.totalUrls} tracked routes possess unique, non-overlapping primary keywords.\n`);
      process.exit(0);
    }

    console.log(`🚨 Cannibalization Alert: Found ${result.clusters.length} collision cluster(s) across ${result.totalCollidingUrls} URLs.\n`);

    result.clusters.forEach((cluster, idx) => {
      console.log(`----------------------------------------------------------------`);
      console.log(`Cluster #${idx + 1}: "${cluster.keyword}" (${cluster.count} Competing URLs)`);
      console.log(`----------------------------------------------------------------`);
      cluster.entries.forEach((e) => {
        console.log(`  • ${e.slug.padEnd(55)} [${e.category}] (Rank: ${e.rank}, Imp: ${e.impressions})`);
      });
      console.log('');
    });

    console.log(`Summary:`);
    console.log(`  Total Tracked URLs:         ${result.totalUrls}`);
    console.log(`  Total Colliding URLs:       ${result.totalCollidingUrls}`);
    console.log(`  Active Collision Clusters:  ${result.clusters.length}\n`);
    console.log(`Run 'node resolve-cannibalization.mjs --apply' to resolve collisions.\n`);
  } else if (mode === 'apply') {
    console.log(`\n================================================================`);
    console.log(`⚙️ FastestRank Cannibalization Resolution (1:1 Query Ownership)`);
    console.log(`Target CSV: ${path.relative(REPO_ROOT, csvPath)}`);
    if (dryRun) console.log(`[DRY-RUN MODE: No changes will be written to disk]`);
    console.log(`================================================================\n`);

    const preAudit = auditCannibalization(rows);
    console.log(`Pre-resolution collisions: ${preAudit.clusters.length} clusters across ${preAudit.totalCollidingUrls} URLs.\n`);

    const reassignments = applyQueryOwnership(rows, { dryRun });

    if (reassignments.length === 0) {
      console.log(`✔ No reassignments necessary. All URLs in the ownership map are already up to date.\n`);
      process.exit(0);
    }

    console.log(`Applying 1:1 Query Reassignments (${reassignments.length} URLs):\n`);
    reassignments.forEach((r, idx) => {
      console.log(`[${idx + 1}/${reassignments.length}] ${r.slug}`);
      console.log(`   - OLD: "${r.oldPrimary}"`);
      console.log(`   + NEW: "${r.newPrimary}" (Intent: ${r.intent})`);
    });

    if (!dryRun) {
      fs.writeFileSync(csvPath, serializeCSV(rows), 'utf8');
      console.log(`\n✔ Successfully wrote updated CSV to: ${path.relative(REPO_ROOT, csvPath)}`);

      // Post-audit verification
      const updatedRows = parseCSV(fs.readFileSync(csvPath, 'utf8'));
      const postAudit = auditCannibalization(updatedRows);

      console.log(`\n----------------------------------------------------------------`);
      console.log(`Post-Resolution Audit Verification:`);
      console.log(`----------------------------------------------------------------`);
      console.log(`  Remaining Collision Clusters: ${postAudit.clusters.length}`);
      console.log(`  Remaining Colliding URLs:     ${postAudit.totalCollidingUrls}`);

      if (postAudit.clusters.length === 0) {
        console.log(`\n🎉 SUCCESS: 100% of keyword cannibalization collisions resolved!`);
        console.log(`   Zero duplicate primary keywords remain across the entire public website.\n`);
      } else {
        console.log(`\n▲ Notice: ${postAudit.clusters.length} cluster(s) remain unmapped. Run --audit to inspect.`);
      }
    } else {
      console.log(`\n[DRY-RUN] Reassignments preview complete. Run without --dry-run to apply.`);
    }
  }
}

// Run if called directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`Fatal error: ${err.message}`);
    process.exit(1);
  });
}
