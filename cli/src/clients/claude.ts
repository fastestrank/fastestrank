import { SKILLS_INSTALL_COMMAND } from "../errors.js";

export type InitScope = "user" | "project";
export type InitAuth = "oauth" | "api-key";

export interface ClientPlan {
  client: "claude";
  scope: InitScope;
  auth: InitAuth;
  shellCommand: string;
  shellArgs: string[];
  slashCommands: string[];
  notes: string[];
  skillsFallback: string;
}

export function buildClaudePlan(options: {
  endpoint: string;
  scope: InitScope;
  auth: InitAuth;
}): ClientPlan {
  const claudeScope = options.scope === "project" ? "local" : "user";
  if (options.auth === "api-key") {
    const jsonConfig = JSON.stringify({
      type: "http",
      url: options.endpoint,
      headers: {
        Authorization: "Bearer ${FASTESTRANK_API_KEY}",
      },
    });
    const shellArgs = [
      "mcp",
      "add-json",
      "fastestrank",
      jsonConfig,
      "--scope",
      claudeScope,
    ];
    return {
      client: "claude",
      scope: options.scope,
      auth: options.auth,
      shellCommand: `claude mcp add-json fastestrank '${jsonConfig}' --scope ${claudeScope}`,
      shellArgs,
      slashCommands: [
        "/plugin marketplace add fastestrank/fastestrank",
        "/plugin install fastestrank@fastestrank",
      ],
      notes: [
        "Keep FASTESTRANK_API_KEY set in the environment where you start Claude Code.",
        "Paste the slash commands above inside a Claude Code session to add the plugin and skills.",
      ],
      skillsFallback: SKILLS_INSTALL_COMMAND,
    };
  }

  const shellArgs = [
    "mcp",
    "add",
    "--transport",
    "http",
    "--scope",
    claudeScope,
    "fastestrank",
    options.endpoint,
  ];
  return {
    client: "claude",
    scope: options.scope,
    auth: options.auth,
    shellCommand: `claude ${shellArgs.join(" ")}`,
    shellArgs,
    slashCommands: [
      "/plugin marketplace add fastestrank/fastestrank",
      "/plugin install fastestrank@fastestrank",
    ],
    notes: [
      "Approve the FastestRank login when prompted in Claude Code.",
      "Paste the slash commands above inside a Claude Code session to add the plugin and skills.",
    ],
    skillsFallback: SKILLS_INSTALL_COMMAND,
  };
}
