import { resolveAuth, resolveEndpoint, writeConfig } from "../config.js";
import { CliError } from "../errors.js";
import {
  formatKeyValueMarkdown,
  formatKeyValueTable,
  jsonSuccess,
  type OutputFormat,
} from "../format.js";
import { createMcpSession } from "../mcp-client.js";

export async function runUse(options: {
  projectId: string;
  local?: boolean;
  noVerify?: boolean;
  format: OutputFormat;
  env?: NodeJS.ProcessEnv;
  cwd?: string;
  sessionFactory?: typeof createMcpSession;
  stdout?: (line: string) => void;
}): Promise<void> {
  const projectId = options.projectId.trim();
  if (!projectId) {
    throw new CliError({
      code: "MISSING_PROJECT_ID",
      message: "Usage: fastestrank use <projectId> [--local] [--no-verify]",
      exitCode: 1,
    });
  }

  const env = options.env ?? process.env;
  const cwd = options.cwd ?? process.cwd();
  const stdout = options.stdout ?? ((line: string) => process.stdout.write(`${line}\n`));

  let projectName: string | undefined;
  if (!options.noVerify) {
    const auth = resolveAuth(env);
    const endpoint = resolveEndpoint({ env, cwd });
    const sessionFactory = options.sessionFactory ?? createMcpSession;
    const session = await sessionFactory({ endpoint, apiKey: auth.apiKey });
    try {
      const projects = await session.listProjects();
      const match = projects.find((p) => p.id === projectId);
      if (!match) {
        throw new CliError({
          code: "PROJECT_NOT_FOUND",
          message: `Project "${projectId}" was not found for this account. Run \`fastestrank projects\` to list available IDs.`,
          exitCode: 1,
        });
      }
      projectName = match.name;
    } finally {
      await session.close();
    }
  }

  const configPath = writeConfig(
    {
      defaultProjectId: projectId,
      ...(projectName ? { defaultProjectName: projectName } : {}),
    },
    { local: options.local, env, cwd },
  );

  const data = {
    defaultProjectId: projectId,
    defaultProjectName: projectName ?? null,
    scope: options.local ? "local" : "global",
    configPath,
    verified: !options.noVerify,
  };

  if (options.format === "json") {
    stdout(jsonSuccess("use", data));
    return;
  }

  const pairs: Array<[string, string | boolean | null]> = [
    ["Project ID", data.defaultProjectId],
    ["Project name", data.defaultProjectName],
    ["Scope", data.scope],
    ["Saved to", data.configPath],
    ["Verified", data.verified],
  ];
  stdout(
    options.format === "md"
      ? formatKeyValueMarkdown(pairs)
      : formatKeyValueTable(pairs),
  );
}
