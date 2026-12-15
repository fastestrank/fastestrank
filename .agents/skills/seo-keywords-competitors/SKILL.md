---
name: seo-keywords-competitors
description: "End-to-end keyword intelligence and competitor research power skill: discovers keyword opportunities, clusters terms by search intent, maps keywords to URLs, reverse-engineers competitor footprints, and charts market landscape leaders."
---

# FastestRank Keyword & Competitor Intelligence

Unified power skill combining keyword discovery, intent-based clustering, single-competitor reverse-engineering, and macro market landscape analysis.

---

## 1. Core Modules

| Module | Purpose | Reference Document |
|---|---|---|
| **Keyword Discovery & Prioritization** | Expands seed topics, hydrates metrics (volume, KD, intent, CPC), and scores striking-distance terms | This document |
| **Intent Clustering & Mapping** | Groups keywords by search intent, tests SERP overlap, and assigns clusters to specific URLs | `references/clustering.md` |
| **Competitor Footprint Analysis** | Reverse-engineers a single competitor's top pages, non-brand keywords, and vulnerabilities | `references/competitor_analysis.md` |
| **Competitive Landscape Mapping** | Surveys an entire market to identify recurring domain leaders, content formats, and gaps | `references/competitor_analysis.md` |

---

## 2. When to Use

- When looking for new keyword opportunities to target.
- When organizing a large keyword export or GSC query set into clear page-level content briefs.
- When analyzing a specific competitor's organic strategy, top traffic-driving pages, or backlinks.
- When entering a new niche or market and needing to understand who is winning search traffic and why.

*For sitewide crawls, technical audits, Google Business Profile checks, or cannibalization audits, use `seo-audit`.*
*For content brief generation, writing, or publishing pages, use `seo-content-pipeline`.*

---

## 3. Required Inputs & Project Context

- **Required Inputs**:
  - `projectId`: Resolved via `list_projects` or created with `create_project`.
  - For keyword workflows: 1–5 seed terms, target market/country, or GSC access.
  - For competitor workflows: Competitor domain(s) and (optionally) user's domain for direct comparison.

- **Project Context Integration**:
  1. Call `get_project_context` first. Read `business_overview`, `current_goal`, saved `addCompetitors`, and saved `addKeyPages`.
  2. If context is empty, execute a minimal inline check (confirm business and goal in 1–2 questions, save back via `update_project_context`).
  3. Check the research log: reuse any relevant research run within the past 30 days before spending credits.
  4. On completion, persist durable insights:
     - New or verified competitors: `update_project_context({ addCompetitors: [...] })`.
     - Target pages and their assigned clusters: `update_project_context({ addKeyPages: [...] })`.
     - Research log record: `{ appendResearchLog: { summary: "Keywords/Competitors: <input>. Verdict: <summary>" } }`.

---

## 4. MCP Tooling Stack

- **Keyword Research & Metrics**:
  - `research_keywords`: Primary discovery engine from seed topics (returns search volume, difficulty, intent).
  - `get_keyword_metrics`: Hydrates up to 700 known keywords with exact volume, KD, intent, and CPC in a single call.
  - `get_search_console_performance`: Pulls live first-party queries, impressions, CTR, and positions.
  - `list_saved_keywords` / `save_keywords`: Inspect and tag stored keywords.
- **SERP & Ranking Intelligence**:
  - `get_ranked_keywords`: Granular keyword rankings and landing URLs for any domain or page.
  - `get_serp_results`: Live top 10 SERP results for head-to-head intent and format checks.
  - `find_serp_competitors`: Discovers recurring competing domains across target keyword sets.
- **Domain & Authority**:
  - `get_domain_overview`: Monthly organic search traffic estimates, rank counts, and domain authority.
  - `get_backlinks_overview`: Referring domains, total backlinks, and authority indicators.
- **Reports**:
  - `list_reports`, `save_report`: Compiles and saves the deliverable HTML report.

---

## 5. Workflows

### Workflow A: Keyword Discovery & Opportunity Prioritization

1. **First-Party Demand Check (GSC)**:
   - When Search Console is connected, invoke `get_search_console_performance` with `minPosition: 5, maxPosition: 20, minImpressions: 50`.
   - Hydrate these queries using `get_keyword_metrics` to uncover striking-distance keywords (easy ranking gains).
