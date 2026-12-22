# One image for production: the API, plus the React app it serves.
# Stage 1 installs everything and builds; stage 2 keeps only what runs.

# ---------- build ----------
FROM node:24-slim AS build
# Prisma looks for OpenSSL to pick the right database-migration engine
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# Copy only the package files first: Docker caches this layer, so "npm ci" re-runs
# only when dependencies change, not on every code change
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/e2e/package.json apps/e2e/
RUN npm ci

COPY apps/api apps/api
COPY apps/web apps/web

# Generate the Prisma client, then compile the API and build the React app
RUN cd apps/api && npx prisma generate --config prisma7.config.ts
RUN npm run build -w apps/api && npm run build -w apps/web


# ---------- runtime dependencies ----------
# A separate install with only the API in the workspace list, so the web app's packages
# (React, Vite, Tailwind) and every dev tool stay out of the final image
FROM node:24-slim AS deps
# Prisma looks for OpenSSL to pick the right database-migration engine
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
RUN npm pkg set workspaces[0]=apps/api && npm pkg delete workspaces[1] workspaces[2] \
  && npm install --omit=dev --no-audit --no-fund

# ---------- runtime ----------
FROM node:24-slim AS runtime
# Prisma looks for OpenSSL to pick the right database-migration engine
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
WORKDIR /app

COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/apps/api/package.json /app/apps/api/prisma7.config.ts ./apps/api/
COPY --from=build --chown=node:node /app/apps/api/prisma ./apps/api/prisma
COPY --from=build --chown=node:node /app/apps/api/dist ./apps/api/dist
COPY --from=build --chown=node:node /app/apps/web/dist ./apps/web/dist

# Never run as root inside the container: a break-in gets fewer powers
USER node
WORKDIR /app/apps/api
EXPOSE 4000

# Docker (and Compose) check this; hosts like Render use their own health check on the same path
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.PORT || 4000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Apply any new database migrations, then start the server
CMD ["npm", "start"]