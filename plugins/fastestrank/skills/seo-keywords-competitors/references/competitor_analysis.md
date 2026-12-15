# Competitor Analysis & Competitive Landscape Reference

Operational guide for reverse-engineering competitor organic footprints, mapping SEO market leaders, and uncovering strategic search openings.

---

## 1. Objectives & Scope

- **Single Competitor Deep-Dive**: Evaluate one specific competitor to determine what content works for them, which keywords drive their organic traffic, where their backlink profile is strong, and where they are vulnerable.
- **Competitive Landscape Mapping**: Survey an entire market or query set to identify recurring organic leaders, understand content formats winning the SERPs, and spot underserved intent clusters.
- **Separation of Competitor Types**:
  - *Direct Business Competitors*: Offer identical services/software to the same audience.
  - *SEO Competitors*: High-ranking domains on target search terms (publishers, media, directories, forums, docs) that do not sell a competing product.

---

## 2. MCP Toolset for Competitor Intelligence

| Tool | Role | Notes |
|---|---|---|
| `get_domain_overview` | Baseline footprint | Sizes estimated monthly organic traffic, total ranked keywords, and domain authority. |
| `get_ranked_keywords` | Granular keyword harvest | Retrieves exact keywords, URLs, positions, search volume, intent, and SERP feature types for a domain. Filter by `maxRank`, `minSearchVolume`, `excludeBrandTerms`. |
| `find_serp_competitors` | Automated search competitor discovery | Analyzes search result overlap across target keywords to identify real organic competitors at scale. |
| `get_backlinks_overview` | Authority profile | Analyzes referring domains, total backlinks, and domain authority distribution. |
| `get_serp_results` | Live head-to-head SERP inspection | Inspects the top 10 positions for critical shared keywords to examine title angles, content types, and intent nuances. |
| `get_search_console_performance` | First-party baseline | When comparing against the client's own domain, use real GSC clicks/impressions rather than third-party estimations. |

---

## 3. Workflow A: Single Competitor Deep-Dive

1. **Establish Baseline**:
   - Run `get_domain_overview` for the competitor. If comparing to the user, run for both domains (or pull GSC for the user).
2. **Keyword Harvest & Filtering**:
   - Call `get_ranked_keywords` for the competitor domain.
   - Filter out pure brand terms (`excludeBrandTerms: true`) to focus on non-branded demand.
   - Identify top traffic-generating URLs and their target queries.
3. **Thematic Content Categorization**:
   Group the competitor's top keywords into actionable commercial categories:
   - *Commercial / Category Terms*: Core service/product landing pages.
   - *Alternatives & Comparisons*: "Competitor A vs Competitor B" or "Alternatives to X".
   - *Tools & Calculators*: Free utilities capturing high-volume top-of-funnel traffic.
   - *Educational Guides*: Problem-oriented how-tos and technical guides.
   - *Local / Geo Pages*: Dedicated city or regional service pages.
4. **Authority & Link Profile**:
   - Check `get_backlinks_overview` to understand whether rankings are driven by content quality or insurmountable domain authority.
5. **Identify Vulnerabilities**:
   - Look for thin content ranking on low-competition terms.
   - Look for outdated dates (e.g. "2024" in titles).
   - Look for poor searcher intent match (e.g. a blog post ranking where users want a tool).
6. **Synthesize Takeaways**:
   - What they do well (proven content structures to learn from).
   - Where they are vulnerable (openings to target).
   - What to avoid copying (low-intent vanity keywords).

---

## 4. Workflow B: Macro Competitive Landscape Mapping

1. **Define Representative Query Set**:
   - Assemble 5–10 representative seed queries spanning commercial, informational, and comparison intent.
2. **Discover Recurring Domains**:
   - Call `find_serp_competitors` across the query set or run `get_serp_results` on priority terms.
   - Classify recurring domains by type:
     - Direct SaaS / Service Competitors
     - Industry Publishers & Media
     - Aggregators / Marketplaces / Directories
     - Community / Forums (Reddit, Quora, StackOverflow)
     - Documentation / Open Source Repositories
3. **Size Market Leaders**:
   - Run `get_domain_overview` on the top 3–5 recurring domains to compare relative organic footprint.
4. **Identify Strategic Gaps**:
   - Find intent clusters dominated by weak directory listings or forums — these represent high-probability ranking opportunities for authoritative, focused content.
5. **Formulate Market Entry Plan**:
   - Detail the best entry angle: product pages vs free tools vs deep educational comparisons.

---

## 5. Reporting & Deliverables

- Deliver findings as a self-contained report via `save_report` with `skill: "seo-keywords-competitors"`.
- Table layout:
  - **Snapshot**: Competitor domain, estimated traffic, keyword count, referring domains.
  - **The Big Lesson**: The single primary strategic takeaway.
  - **Vulnerabilities**: Concrete ranking weaknesses ordered by feasibility.
  - **Theme Table**: Keyword theme, volume, example queries, and current winner.
- Footer: Include the standard "How this report was made" section citing tool calls and manual verification.

---

## 6. Guardrails

- **No Blind Copying**: Never recommend copying competitor headings or copy. Always formulate a distinct angle or superior user experience.
- **Estimate Caution**: FastestRank domain overviews provide directional estimates; label them as estimates rather than audited analytics.
- **Intent Alignment**: Do not treat every high-volume competitor keyword as desirable. Filter strictly for commercial relevance.
- **Distinguish Local from National**: Do not judge local pack visibility from national domain authority metrics alone.
