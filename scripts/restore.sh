#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd -P)
cd "$ROOT"
. "$ROOT/scripts/maintenance-common.sh"
BACKUP=${1:-}
COMPATIBLE_VERSION=${2:-}
MODE=${3:-}
lock_changes
find_container

[ -n "$BACKUP" ] && [ -n "$COMPATIBLE_VERSION" ] || fail "Uso: scripts/restore.sh <backups/archivo.db> <version-compatible> [--empty]"
[ -z "$MODE" ] || [ "$MODE" = --empty ] || fail "La única tercera opción admitida es --empty."
[ -f "$BACKUP" ] && [ -f "$BACKUP.json" ] || fail "Faltan el respaldo o sus metadatos."
[ ! -L "$BACKUP" ] && [ ! -L "$BACKUP.json" ] || fail "No se admiten enlaces simbólicos."
case "${BACKUP#backups/}" in */*) fail "Ruta de respaldo inválida." ;; esac
case "$BACKUP" in backups/*.db) ;; *) fail "El archivo debe ser un .db dentro de backups/." ;; esac

metadata_version=$(sed -n 's/.*"appVersion": *"\([^"]*\)".*/\1/p' "$BACKUP.json")
[ -n "$metadata_version" ] || fail "Los metadatos no declaran una versión de aplicación."
[ "$metadata_version" = "$COMPATIBLE_VERSION" ] || fail "El respaldo requiere FILBASE $metadata_version, no $COMPATIBLE_VERSION."
reference="$(FILBASE_VERSION="$COMPATIBLE_VERSION" compose config --images)"
image=$(docker image inspect -f '{{.Id}}' "$reference") || fail "La imagen compatible no está disponible localmente. Obtenga o construya el tag antes de restaurar."
[ "$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$image")" = "$COMPATIBLE_VERSION" ] || fail "La etiqueta de versión de la imagen no coincide."

printf 'Se validará %s y se reemplazará la base activa usando FILBASE %s.\n' "$BACKUP" "$COMPATIBLE_VERSION"
printf 'Escriba RESTAURAR %s para continuar: ' "$(basename "$BACKUP")"
IFS= read -r confirmation
[ "$confirmation" = "RESTAURAR $(basename "$BACKUP")" ] || fail "Confirmación incorrecta; no se modificó nada."

maintenance "$image" verify-compatible --backup "/app/$BACKUP"
if [ "$MODE" = --empty ]; then
	[ -z "$container" ] || fail "--empty requiere un proyecto sin contenedor."
	for suffix in '' -wal -shm -journal; do
		path=data/controlfil.db$suffix
		[ ! -e "$path" ] && [ ! -L "$path" ] || fail "--empty requiere data/ sin una base FILBASE."
	done
else
	[ -n "$container" ] || fail "No se encontró la instalación FILBASE."
	docker stop "$container" >/dev/null
	[ "$(docker inspect -f '{{.State.Status}}' "$container")" = exited ] || fail "FILBASE debe estar detenido."
	"$ROOT/scripts/backup.sh"
fi

relative_backup="/app/$BACKUP"
maintenance "$image" restore \
	--backup "$relative_backup" --backup-directory /app/backups --database /app/data/controlfil.db \
	--app-version "$COMPATIBLE_VERSION"
printf 'Restauración terminada con el servicio detenido. Ajuste FILBASE_VERSION=%s y arranque solo tras revisar la compatibilidad.\n' "$COMPATIBLE_VERSION"
