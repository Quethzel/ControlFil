#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd -P)
cd "$ROOT"
. "$ROOT/scripts/maintenance-common.sh"
SOURCE=${1:-}
lock_changes

[ "$SOURCE" = local ] || [ "$SOURCE" = registry ] || fail "Uso: scripts/deploy.sh <local|registry>"
find_container
desired_reference=$(compose config --images)
desired_version=${desired_reference##*:}
[ -n "$desired_version" ] && [ "$desired_version" != latest ] || fail "Se requiere un tag versionado."
current_container=$container
[ -n "$current_container" ] || fail "No hay una instalación FILBASE activa que actualizar."
current_version=$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$current_container")
printf 'Actualización FILBASE: %s -> %s (%s)\n' "$current_version" "$desired_version" "$SOURCE"

# Debe ocurrir antes de build/pull/up: nunca se arranca la imagen nueva sin backup verificado.
"$ROOT/scripts/backup.sh"

if [ "$SOURCE" = registry ]; then
	compose pull app
else
	compose build app
fi
compose up -d --no-deps --no-build --pull never app

find_container
attempt=0
while [ "$attempt" -lt 24 ]; do
	status=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container")
	[ "$status" = healthy ] && break
	[ "$status" = exited ] || [ "$status" = dead ] && break
	attempt=$((attempt + 1))
	sleep 5
done
[ "$status" = healthy ] || {
	compose logs --tail=100 app >&2 || true
	fail "La versión nueva no alcanzó estado healthy. No se revierte automáticamente el esquema; consulta la guía de recuperación."
}
running_version=$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$container")
[ "$running_version" = "$desired_version" ] || fail "La versión activa ($running_version) no coincide con $desired_version."
compose logs --tail=100 app
printf 'FILBASE %s está healthy. Conserve la imagen anterior (%s) y el respaldo mostrado.\n' "$running_version" "$current_version"