2. **Seed Expansion**:
   - For new topics or markets, run `research_keywords` on 1–5 core seed terms (default to 150 results per seed).
3. **Hydration & Filtering**:
   - Filter out irrelevant, zero-intent, and branded competitor keywords.
   - Run `get_keyword_metrics` on the refined candidate list.
4. **Scoring & Prioritization**:
   Prioritize by actionable opportunity:
   - Strong business alignment with core offer.
   - Realistic Keyword Difficulty (KD < 35 for new/growing sites).
   - High search intent (commercial or transactional over broad informational).
   - Plausible SERP composition (avoid terms entirely dominated by massive institutional sites).
5. **Shortlist & Saving**:
   - Present a focused shortlist (3–5 terms) and an expanded opportunity table.
   - Ask for confirmation before calling `save_keywords`.

---

### Workflow B: Intent Clustering & Page Mapping

*Detailed reference in [`references/clustering.md`](references/clustering.md)*.

1. **Corpus Ingestion**: Gather keywords from research, saved sets, or GSC (`dimensions: ["query", "page"]`).
2. **Semantic Grouping**: Group queries sharing identical search intent and user pain points.
3. **SERP Overlap Verification**: Call `get_serp_results` on borderline terms. If 3 or more URLs in Google's top 5 overlap, merge into a single cluster. If SERPs diverge, split them.
4. **Page Assignment**: Map each cluster to an existing URL, a proposed new page brief, or backlog.
5. **Cannibalization Check**: Verify that no two existing pages target the same cluster.

---

### Workflow C: Single Competitor Deep-Dive

*Detailed reference in [`references/competitor_analysis.md`](references/competitor_analysis.md)*.

1. **Footprint Baseline**: Call `get_domain_overview` for the competitor (and user domain for comparison).
2. **Ranked Keyword Harvest**: Run `get_ranked_keywords` (`excludeBrandTerms: true`, `maxRank: 20`).
3. **Thematic Categorization**: Group their winning keywords into categories (commercial services, comparisons, tools/calculators, informational guides).
4. **Authority Assessment**: Call `get_backlinks_overview` to evaluate domain link strength.
5. **Vulnerability Analysis**: Identify thin pages, outdated years, or weak intent matches where the user can realistically outrank them.

---

### Workflow D: Market Competitive Landscape Mapping

*Detailed reference in [`references/competitor_analysis.md`](references/competitor_analysis.md)*.

1. **Query Set Assembly**: Build 5–10 representative commercial and informational queries.
2. **Competitor Discovery**: Run `find_serp_competitors` to detect recurring search competitors.
3. **Domain Classification**: Classify leaders into Direct Competitors, Publishers, Aggregators/Directories, and Forums.
4. **Footprint Sizing**: Use `get_domain_overview` across the top 3–5 recurring domains.
5. **Strategic Openings**: Pinpoint content types and keyword angles underserved by the current leaders.

---

## 6. Output Format & Report Delivery

All extensive analyses deliver as a publication-ready HTML report saved via `save_report` (`skill: "seo-keywords-competitors"`):

- **Chat Response**: Max 3 concise bullets (Key observation, immediate next check/action, report link).
- **Report Document**:
  - `h1`: Target Topic, Site, or Competitor Domain.
  - **Executive Summary / Snapshot**: Key findings and highest-leverage opening.
  - **Core Opportunity / Vulnerabilities**: Detailed breakdown with tabular evidence (Keyword, Intent, Volume, KD, CPC, Target URL).
  - **Data Visualization**: CSS bar chart comparing volumes or footprint sizes.
  - **What to do next**: Actionable roadmap (e.g. "Create brief for /ranking-drop-checklist/").
  - **How this report was made**: Mandatory `h2` linking to the skill and documenting tools used.

---

## 7. Guardrails

- **Zero Metric Fabrication**: Never invent search volume, KD, or traffic. If the tool returns empty or unavailable, state `unknown`.
- **Business Fit Over Volume**: A 200-search/month buying-intent query is infinitely more valuable than a 15,000-search/month untargeted definition term.
- **Explicit Save Confirmation**: Never invoke `save_keywords` without showing the proposed tags and getting user agreement.
- **Distinct Value**: Never recommend copying competitor copy or heading structures; identify their coverage gaps and produce a superior, more direct answer.
