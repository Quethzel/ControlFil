#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
ENV_FILE=${FILBASE_ENV_FILE:-.env.docker}
COMPOSE=${FILBASE_COMPOSE_FILE:-compose.yaml}
SOURCE=${1:-}

fail() { printf '%s\n' "ERROR: $*" >&2; exit 1; }
[ "$SOURCE" = local ] || [ "$SOURCE" = registry ] || fail "Uso: scripts/deploy.sh <local|registry>"
[ -f "$ENV_FILE" ] || fail "No existe $ENV_FILE."
command -v docker >/dev/null 2>&1 || fail "Docker no está disponible."
docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" config >/dev/null

desired_version=$(sed -n 's/^FILBASE_VERSION=//p' "$ENV_FILE" | tail -n 1)
desired_image=$(sed -n 's/^FILBASE_IMAGE=//p' "$ENV_FILE" | tail -n 1)
[ -n "$desired_version" ] || fail "FILBASE_VERSION no está definido."
[ -n "$desired_image" ] || fail "FILBASE_IMAGE no está definido."
current_container=$(docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" ps -q app)
[ -n "$current_container" ] || fail "No hay una instalación FILBASE activa que actualizar."
current_version=$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$current_container")
printf 'Actualización FILBASE: %s -> %s (%s)\n' "$current_version" "$desired_version" "$SOURCE"

# Debe ocurrir antes de build/pull/up: nunca se arranca la imagen nueva sin backup verificado.
"$ROOT/scripts/backup.sh" >/tmp/filbase-backup-result.$$
trap 'rm -f /tmp/filbase-backup-result.$$' EXIT HUP INT TERM
grep -q '"integrityCheck":"ok"' /tmp/filbase-backup-result.$$ || fail "El respaldo no produjo verificación válida."
cat /tmp/filbase-backup-result.$$

if [ "$SOURCE" = registry ]; then
	docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" pull app
else
	docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" build app
fi
docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" up -d --no-deps app

container=$(docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" ps -q app)
attempt=0
while [ "$attempt" -lt 24 ]; do
	status=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container")
	[ "$status" = healthy ] && break
	[ "$status" = exited ] || [ "$status" = dead ] && break
	attempt=$((attempt + 1))
	sleep 5
done
[ "$status" = healthy ] || {
	docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" logs --tail=100 app >&2 || true
	fail "La versión nueva no alcanzó estado healthy. No se revierte automáticamente el esquema; consulta la guía de recuperación."
}
running_version=$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$container")
[ "$running_version" = "$desired_version" ] || fail "La versión activa ($running_version) no coincide con $desired_version."
docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" logs --tail=100 app
printf 'FILBASE %s está healthy. Conserve la imagen anterior (%s) y el respaldo mostrado.\n' "$running_version" "$current_version"
