import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

// ─── Notes store (en prod, utilise KV ou D1) ────────────
const notes = new Map<string, { title: string; content: string; createdAt: string }>();
notes.set("welcome", {
  title: "Bienvenue",
  content: "Serveur MCP sur Cloudflare Workers !",
  createdAt: new Date().toISOString(),
});

// ─── Create server with all tools ────────────────────────
function createServer(): McpServer {
  const server = new McpServer({ name: "demo-mcp-server", version: "1.0.0" });

  // Tool: greet
  server.tool(
    "greet", "Salue une personne",
    {
      name: z.string().min(1).describe("Prénom"),
      lang: z.enum(["fr", "en", "es"]).default("fr").describe("Langue"),
    },
    async ({ name, lang }) => {
      const g: Record<string, string> = {
        fr: `Bonjour ${name} ! 🎉`,
        en: `Hello ${name}! 🎉`,
        es: `¡Hola ${name}! 🎉`,
      };
      return { content: [{ type: "text", text: g[lang] }] };
    }
  );

  // Tool: create_note
  server.tool(
    "create_note", "Crée une note",
    {
      id: z.string().min(1).max(50),
      title: z.string().min(1).max(200),
      content: z.string().min(1),
    },
    async ({ id, title, content }) => {
      if (notes.has(id)) {
        return { content: [{ type: "text", text: `Erreur : note "${id}" existe déjà.` }], isError: true };
      }
      notes.set(id, { title, content, createdAt: new Date().toISOString() });
      return { content: [{ type: "text", text: `Note "${title}" créée.` }] };
    }
  );

  // Tool: list_notes
  server.tool("list_notes", "Liste toutes les notes", {}, async () => {
    if (notes.size === 0) return { content: [{ type: "text", text: "Aucune note." }] };
    const list = Array.from(notes.entries())
      .map(([id, n]) => `- **${n.title}** (\`${id}\`)`)
      .join("\n");
    return { content: [{ type: "text", text: `${notes.size} note(s) :\n\n${list}` }] };
  });

  // Tool: get_note
  server.tool("get_note", "Récupère une note", { id: z.string() }, async ({ id }) => {
    const note = notes.get(id);
    if (!note) return { content: [{ type: "text", text: `Note "${id}" introuvable.` }], isError: true };
    return { content: [{ type: "text", text: `# ${note.title}\n\n${note.content}` }] };
  });

  // Tool: calculate
  server.tool(
    "calculate", "Calcul mathématique",
    {
      operation: z.enum(["add", "subtract", "multiply", "divide"]),
      a: z.number(), b: z.number(),
    },
    async ({ operation, a, b }) => {
      if (operation === "divide" && b === 0)
        return { content: [{ type: "text", text: "Division par zéro." }], isError: true };
      const ops: Record<string, number> = {
        add: a + b, subtract: a - b, multiply: a * b, divide: a / b,
      };
      return { content: [{ type: "text", text: `${a} ${operation} ${b} = ${ops[operation]}` }] };
    }
  );

  // Resource: server info
  server.resource("server-info", "info://server/status", { mimeType: "application/json" }, async () => ({
    contents: [{ uri: "info://server/status", mimeType: "application/json",
      text: JSON.stringify({ name: "demo-mcp-server", version: "1.0.0", runtime: "cloudflare-workers" }) }],
  }));

  return server;
}

// ─── Worker fetch handler ────────────────────────────────
export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // CORS headers
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    // Preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // Health check
    if (url.pathname === "/health" && request.method === "GET") {
      return Response.json(
        { status: "ok", server: "demo-mcp-server", runtime: "cloudflare-workers" },
        { headers: corsHeaders }
      );
    }

    // MCP endpoint
    if (url.pathname === "/mcp" && request.method === "POST") {
      const server = createServer();
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });

      const body = await request.json();

      // Create a proxy request/response for the transport
      const expressLikeReq = {
        method: request.method,
        headers: Object.fromEntries(request.headers.entries()),
        body,
      };

      let responseBody = "";
      let responseStatus = 200;
      let responseHeaders: Record<string, string> = { ...corsHeaders };

      const expressLikeRes = {
        statusCode: 200,
        status(code: number) { responseStatus = code; return this; },
        setHeader(key: string, value: string) { responseHeaders[key] = value; },
        writeHead(code: number, headers?: Record<string, string>) {
          responseStatus = code;
          if (headers) Object.assign(responseHeaders, headers);
        },
        write(chunk: string) { responseBody += chunk; },
        end(data?: string) { if (data) responseBody += data; },
        on(_event: string, _cb: () => void) { return this; },
      };

      await server.connect(transport);
      await transport.handleRequest(
        expressLikeReq as any,
        expressLikeRes as any,
        body
      );

      return new Response(responseBody, {
        status: responseStatus,
        headers: { "Content-Type": "application/json", ...responseHeaders },
      });
    }

    // 404
    return new Response("Not found. Use POST /mcp for MCP requests.", { status: 404, headers: corsHeaders });
  },
};
