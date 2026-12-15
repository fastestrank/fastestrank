# Keyword Cannibalization Detection & Resolution Reference

Framework and automated procedures for detecting, auditing, and resolving keyword cannibalization collision clusters across website routes.

---

## 1. Problem & Architecture

When multiple URLs target the same primary keyword or search intent (for example, multiple blog posts, feature pages, and landing pages fighting over `"why did my rankings drop"` or `"website maintenance"`), search engines face intent ambiguity. 

This leads to:
- Diluted PageRank and internal authority.
- Fragmented backlinks across competing URLs.
- SERP "flipping" (Google oscillating between ranking different URLs, driving down average positions).
- User engagement signals split across commercial and educational pages.

To resolve this, FastestRank enforces the **1:1 Query Ownership Rule**:
1. **One Commercial Pillar per Query Intent**: Only one dedicated commercial route owns the primary transactional keyword (e.g. `/ranking-diagnosis/` owns `ranking drop diagnosis service`).
2. **One Educational Pillar per Topic**: Only one informational article owns the educational query (e.g. `/blog/why-did-my-rankings-drop/` owns `why did my rankings drop`).
3. **Differentiated Satellites & Feature Modules**: Adjacent guides, diagnostic tools, and feature pages receive distinct, unique semantic targets (e.g., Core Web Vitals decay, content decay, index bloat).
4. **Purging Regional Contamination & Artifacts**: Eliminating rogue local keywords and scraper artifacts from non-localized technical pages.

---

## 2. CLI Automation Tool

The resolution automation script is available at:
`.agents/skills/seo-audit/scripts/resolve-cannibalization.mjs`

### A. Audit Mode (Detect Collisions)
Scan the central register (`SEO/public_website_seo_tracking.csv`) for duplicate primary keywords and group them into collision clusters:

```bash
node .agents/skills/seo-audit/scripts/resolve-cannibalization.mjs --audit
```

**Output Details**:
- Collision cluster index and colliding primary keyword.
- Competing URLs with route category, GSC average position, and impressions.
- Summary metrics: total tracked URLs, colliding URLs, active collision clusters.

### B. Preview Reassignment (Dry Run)
Simulate the 1:1 Query Ownership reassignments without modifying files on disk:

```bash
node .agents/skills/seo-audit/scripts/resolve-cannibalization.mjs --apply --dry-run
```

### C. Apply Reassignments (Fix Collisions)
Apply the mapped reassignments, update primary keywords, secondary keywords, and intent in the CSV, and verify zero-collision compliance:

```bash
node .agents/skills/seo-audit/scripts/resolve-cannibalization.mjs --apply
```

---

## 3. Options & Arguments

| Flag | Argument | Description |
|---|---|---|
| `--audit` | _none_ | Inspect tracking dataset and report all collision clusters |
| `--apply` | _none_ | Apply the 1:1 Query Ownership Map to eliminate keyword overlap |
| `--dry-run` | _none_ | Simulate reassignments and display diffs without writing to disk |
| `--csv` | `<path>` | Custom path to CSV file (defaults to `SEO/public_website_seo_tracking.csv`) |
| `-h, --help` | _none_ | Show usage reference and instructions |

---

## 4. Query Ownership Map Rules

All keyword allocations and resolutions strictly adhere to three core principles:

1. **Zero Semantic Overlap**:
   No two URLs in the indexable route manifest may share the same `Target Primary Keyword`.

2. **Intent Alignment by Route Category**:
   - `core-page` / commercial services: target transactional or commercial investigation keywords.
   - `free-tool` / utility: targets tool/calculator queries without signup barriers.
   - `shop/*` / lead magnets: target downloadable resources, templates, and spreadsheets.
   - `blog/*` / `library/*`: target specific educational facets, technical diagnostics, and comparison checklists.

3. **Internal Anchor Text Hygiene**:
   When satellite or supporting articles link to a pillar page, they must use the pillar page's exact primary target keyword as anchor text to reinforce search engine intent mapping.
