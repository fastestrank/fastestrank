import {
  Client,
  SdkHttpError,
  StreamableHTTPClientTransport,
  UnauthorizedError,
  type CallToolResult,
} from "@modelcontextprotocol/client";
import { z } from "zod";
import {
  authError,
  CliError,
  detectQuotaCode,
  extractRetryAfterSeconds,
  quotaError,
} from "./errors.js";

export const whoamiDataSchema = z.object({
  userEmail: z.string(),
  scopes: z.array(z.string()),
  mode: z.enum(["hosted", "self-hosted"]),
  creditsRemaining: z.number().nullable(),
});

export type WhoamiData = z.infer<typeof whoamiDataSchema>;

export const projectItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  domain: z.string().nullable().optional(),
  locationCode: z.number(),
  languageCode: z.string(),
  url: z.string().optional(),
  organization: z.string().optional(),
  organizationId: z.string().optional(),
});

export const listProjectsDataSchema = z.object({
  projects: z.array(projectItemSchema),
});

export type ProjectItem = z.infer<typeof projectItemSchema>;

export interface McpSession {
  whoami(): Promise<WhoamiData>;
  listProjects(): Promise<ProjectItem[]>;
  callTool(
    name: string,
    args?: Record<string, unknown>,
  ): Promise<CallToolResult>;
  close(): Promise<void>;
}

const structuredErrorSchema = z.object({
  status: z.literal("error").optional(),
  error: z
    .object({
      code: z.string().optional(),
      message: z.string().optional(),
      upgradeUrl: z.string().optional(),
    })
    .optional(),
});

function readErrorBody(body: unknown): {
  code?: string;
  description?: string;
} {
  if (typeof body === "string") {
    try {
      const parsed = JSON.parse(body) as Record<string, unknown>;
      return {
        code: typeof parsed.error === "string" ? parsed.error : undefined,
        description:
          typeof parsed.error_description === "string"
            ? parsed.error_description
            : typeof parsed.message === "string"
              ? parsed.message
              : undefined,
      };
    } catch {
      return { description: body };
    }
  }
  if (typeof body === "object" && body !== null) {
    const record = body as Record<string, unknown>;
    return {
      code: typeof record.error === "string" ? record.error : undefined,
      description:
        typeof record.error_description === "string"
          ? record.error_description
          : typeof record.message === "string"
            ? record.message
            : undefined,
    };
  }
  return {};
}

function readToolErrorText(result: CallToolResult): string {
  const firstText = result.content?.find((item) => item.type === "text");
  if (firstText && "text" in firstText) return firstText.text;
  return "Tool call failed.";
}

export function classifyToolResultError(result: CallToolResult): CliError | null {
  if (!result.isError) return null;
  const text = readToolErrorText(result);
  const parsed = structuredErrorSchema.safeParse(result.structuredContent);
  const code = parsed.success ? parsed.data.error?.code : undefined;
  const message = parsed.success
    ? parsed.data.error?.message ?? text
    : text;

  const quotaCode =
    (code && detectQuotaCode(code)) ?? detectQuotaCode(text);
  if (quotaCode) {
    return quotaError(quotaCode, message);
  }
  return new CliError({
    code: code ?? "TOOL_ERROR",
    message,
    exitCode: 1,
  });
}

