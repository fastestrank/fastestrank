import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { HELP_TEXT, runCli } from "../src/cli.js";
import { readEffectiveConfig, writeCredentials } from "../src/config.js";
import { startMockMcpServer, type StartedMockServer } from "./mock-mcp-server.js";

const BANNED_WORDS = [
  "boost",
  "skyrocket",
  "dominate",
  "insights",
  "leverage",
  "seamless",
  "powerful",
  "game-changing",
  "guaranteed",
  "battle-tested",
  "unlock",
  "supercharge",
  "delve",
];

describe("Phase 1 commands and copy compliance", () => {
  let server: StartedMockServer;
  let tempDirs: string[] = [];

  beforeAll(async () => {
    server = await startMockMcpServer({
      onToolCall(name) {
        if (name === "whoami") {
          return {
            kind: "result",
            payload: {
              content: [{ type: "text", text: "Account: dev@example.com" }],
              structuredContent: {
                userEmail: "dev@example.com",
                scopes: ["mcp"],
                mode: "hosted",
                creditsRemaining: 1200,
              },
            },
          };
        }
        if (name === "list_projects") {
          return {
            kind: "result",
            payload: {
              content: [{ type: "text", text: "Projects (1)" }],
              structuredContent: {
                projects: [
                  {
                    id: "proj_1",
                    name: "Acme",
                    domain: "acme.com",
                    locationCode: 2840,
                    languageCode: "en",
                    organization: "Acme Org",
                  },
                ],
              },
            },
          };
        }
        return { kind: "rpcError", code: -32601, message: `Unknown tool: ${name}` };
      },
    });
  });

  afterEach(() => {
    for (const dir of tempDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
    tempDirs = [];
  });

  afterAll(async () => {
    await server.close();
  });

  function makeEnv(extra: Record<string, string> = {}) {
    const home = mkdtempSync(join(tmpdir(), "fr-cmd-test-"));
    tempDirs.push(home);
    return {
      home,
      env: {
        HOME: home,
        XDG_CONFIG_HOME: join(home, ".config"),
        FASTESTRANK_MCP_URL: server.url,
        ...extra,
      } as NodeJS.ProcessEnv,
    };
  }

  it("renders whoami in table, json, and md formats", async () => {
    const { env } = makeEnv({ FASTESTRANK_API_KEY: "frnk_test_key_1234" });

    for (const flag of [[], ["--json"], ["--md"]]) {
      const out: string[] = [];
      const code = await runCli(["whoami", ...flag], {
        env,
        stdout: (line) => out.push(line),
      });
      expect(code).toBe(0);
      const joined = out.join("\n");
      expect(joined).toContain("dev@example.com");
      if (flag[0] === "--json") {
        expect(JSON.parse(joined).data.creditsRemaining).toBe(1200);
      }
      if (flag[0] === "--md") {
        expect(joined).toContain("| Field | Value |");
      }
    }
  });

  it("verifies and saves credentials on login, then removes only file on logout", async () => {
    const { env } = makeEnv();
    const out: string[] = [];
    const code = await runCli(["login", "--no-browser", "--json"], {
      env,
      prompt: async () => "frnk_login_key_9999",
      stdout: (line) => out.push(line),
      stderr: () => {},
    });
    expect(code).toBe(0);
    const loginPayload = JSON.parse(out.join("\n"));
    expect(loginPayload.data.userEmail).toBe("dev@example.com");
    expect(existsSync(loginPayload.data.credentialsPath)).toBe(true);
    expect(loginPayload.data.apiKey).not.toContain("9999");

    const logoutOut: string[] = [];
    const logoutCode = await runCli(["logout", "--json"], {
      env: { ...env, FASTESTRANK_API_KEY: "frnk_still_in_env" },
      stdout: (line) => logoutOut.push(line),
    });
    expect(logoutCode).toBe(0);
    const logoutPayload = JSON.parse(logoutOut.join("\n"));
    expect(logoutPayload.data.removed).toBe(true);
    expect(logoutPayload.data.envKeyPresent).toBe(true);
  });

  it("lists projects and binds default project globally and locally", async () => {
    const { home, env } = makeEnv({ FASTESTRANK_API_KEY: "frnk_test_key_1234" });

    const projOut: string[] = [];
    expect(
      await runCli(["projects", "--md"], {
        env,
        stdout: (line) => projOut.push(line),
      }),
    ).toBe(0);
    expect(projOut.join("\n")).toContain("| proj_1 | Acme | acme.com | 2840/en | Acme Org |");

    expect(
      await runCli(["use", "proj_1", "--local", "--json"], {
        env,
        cwd: home,
        stdout: () => {},
      }),
    ).toBe(0);
    expect(readEffectiveConfig({ env, cwd: home }).projectSource).toBe("local");
    expect(readEffectiveConfig({ env, cwd: home }).config.defaultProjectId).toBe("proj_1");
  });

  it("runs doctor without leaking the API key", async () => {
    const { home, env } = makeEnv();
    writeCredentials("frnk_secret_do_not_leak_9876", env);
    const out: string[] = [];
    const code = await runCli(["doctor", "--json"], {
      env,
      cwd: home,
      stdout: (line) => out.push(line),
    });
    expect(code).toBe(0);
    const joined = out.join("\n");
    expect(joined).not.toContain("do_not_leak_9876");
    expect(JSON.parse(joined).data.ok).toBe(true);
  });

  it("keeps CLI help text and README free of em/en dashes and banned hype words", () => {
    const readme = readFileSync(join(process.cwd(), "README.md"), "utf8");
    const combined = `${HELP_TEXT}\n${readme}`.toLowerCase();
    expect(combined).not.toMatch(/[\u2013\u2014]/);
    for (const word of BANNED_WORDS) {
      expect(combined).not.toMatch(new RegExp(`\\b${word}\\b`, "i"));
    }
  });
});
