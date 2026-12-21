# FastestRank: SEO MCP Server & AI Agent Skills

[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.fastestrank%2Ffastestrank-blue?style=flat-square)](https://registry.modelcontextprotocol.io)
[![Glama Score](https://glama.ai/mcp/servers/fastestrank/fastestrank/badges/score.svg)](https://glama.ai/mcp/servers/fastestrank/fastestrank)
[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)

> Official FastestRank plugin packages, hosted SEO MCP server, and consolidated SEO Agent Skills for Claude Code, Codex CLI, Cursor, and MCP-compatible agents.

[FastestRank](https://www.fastestrank.com/) connects AI agents to live SEO data, technical site audits, keyword & competitor intelligence, backlinks, local Maps rank grids, Google Search Console, Google Analytics 4, and AI search visibility (GEO/AEO) through the hosted MCP server at `https://app.fastestrank.com/mcp/`.

## What the MCP Server Covers

FastestRank exposes 80+ SEO tools over one hosted MCP endpoint so your agent works directly from live search and first-party site data:

| Category | Capabilities |
|---|---|
| **Keyword & SERP Intelligence** | Search volume, keyword difficulty, CPC, search intent, trends, live organic SERPs, and competitor keyword overlap |
| **Technical Site Audits** | Sitewide crawls, broken links, canonical/redirect checks, Core Web Vitals & Lighthouse metrics, and prioritized fixes |
| **AI Search Visibility (GEO / AEO)** | Brand mention & citation checks across ChatGPT, Gemini, and Google AI answers, plus prompt-level citation gap discovery |
| **Domain & Backlinks** | Organic visibility summaries, top ranking pages, backlink profiles, referring domains, and link-prospecting signals |
| **Local SEO & Google Maps** | Google Business Profile (GBP) audits, local SERPs, reviews, Q&A, category slugs, and coordinate-based Maps rank grids |
| **Google Search Console & GA4** | First-party clicks, impressions, CTR, position trends, URL Inspection (index status & canonicals), and GA4 organic landing page metrics |
| **Rank Tracking & Reports** | Saved keyword lists, rank tracker history, shared project context, and shareable HTML SEO reports |

## Curated Agent Skills

MCP supplies the live SEO tools. Agent Skills guide your model through the exact multi-step workflow, quality gates, and deliverable format:

| Skill | Command | What It Does |
|---|---|---|
| `seo-audit` | `/fastestrank:seo-audit` | Runs sitewide technical crawls, Google Business Profile / Maps audits, and keyword cannibalization detection, then outputs a shareable HTML report |
| `seo-keywords-competitors` | `/fastestrank:seo-keywords-competitors` | Discovers keyword opportunities, clusters terms by search intent, maps keywords to URLs, and reverse-engineers competitor footprints |
| `ai-visibility-audit` | `/fastestrank:ai-visibility-audit` | Audits how a brand appears in ChatGPT, Gemini, and Google AI answers and pinpoints the exact pages or citations to fix first |
| `ai-prompt-research` | `/fastestrank:ai-prompt-research` | Discovers what buyers ask AI about a niche, how ChatGPT answers, and which domains earn citations |
| `link-prospecting` | `/fastestrank:link-prospecting` | Finds high-probability backlink targets from SERP and competitor link signals, discovers contact paths, and drafts outreach |

## Free Sandbox & Plans

- **Free sandbox:** 30 MCP calls/month, 0-credit own GSC/GA4 reads within the cap, 50-page site audits, and 50 one-time welcome credits.
- **Base ($10/month):** 2,500-page site audits and unlimited 0-credit GSC/GA4 MCP calls.
- **Pro ($30/month):** 10,000-page site audits and shareable `/s/<token>/` reports.

See [fastestrank.com/pricing](https://www.fastestrank.com/pricing/) for full plan details.

## Quickstart (CLI)

Configure FastestRank in your terminal using the [`fastestrank` npm package](https://www.npmjs.com/package/fastestrank):

```bash
# Pick your client
npx fastestrank init --client claude
npx fastestrank init --client cursor
npx fastestrank init --client codex

# Verify auth and MCP connectivity
npx fastestrank doctor
```

For full setup options, see the [agent setup docs](https://www.fastestrank.com/docs/agent-setup/).

## Installation

### Claude Code (MCP server + skills)

Run these **in-session Claude Code slash commands** (not shell commands) to add the FastestRank marketplace and install the plugin:

```text
/plugin marketplace add fastestrank/fastestrank
/plugin install fastestrank@fastestrank
/reload-plugins
```

Approve the OAuth prompt to connect to `https://app.fastestrank.com/mcp/` (or run `/mcp` if it does not open automatically), then test with `/fastestrank:seo-audit`.

### Codex CLI (MCP server + skills)

```bash
codex plugin marketplace add fastestrank/fastestrank
codex plugin add fastestrank@fastestrank
codex mcp login fastestrank
```

### Cursor

Install the **FastestRank** plugin directly from the Cursor Marketplace and authorize when prompted, or add the MCP server manually in Cursor Settings (`Tools and Integrations` -> `MCP Tools` -> `mcp.json`):

```json
{
  "mcpServers": {
    "fastestrank": {
      "url": "https://app.fastestrank.com/mcp/"
    }
  }
}
```

### Claude Desktop

Open **Customize** -> **Connectors** -> **Add custom connector**, paste `https://app.fastestrank.com/mcp/`, and approve sign-in.

### Glama Connector

Connect through the [FastestRank Glama Connector](https://glama.ai/mcp/connectors/io.github.fastestrank/fastestrank) or inspect the [Glama server listing](https://glama.ai/mcp/servers/fastestrank/fastestrank).

### Install Skills via CLI (other compatible agents)

```bash
npx skills add https://github.com/fastestrank/fastestrank/tree/main/plugins/fastestrank/skills
```

### Headless & CI Authentication

For automated or headless workflows, create a personal `frnk_` API key in the [FastestRank dashboard](https://app.fastestrank.com) under **Settings -> API keys** and pass it via `Authorization: Bearer <token>` (or `x-api-key`). See the [FastestRank MCP setup guide](https://www.fastestrank.com/docs/mcp) for details.

## Example Prompts

Run a skill directly or combine MCP tools in plain language:

```text
/fastestrank:seo-audit example.com
```

```text
/fastestrank:ai-visibility-audit check how example.com is cited for "technical seo mcp server" and list the top 3 fixes
```

```text
/fastestrank:seo-keywords-competitors find competitor keyword gaps for example.com, cluster by search intent, and map each cluster to a target URL
```

```text
Use FastestRank MCP to inspect index status and canonicals for our top 10 blog URLs in Google Search Console, then flag pages that dropped more than 5 positions in the last 28 days.
```

## Sample Output

When an audit or research skill runs, it pulls live data from the MCP endpoint, summarizes prioritized findings in your terminal or chat, and can save a self-contained HTML report to your FastestRank project:

```text
Project: example.com
Workflow: seo-audit + ai-visibility-audit
Checked: 10 priority URLs via GSC URL Inspection, sitewide crawl, 15 AI prompts

Key findings:
1. 3 documentation URLs are crawled but not indexed due to trailing-slash canonical mismatches.
2. Brand is cited in 2 of 15 ChatGPT prompt tests; competing tools win citations via comparison tables and GitHub READMEs.
3. Saved full HTML report to the FastestRank project Reports tab.
```

## Updating Plugins & Skills

Refreshing the MCP connection does not update local skill files. In Claude Code, run:

```bash
/plugin marketplace update fastestrank
/plugin update fastestrank@fastestrank
/reload-plugins
```

If `/reload-plugins` reports `0 skills`, that counter only tracks legacy `commands/` directories. Verify the update by running `/fastestrank:seo-audit`.

## Verification & Development

This repository contains zero runtime dependencies. Validation scripts use standard Node.js (>= 18):

```bash
# Sync canonical skills from .agents/skills/ to plugins/fastestrank/skills/
npm run sync-skills

# Validate skill integrity and skills-lock.json parity
npm run check-skills

# Run full repository sanity and policy checks
npm run check-repo

# Run all checks
npm test
```

## Links, Security & Licences

- Website: [https://www.fastestrank.com/](https://www.fastestrank.com/)
- Documentation: [https://www.fastestrank.com/docs/mcp/](https://www.fastestrank.com/docs/mcp/)
- Dashboard: [https://app.fastestrank.com](https://app.fastestrank.com)
- Security reporting: [SECURITY.md](./SECURITY.md)
- Trademark & brand usage policy: [TRADEMARKS.md](./TRADEMARKS.md)
- Public distribution scope: [docs/PUBLIC_DISTRIBUTION.md](./docs/PUBLIC_DISTRIBUTION.md)
- Third-party notices: [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)
- License: [MIT License](./LICENSE)
