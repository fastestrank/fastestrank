import { parseArgs } from "node:util";
import { runDoctor } from "./commands/doctor.js";
import { runInit } from "./commands/init.js";
import { runLogin } from "./commands/login.js";
import { runLogout } from "./commands/logout.js";
import { runProjects } from "./commands/projects.js";
import { runUse } from "./commands/use.js";
import { runWhoami } from "./commands/whoami.js";
import { CliError, formatErrorForText, SKILLS_INSTALL_COMMAND } from "./errors.js";
import { jsonFailure, type OutputFormat } from "./format.js";
import type { createMcpSession } from "./mcp-client.js";

export const CLI_VERSION = "0.1.0";

export const HELP_TEXT = `fastestrank v${CLI_VERSION}

Thin remote CLI for FastestRank MCP (https://app.fastestrank.com/mcp).

Usage:
  fastestrank <command> [options]

Commands:
  init       Configure MCP for Claude Code, Cursor, or Codex CLI
  login      Save and verify a personal frnk_ API key
  logout     Remove stored credentials from credentials.json
  whoami     Show the connected account, scopes, and credit balance
  doctor     Check Node, auth, MCP reachability, and local clients
  projects   List projects accessible to this account
  use <id>   Set the default project ID globally or with --local

Global options:
  --json     Output JSON on stdout
  --md       Output Markdown on stdout
  --help     Show this help message
  --version  Show CLI version

Init options:
  --client <claude|cursor|codex>   Target client (default: claude)
  --scope <user|project>           Config scope (default: user)
  --auth <oauth|api-key>           Auth mode (default: oauth)
  --dry-run                        Print changes without writing or executing

Login options:
  --no-browser                     Do not open the API keys page

Use options:
  --local                          Write .fastestrank.json in current directory
  --no-verify                      Skip project lookup against the server

Environment:
  FASTESTRANK_API_KEY              API key (frnk_...) for CI and headless use
  FASTESTRANK_MCP_URL              Override MCP endpoint URL

Skills:
  ${SKILLS_INSTALL_COMMAND}

Exit codes:
  0  Success
  1  Runtime, network, invalid flag, or missing project error
  2  Authentication error
  3  Quota, plan, or credit gate (prints https://app.fastestrank.com/subscribe)
`;

export interface CliRuntime {
  env?: NodeJS.ProcessEnv;
  cwd?: string;
  stdout?: (line: string) => void;
  stderr?: (line: string) => void;
  sessionFactory?: typeof createMcpSession;
  prompt?: (label: string) => Promise<string>;
}

function resolveFormat(values: { json?: boolean; md?: boolean }): OutputFormat {
  if (values.json && values.md) {
    throw new CliError({
      code: "INVALID_FLAGS",
      message: "Choose either --json or --md, not both.",
      exitCode: 1,
    });
  }
  if (values.json) return "json";
  if (values.md) return "md";
  return "table";
}

export async function runCli(
  argv: string[],
  runtime: CliRuntime = {},
): Promise<number> {
  const stdout = runtime.stdout ?? ((line: string) => process.stdout.write(`${line}\n`));
  const stderr = runtime.stderr ?? ((line: string) => process.stderr.write(`${line}\n`));
  let format: OutputFormat = "table";

  try {
    const parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      strict: true,
      options: {
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "v" },
        json: { type: "boolean" },
        md: { type: "boolean" },
        "no-browser": { type: "boolean" },
        local: { type: "boolean" },
        "no-verify": { type: "boolean" },
        client: { type: "string" },
        scope: { type: "string" },
        auth: { type: "string" },
        "dry-run": { type: "boolean" },
      },
    });

    format = resolveFormat(parsed.values);

    if (parsed.values.version) {
      stdout(CLI_VERSION);
      return 0;
    }

    const command = parsed.positionals[0];
    if (parsed.values.help || !command) {
      stdout(HELP_TEXT.trimEnd());
      return 0;
    }

    switch (command) {
      case "login":
        await runLogin({
          noBrowser: parsed.values["no-browser"],
          format,
          env: runtime.env,
          cwd: runtime.cwd,
          prompt: runtime.prompt,
          sessionFactory: runtime.sessionFactory,
          stdout,
          stderr,
        });
        return 0;
      case "logout":
        runLogout({ format, env: runtime.env, stdout });
        return 0;
      case "whoami":
        await runWhoami({
          format,
          env: runtime.env,
          cwd: runtime.cwd,
          sessionFactory: runtime.sessionFactory,
          stdout,
        });
        return 0;
      case "doctor": {
        const result = await runDoctor({
          format,
          env: runtime.env,
          cwd: runtime.cwd,
          sessionFactory: runtime.sessionFactory,
          stdout,
        });
        return result.ok ? 0 : 1;
      }
      case "projects":
        await runProjects({
          format,
          env: runtime.env,
          cwd: runtime.cwd,
          sessionFactory: runtime.sessionFactory,
          stdout,
        });
        return 0;
      case "use": {
        const projectId = parsed.positionals[1] ?? "";
        await runUse({
          projectId,
          local: parsed.values.local,
          noVerify: parsed.values["no-verify"],
          format,
          env: runtime.env,
          cwd: runtime.cwd,
          sessionFactory: runtime.sessionFactory,
          stdout,
        });
        return 0;
      }
      case "init":
        runInit({
          client: parsed.values.client,
          scope: parsed.values.scope,
          auth: parsed.values.auth,
          dryRun: parsed.values["dry-run"],
          format,
          env: runtime.env,
          cwd: runtime.cwd,
          stdout,
        });
        return 0;
      default:
        throw new CliError({
          code: "UNKNOWN_COMMAND",
          message: `Unknown command "${command}". Run \`fastestrank --help\` to see available commands.`,
          exitCode: 1,
        });
    }
  } catch (error) {
    const cliError =
      error instanceof CliError
        ? error
        : new CliError({
            code: "INVALID_ARGS",
            message: error instanceof Error ? error.message : String(error),
            exitCode: 1,
          });

    if (format === "json") {
      stdout(
        jsonFailure({
          exitCode: cliError.exitCode,
          code: cliError.code,
          message: cliError.message,
          upgradeUrl: cliError.upgradeUrl,
          retryAfterSeconds: cliError.retryAfterSeconds,
        }),
      );
    } else {
      stderr(formatErrorForText(cliError));
    }
    return cliError.exitCode;
  }
}
