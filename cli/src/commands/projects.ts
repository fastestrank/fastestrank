import { resolveAuth, resolveEndpoint } from "../config.js";
import {
  formatMarkdownTable,
  formatTable,
  jsonSuccess,
  type OutputFormat,
} from "../format.js";
import { createMcpSession, type ProjectItem } from "../mcp-client.js";

export async function runProjects(options: {
  format: OutputFormat;
  env?: NodeJS.ProcessEnv;
  cwd?: string;
  sessionFactory?: typeof createMcpSession;
  stdout?: (line: string) => void;
}): Promise<ProjectItem[]> {
  const env = options.env ?? process.env;
  const stdout = options.stdout ?? ((line: string) => process.stdout.write(`${line}\n`));
  const auth = resolveAuth(env);
  const endpoint = resolveEndpoint({ env, cwd: options.cwd });
  const sessionFactory = options.sessionFactory ?? createMcpSession;

  const session = await sessionFactory({ endpoint, apiKey: auth.apiKey });
  let projects: ProjectItem[];
  try {
    projects = await session.listProjects();
  } finally {
    await session.close();
  }

  if (options.format === "json") {
    stdout(jsonSuccess("projects", { projects }));
    return projects;
  }

  const showOrg = projects.some((p) => Boolean(p.organization));
  const columns = [
    { header: "ID", value: (p: ProjectItem) => p.id },
    { header: "Name", value: (p: ProjectItem) => p.name },
    { header: "Domain", value: (p: ProjectItem) => p.domain ?? "-" },
    {
      header: "Market",
      value: (p: ProjectItem) => `${p.locationCode}/${p.languageCode}`,
    },
    ...(showOrg
      ? [{ header: "Organization", value: (p: ProjectItem) => p.organization ?? "-" }]
      : []),
  ];

  stdout(
    options.format === "md"
      ? formatMarkdownTable(projects, columns)
      : formatTable(projects, columns),
  );
  return projects;
}
