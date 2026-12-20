import { resolveAuth, resolveEndpoint } from "../config.js";
import {
  formatKeyValueMarkdown,
  formatKeyValueTable,
  jsonSuccess,
  type OutputFormat,
} from "../format.js";
import { createMcpSession } from "../mcp-client.js";

export async function runWhoami(options: {
  format: OutputFormat;
  env?: NodeJS.ProcessEnv;
  cwd?: string;
  sessionFactory?: typeof createMcpSession;
  stdout?: (line: string) => void;
}): Promise<void> {
  const env = options.env ?? process.env;
  const stdout = options.stdout ?? ((line: string) => process.stdout.write(`${line}\n`));
  const auth = resolveAuth(env);
  const endpoint = resolveEndpoint({ env, cwd: options.cwd });
  const sessionFactory = options.sessionFactory ?? createMcpSession;

  const session = await sessionFactory({ endpoint, apiKey: auth.apiKey });
  let info;
  try {
    info = await session.whoami();
  } finally {
    await session.close();
  }

  if (options.format === "json") {
    stdout(jsonSuccess("whoami", info));
    return;
  }

  const pairs: Array<[string, string | number | null]> = [
    ["Account", info.userEmail],
    ["Mode", info.mode],
    ["Scopes", info.scopes.length > 0 ? info.scopes.join(", ") : "none"],
    [
      "Credits remaining",
      info.creditsRemaining !== null ? info.creditsRemaining : "unlimited",
    ],
  ];

  stdout(
    options.format === "md"
      ? formatKeyValueMarkdown(pairs)
      : formatKeyValueTable(pairs),
  );
}
