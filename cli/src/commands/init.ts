import { spawnSync } from "node:child_process";
import { buildClaudePlan, type InitAuth, type InitScope } from "../clients/claude.js";
import { buildCodexPlan } from "../clients/codex.js";
import { mergeCursorConfig } from "../clients/cursor.js";
import { resolveEndpoint } from "../config.js";
import { CliError } from "../errors.js";
import { jsonSuccess, type OutputFormat } from "../format.js";

export type InitClient = "claude" | "cursor" | "codex";

export interface RunCommandFn {
  (cmd: string, args: string[]): { status: number | null; error?: Error };
}

function defaultRunCommand(
  cmd: string,
  args: string[],
): { status: number | null; error?: Error } {
  const result = spawnSync(cmd, args, { stdio: "inherit" });
  return { status: result.status, error: result.error };
}

function assertClient(raw?: string): InitClient {
  if (!raw) return "claude";
  if (raw === "claude" || raw === "cursor" || raw === "codex") return raw;
  throw new CliError({
    code: "INVALID_CLIENT",
    message: `Unsupported client "${raw}". Choose one of: claude, cursor, codex.`,
    exitCode: 1,
  });
}

function assertScope(raw?: string): InitScope {
  if (!raw) return "user";
  if (raw === "user" || raw === "project") return raw;
  throw new CliError({
    code: "INVALID_SCOPE",
    message: `Unsupported scope "${raw}". Choose one of: user, project.`,
    exitCode: 1,
  });
}

function assertAuth(raw?: string): InitAuth {
  if (!raw) return "oauth";
  if (raw === "oauth" || raw === "api-key") return raw;
  throw new CliError({
    code: "INVALID_AUTH",
    message: `Unsupported auth mode "${raw}". Choose one of: oauth, api-key.`,
    exitCode: 1,
  });
}

export function runInit(options: {
  client?: string;
  scope?: string;
  auth?: string;
  dryRun?: boolean;
  format: OutputFormat;
  env?: NodeJS.ProcessEnv;
  cwd?: string;
  runCommand?: RunCommandFn;
  stdout?: (line: string) => void;
}): void {
  const client = assertClient(options.client);
  const scope = assertScope(options.scope);
  const auth = assertAuth(options.auth);
  const dryRun = Boolean(options.dryRun);
  const env = options.env ?? process.env;
  const cwd = options.cwd ?? process.cwd();
  const endpoint = resolveEndpoint({ env, cwd });
  const runCommand = options.runCommand ?? defaultRunCommand;
  const stdout = options.stdout ?? ((line: string) => process.stdout.write(`${line}\n`));

  if (client === "cursor") {
    const result = mergeCursorConfig({
      endpoint,
      scope,
      auth,
      dryRun,
      env,
      cwd,
    });
    if (options.format === "json") {
      stdout(jsonSuccess("init", { ...result, dryRun }));
      return;
    }
    const lines = [
      dryRun
        ? `Dry run: no files written. Target: ${result.configPath}`
        : `Updated Cursor MCP config: ${result.configPath}`,
      ...(result.backupPath ? [`Backup created: ${result.backupPath}`] : []),
      "",
      "Merged entry:",
      JSON.stringify({ mcpServers: { fastestrank: result.entry } }, null, 2),
      "",
      ...result.notes,
      "",
      "Install skills for compatible agents:",
      `  ${result.skillsFallback}`,
    ];
    stdout(lines.join("\n"));
    return;
  }

  if (client === "claude") {
    const plan = buildClaudePlan({ endpoint, scope, auth });
    let executed = false;
    if (!dryRun) {
      const outcome = runCommand("claude", plan.shellArgs);
      if (outcome.error || outcome.status !== 0) {
        executed = false;
      } else {
        executed = true;
      }
    }
    if (options.format === "json") {
      stdout(jsonSuccess("init", { ...plan, dryRun, executed }));
      return;
    }
    const lines = [
      dryRun
        ? "Dry run: Claude Code command (not executed):"
        : executed
          ? "Configured Claude Code MCP server:"
          : "Run this command to configure Claude Code MCP:",
      `  ${plan.shellCommand}`,
      "",
      "Paste these slash commands inside Claude Code (not in your shell):",
      ...plan.slashCommands.map((cmd) => `  ${cmd}`),
      "",
      ...plan.notes,
      "",
      "Install skills for other agents:",
      `  ${plan.skillsFallback}`,
    ];
    stdout(lines.join("\n"));
    return;
  }

  const plan = buildCodexPlan({ endpoint, scope, auth });
  let executed = false;
  if (!dryRun) {
    const outcome = runCommand("codex", plan.shellArgs);
    if (outcome.error || outcome.status !== 0) {
      executed = false;
    } else {
      executed = true;
    }
  }
  if (options.format === "json") {
    stdout(jsonSuccess("init", { ...plan, dryRun, executed }));
    return;
  }
  const lines = [
    dryRun
      ? "Dry run: Codex CLI command (not executed):"
      : executed
        ? "Configured Codex CLI MCP server:"
        : "Run this command to configure Codex CLI MCP:",
    `  ${plan.shellCommand}`,
    "",
    "Plugin and skill setup commands:",
    ...plan.pluginCommands.map((cmd) => `  ${cmd}`),
    "",
    ...plan.notes,
    "",
    "Install skills for other agents:",
    `  ${plan.skillsFallback}`,
  ];
  stdout(lines.join("\n"));
}
