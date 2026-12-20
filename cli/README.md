# fastestrank

Thin remote CLI for FastestRank. Connects directly to `https://app.fastestrank.com/mcp` over Streamable HTTP so plan limits, the monthly Free sandbox cap, and credit billing stay enforced on the server.

## Requirements

- Node.js 20 or later
- A FastestRank account and API key (starting with `frnk_`) from https://app.fastestrank.com/settings

## Commands

```bash
npx fastestrank login [--no-browser]
npx fastestrank logout
npx fastestrank whoami [--json|--md]
npx fastestrank doctor [--json|--md]
npx fastestrank projects [--json|--md]
npx fastestrank use <projectId> [--local] [--no-verify]
npx fastestrank init [--client claude|cursor|codex] [--scope user|project] [--auth oauth|api-key] [--dry-run]
```

## Authentication

- Interactive: `fastestrank login` prompts for a `frnk_` API key without echoing it, verifies it with `whoami` (0 credits, exempt from the Free sandbox cap), and stores it in `~/.config/fastestrank/credentials.json` with mode `0600`.
- Headless / CI: Set `FASTESTRANK_API_KEY=frnk_...`. Environment variables always take precedence over `credentials.json`.
- Custom endpoint: Set `FASTESTRANK_MCP_URL` to override `https://app.fastestrank.com/mcp`.

## Agent Skills

Install public FastestRank skills for compatible agents with:

```bash
npx skills add https://github.com/fastestrank/fastestrank/tree/main/plugins/fastestrank/skills
```

## Exit Codes

- `0`: Success
- `1`: Runtime, network, invalid flag, or missing project error
- `2`: Authentication error (missing or invalid key, HTTP 401/403)
- `3`: Quota, plan, or credit gate (prints https://app.fastestrank.com/subscribe)

## License

MIT
