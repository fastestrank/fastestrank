import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

export interface MockMcpBehavior {
  httpError?: {
    status: number;
    body: Record<string, unknown>;
    headers?: Record<string, string>;
  };
  onToolCall?: (
    name: string,
    args: Record<string, unknown>,
    authHeader: string | undefined,
  ) =>
    | { kind: "result"; payload: Record<string, unknown> }
    | { kind: "rpcError"; code: number; message: string };
}

export interface StartedMockServer {
  url: string;
  setBehavior(next: MockMcpBehavior): void;
  close(): Promise<void>;
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      data += chunk;
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown, headers?: Record<string, string>) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    ...headers,
  });
  res.end(JSON.stringify(body));
}

export async function startMockMcpServer(
  initialBehavior: MockMcpBehavior = {},
): Promise<StartedMockServer> {
  let behavior = initialBehavior;

  const server = createServer(async (req, res) => {
    if (req.url !== "/mcp") {
      sendJson(res, 404, { error: "not_found" });
      return;
    }

    if (req.method === "DELETE" || req.method === "GET") {
      res.writeHead(405, { Allow: "POST" });
      res.end();
      return;
    }

    if (behavior.httpError) {
      sendJson(
        res,
        behavior.httpError.status,
        behavior.httpError.body,
        behavior.httpError.headers,
      );
      return;
    }

    const raw = await readBody(req);
    const rpc = JSON.parse(raw) as {
      jsonrpc: "2.0";
      id?: string | number | null;
      method: string;
      params?: Record<string, unknown>;
    };

    if (rpc.method === "notifications/initialized") {
      res.writeHead(202);
      res.end();
      return;
    }

    if (rpc.method === "initialize") {
      sendJson(res, 200, {
        jsonrpc: "2.0",
        id: rpc.id ?? null,
        result: {
          protocolVersion:
            typeof rpc.params?.protocolVersion === "string"
              ? rpc.params.protocolVersion
              : "2025-11-25",
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: {
            name: "FastestRank MCP Mock",
            version: "0.0.1",
          },
        },
      });
      return;
    }

    if (rpc.method === "tools/call") {
      const name = String(rpc.params?.name ?? "");
      const args = (rpc.params?.arguments ?? {}) as Record<string, unknown>;
      const outcome = behavior.onToolCall?.(
        name,
        args,
        req.headers.authorization,
      );

      if (outcome?.kind === "rpcError") {
        sendJson(res, 200, {
          jsonrpc: "2.0",
          id: rpc.id ?? null,
          error: {
            code: outcome.code,
            message: outcome.message,
          },
        });
        return;
      }

      if (outcome?.kind === "result") {
        sendJson(res, 200, {
          jsonrpc: "2.0",
          id: rpc.id ?? null,
          result: outcome.payload,
        });
        return;
      }
    }

    sendJson(res, 200, {
      jsonrpc: "2.0",
      id: rpc.id ?? null,
      error: { code: -32601, message: `Unsupported method: ${rpc.method}` },
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${address.port}/mcp`,
    setBehavior(next) {
      behavior = next;
    },
    close() {
      return new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      );
    },
  };
}
