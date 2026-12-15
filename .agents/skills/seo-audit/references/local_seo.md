# Local SEO & Google Business Profile (GBP) Reference

Comprehensive operational guide for auditing Google Business Profiles, analyzing local packs, and evaluating geographic SERP visibility.

---

## 1. Objectives & Use Cases

- Audit why a business does or does not appear in Google Maps and the Local Pack (top 3 Map Pack) near customers.
- Evaluate multi-location chains and identify underperforming service locations.
- Uncover specific fixes: primary categories, claimed status, review velocity/sentiment, hours, website deep-links, and local rank distribution.
- Use whenever search visibility depends on a physical storefront or defined local service area.

---

## 2. Required Inputs & Setup

1. **`projectId`**: Active project ID resolved via `list_projects` or `create_project`.
2. **Business Identifier**:
   - `cid` or `place_id` (preferred, most reliable for exact matches).
   - Alternatively, business brand name and address/website.
3. **Coordinates**:
   - Latitude/Longitude coordinates of the storefront or centroid of the service area.
   - Derived automatically from `search_local_businesses` or `get_local_serp_results` rows; only prompt the user if ambiguous.
4. **Target Search Queries**:
   - 1 to 3 non-branded search terms customers actually search (e.g. `"emergency plumber"`, `"roof replacement near me"`), never the brand name alone.

---

## 3. Project Context Integration

- Call `get_project_context` first to verify the target business overview, service radius, and target locales.
- If `business_overview` is empty, conduct an inline check (infer business type + location from site, confirm with user, update via `update_project_context`).
- Check the research log: if research for this business/area ran within the last 30 days, reuse findings instead of spending credits.
- Durable writeback:
  - Add local competitors that have active websites via `addCompetitors`.
  - Update `business_overview` if new locations/operating regions are discovered.
  - Append research log entry: `{ appendResearchLog: { summary: "Local SEO: <business> near <area>. Verdict: <conclusion>" } }`.

---

## 4. MCP Tooling Reference

| Tool | Purpose | Usage Note |
|---|---|---|
| `search_local_businesses` | Discover nearby listings, filter by `minRating`, `minReviews`, `isClaimed` | Brand query with wide radius returns category, rating, reviews, claimed status, coordinates, and `cid` for chains. |
| `get_local_serp_results` | Pull Maps/Local Finder results for a query near a coordinate | Rows contain `cid` and `place_id`. Collect once and reuse. |
| `get_business_profile` | Deep-dive profile: hours, attributes, category list | Use when `search_local_businesses` lacks attribute depth. |
| `get_business_reviews` | Review count, rating distribution, text, owner reply status | Queued tool: returns a `taskId` if processing; retry after 30–60s with `taskId` at no extra credit cost. |
| `get_local_rank_grid` | Geo-grid rank check around a coordinate | 3x3 = 9 SERP checks; 5x5 = 25 checks. Warn user before running 5x5. |
| `get_google_business_questions` | GBP Q&A inquiries and answers | Inspects community engagement and missing owner answers. |
| `get_business_updates` | Posts and updates published on the profile | Assesses posting recency and activity cadence. |
| `list_business_categories` | Verified Google Business category slugs | Use to identify miscategorization or missing secondary categories. |

---

## 5. Standard Audit Workflow

1. **Locate & Profile Business**:
   - Execute `search_local_businesses` with brand name and radius to capture `cid`, `place_id`, claimed state, and coordinates.
2. **Local Pack Baseline**:
   - Run `get_local_serp_results` for the main commercial query near coordinates.
   - Record user ranking position vs. top 3–5 competitors in the Local Finder.
3. **Head-to-Head Signal Comparison**:
   - Compare:
     - Primary category and secondary categories (critical ranking factor).
     - Total review count, average star rating, review recency, and owner response rate (`get_business_reviews`).
     - Profile completeness (operating hours, phone, attributes).
     - Landing page link: ensure listing links to a dedicated location page (`/locations/dallas/`), not a generic homepage or redirected URL.
4. **Geo-Grid Visibility Mapping**:
   - Run a 3x3 `get_local_rank_grid` centered on the verified coordinates.
   - Map proximity falloff: determine whether rankings collapse 1–2 miles away from the storefront.
   - Note the #1 ranking competitor at points where the client drops out.
