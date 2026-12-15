# Changelog

All notable changes to the FastestRank public distribution repository are documented in this file.
This project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.1.0] - 2026-12-15

### Changed
- Consolidated SEO skills into 5 power skills (`ai-prompt-research`, `ai-visibility-audit`, `link-prospecting`, `seo-audit`, `seo-keywords-competitors`).
- Expanded `seo-audit` with cannibalization resolution (`scripts/resolve-cannibalization.mjs`), local SEO, and HTML reporting references.
- Rewrote [README.md](./README.md) for SEO discoverability, covering 7 MCP capability pillars, all 5 Agent Skills, `frnk_` API key setup, and example prompts.

### Added
- Automated repository and skill parity checks in CI.

### Removed
- Consolidated `competitive-landscape`, `competitor-analysis`, `keyword-clustering`, `keyword-research`, `local-seo`, `seo-coach`, `seo-project-setup`, and `seo-report` into `seo-keywords-competitors` and `seo-audit`.
- Removed legacy `docs/migration.md` guide.

## [1.0.0] - 2026-09-21

### Added
- Initial standalone public distribution for FastestRank.
- Platform marketplace manifests for `.agents`, `.claude-plugin`, and `.cursor-plugin`.
- Hosted MCP integration targeting `https://app.fastestrank.com/mcp/`.
- 10 canonical SEO Agent Skills:
  - `competitive-landscape`
  - `competitor-analysis`
  - `keyword-clustering`
  - `keyword-research`
  - `link-prospecting`
  - `local-seo`
  - `seo-audit`
  - `seo-coach`
  - `seo-project-setup`
  - `seo-report`
- FastestRank brand assets and documentation.
- Clean-break migration instructions in `docs/migration.md`.
