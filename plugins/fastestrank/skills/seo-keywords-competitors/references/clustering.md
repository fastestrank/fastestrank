# Keyword Clustering & Intent Mapping Reference

Methodology and workflows for grouping discovered keywords into intent-aligned clusters and mapping them to existing or proposed URLs.

---

## 1. Goal & Core Principle

Keyword clustering is a **keyword-to-page mapping workflow**, not an arbitrary semantic grouping exercise. The objective is to ensure search engines and users encounter a single, definitive page that satisfies their intent without triggering cannibalization.

**The Golden Rule of Clustering**:
- Keywords that share the **same SERP intent** and can be satisfied by the **same page experience** belong together in a single cluster.
- Keywords with different buyer stages, distinct transactional goals, or divergent SERP formats (e.g. tool vs educational article) must be split into separate clusters and URLs.
- Lexical similarity does not imply shared intent (e.g. `"best seo audit tools"` is a listicle/comparison query; `"seo audit checklist"` is a how-to guide; `"free seo audit tool"` is an interactive utility).

---

## 2. Required Inputs & Setup

- `projectId`: Resolved via `list_projects`.
- Candidate keyword set: From `research_keywords`, `list_saved_keywords`, `get_ranked_keywords`, or Google Search Console.
- URL map / site manifest: Saved key pages in project context, or `SEO/public_website_seo_tracking.csv`.

---

## 3. Project Context Integration

1. Call `get_project_context` first to retrieve existing saved key pages (`addKeyPages`), target audience, and primary commercial goals.
2. If key pages are absent, propose a shortlist from the site structure or GSC and confirm with the user before clustering.
3. Check the research log for prior keyword research runs (re-use data within 30 days).
4. On completion, write durable page mappings back to context:
   `update_project_context({ addKeyPages: [{ url, role: "hub"|"spoke"|"money", topic: "<cluster>" }] })`.
   Append to research log:
   `{ appendResearchLog: { summary: "Keyword clustering: <keyword set>. Verdict: <summary>" } }`.

---

## 4. MCP Tooling

| Tool | Purpose |
|---|---|
| `list_saved_keywords` | Retrieve tagged or previously discovered keyword lists. |
| `get_search_console_performance` | Pull real queries with `dimensions: ["query", "page"]` to map real demand to existing ranking URLs. |
| `get_ranked_keywords` | Extract current ranking queries and their ranking URLs for a domain. |
| `get_serp_results` | Validate borderline terms by inspecting SERP overlap (if 3+ top-ranking URLs are identical across queries, they belong in one cluster). |
| `get_local_serp_results` | Validate whether terms trigger local pack / map results requiring dedicated location pages. |
| `save_keywords` | Tag clusters in the database (e.g. `topic:<cluster>`, `intent:<stage>`, `page:<slug>`) upon user confirmation. |

---

## 5. Step-by-Step Clustering Workflow

1. **Assemble the Raw Keyword Corpus**:
   - GSC first: Pull queries earning impressions using `get_search_console_performance` with `dimensions: ["query", "page"]`.
   - Seed expansion: Hydrate with `research_keywords` or `get_ranked_keywords`.
2. **Deduplicate & Cleanse**:
   - Strip off-brand, irrelevant, or zero-intent queries.
   - Group singular/plural and minor typographical variations together.
3. **Intent Classification**:
   Classify each query into intent buckets:
   - *Informational*: Problem exploration, definitions, how-to ("how to find broken links").
   - *Commercial Investigation*: Vetting options, reviews, alternatives ("fastestrank vs ahrefs").
   - *Transactional / Service*: Ready to purchase or hire ("ranking drop diagnosis service").
   - *Navigational / Brand*: Looking for a specific portal or login.
   - *Utility*: Wanting an immediate calculator, tester, or generator.
4. **SERP Overlap Verification**:
   - For high-priority borderline keywords, check `get_serp_results`.
   - If Google serves the same 3+ URLs in the top 5 for both terms, combine them into one cluster. If the SERP results are completely disjointed, split them.
5. **Assign to Page Targets**:
   Assign each cluster to one of three dispositions:
   - **Existing URL**: The page exists and needs content/heading optimization to capture the cluster.
   - **New Page Proposal**: No current URL satisfies this intent; create a new brief in the pipeline.
   - **Do-Not-Target / Backlog**: Low commercial fit or excessive difficulty.
6. **Detect & Resolve Cannibalization**:
   - Check if multiple existing URLs rank for keywords in the same cluster.
   - Select the designated primary owner URL and plan redirects or de-optimization for the cannibalizing pages.
7. **Cluster Tagging**:
   - Prompt the user before executing `save_keywords`.
   - Use structured tags: `cluster:<name>`, `intent:<intent>`, `target:<slug>`.

---

## 6. Deliverable Format

- **Summary**: Total clusters identified, total target pages (existing vs new), and cannibalization alerts.
- **Cluster Map Table**:
  - Cluster Name
  - Primary Target Keyword
  - Search Intent
  - Combined Search Volume & Average KD
  - Target URL (or Proposed Slug)
  - Page Role (`money`, `hub`, `spoke`, `utility`)
- **Action Plan**: Sequenced recommendation of which pages to optimize first and which new briefs to author.

---

## 7. Guardrails

- **Avoid Over-Clustering**: For sets under 15 keywords, maintain a simple list rather than creating fractional single-keyword clusters.
- **Respect SERP Intent**: Never force two queries into one page purely because the words sound similar.
- **Explicit Confirmation for Tags**: Never overwrite or bulk-tag saved keywords in the database without showing the proposed tags and receiving user consent.
