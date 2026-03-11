import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";

// ─── Register all resources ──────────────────────────────
export function registerResources(server: McpServer): void {

  // ── Resource 1 : Server info (statique) ───────────────
  server.resource(
    "server-info",
    "info://server/status",
    {
      description: "Informations sur le serveur MCP (version, uptime, capabilities)",
      mimeType: "application/json",
    },
    async () => ({
      contents: [{
        uri: "info://server/status",
        mimeType: "application/json",
        text: JSON.stringify({
          name: "demo-mcp-server",
          version: "1.0.0",
          uptime: process.uptime(),
          transport: process.env.TRANSPORT || "stdio",
          node_version: process.version,
          capabilities: {
            tools: 6,
            resources: 3,
            prompts: 2,
          },
        }, null, 2),
      }],
    })
  );

  // ── Resource 2 : MCP Cheatsheet (statique) ────────────
  server.resource(
    "mcp-cheatsheet",
    "docs://mcp/cheatsheet",
    {
      description: "Aide-mémoire rapide du protocole MCP",
      mimeType: "text/markdown",
    },
    async () => ({
      contents: [{
        uri: "docs://mcp/cheatsheet",
        mimeType: "text/markdown",
        text: `# MCP Cheatsheet

## Primitives
- **Tools** : Actions exécutables par le LLM (create, update, delete...)
- **Resources** : Données en lecture seule (fichiers, config, DB...)
- **Prompts** : Templates d'instructions réutilisables

## Lifecycle
1. \`initialize\` → échange de capabilities
2. \`initialized\` → notification de readiness  
3. \`tools/list\`, \`resources/list\` → discovery
4. \`tools/call\`, \`resources/read\` → operations
5. \`close\` → shutdown

## Transports
- **STDIO** : local, dev, CLI
- **Streamable HTTP** : production, cloud, scaling

## JSON-RPC 2.0
\`\`\`json
{ "jsonrpc": "2.0", "method": "tools/call", "params": {...}, "id": 1 }
\`\`\`
`,
      }],
    })
  );

  // ── Resource 3 : Timestamp dynamique ──────────────────
  server.resource(
    "current-time",
    "time://now",
    {
      description: "Date et heure actuelles du serveur",
      mimeType: "text/plain",
    },
    async () => ({
      contents: [{
        uri: "time://now",
        mimeType: "text/plain",
        text: new Date().toISOString(),
      }],
    })
  );
}
