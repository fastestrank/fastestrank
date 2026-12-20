import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { runCli } from "../src/cli.js";
import { resolveAuth, writeCredentials } from "../src/config.js";
import { SUBSCRIBE_URL } from "../src/errors.js";
import { createMcpSession } from "../src/mcp-client.js";
import { startMockMcpServer, type StartedMockServer } from "./mock-mcp-server.js";

describe("auth precedence, file permissions, and MCP error mapping", () => {
  let server: StartedMockServer;
  let tempDirs: string[] = [];

  beforeAll(async () => {
    server = await startMockMcpServer();
  });

  afterEach(() => {
    server.setBehavior({});
    for (const dir of tempDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
    tempDirs = [];
  });

  afterAll(async () => {
    await server.close();
  });

  function makeEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
    const dir = mkdtempSync(join(tmpdir(), "fr-cli-test-"));
    tempDirs.push(dir);
    return {
      HOME: dir,
      XDG_CONFIG_HOME: join(dir, ".config"),
      FASTESTRANK_MCP_URL: server.url,
      ...extra,
    };
  }

  it("writes credentials.json with 0600 permissions and gives FASTESTRANK_API_KEY precedence", () => {
    const env = makeEnv();
    const credsPath = writeCredentials("frnk_file_secret_1234", env);
    if (process.platform !== "win32") {
      expect(statSync(credsPath).mode & 0o777).toBe(0o600);
    }

    expect(resolveAuth(env).source).toBe("file");
    expect(resolveAuth(env).apiKey).toBe("frnk_file_secret_1234");

    const envOverride = { ...env, FASTESTRANK_API_KEY: "frnk_env_secret_5678" };
    expect(resolveAuth(envOverride).source).toBe("env");
    expect(resolveAuth(envOverride).apiKey).toBe("frnk_env_secret_5678");
  });

  it("rejects keys without frnk_ prefix with exit code 2", async () => {
    const env = makeEnv({ FASTESTRANK_API_KEY: "oseo_wrong_prefix" });
    const out: string[] = [];
    const code = await runCli(["whoami", "--json"], {
      env,
      stdout: (line) => out.push(line),
    });
    expect(code).toBe(2);
    const parsed = JSON.parse(out.join("\n"));
    expect(parsed.ok).toBe(false);
    expect(parsed.exitCode).toBe(2);
    expect(parsed.code).toBe("INVALID_API_KEY_FORMAT");
  });

  it("maps HTTP 401 invalid_api_key to exit code 2", async () => {
    server.setBehavior({
      httpError: {
        status: 401,
        body: {
          error: "invalid_api_key",
          error_description: "The provided API key is invalid, expired, or disabled",
        },
      },
    });
    const env = makeEnv({ FASTESTRANK_API_KEY: "frnk_invalid_key" });
    const out: string[] = [];
    const code = await runCli(["whoami", "--json"], {
      env,
      stdout: (line) => out.push(line),
    });
    expect(code).toBe(2);
    expect(JSON.parse(out.join("\n")).code).toBe("invalid_api_key");
  });

  it("maps HTTP 403 account_access_revoked to exit code 2", async () => {
    server.setBehavior({
      httpError: {
        status: 403,
        body: {
          error: "account_access_revoked",
          error_description: "This API key is no longer associated with an organization",
        },
      },
    });
    const env = makeEnv({ FASTESTRANK_API_KEY: "frnk_revoked_key" });
    const out: string[] = [];
    const code = await runCli(["whoami", "--json"], {
      env,
      stdout: (line) => out.push(line),
    });
    expect(code).toBe(2);
    expect(JSON.parse(out.join("\n")).code).toBe("account_access_revoked");
  });

  it("maps HTTP 429 rate_limited to exit code 1 with retryAfterSeconds", async () => {
    server.setBehavior({
      httpError: {
        status: 429,
        headers: { "Retry-After": "42" },
        body: {
          error: "rate_limited",
          error_description: "Rate limit exceeded: 5000 requests per minute",
        },
      },
    });
    const env = makeEnv({ FASTESTRANK_API_KEY: "frnk_busy_key" });
    const out: string[] = [];
    const code = await runCli(["whoami", "--json"], {
      env,
      stdout: (line) => out.push(line),
    });
    expect(code).toBe(1);
    const parsed = JSON.parse(out.join("\n"));
    expect(parsed.code).toBe("rate_limited");
    expect(parsed.retryAfterSeconds).toBe(42);
  });

  it.each([
    "MCP_SANDBOX_LIMIT",
    "INSUFFICIENT_CREDITS",
    "PAYMENT_REQUIRED",
    "AUDIT_PAGE_LIMIT_EXCEEDED",
  ])("maps tool error %s to exit code 3 with subscribe URL", async (errCode) => {
    server.setBehavior({
      onToolCall: () => ({
        kind: "result",
        payload: {
          isError: true,
          content: [{ type: "text", text: `Blocked by ${errCode}` }],
          structuredContent: {
            status: "error",
            error: {
              code: errCode,
              message: `Blocked by ${errCode}`,
            },
          },
        },
      }),
    });

    const session = await createMcpSession({
      endpoint: server.url,
      apiKey: "frnk_valid_key",
    });
    try {
      await expect(session.listProjects()).rejects.toMatchObject({
        exitCode: 3,
        code: errCode,
        upgradeUrl: SUBSCRIBE_URL,
      });
    } finally {
      await session.close();
    }
  });

  it("maps JSON-RPC AppError messages containing INSUFFICIENT_CREDITS to exit code 3", async () => {
    server.setBehavior({
      onToolCall: () => ({
        kind: "rpcError",
        code: -32000,
        message: "INSUFFICIENT_CREDITS: Add credits to continue",
      }),
    });
    const env = makeEnv({ FASTESTRANK_API_KEY: "frnk_valid_key" });
    const out: string[] = [];
    const code = await runCli(["projects", "--json"], {
      env,
      stdout: (line) => out.push(line),
    });
    expect(code).toBe(3);
    const parsed = JSON.parse(out.join("\n"));
    expect(parsed.code).toBe("INSUFFICIENT_CREDITS");
    expect(parsed.upgradeUrl).toBe(SUBSCRIBE_URL);
    expect(parsed.message).toContain(SUBSCRIBE_URL);
  });
});
