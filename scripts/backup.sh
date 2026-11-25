#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd -P)
cd "$ROOT"

. "$ROOT/scripts/maintenance-common.sh"


find_container
[ -n "$container" ] || fail "No se encontró la instalación FILBASE."
version=$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$container")
[ -n "$version" ] || fail "La imagen actual no declara su versión."

image=$(docker inspect -f '{{.Image}}' "$container")
if [ "${1:-}" = --verify ] && [ "$#" -eq 2 ]; then
	case "$2" in ''|*/*) fail "Indique solo el nombre del respaldo." ;; esac
	maintenance "$image" verify --backup "/app/backups/$2"
	exit
fi
[ "$#" -eq 0 ] || fail "Uso: backup.sh [--verify archivo.db]"
maintenance "$image" backup \
	--database /app/data/controlfil.db --backup-directory /app/backups --app-version "$version"
