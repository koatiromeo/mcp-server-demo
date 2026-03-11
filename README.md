# 🚀 MCP Server Demo — Masterclass MCP

Serveur MCP complet avec 6 Tools, 3 Resources et 2 Prompts.
Prêt à déployer en local, Docker ou Cloudflare Workers.

---

## 📋 Contenu du serveur

| Type | Nom | Description |
|------|-----|-------------|
| 🔧 Tool | `greet` | Salue une personne (5 langues) |
| 🔧 Tool | `create_note` | Crée une note |
| 🔧 Tool | `list_notes` | Liste les notes |
| 🔧 Tool | `get_note` | Récupère une note |
| 🔧 Tool | `delete_note` | Supprime une note |
| 🔧 Tool | `calculate` | Calcul mathématique |
| 📄 Resource | `info://server/status` | Infos serveur (JSON) |
| 📄 Resource | `docs://mcp/cheatsheet` | Aide-mémoire MCP (Markdown) |
| 📄 Resource | `time://now` | Heure actuelle |
| 💬 Prompt | `code-review` | Analyse de code |
| 💬 Prompt | `explain-mcp` | Explication d'un concept MCP |

---

## 1️⃣ Installation et développement local

```bash
# Cloner et installer
git clone <ton-repo>
cd mcp-server-demo
npm install

# Builder le TypeScript
npm run build

# Tester avec MCP Inspector (STDIO)
npm run inspect

# Lancer en mode HTTP (dev avec hot-reload)
npm run dev
# → http://localhost:3000/mcp
```

---

## 2️⃣ Connecter à Claude Desktop (STDIO)

Le mode STDIO lance le serveur comme un sous-process — pas besoin de Docker ni de cloud.

**Étape 1 : Build**
```bash
npm run build
```

**Étape 2 : Trouver le chemin absolu**
```bash
# Mac/Linux
pwd
# → /Users/toi/projects/mcp-server-demo

# Windows
cd
# → C:\Users\toi\projects\mcp-server-demo
```

**Étape 3 : Éditer la config Claude Desktop**

Ouvre le fichier de config :
- **Mac** : `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows** : `%APPDATA%\Claude\claude_desktop_config.json`
- **Linux** : `~/.config/Claude/claude_desktop_config.json`

Ajoute :
```json
{
  "mcpServers": {
    "demo-mcp-server": {
      "command": "node",
      "args": ["/Users/toi/projects/mcp-server-demo/dist/index.js"]
    }
  }
}
```

**Étape 4 : Redémarre Claude Desktop**

Vérifie dans le chat : tape *"Liste mes notes"* — Claude devrait appeler `list_notes`.

---

## 3️⃣ Déployer avec Docker

### Build et run simple

```bash
# Builder l'image
docker build -t demo-mcp-server .

# Lancer le conteneur
docker run -d \
  --name mcp-server \
  -p 3000:3000 \
  -e TRANSPORT=http \
  -e PORT=3000 \
  demo-mcp-server

# Vérifier que ça tourne
curl http://localhost:3000/health
# → {"status":"ok","server":"demo-mcp-server","version":"1.0.0"}

# Tester un appel MCP
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "initialize",
    "params": {
      "protocolVersion": "2025-11-25",
      "clientInfo": { "name": "curl-test", "version": "1.0.0" },
      "capabilities": {}
    },
    "id": 1
  }'

# Voir les logs
docker logs -f mcp-server

# Stopper
docker stop mcp-server && docker rm mcp-server
```

### Avec Docker Compose (recommandé)

```bash
# Lancer
docker compose up -d

# Voir les logs
docker compose logs -f

# Stopper
docker compose down
```

### Déployer sur un VPS (DigitalOcean, Hetzner, OVH...)

```bash
# Sur ton VPS :
git clone <ton-repo>
cd mcp-server-demo

# Builder et lancer
docker compose up -d --build

# Configurer un reverse proxy (Nginx/Caddy) devant le port 3000
# Exemple Caddy (auto-HTTPS) :
# mcp.ton-domaine.com {
#     reverse_proxy localhost:3000
# }
```

---

## 4️⃣ Déployer sur Cloudflare Workers

### Prérequis

```bash
# Installer Wrangler (CLI Cloudflare)
npm install -g wrangler

# Se connecter à ton compte Cloudflare
wrangler login
```

### Déployer

```bash
# Aller dans le dossier Cloudflare
cd cloudflare

# Installer les dépendances du worker
npm init -y
npm install @modelcontextprotocol/sdk zod

# Tester en local
wrangler dev

# Déployer en production
wrangler deploy
# → https://demo-mcp-server.<ton-sous-domaine>.workers.dev
```

### Tester le worker déployé

```bash
# Health check
curl https://demo-mcp-server.<ton-sous-domaine>.workers.dev/health

# Appel MCP
curl -X POST https://demo-mcp-server.<ton-sous-domaine>.workers.dev/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "initialize",
    "params": {
      "protocolVersion": "2025-11-25",
      "clientInfo": { "name": "curl-test", "version": "1.0.0" },
      "capabilities": {}
    },
    "id": 1
  }'
```

### Connecter le worker à Claude Desktop

```json
{
  "mcpServers": {
    "demo-mcp-remote": {
      "url": "https://demo-mcp-server.<ton-sous-domaine>.workers.dev/mcp"
    }
  }
}
```

### Domaine custom

```bash
# Dans wrangler.toml, ajoute :
# routes = [
#   { pattern = "mcp.ton-domaine.com/*", zone_name = "ton-domaine.com" }
# ]

# Puis redéploie
wrangler deploy
```

---

## 5️⃣ Structure du projet

```
mcp-server-demo/
├── src/
│   ├── index.ts              ← Entry point (STDIO + HTTP)
│   └── tools/
│       ├── index.ts           ← 6 Tools (greet, notes, calculate)
│       ├── resources.ts       ← 3 Resources (info, cheatsheet, time)
│       └── prompts.ts         ← 2 Prompts (code-review, explain-mcp)
├── cloudflare/
│   ├── worker.ts              ← Version Cloudflare Workers
│   └── wrangler.toml          ← Config Wrangler
├── Dockerfile                 ← Build multi-stage
├── docker-compose.yml         ← Docker Compose
├── package.json
├── tsconfig.json
└── claude_desktop_config.example.json
```

---

## 6️⃣ Commandes de test rapide

```bash
# ── Tester le greet ──
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "tools/call",
    "params": { "name": "greet", "arguments": { "name": "Alice", "lang": "fr" } },
    "id": 2
  }'

# ── Tester list_notes ──
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "tools/call",
    "params": { "name": "list_notes", "arguments": {} },
    "id": 3
  }'

# ── Tester une resource ──
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "resources/read",
    "params": { "uri": "info://server/status" },
    "id": 4
  }'
```

---

## 🔐 Sécurité en production

- [ ] Ajouter un **token d'authentification** (header `Authorization: Bearer <token>`)
- [ ] Activer **HTTPS** (obligatoire — Cloudflare le fait automatiquement)
- [ ] Configurer un **rate limiter** (express-rate-limit pour Docker, Workers rate limiting pour CF)
- [ ] Activer les **logs structurés** (JSON) pour le monitoring
- [ ] Mettre en place un **health check** externe (UptimeRobot, Better Uptime)
- [ ] Implémenter **OAuth 2.1** pour les serveurs publics
