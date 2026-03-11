# ─── Stage 1 : Build ──────────────────────────────────────
FROM node:22-slim AS builder

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

# ─── Stage 2 : Production ─────────────────────────────────
FROM node:22-slim AS production

WORKDIR /app

# Copier uniquement les dépendances de prod
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm cache clean --force

# Copier le build
COPY --from=builder /app/dist ./dist

# Variables d'environnement
ENV NODE_ENV=production
ENV TRANSPORT=http
ENV PORT=3000

# Exposer le port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/health').then(r => r.ok ? process.exit(0) : process.exit(1)).catch(() => process.exit(1))"

# Lancer le serveur
CMD ["node", "dist/index.js"]
