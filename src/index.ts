import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import express from "express";
import { registerTools } from "./tools/index.js";
import { registerResources } from "./tools/resources.js";
import { registerPrompts } from "./tools/prompts.js";

// ─── Server ──────────────────────────────────────────────
export function createServer(): McpServer {
  const server = new McpServer({
    name: "demo-mcp-server",
    version: "1.0.0",
  });

  registerTools(server);
  registerResources(server);
  registerPrompts(server);

  return server;
}

// ─── STDIO Transport (local / Claude Desktop) ───────────
async function runStdio(): Promise<void> {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("✅ MCP server running via STDIO");
}

// ─── HTTP Transport (Docker / Cloud) ─────────────────────
async function runHTTP(): Promise<void> {
  const app = express();
  app.use(express.json());

  // Health check
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", server: "demo-mcp-server", version: "1.0.0" });
  });

  // MCP endpoint (stateless)
  app.post("/mcp", async (req, res) => {
    const server = createServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    res.on("close", () => transport.close());
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  });

  const port = parseInt(process.env.PORT || "3000");
  app.listen(port, "0.0.0.0", () => {
    console.error(`✅ MCP server running on http://0.0.0.0:${port}/mcp`);
    console.error(`   Health check: http://0.0.0.0:${port}/health`);
  });
}

// ─── Entrypoint ──────────────────────────────────────────
const transport = process.env.TRANSPORT || "stdio";
if (transport === "http") {
  runHTTP().catch((err) => { console.error("Fatal:", err); process.exit(1); });
} else {
  runStdio().catch((err) => { console.error("Fatal:", err); process.exit(1); });
}
