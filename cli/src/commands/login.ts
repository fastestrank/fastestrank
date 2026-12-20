import { spawn } from "node:child_process";
import { emitKeypressEvents } from "node:readline";
import {
  maskApiKey,
  resolveEndpoint,
  validateApiKeyFormat,
  writeCredentials,
} from "../config.js";
import { authError, SETTINGS_URL } from "../errors.js";
import {
  formatKeyValueMarkdown,
  formatKeyValueTable,
  jsonSuccess,
  type OutputFormat,
} from "../format.js";
import { createMcpSession } from "../mcp-client.js";

function openBrowser(url: string): void {
  const cmd =
    process.platform === "darwin"
      ? "open"
      : process.platform === "win32"
        ? "cmd"
        : "xdg-open";
  const args =
    process.platform === "win32" ? ["/c", "start", "", url] : [url];
  try {
    const child = spawn(cmd, args, { detached: true, stdio: "ignore" });
    child.unref();
  } catch {
    // Best-effort browser open; the URL is already printed.
  }
}

export function promptMasked(promptText: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    const stderr = process.stderr;
    if (!stdin.isTTY) {
      reject(
        authError(
          "NON_INTERACTIVE",
          "Cannot prompt for an API key in a non-interactive terminal. Set FASTESTRANK_API_KEY instead.",
        ),
      );
      return;
    }

    let buffer = "";
    emitKeypressEvents(stdin);
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stderr.write(promptText);

    const cleanup = () => {
      stdin.removeListener("keypress", onKeypress);
      stdin.setRawMode(Boolean(wasRaw));
      stdin.pause();
    };

    const onKeypress = (str: string | undefined, key: { name?: string; ctrl?: boolean } | undefined) => {
      if (key?.ctrl && key.name === "c") {
        cleanup();
        stderr.write("\n");
        reject(authError("CANCELLED", "Login cancelled."));
        return;
      }
      if (key?.name === "return" || key?.name === "enter") {
        cleanup();
        stderr.write("\n");
        resolve(buffer);
        return;
      }
      if (key?.name === "backspace") {
        if (buffer.length > 0) {
          buffer = buffer.slice(0, -1);
          stderr.write("\b \b");
        }
        return;
      }
      if (str && !key?.ctrl) {
        buffer += str;
        stderr.write("*".repeat(str.length));
      }
    };

    stdin.on("keypress", onKeypress);
  });
}

export async function runLogin(options: {
  noBrowser?: boolean;
  format: OutputFormat;
  env?: NodeJS.ProcessEnv;
  cwd?: string;
  prompt?: (label: string) => Promise<string>;
  sessionFactory?: typeof createMcpSession;
  stdout?: (line: string) => void;
  stderr?: (line: string) => void;
}): Promise<void> {
  const env = options.env ?? process.env;
  const stderr = options.stderr ?? ((line: string) => process.stderr.write(`${line}\n`));
  const stdout = options.stdout ?? ((line: string) => process.stdout.write(`${line}\n`));
  const prompt = options.prompt ?? promptMasked;
  const sessionFactory = options.sessionFactory ?? createMcpSession;

  if (!options.prompt && !process.stdin.isTTY) {
    throw authError(
      "NON_INTERACTIVE",
      "Cannot run interactive login in a non-interactive terminal. Set FASTESTRANK_API_KEY instead.",
    );
  }

  stderr(`Create or copy a personal API key (starts with frnk_) at:\n  ${SETTINGS_URL}`);
  if (!options.noBrowser && !options.prompt && process.stdin.isTTY) {
    openBrowser(SETTINGS_URL);
  }

  const rawKey = await prompt("FastestRank API key: ");
  const apiKey = validateApiKeyFormat(rawKey);
  const endpoint = resolveEndpoint({ env, cwd: options.cwd });

  const session = await sessionFactory({ endpoint, apiKey });
  let info;
  try {
    info = await session.whoami();
  } finally {
    await session.close();
  }

  const credentialsPath = writeCredentials(apiKey, env);
  const data = {
    userEmail: info.userEmail,
    mode: info.mode,
    scopes: info.scopes,
    creditsRemaining: info.creditsRemaining,
    credentialsPath,
    apiKey: maskApiKey(apiKey),
  };

  if (options.format === "json") {
    stdout(jsonSuccess("login", data));
    return;
  }

  const pairs: Array<[string, string | number | null]> = [
    ["Account", data.userEmail],
    ["Mode", data.mode],
    ["Key", data.apiKey],
    ["Saved to", data.credentialsPath],
    ["Credits remaining", data.creditsRemaining],
  ];
  stdout(
    options.format === "md"
      ? formatKeyValueMarkdown(pairs)
      : formatKeyValueTable(pairs),
  );
}
