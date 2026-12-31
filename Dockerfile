
# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS base
WORKDIR /app

ENV PUPPETEER_SKIP_DOWNLOAD=true

FROM base AS build-deps

# Activar pnpm con la versión oficial del proyecto
RUN corepack enable \
    && corepack prepare pnpm@12.29.0 --activate \
    && pnpm --version

# Dependencias necesarias para módulos nativos
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        chromium \
        chromium-sandbox \
        ca-certificates \
        fonts-liberation \
        libstdc++6 \
    && rm -rf /var/lib/apt/lists/*

# Instalar dependencias usando exclusivamente pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM build-deps AS build

COPY . .
RUN pnpm run build

FROM build-deps AS production-deps

RUN pnpm install --prod --frozen-lockfile

FROM node:22-bookworm-slim AS runner

ENV NODE_ENV=production \
    PORT=3001 \
    PUPPETEER_SKIP_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        chromium \
        chromium-sandbox \
        ca-certificates \
        fonts-liberation \
        libstdc++6 \
    && rm -rf /var/lib/apt/lists/*

COPY --from=production-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./

USER node

EXPOSE 3001

CMD ["node", "dist/main"]
