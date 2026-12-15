---
name: seo-audit
description: "Comprehensive SEO audit and reporting power skill: executes sitewide technical crawls, Google Business Profile / Maps visibility audits, keyword cannibalization detection (1:1 Query Ownership), and compiles self-contained, publication-ready HTML reports."
---

# FastestRank SEO Audit & Reporting

A unified power skill combining sitewide technical SEO audits, Google Business Profile / local pack visibility, keyword cannibalization resolution, and publication-ready self-contained HTML reporting.

---

## 1. Core Modules

| Module | What It Does | Primary Reference |
|---|---|---|
| **Technical Site Audit** | Crawls domain, analyzes indexability, Core Web Vitals (optional), backlinks, and isolates the single "do-this-week" fix | This document |
| **Local SEO & GBP Audit** | Maps Google Business Profile health, categories, review signals, and geo-grid pack rankings | `references/local_seo.md` |
| **Cannibalization Resolver** | Detects duplicate primary keywords across routes and automates 1:1 Query Ownership compliance | `references/cannibalization.md` |
| **HTML Report Engine** | Generates zero-dependency, self-contained Paper White HTML reports saved to the project | `references/reporting.md` |

---

## 2. When to Use

- When asked to audit, inspect, or diagnose an existing website or domain.
- When an owner wants to know why their website or Google Maps listing is not ranking.
- When multiple URLs appear to compete for the same query (SERP oscillation / cannibalization).
- When delivering a client-ready, shareable HTML report with concrete next actions.

*For keyword exploration and competitor footprint reverse-engineering, use `seo-keywords-competitors`.*
*For authoring briefs, writing content, or deploying page updates, use `seo-content-pipeline`.*

---

## 3. Required Inputs & Project Context

- **Required Inputs**:
  - Domain or URL to audit.
  - `projectId`: resolved via `list_projects` (or created via `create_project`).
  - For local audits: business name, `cid` or `place_id`, and storefront coordinates.

- **Project Context Integration**:
  1. Always invoke `get_project_context` first. Use existing business goals and positioning to decide which findings matter.
  2. If `business_overview` is missing, run a minimal inline check (infer from site, confirm with user, write back via `update_project_context`).
  3. Check the research log. If an audit ran within the last 30 days, reuse previous findings instead of consuming extra credits.
  4. On completion, write back durable findings: verified competitors (`addCompetitors`), singled-out key pages (`addKeyPages`), and append to the research log:
     `{ appendResearchLog: { summary: "SEO Audit: <domain>. Verdict: <conclusion>" } }`.

---

## 4. FastestRank MCP Tooling Stack

- **Connectivity & Account**: `whoami` (check status and remaining credits).
- **Projects**: `list_projects`, `create_project`.
- **Crawl & Technical Health**:
  - `run_site_audit`: starts crawl (leave `runLighthouse: false` by default for fast turnaround; enable only if Core Web Vitals are explicitly requested).
  - `get_audit_status`: check progress of the crawl.
  - `get_audit_issues`: inspect categorized errors, warnings, and notices.
  - `get_audit_pages`: retrieve granular per-page URL, status code, canonical, and metadata evidence.
- **Authority & Organic Footprint**:
  - `get_backlinks_overview`: referring domains, backlinks, and dofollow ratios.
  - `get_domain_overview`: organic traffic estimates and ranked keyword counts.
  - `get_ranked_keywords`: which queries send which pages traffic (`resultTypes: ["organic"]`, or `scope: "exact_url"` for specific pages).
  - `get_serp_results`: live check behind every ranking claim (`bestPosition`, `seenIn`, depth 20).
  - `get_search_console_performance`: when connected, first-party clicks and impressions.
  - `get_keyword_metrics` and `research_keywords`: targeted 1–3 seed lookup and demand for candidate queries.
- **Local Pack & GBP**:
  - `search_local_businesses`, `get_local_serp_results`, `get_business_profile`, `get_business_reviews`, `get_local_rank_grid` (see `references/local_seo.md`).
- **Reports**:
  - `list_reports`, `save_report`, `get_report`.

---

## 5. Workflows

### Workflow A: Sitewide Technical SEO Audit (Shortlist-Then-Choose)

1. **Orient**:
   - Call `whoami`, resolve `projectId`, and start `run_site_audit`.
   - While the crawler runs, pull `get_backlinks_overview`, `get_domain_overview`, `get_ranked_keywords` (`resultTypes: ["organic"]`), and inspect the sitemap plus navigation to map the site's page families.
   - If the crawl is broken or nearly empty (SSL error, 5xx server crash, single-page crawl): inspect redirect chains and certificate variants yourself; a dead domain with a live successor flips the recommendation to redirecting the old domain.
2. **Investigate Every Family That Matters**:
   - Read at least two pages per buyer-facing family (best-performing and worst/typical): check status, canonical, index directives, and internal links, and compare against leading SERP results.
   - Run live `get_serp_results` (depth 20) now for the query cluster each candidate page serves, including both sides of stronger-vs-weaker sibling comparisons. Never report an issue you haven't seen in the DOM, headers, or live SERP.
