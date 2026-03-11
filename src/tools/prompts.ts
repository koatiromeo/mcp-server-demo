import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

// ─── Register all prompts ────────────────────────────────
export function registerPrompts(server: McpServer): void {

  // ── Prompt 1 : Code Review ────────────────────────────
  server.prompt(
    "code-review",
    "Analyse de code selon les bonnes pratiques",
    {
      language: z.enum(["typescript", "python", "go", "rust", "java"])
        .describe("Langage de programmation du code à analyser"),
      focus: z.enum(["security", "performance", "readability", "all"]).default("all")
        .describe("Aspect sur lequel se concentrer"),
    },
    async ({ language, focus }) => ({
      messages: [{
        role: "user" as const,
        content: {
          type: "text" as const,
          text: `Tu es un expert ${language} senior avec 10+ ans d'expérience.

Analyse le code que je vais te donner en te concentrant sur : ${focus === "all" ? "sécurité, performance et lisibilité" : focus}.

Pour chaque problème trouvé :
1. Cite la ligne ou le bloc concerné
2. Explique le problème clairement
3. Propose une correction concrète avec du code
4. Indique la sévérité : 🔴 Critique | 🟡 Important | 🟢 Suggestion

Termine par un résumé avec un score global /10 et les 3 actions prioritaires.`,
        },
      }],
    })
  );

  // ── Prompt 2 : Explain MCP Concept ────────────────────
  server.prompt(
    "explain-mcp",
    "Explique un concept MCP de manière pédagogique",
    {
      concept: z.enum([
        "tools", "resources", "prompts", "lifecycle",
        "transport", "json-rpc", "sampling", "elicitation",
        "security", "oauth", "mcp-apps",
      ]).describe("Le concept MCP à expliquer"),
      level: z.enum(["beginner", "intermediate", "advanced"]).default("beginner")
        .describe("Niveau de l'explication"),
    },
    async ({ concept, level }) => {
      const levelInstructions: Record<string, string> = {
        beginner: "Explique comme à un développeur junior qui découvre MCP. Utilise des analogies simples, évite le jargon.",
        intermediate: "Explique avec des détails techniques, des exemples de code, et des patterns courants.",
        advanced: "Plonge dans les détails d'implémentation, les edge cases, les considérations de performance et sécurité.",
      };

      return {
        messages: [{
          role: "user" as const,
          content: {
            type: "text" as const,
            text: `Explique le concept MCP "${concept}" de manière claire et structurée.

Niveau : ${level}
${levelInstructions[level]}

Structure ta réponse ainsi :
1. Définition en une phrase
2. Pourquoi c'est important
3. Comment ça fonctionne (avec schéma ASCII si pertinent)
4. Exemple concret de code
5. Erreurs courantes à éviter
6. Pour aller plus loin (liens vers la doc officielle)`,
          },
        }],
      };
    }
  );
}