export function mapMcpError(
  error: unknown,
  lastHttp?: { status: number; bodyText?: string; retryAfter?: string | null },
): CliError {
  if (error instanceof CliError) return error;

  if (error instanceof UnauthorizedError) {
    return authError(
      "UNAUTHENTICATED",
      "Authentication failed. Run `fastestrank login` or check FASTESTRANK_API_KEY.",
    );
  }

  if (error instanceof SdkHttpError) {
    const status = error.status;
    const rawBody =
      error.data && typeof error.data === "object" && "text" in error.data
        ? (error.data as { text?: string }).text
        : lastHttp?.bodyText ?? error.message;
    const parsed = readErrorBody(rawBody);
    if (status === 401) {
      return authError(
        parsed.code ?? "invalid_api_key",
        parsed.description ??
          "Invalid or expired API key. Run `fastestrank login` or check FASTESTRANK_API_KEY.",
      );
    }
    if (status === 403) {
      return authError(
        parsed.code ?? "account_access_revoked",
        parsed.description ??
          "Access denied for this API key. Check your organization membership at https://app.fastestrank.com/settings.",
      );
    }
    if (status === 429) {
      const retryAfterSeconds = extractRetryAfterSeconds(lastHttp?.retryAfter);
      return new CliError({
        code: parsed.code ?? "rate_limited",
        message:
          parsed.description ??
          `Rate limit reached.${retryAfterSeconds ? ` Retry in ${retryAfterSeconds}s.` : " Wait and try again."}`,
        exitCode: 1,
        retryAfterSeconds,
      });
    }
  }

  if (lastHttp) {
    const parsed = readErrorBody(lastHttp.bodyText);
    if (lastHttp.status === 401) {
      return authError(
        parsed.code ?? "invalid_api_key",
        parsed.description ??
          "Invalid or expired API key. Run `fastestrank login` or check FASTESTRANK_API_KEY.",
      );
    }
    if (lastHttp.status === 403) {
      return authError(
        parsed.code ?? "account_access_revoked",
        parsed.description ??
          "Access denied for this API key. Check your organization membership at https://app.fastestrank.com/settings.",
      );
    }
    if (lastHttp.status === 429) {
      const retryAfterSeconds = extractRetryAfterSeconds(lastHttp.retryAfter);
      return new CliError({
        code: parsed.code ?? "rate_limited",
        message:
          parsed.description ??
          `Rate limit reached.${retryAfterSeconds ? ` Retry in ${retryAfterSeconds}s.` : " Wait and try again."}`,
        exitCode: 1,
        retryAfterSeconds,
      });
    }
  }

  const message = error instanceof Error ? error.message : String(error);
  const quotaCode = detectQuotaCode(message);
  if (quotaCode) {
    return quotaError(quotaCode, message);
  }
  return new CliError({
    code: "MCP_ERROR",
    message,
    exitCode: 1,
  });
}

export async function createMcpSession(options: {
  endpoint: string;
  apiKey: string;
  clientVersion?: string;
}): Promise<McpSession> {
  let lastHttp:
    | { status: number; bodyText?: string; retryAfter?: string | null }
    | undefined;

  const instrumentedFetch: typeof fetch = async (input, init) => {
    const response = await fetch(input, init);
    if (
      response.status === 401 ||
      response.status === 403 ||
      response.status === 429
    ) {
      const bodyText = await response.clone().text().catch(() => undefined);
      lastHttp = {
        status: response.status,
        bodyText,
        retryAfter: response.headers.get("retry-after"),
      };
    }
    return response;
  };

  const client = new Client({
    name: "fastestrank-cli",
    version: options.clientVersion ?? "0.1.0",
  });

  const transport = new StreamableHTTPClientTransport(
    new URL(options.endpoint),
    {
      fetch: instrumentedFetch,
      requestInit: {
        headers: {
          Authorization: `Bearer ${options.apiKey}`,
        },
      },
    },
  );

  try {
    await client.connect(transport);
  } catch (error) {
    await transport.close().catch(() => {});
    throw mapMcpError(error, lastHttp);
  }

  async function callTool(
    name: string,
    args: Record<string, unknown> = {},
  ): Promise<CallToolResult> {
    lastHttp = undefined;
    try {
      const result = (await client.callTool({
        name,
        arguments: args,
      })) as CallToolResult;
      const toolErr = classifyToolResultError(result);
      if (toolErr) throw toolErr;
      return result;
    } catch (error) {
      throw mapMcpError(error, lastHttp);
    }
  }

  return {
    async whoami(): Promise<WhoamiData> {
      const result = await callTool("whoami");
      const parsed = whoamiDataSchema.safeParse(result.structuredContent);
      if (!parsed.success) {
        throw new CliError({
          code: "INVALID_RESPONSE",
          message: "Unexpected response shape from whoami.",
          exitCode: 1,
        });
      }
      return parsed.data;
    },

    async listProjects(): Promise<ProjectItem[]> {
      const result = await callTool("list_projects");
      const parsed = listProjectsDataSchema.safeParse(result.structuredContent);
      if (!parsed.success) {
        throw new CliError({
          code: "INVALID_RESPONSE",
          message: "Unexpected response shape from list_projects.",
          exitCode: 1,
        });
      }
      return parsed.data.projects;
    },

    callTool,

    async close(): Promise<void> {
      await Promise.all([
        client.close().catch(() => {}),
        transport.close().catch(() => {}),
      ]);
    },
  };
}
