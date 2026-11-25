#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"

ENV_FILE=${FILBASE_ENV_FILE:-.env.docker}
COMPOSE=${FILBASE_COMPOSE_FILE:-compose.yaml}

fail() { printf '%s\n' "ERROR: $*" >&2; exit 1; }
[ -f "$ENV_FILE" ] || fail "No existe $ENV_FILE."
command -v docker >/dev/null 2>&1 || fail "Docker no está disponible."

container=$(docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" ps -q app)
[ -n "$container" ] || fail "El contenedor FILBASE no está en ejecución."
running=$(docker inspect -f '{{.State.Running}}' "$container")
[ "$running" = true ] || fail "El contenedor FILBASE está detenido."
version=$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$container")
[ -n "$version" ] || fail "La imagen actual no declara su versión."

docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" exec -T app \
	node --import tsx scripts/sqlite-maintenance.ts backup \
	--database /app/data/controlfil.db --backup-directory /app/backups --app-version "$version"
