
# 1 - En local
pnpm install
pnpm run build
pnpm run inspect  

# 2 - Docker
# Vérifier
curl http://localhost:3000/health

# Initialiser la connexion MCP
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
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

# Tester les Tools
# Lister tous les tools disponibles
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","method":"tools/list","params":{},"id":2}'

# alias
alias mcp='curl -s -X POST http://localhost:3000/mcp -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -d'

# Appeler le tool "greet"
mcp '{"jsonrpc":"2.0","method":"tools/call","params":{"name":"greet","arguments":{"name":"Alice","lang":"fr"}},"id":2}'

# → "Bonjour Alice ! Bienvenue dans le monde MCP 🎉"


# Lister les notes
mcp '{"jsonrpc":"2.0","method":"tools/call","params":{"name":"list_notes","arguments":{}},"id":3}'


# Calculer → "7 multiply 6 = 42"
mcp '{"jsonrpc":"2.0","method":"tools/call","params":{"name":"calculate","arguments":{"operation":"multiply","a":7,"b":6}},"id":4}'


# Tester les Resources

# Lister les resources
mcp '{"jsonrpc":"2.0","method":"resources/read","params":{"uri":"info://server/status"},"id":5}'


# Lire le server info
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "resources/read",
    "params": { "uri": "info://server/status" },
    "id": 8
  }'

# Lire le cheatsheet MCP
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "resources/read",
    "params": { "uri": "docs://mcp/cheatsheet" },
    "id": 9
  }'


# Tester les Prompts
# Lister les prompts
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "prompts/list",
    "params": {},
    "id": 10
  }'

# Récupérer le prompt code-review
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "prompts/get",
    "params": {
      "name": "code-review",
      "arguments": { "language": "typescript", "focus": "security" }
    },
    "id": 11
  }'


# Cloudflare Workers (serverless edge)

npm install -g wrangler
wrangler login

cd cloudflare
npm init -y
npm install @modelcontextprotocol/sdk zod

wrangler dev              # test local
wrangler deploy           # → en prod sur workers.dev