3. **Shortlist Before You Decide**:
   - Write `opportunities.md` in your working folder (working notes, not the deliverable): 5–10 serious candidates across at least three opportunity types (underperforming existing page, unmet demand, winning page to protect, access/indexing/redirect defect, or conversion/next-step friction).
   - Columns: `pages | problem observed | evidence (US monthly cluster volume, spot & page or "not in the first 20 results", date) | proposed change | who searches and why | plausible benefit | effort | main uncertainty`.
4. **Choose & Size Honestly**:
   - Select 1–3 bounded moves that directly fix a demonstrated problem for likely customers. Genuine access/indexing blockers or measurable traffic loss jump the queue. Do not recommend rewriting a page that already ranks near the top.
   - Every shortlist row ends as a move or a row in "What else we checked" with a real reason (including one sentence on why the leader beats the runner-up).
   - Separate measured, estimated, and hypothetical benefits; label position-one scenarios as hypothetical, never invent conversion rates or revenue.
5. **Review, Then Write & Deliver**:
   - Self-review (or second-agent review) the draft against `opportunities.md` to confirm the leading move's evidence, runner-up rebuttal, dates, geography, and rank conventions, then run the "Clean the copy" pass in `references/reporting.md` and save via `save_report` with `skill: "seo-audit"`.

---

### Workflow B: Local SEO & Google Business Profile (GBP) Audit

*Detailed procedure in [`references/local_seo.md`](references/local_seo.md)*.

1. **Find Listing**: Call `search_local_businesses` using the business name to retrieve coordinates, `cid`, `place_id`, and claimed status.
2. **Local Pack Analysis**: Run `get_local_serp_results` for the main commercial search query.
3. **Competitor Comparison**: Compare primary/secondary categories, review volume, rating, owner response rate, and location page deep-links against the top 2 competitors.
4. **Geo-Grid Visibility**: Execute a 3x3 `get_local_rank_grid` to identify where visibility drops off across the service radius.
5. **Action Plan**: Prioritize category updates, listing claiming, and review velocity fixes.

---

### Workflow C: Keyword Cannibalization Resolution

*Detailed procedure in [`references/cannibalization.md`](references/cannibalization.md)*.

1. **Audit Active Collisions**:
   Run the CLI detection script against `SEO/public_website_seo_tracking.csv`:
   ```bash
   node .agents/skills/seo-audit/scripts/resolve-cannibalization.mjs --audit
   ```
2. **Review Intent Collisions**:
   Identify duplicate target keywords across commercial pages, blog posts, and tools.
3. **Apply 1:1 Query Ownership**:
   Simulate and apply reassignments:
   ```bash
   node .agents/skills/seo-audit/scripts/resolve-cannibalization.mjs --apply --dry-run
   node .agents/skills/seo-audit/scripts/resolve-cannibalization.mjs --apply
   ```
4. Ensure internal links from satellite guides use the pillar page's exact primary target keyword as anchor text.

---

### Workflow D: Self-Contained HTML Report Generation

*Detailed specifications and template in [`references/reporting.md`](references/reporting.md)*.

1. **Structure & Styling**:
   - Use the approved Paper White palette and layout.
   - Enforce zero external assets (no external fonts, CDN scripts, or remote images).
   - Render all charts as inline CSS bars or static SVGs.
   - Restrict file size to under 80 KB.
2. **Report Structure (Lead with Verdict + Action Plan)**:
   - `h1`: Report title (e.g. `SEO audit`, or `SEO audit: example.com` when auditing an external site).
   - **Verdict** (`p.verdict`): One sentence (~25 words) naming the leading move and the number or observation that decides it.
   - **What to do** (`ol.plan`): 1–3 moves in priority order, each linking to its `section.move` with its size in figures beneath.
   - **The moves** (`section.move`): Each holding `.facts` (2–3 figure blocks), `.do` ("Do this" numbered steps), `ul.why` (2–3 one-line reasons), and an optional small evidence table.
   - **What else we checked**: One table (`Opportunity | What we found | Decision`) for every shortlist row that did not become a move, starting with the runner-up.
   - **How this report was made**: Mandatory `h2` linking to the skill, Tools/Verified/Not established bullets, and a closed `<details>` "Evidence and methodology" block.
3. **Execution**:
   Run the "Clean the copy" pass from `references/reporting.md`, then save via `save_report` passing `projectId`, `title`, `summary`, and `html`. Present a concise 3-bullet chat summary and the report link.

---

## 6. Guardrails & Invariants

- **Tone**: Calm, objective, plain English. No hyperbole, no buzzwords, no dramatic exclamation marks.
- **Terminology**: Gloss technical terms (canonical, 301 redirect, schema, noindex) on first use.
- **Focus**: A beginner report containing 30 minor nitpicks fails. Limit small fixes to high-impact items.
- **Reporting Invariant**: Never paste the entire HTML report into chat. Chat receives 3 bullets and the saved report URL.
- **Accuracy**: Missing backlink or rank data indicates "no recorded historical data", not a penalty. Separate automated metrics from hand-verified facts.
