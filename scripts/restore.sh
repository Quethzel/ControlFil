#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
ENV_FILE=${FILBASE_ENV_FILE:-.env.docker}
COMPOSE=${FILBASE_COMPOSE_FILE:-compose.yaml}
BACKUP=${1:-}
COMPATIBLE_VERSION=${2:-}
MODE=${3:-}

fail() { printf '%s\n' "ERROR: $*" >&2; exit 1; }
[ -n "$BACKUP" ] && [ -n "$COMPATIBLE_VERSION" ] || fail "Uso: scripts/restore.sh <backups/archivo.db> <version-compatible> [--empty]"
[ -z "$MODE" ] || [ "$MODE" = --empty ] || fail "La única tercera opción admitida es --empty."
[ -f "$ENV_FILE" ] || fail "No existe $ENV_FILE."
[ -f "$BACKUP" ] && [ -f "$BACKUP.json" ] || fail "Faltan el respaldo o sus metadatos."
case "$BACKUP" in backups/*.db) ;; *) fail "El archivo debe ser un .db dentro de backups/." ;; esac

metadata_version=$(node -e 'const fs=require("fs"); const m=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); process.stdout.write(String(m.appVersion||""))' "$BACKUP.json")
[ "$metadata_version" = "$COMPATIBLE_VERSION" ] || fail "El respaldo requiere FILBASE $metadata_version, no $COMPATIBLE_VERSION."
docker image inspect "$(sed -n 's/^FILBASE_IMAGE=//p' "$ENV_FILE" | tail -n 1):$COMPATIBLE_VERSION" >/dev/null 2>&1 || fail "La imagen compatible no está disponible localmente. Obtenga o construya el tag antes de restaurar."

printf 'Se validará %s y se reemplazará la base activa usando FILBASE %s.\n' "$BACKUP" "$COMPATIBLE_VERSION"
printf 'Escriba RESTAURAR %s para continuar: ' "$(basename "$BACKUP")"
IFS= read -r confirmation
[ "$confirmation" = "RESTAURAR $(basename "$BACKUP")" ] || fail "Confirmación incorrecta; no se modificó nada."

# Resguardo online obligatorio de la instalación vigente antes de detenerla. --empty solo
# sirve para recuperación total en un data/ nuevo y se niega si encuentra archivos SQLite.
if [ "$MODE" = --empty ]; then
	[ ! -e data/controlfil.db ] && [ ! -e data/controlfil.db-wal ] && [ ! -e data/controlfil.db-shm ] || fail "--empty requiere data/ sin una base FILBASE."
else
	"$ROOT/scripts/backup.sh"
fi
docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" stop app
container=$(docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" ps -q --all app)
if [ -n "$container" ]; then
	running=$(docker inspect -f '{{.State.Running}}' "$container")
	[ "$running" = false ] || fail "FILBASE sigue ejecutándose; restauración abortada."
fi

relative_backup="/app/$BACKUP"
FILBASE_VERSION="$COMPATIBLE_VERSION" FILBASE_APP_STOPPED=1 \
	docker compose --project-name filbase --env-file "$ENV_FILE" -f "$COMPOSE" run --rm --no-deps \
	-e FILBASE_APP_STOPPED=1 --entrypoint node app --import tsx scripts/sqlite-maintenance.ts restore \
	--backup "$relative_backup" --backup-directory /app/backups --database /app/data/controlfil.db \
	--app-version "$COMPATIBLE_VERSION"
printf 'Restauración terminada con el servicio detenido. Ajuste FILBASE_VERSION=%s y arranque solo tras revisar la compatibilidad.\n' "$COMPATIBLE_VERSION"
