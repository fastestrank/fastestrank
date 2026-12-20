import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { getCursorConfigPath } from "../clients/cursor.js";
import {
  maskApiKey,
  readEffectiveConfig,
  resolveAuthOptional,
  resolveEndpoint,
} from "../config.js";
import {
  formatMarkdownTable,
  formatTable,
  jsonSuccess,
  type OutputFormat,
} from "../format.js";
import { createMcpSession } from "../mcp-client.js";

export interface DoctorCheck {
  name: string;
  status: "ok" | "warn" | "error";
  detail: string;
}

function commandExists(bin: string): boolean {
  const probe = process.platform === "win32" ? "where" : "which";
  const result = spawnSync(probe, [bin], { stdio: "ignore" });
  return result.status === 0;
}

export async function runDoctor(options: {
  format: OutputFormat;
  env?: NodeJS.ProcessEnv;
  cwd?: string;
  sessionFactory?: typeof createMcpSession;
  checkBinary?: (bin: string) => boolean;
  stdout?: (line: string) => void;
}): Promise<{ ok: boolean; checks: DoctorCheck[] }> {
  const env = options.env ?? process.env;
  const cwd = options.cwd ?? process.cwd();
  const stdout = options.stdout ?? ((line: string) => process.stdout.write(`${line}\n`));
  const sessionFactory = options.sessionFactory ?? createMcpSession;
  const checkBinary = options.checkBinary ?? commandExists;
  const checks: DoctorCheck[] = [];

  const major = Number.parseInt(process.versions.node.split(".")[0] ?? "0", 10);
  checks.push({
    name: "Node.js",
    status: major >= 20 ? "ok" : "error",
    detail: major >= 20 ? `v${process.versions.node}` : `v${process.versions.node} (requires >=20)`,
  });

  const auth = resolveAuthOptional(env);
  if (auth) {
    checks.push({
      name: "Auth",
      status: "ok",
      detail: `${auth.source} (${maskApiKey(auth.apiKey)})`,
    });
  } else {
    checks.push({
      name: "Auth",
      status: "warn",
      detail: "Not configured. Run `fastestrank login` or set FASTESTRANK_API_KEY.",
    });
  }

  const endpoint = resolveEndpoint({ env, cwd });
  if (auth) {
    let session;
    try {
      session = await sessionFactory({ endpoint, apiKey: auth.apiKey });
      const info = await session.whoami();
      checks.push({
        name: "MCP endpoint",
        status: "ok",
        detail: `${endpoint} (${info.userEmail}, ${info.mode})`,
      });
    } catch (error) {
      checks.push({
        name: "MCP endpoint",
        status: "error",
        detail: `${endpoint} (${error instanceof Error ? error.message : String(error)})`,
      });
    } finally {
      if (session) await session.close();
    }
  } else {
    checks.push({
      name: "MCP endpoint",
      status: "warn",
      detail: `${endpoint} (skipped connectivity check: no API key)`,
    });
  }

  const { config, projectSource } = readEffectiveConfig({ env, cwd });
  if (config.defaultProjectId) {
    const label = config.defaultProjectName
      ? `${config.defaultProjectName} (${config.defaultProjectId})`
      : config.defaultProjectId;
    checks.push({
      name: "Default project",
      status: "ok",
      detail: `${label} [${projectSource}]`,
    });
  } else {
    checks.push({
      name: "Default project",
      status: "warn",
      detail: "None set. Run `fastestrank projects` and `fastestrank use <projectId>`.",
    });
  }

  const claudeDetected = checkBinary("claude");
  checks.push({
    name: "Claude Code CLI",
    status: claudeDetected ? "ok" : "warn",
    detail: claudeDetected ? "detected" : "not found in PATH",
  });

  const codexDetected = checkBinary("codex");
  checks.push({
    name: "Codex CLI",
    status: codexDetected ? "ok" : "warn",
    detail: codexDetected ? "detected" : "not found in PATH",
  });

  const cursorUserPath = getCursorConfigPath({ scope: "user", env, cwd });
  const cursorProjectPath = getCursorConfigPath({ scope: "project", env, cwd });
  const cursorFound = existsSync(cursorUserPath)
    ? cursorUserPath
    : existsSync(cursorProjectPath)
      ? cursorProjectPath
      : null;
  checks.push({
    name: "Cursor mcp.json",
    status: cursorFound ? "ok" : "warn",
    detail: cursorFound ?? "not found",
  });

  const ok = checks.every((c) => c.status !== "error");

  if (options.format === "json") {
    stdout(jsonSuccess("doctor", { ok, checks }));
    return { ok, checks };
  }

  const columns = [
    { header: "Check", value: (c: DoctorCheck) => c.name },
    { header: "Status", value: (c: DoctorCheck) => c.status },
    { header: "Detail", value: (c: DoctorCheck) => c.detail },
  ];
  stdout(
    options.format === "md"
      ? formatMarkdownTable(checks, columns)
      : formatTable(checks, columns),
  );
  return { ok, checks };
}
