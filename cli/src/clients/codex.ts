import { SKILLS_INSTALL_COMMAND } from "../errors.js";
import type { InitAuth, InitScope } from "./claude.js";

export interface CodexPlan {
  client: "codex";
  scope: InitScope;
  auth: InitAuth;
  shellCommand: string;
  shellArgs: string[];
  pluginCommands: string[];
  notes: string[];
  skillsFallback: string;
}

export function buildCodexPlan(options: {
  endpoint: string;
  scope: InitScope;
  auth: InitAuth;
}): CodexPlan {
  const shellArgs = ["mcp", "add", "fastestrank", "--url", options.endpoint];
  if (options.auth === "api-key") {
    shellArgs.push("--bearer-token-env-var", "FASTESTRANK_API_KEY");
  }

  const pluginCommands = [
    "codex plugin marketplace add fastestrank/fastestrank",
    "codex plugin add fastestrank@fastestrank",
    ...(options.auth === "oauth" ? ["codex mcp login fastestrank"] : []),
  ];

  const notes =
    options.auth === "api-key"
      ? [
          "Keep FASTESTRANK_API_KEY set in the environment where you start Codex.",
          "Run the plugin commands above to add the FastestRank plugin and skills.",
        ]
      : [
          "Approve the FastestRank login in your browser when prompted.",
          "Run the plugin commands above to add the FastestRank plugin and skills.",
        ];

  return {
    client: "codex",
    scope: options.scope,
    auth: options.auth,
    shellCommand: `codex ${shellArgs.join(" ")}`,
    shellArgs,
    pluginCommands,
    notes,
    skillsFallback: SKILLS_INSTALL_COMMAND,
  };
}
