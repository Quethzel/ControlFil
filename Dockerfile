# syntax=docker/dockerfile:1
ARG NODE_VERSION=22.17.0

FROM node:${NODE_VERSION}-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ARG APP_VERSION
RUN test -n "$APP_VERSION" \
	&& test "$(node -p "require('./package.json').version")" = "$APP_VERSION" \
	&& npm run build

FROM node:${NODE_VERSION}-bookworm-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production \
	HOST=0.0.0.0 \
	PORT=3000 \
	DATABASE_PATH=/app/data/controlfil.db \
	DEMO_MODE=false

ARG APP_VERSION
LABEL org.opencontainers.image.title="Filbase" \
	org.opencontainers.image.version="$APP_VERSION" \
	org.opencontainers.image.source="https://github.com/Quethzel/ControlFil"

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts \
	&& npm rebuild better-sqlite3 argon2 \
	&& npm cache clean --force

COPY --from=build /app/build ./build
COPY drizzle ./drizzle
COPY scripts ./scripts
COPY src ./src
COPY docker-entrypoint.sh /usr/local/bin/filbase-entrypoint

RUN mkdir -p /app/data /app/backups \
	&& chmod 755 /usr/local/bin/filbase-entrypoint \
	&& chown -R node:node /app /usr/local/bin/filbase-entrypoint

USER node
EXPOSE 3000
VOLUME ["/app/data", "/app/backups"]
ENTRYPOINT ["filbase-entrypoint"]
CMD ["node", "build"]

