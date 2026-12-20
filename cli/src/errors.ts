export const SUBSCRIBE_URL = "https://app.fastestrank.com/subscribe";
export const SETTINGS_URL = "https://app.fastestrank.com/settings";
export const DEFAULT_MCP_URL = "https://app.fastestrank.com/mcp";
export const SKILLS_INSTALL_COMMAND =
  "npx skills add https://github.com/fastestrank/fastestrank/tree/main/plugins/fastestrank/skills";

export type ExitCode = 0 | 1 | 2 | 3;

export const QUOTA_ERROR_CODES = new Set([
  "MCP_SANDBOX_LIMIT",
  "INSUFFICIENT_CREDITS",
  "PAYMENT_REQUIRED",
  "AUDIT_PAGE_LIMIT_EXCEEDED",
]);

export class CliError extends Error {
  readonly exitCode: ExitCode;
  readonly code: string;
  readonly upgradeUrl?: string;
  readonly retryAfterSeconds?: number;

  constructor(options: {
    message: string;
    exitCode?: ExitCode;
    code?: string;
    upgradeUrl?: string;
    retryAfterSeconds?: number;
  }) {
    super(options.message);
    this.name = "CliError";
    this.exitCode = options.exitCode ?? 1;
    this.code = options.code ?? "CLI_ERROR";
    this.upgradeUrl = options.upgradeUrl;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

export function authError(code: string, message: string): CliError {
  return new CliError({ code, message, exitCode: 2 });
}

export function quotaError(code: string, message: string): CliError {
  const withUrl = message.includes(SUBSCRIBE_URL)
    ? message
    : `${message} Upgrade at ${SUBSCRIBE_URL}`;
  return new CliError({
    code,
    message: withUrl,
    exitCode: 3,
    upgradeUrl: SUBSCRIBE_URL,
  });
}

export function extractRetryAfterSeconds(raw: string | null | undefined): number | undefined {
  if (!raw) return undefined;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  return undefined;
}

export function detectQuotaCode(text: string): string | undefined {
  for (const code of QUOTA_ERROR_CODES) {
    if (text.includes(code)) return code;
  }
  return undefined;
}

export function formatErrorForText(err: CliError): string {
  const parts = [`Error [${err.code}]: ${err.message}`];
  if (err.upgradeUrl && !err.message.includes(err.upgradeUrl)) {
    parts.push(`Upgrade URL: ${err.upgradeUrl}`);
  }
  if (err.retryAfterSeconds) {
    parts.push(`Retry after: ${err.retryAfterSeconds}s`);
  }
  return parts.join("\n");
}
