import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { CliError, SKILLS_INSTALL_COMMAND } from "../errors.js";
import type { InitAuth, InitScope } from "./claude.js";

export function getCursorConfigPath(options: {
  scope: InitScope;
  env?: NodeJS.ProcessEnv;
  cwd?: string;
}): string {
  if (options.scope === "project") {
    return join(options.cwd ?? process.cwd(), ".cursor", "mcp.json");
  }
  const home = options.env?.HOME ?? homedir();
  return join(home, ".cursor", "mcp.json");
}

export interface CursorServerEntry {
  url: string;
  headers?: Record<string, string>;
}

export interface CursorMergeResult {
  client: "cursor";
  scope: InitScope;
  auth: InitAuth;
  configPath: string;
  backupPath: string | null;
  wrote: boolean;
  entry: CursorServerEntry;
  mergedConfig: Record<string, unknown>;
  skillsFallback: string;
  notes: string[];
}

export function buildCursorServerEntry(
  endpoint: string,
  auth: InitAuth,
): CursorServerEntry {
  if (auth === "api-key") {
    return {
      url: endpoint,
      headers: {
        Authorization: "Bearer ${env:FASTESTRANK_API_KEY}",
      },
    };
  }
  return { url: endpoint };
}

export function mergeCursorConfig(options: {
  endpoint: string;
  scope: InitScope;
  auth: InitAuth;
  dryRun?: boolean;
  env?: NodeJS.ProcessEnv;
  cwd?: string;
}): CursorMergeResult {
  const configPath = getCursorConfigPath({
    scope: options.scope,
    env: options.env,
    cwd: options.cwd,
  });
  const entry = buildCursorServerEntry(options.endpoint, options.auth);

  let existing: Record<string, unknown> = {};
  const existed = existsSync(configPath);
  if (existed) {
    try {
      const parsed = JSON.parse(readFileSync(configPath, "utf8")) as unknown;
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        throw new Error("Root JSON value must be an object");
      }
      existing = parsed as Record<string, unknown>;
    } catch (error) {
      throw new CliError({
        code: "INVALID_CURSOR_CONFIG",
        message: `Could not parse ${configPath}: ${error instanceof Error ? error.message : String(error)}. Fix the JSON file and try again.`,
        exitCode: 1,
      });
    }
  }

  const rawServers = existing.mcpServers;
  const servers: Record<string, unknown> =
    typeof rawServers === "object" &&
    rawServers !== null &&
    !Array.isArray(rawServers)
      ? { ...(rawServers as Record<string, unknown>) }
      : {};

  servers.fastestrank = entry;
  const mergedConfig: Record<string, unknown> = {
    ...existing,
    mcpServers: servers,
  };

  let backupPath: string | null = null;
  let wrote = false;
  if (!options.dryRun) {
    const dir = dirname(configPath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    if (existed) {
      backupPath = `${configPath}.bak`;
      copyFileSync(configPath, backupPath);
    }
    writeFileSync(configPath, `${JSON.stringify(mergedConfig, null, 2)}\n`, "utf8");
    wrote = true;
  }

  const notes =
    options.auth === "api-key"
      ? [
          "Set FASTESTRANK_API_KEY in the environment Cursor reads before starting MCP.",
          "Restart or reload Cursor if the server does not appear immediately.",
        ]
      : [
          "Approve the FastestRank login when Cursor prompts for OAuth.",
          "Restart or reload Cursor if the server does not appear immediately.",
        ];

  return {
    client: "cursor",
    scope: options.scope,
    auth: options.auth,
    configPath,
    backupPath,
    wrote,
    entry,
    mergedConfig,
    skillsFallback: SKILLS_INSTALL_COMMAND,
    notes,
  };
}
