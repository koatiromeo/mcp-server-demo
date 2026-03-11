import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

// ─── In-memory store (remplacer par ta BDD en prod) ──────
const notes: Map<string, { title: string; content: string; createdAt: string }> = new Map();
notes.set("welcome", {
  title: "Bienvenue",
  content: "Ceci est ton premier serveur MCP. Modifie-le pour tes besoins !",
  createdAt: new Date().toISOString(),
});

// ─── Register all tools ──────────────────────────────────
export function registerTools(server: McpServer): void {

  // ── Tool 1 : Greet ────────────────────────────────────
  server.tool(
    "greet",
    "Salue une personne dans la langue de son choix",
    {
      name: z.string().min(1).describe("Le prénom de la personne"),
      lang: z.enum(["fr", "en", "es", "de", "ja"]).default("fr")
        .describe("Langue du salut (fr, en, es, de, ja)"),
    },
    async ({ name, lang }) => {
      const greetings: Record<string, string> = {
        fr: `Bonjour ${name} ! Bienvenue dans le monde MCP 🎉`,
        en: `Hello ${name}! Welcome to the MCP world 🎉`,
        es: `¡Hola ${name}! Bienvenido al mundo MCP 🎉`,
        de: `Hallo ${name}! Willkommen in der MCP-Welt 🎉`,
        ja: `こんにちは ${name}！MCP の世界へようこそ 🎉`,
      };
      return {
        content: [{ type: "text", text: greetings[lang] }],
      };
    }
  );

  // ── Tool 2 : Create Note ──────────────────────────────
  server.tool(
    "create_note",
    "Crée une nouvelle note dans le système",
    {
      id: z.string().min(1).max(50).describe("Identifiant unique de la note (slug)"),
      title: z.string().min(1).max(200).describe("Titre de la note"),
      content: z.string().min(1).describe("Contenu de la note (Markdown supporté)"),
    },
    async ({ id, title, content }) => {
      if (notes.has(id)) {
        return {
          content: [{ type: "text", text: `Erreur : la note "${id}" existe déjà. Utilise update_note pour la modifier.` }],
          isError: true,
        };
      }
      notes.set(id, { title, content, createdAt: new Date().toISOString() });
      return {
        content: [{ type: "text", text: `Note "${title}" (id: ${id}) créée avec succès.` }],
      };
    }
  );

  // ── Tool 3 : List Notes ───────────────────────────────
  server.tool(
    "list_notes",
    "Liste toutes les notes disponibles",
    {},
    async () => {
      if (notes.size === 0) {
        return { content: [{ type: "text", text: "Aucune note trouvée." }] };
      }
      const list = Array.from(notes.entries()).map(([id, note]) =>
        `- **${note.title}** (id: \`${id}\`) — créée le ${note.createdAt}`
      );
      return {
        content: [{ type: "text", text: `📝 ${notes.size} note(s) :\n\n${list.join("\n")}` }],
      };
    }
  );

  // ── Tool 4 : Get Note ─────────────────────────────────
  server.tool(
    "get_note",
    "Récupère le contenu d'une note par son identifiant",
    {
      id: z.string().describe("Identifiant de la note"),
    },
    async ({ id }) => {
      const note = notes.get(id);
      if (!note) {
        return {
          content: [{ type: "text", text: `Erreur : note "${id}" introuvable. Utilise list_notes pour voir les notes disponibles.` }],
          isError: true,
        };
      }
      return {
        content: [{
          type: "text",
          text: `# ${note.title}\n\n${note.content}\n\n---\n_Créée le ${note.createdAt}_`,
        }],
      };
    }
  );

  // ── Tool 5 : Delete Note ──────────────────────────────
  server.tool(
    "delete_note",
    "Supprime une note par son identifiant. Action irréversible.",
    {
      id: z.string().describe("Identifiant de la note à supprimer"),
    },
    async ({ id }) => {
      if (!notes.has(id)) {
        return {
          content: [{ type: "text", text: `Erreur : note "${id}" introuvable.` }],
          isError: true,
        };
      }
      notes.delete(id);
      return {
        content: [{ type: "text", text: `Note "${id}" supprimée avec succès.` }],
      };
    }
  );

  // ── Tool 6 : Calculate ────────────────────────────────
  server.tool(
    "calculate",
    "Effectue un calcul mathématique simple",
    {
      operation: z.enum(["add", "subtract", "multiply", "divide"])
        .describe("Opération à effectuer"),
      a: z.number().describe("Premier nombre"),
      b: z.number().describe("Deuxième nombre"),
    },
    async ({ operation, a, b }) => {
      let result: number;
      switch (operation) {
        case "add": result = a + b; break;
        case "subtract": result = a - b; break;
        case "multiply": result = a * b; break;
        case "divide":
          if (b === 0) {
            return {
              content: [{ type: "text", text: "Erreur : division par zéro impossible." }],
              isError: true,
            };
          }
          result = a / b;
          break;
      }
      return {
        content: [{ type: "text", text: `${a} ${operation} ${b} = ${result}` }],
      };
    }
  );
}
