/**
 * Langfuse MCP Server - Entry Point
 *
 * Supports two transport modes:
 * - stdio: For Claude Code integration (default)
 * - http: For Docker deployment, Jupyter notebooks, and remote access
 */

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import express, { Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { createServer } from "./server.js";

const transport = process.env.MCP_TRANSPORT ?? "stdio";

async function main(): Promise<void> {
  const server = createServer();

  if (transport === "stdio") {
    const stdioTransport = new StdioServerTransport();
    await server.connect(stdioTransport);
    console.error("Langfuse MCP server running on stdio");
  } else if (transport === "http") {
    const port = parseInt(process.env.MCP_HTTP_PORT ?? "3001", 10);
    const host = process.env.MCP_HTTP_HOST ?? "0.0.0.0";

    const app = express();
    app.use(express.json());

    // Store transports by session ID for stateful connections
    const transports = new Map<string, StreamableHTTPServerTransport>();

    // Health check endpoint
    app.get("/health", (_req: Request, res: Response) => {
      res.json({ status: "ok", transport: "http", version: "1.0.0" });
    });

    // MCP endpoint - handles both GET (SSE) and POST (messages)
    app.all("/mcp", async (req: Request, res: Response) => {
      // Get or create session
      const sessionId = req.headers["mcp-session-id"] as string | undefined;

      if (req.method === "GET") {
        // New SSE connection
        const httpTransport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
        });

        // Connect the MCP server to this transport
        await server.connect(httpTransport);

        // Store transport for later POST requests
        const newSessionId = httpTransport.sessionId;
        if (newSessionId) {
          transports.set(newSessionId, httpTransport);

          // Clean up on close
          httpTransport.onclose = () => {
            transports.delete(newSessionId);
          };
        }

        // Handle the request
        await httpTransport.handleRequest(req, res);
      } else if (req.method === "POST") {
        // Message from existing session
        if (!sessionId) {
          res.status(400).json({ error: "Missing mcp-session-id header" });
          return;
        }

        const httpTransport = transports.get(sessionId);
        if (!httpTransport) {
          res.status(404).json({ error: "Session not found" });
          return;
        }

        await httpTransport.handleRequest(req, res, req.body);
      } else {
        res.status(405).json({ error: "Method not allowed" });
      }
    });

    // Start the server
    app.listen(port, host, () => {
      console.error(`Langfuse MCP server running on http://${host}:${port}`);
      console.error("Endpoints:");
      console.error(`  GET  /health - Health check`);
      console.error(`  GET  /mcp    - SSE connection`);
      console.error(`  POST /mcp    - Send message (requires mcp-session-id header)`);
    });
  } else {
    console.error(`Unknown transport: ${transport}`);
    process.exit(1);
  }
}

main().catch((error: unknown) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
