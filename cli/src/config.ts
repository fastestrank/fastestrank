import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { z } from "zod";
import { authError, DEFAULT_MCP_URL } from "./errors.js";

export const API_KEY_PREFIX = "frnk_";
export const LOCAL_CONFIG_FILENAME = ".fastestrank.json";

const credentialsSchema = z.object({
  apiKey: z.string().min(1),
  createdAt: z.string().optional(),
});

const configSchema = z.object({
  defaultProjectId: z.string().min(1).optional(),
  defaultProjectName: z.string().min(1).optional(),
  endpoint: z.string().url().optional(),
});

export type Credentials = z.infer<typeof credentialsSchema>;
export type CliConfig = z.infer<typeof configSchema>;

export type AuthResolution = {
  apiKey: string;
  source: "env" | "file";
  credentialsPath: string;
};

export function getConfigDir(env: NodeJS.ProcessEnv = process.env): string {
  if (process.platform === "win32" && env.APPDATA) {
    return join(env.APPDATA, "fastestrank");
  }
  if (env.XDG_CONFIG_HOME) {
    return join(env.XDG_CONFIG_HOME, "fastestrank");
  }
  return join(env.HOME ?? homedir(), ".config", "fastestrank");
}

export function getCredentialsPath(env: NodeJS.ProcessEnv = process.env): string {
  return join(getConfigDir(env), "credentials.json");
}

export function getGlobalConfigPath(env: NodeJS.ProcessEnv = process.env): string {
  return join(getConfigDir(env), "config.json");
}

export function getLocalConfigPath(cwd: string = process.cwd()): string {
  return join(cwd, LOCAL_CONFIG_FILENAME);
}

export function validateApiKeyFormat(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) {
    throw authError(
      "MISSING_API_KEY",
      "API key is empty. Create a key at https://app.fastestrank.com/settings or set FASTESTRANK_API_KEY.",
    );
  }
  if (!trimmed.startsWith(API_KEY_PREFIX)) {
    throw authError(
      "INVALID_API_KEY_FORMAT",
      `API key must start with "${API_KEY_PREFIX}". Create a key at https://app.fastestrank.com/settings.`,
    );
  }
  return trimmed;
}

export function maskApiKey(key: string): string {
  if (key.length <= 9) return `${API_KEY_PREFIX}****`;
  return `${key.slice(0, 9)}...`;
}

export function readCredentials(env: NodeJS.ProcessEnv = process.env): Credentials | null {
  const filePath = getCredentialsPath(env);
  if (!existsSync(filePath)) return null;
  try {
    const raw = JSON.parse(readFileSync(filePath, "utf8")) as unknown;
    const parsed = credentialsSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function writeCredentials(
  apiKey: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const validated = validateApiKeyFormat(apiKey);
  const filePath = getCredentialsPath(env);
  const dir = dirname(filePath);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (process.platform !== "win32") {
    chmodSync(dir, 0o700);
  }
  const payload: Credentials = {
    apiKey: validated,
    createdAt: new Date().toISOString(),
  };
  writeFileSync(filePath, `${JSON.stringify(payload, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
  if (process.platform !== "win32") {
    chmodSync(filePath, 0o600);
  }
  return filePath;
}

export function removeCredentials(env: NodeJS.ProcessEnv = process.env): boolean {
  const filePath = getCredentialsPath(env);
  if (!existsSync(filePath)) return false;
  rmSync(filePath);
  return true;
}

export function resolveAuth(env: NodeJS.ProcessEnv = process.env): AuthResolution {
  const credentialsPath = getCredentialsPath(env);
  const envKey = env.FASTESTRANK_API_KEY?.trim();
  if (envKey) {
    return {
      apiKey: validateApiKeyFormat(envKey),
      source: "env",
      credentialsPath,
    };
  }
  const stored = readCredentials(env);
  if (stored?.apiKey) {
    return {
      apiKey: validateApiKeyFormat(stored.apiKey),
      source: "file",
      credentialsPath,
    };
  }
  throw authError(
    "UNAUTHENTICATED",
    "Not signed in. Run `fastestrank login` or set FASTESTRANK_API_KEY.",
  );
}

export function resolveAuthOptional(
  env: NodeJS.ProcessEnv = process.env,
): AuthResolution | null {
  try {
    return resolveAuth(env);
  } catch {
    return null;
  }
}

function readJsonConfig(filePath: string): CliConfig {
  if (!existsSync(filePath)) return {};
  try {
    const raw = JSON.parse(readFileSync(filePath, "utf8")) as unknown;
    const parsed = configSchema.safeParse(raw);
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export function readGlobalConfig(env: NodeJS.ProcessEnv = process.env): CliConfig {
  return readJsonConfig(getGlobalConfigPath(env));
}

export function readLocalConfig(cwd: string = process.cwd()): CliConfig {
  return readJsonConfig(getLocalConfigPath(cwd));
}

export function readEffectiveConfig(options?: {
  env?: NodeJS.ProcessEnv;
  cwd?: string;
}): { config: CliConfig; projectSource: "local" | "global" | "none" } {
  const env = options?.env ?? process.env;
  const cwd = options?.cwd ?? process.cwd();
  const globalCfg = readGlobalConfig(env);
  const localCfg = readLocalConfig(cwd);
  const merged: CliConfig = {
    ...globalCfg,
    ...localCfg,
  };
  const projectSource = localCfg.defaultProjectId
    ? "local"
    : globalCfg.defaultProjectId
      ? "global"
      : "none";
  return { config: merged, projectSource };
}

export function resolveEndpoint(options?: {
  env?: NodeJS.ProcessEnv;
  cwd?: string;
}): string {
  const env = options?.env ?? process.env;
  const fromEnv = env.FASTESTRANK_MCP_URL?.trim();
  if (fromEnv) return fromEnv;
  const { config } = readEffectiveConfig({ env, cwd: options?.cwd });
  return config.endpoint ?? DEFAULT_MCP_URL;
}

export function writeConfig(
  patch: Partial<CliConfig>,
  options?: { local?: boolean; env?: NodeJS.ProcessEnv; cwd?: string },
): string {
  const env = options?.env ?? process.env;
  const cwd = options?.cwd ?? process.cwd();
  const filePath = options?.local
    ? getLocalConfigPath(cwd)
    : getGlobalConfigPath(env);
  const dir = dirname(filePath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true, mode: options?.local ? 0o755 : 0o700 });
  }
  const existing = readJsonConfig(filePath);
  const next: CliConfig = { ...existing, ...patch };
  writeFileSync(filePath, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  return filePath;
}