5. **Engagement & Content Audit**:
   - Check `get_google_business_questions` for unaddressed questions.
   - Check `get_business_updates` for posts older than 30 days.
6. **Prioritize Findings**:
   - Hierarchy of impact: Category selection & profile claiming > Review volume/recency > Website link hygiene > Geo proximity barriers > Posting cadence.

---

## 6. Drawing the Grid (Google Maps Widget + SVG Fallback)

Reproduce the standard local rank-grid picture (numbered circles colored by position, storefront marked). Every grid figure carries two things: the JSON data block that the FastestRank viewer renders as a live Google Map (when `GOOGLE_MAPS_API_KEY` is configured), and an inline SVG fallback for print, PDF export, and environments without Maps.

- **Value per point**: With one keyword, the rank. With several keywords, the mean across them to one decimal place (`3.5`). A keyword that searched a point and did not find the business (`rank: null`, no `error`) counts as `21` in that point's average; a value over `20` prints as `20+`. Exclude failed searches (`error: true`) from the point value and all stats.
- **Color scale** (fixed, never restyled per report):
  - `1–3`: `#3F9D4E` (white text)
  - `over 3–5`: `#8BC34A` (white text)
  - `over 5–7`: `#F2C94C` (`#2A1E05` text)
  - `over 7–10`: `#F28C28` (white text)
  - `over 10–15`: `#E23B3B` (white text)
  - `over 15–20`: `#A31515` (white text)
  - `not found`: `#A3ADB8` (white text)
- **The SVG**: North up, west left, 120-unit pitch, radius `22` (`viewBox="0 0 360 400"` for 3x3 with `width="360"`, `viewBox="0 0 600 640"` for 5x5 with `width="480"`). Give the storefront circle a second ring (`fill="none"`, `stroke="#0a0a0a"`, `stroke-width="2"`, `r="27"`), add `"N"` above the top row, and print spacing in `distanceUnit` below the bottom row. Include a `figcaption` listing every value in reading order.
- **Four stat blocks**: (1) Avg. position (mean of point values, two decimals), (2) Rankings distribution (`<=3`, `>3–10`, `>10–20`, `20+` as `.bars`), (3) Avg. position per keyword (mean + top-3 count), (4) Who ranks #1 most often (`topResult` share).
- **The widget figure**: Wrap the JSON block (`<script type="application/json">`) and inline SVG inside `<figure data-widget="rank-grid">`:
  ```html
  <figure data-widget="rank-grid">
  <script type="application/json">{"spacingKm":2,"distanceUnit":"mi","keywords":[{"keyword":"italian restaurant","points":[{"row":0,"col":0,"lat":41.7918,"lng":-88.1714,"rank":3,"top":"La Sorella di Francesca"}]}]}</script>
  <svg viewBox="0 0 360 400" width="360" role="img" aria-label="Rank grid, 3 by 3, 1.2 mi spacing">…</svg>
  <figcaption>…</figcaption>
  </figure>
  ```
  `spacingKm` is the km spacing passed to `get_local_rank_grid` (`2` if omitted); `distanceUnit` matches the tool's `distanceUnit` (`"mi"` or `"km"`). Omit points with `error: true` (the viewer shows "search failed" there).

---

## 7. Multi-Location Businesses

- **Overview Table**: Run `search_local_businesses` to map all locations into a unified overview table (category, claimed, rating, review count).
- **Deep-Dive Allocation**:
  - For **≤ 5 locations**: deep-dive all locations with reviews and grids.
  - For **> 5 locations**: present the snapshot table, then ask the user to pick 1–3 target locations (recommend the location in the densest market with the weakest profile).

---

## 8. Guardrails & Invariants

- **Credit Guard**: Never trigger a 5x5 grid or multi-keyword grids without user confirmation; every node consumes a paid SERP lookup.
- **Identifier Precision**: Match businesses strictly via `cid` or `place_id` to prevent collisions with chains or name duplicates.
- **Interpreting Missing Ranks**: A missing rank at a grid coordinate does not necessarily mean complete invisibility; check `resultsCount`. Sparse areas may return fewer total businesses.
- **No Spam Tactics**: Never recommend review gating, incentivized reviews, fake reviews, or stuffing keywords into GBP business names (risk of algorithmic suspension).
- **Coordinate Verification**: Ensure coordinates match the true storefront address before executing geo-grids.
