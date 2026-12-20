import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runInit } from "../src/commands/init.js";
import { SKILLS_INSTALL_COMMAND } from "../src/errors.js";

describe("init client onboarding", () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
    tempDirs.length = 0;
  });

  function makeTemp() {
    const dir = mkdtempSync(join(tmpdir(), "fr-init-test-"));
    tempDirs.push(dir);
    return dir;
  }

  it("merges Cursor mcp.json non-destructively and creates a .bak backup", () => {
    const home = makeTemp();
    const cursorDir = join(home, ".cursor");
    mkdirSync(cursorDir, { recursive: true });
    const configPath = join(cursorDir, "mcp.json");
    const original = {
      mcpServers: {
        otherServer: { url: "https://example.com/mcp" },
      },
      extraFlag: true,
    };
    writeFileSync(configPath, JSON.stringify(original, null, 2), "utf8");

    const out: string[] = [];
    runInit({
      client: "cursor",
      scope: "user",
      auth: "api-key",
      format: "table",
      env: { HOME: home },
      stdout: (line) => out.push(line),
    });

    expect(existsSync(`${configPath}.bak`)).toBe(true);
    expect(JSON.parse(readFileSync(`${configPath}.bak`, "utf8"))).toEqual(original);

    const merged = JSON.parse(readFileSync(configPath, "utf8"));
    expect(merged.extraFlag).toBe(true);
    expect(merged.mcpServers.otherServer).toEqual({ url: "https://example.com/mcp" });
    expect(merged.mcpServers.fastestrank).toEqual({
      url: "https://app.fastestrank.com/mcp",
      headers: { Authorization: "Bearer ${env:FASTESTRANK_API_KEY}" },
    });
    expect(out.join("\n")).toContain(SKILLS_INSTALL_COMMAND);
  });

  it("makes zero writes under Cursor --dry-run", () => {
    const cwd = makeTemp();
    const target = join(cwd, ".cursor", "mcp.json");
    const out: string[] = [];
    runInit({
      client: "cursor",
      scope: "project",
      auth: "oauth",
      dryRun: true,
      format: "table",
      cwd,
      stdout: (line) => out.push(line),
    });
    expect(existsSync(target)).toBe(false);
    expect(existsSync(`${target}.bak`)).toBe(false);
    expect(out.join("\n")).toContain("Dry run");
  });

  it("prints Claude Code slash commands without executing them in the shell", () => {
    const runCommand = vi.fn(() => ({ status: 0 }));
    const out: string[] = [];
    runInit({
      client: "claude",
      scope: "user",
      auth: "oauth",
      format: "table",
      env: {},
      runCommand,
      stdout: (line) => out.push(line),
    });

    expect(runCommand).toHaveBeenCalledTimes(1);
    expect(runCommand).toHaveBeenCalledWith("claude", [
      "mcp",
      "add",
      "--transport",
      "http",
      "--scope",
      "user",
      "fastestrank",
      "https://app.fastestrank.com/mcp",
    ]);
    const text = out.join("\n");
    expect(text).toContain("/plugin marketplace add fastestrank/fastestrank");
    expect(text).toContain("/plugin install fastestrank@fastestrank");
    expect(text).toContain(SKILLS_INSTALL_COMMAND);
  });

  it("builds Codex CLI api-key command with --bearer-token-env-var", () => {
    const runCommand = vi.fn(() => ({ status: 0 }));
    const out: string[] = [];
    runInit({
      client: "codex",
      scope: "user",
      auth: "api-key",
      dryRun: true,
      format: "table",
      env: {},
      runCommand,
      stdout: (line) => out.push(line),
    });

    expect(runCommand).not.toHaveBeenCalled();
    const text = out.join("\n");
    expect(text).toContain(
      "codex mcp add fastestrank --url https://app.fastestrank.com/mcp --bearer-token-env-var FASTESTRANK_API_KEY",
    );
    expect(text).toContain("codex plugin marketplace add fastestrank/fastestrank");
    expect(text).toContain(SKILLS_INSTALL_COMMAND);
  });
});
