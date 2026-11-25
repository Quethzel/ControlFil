fail() { printf '%s\n' "ERROR: $*" >&2; exit 1; }

ENV_FILE=${FILBASE_ENV_FILE:-.env.docker}
project=${FILBASE_PROJECT:-filbase}
case "$project" in filbase|filbase-test-?*) ;; *) fail "Proyecto de mantenimiento inválido." ;; esac
case "$project" in *[!a-z0-9-]*) fail "Proyecto de mantenimiento inválido." ;; esac
[ -f "$ENV_FILE" ] || fail "No existe $ENV_FILE."
command -v docker >/dev/null 2>&1 || fail "Docker no está disponible."
for directory in data backups; do
	[ -d "$directory" ] && [ ! -L "$directory" ] || fail "$directory debe ser un directorio local, sin enlaces simbólicos."
done

compose() {
	docker compose --project-directory "$ROOT" --project-name "$project" --env-file "$ENV_FILE" -f "$ROOT/compose.yaml" "$@"
}

check_mounts() {
	for directory in data backups; do
		mount=$(docker inspect -f "{{range .Mounts}}{{if eq .Destination \"/app/$directory\"}}{{.Type}}:{{.Source}}{{end}}{{end}}" "$1")
		[ "$mount" = "bind:$ROOT/$directory" ] || fail "El montaje $directory del contenedor no pertenece a $ROOT."
	done
}

find_container() {
	container=$(compose ps -q --all app)
	case "$container" in *[!a-f0-9]*) fail "Se esperaba un solo contenedor FILBASE." ;; esac
	if [ -n "$container" ]; then check_mounts "$container"; fi
}

maintenance() {
	image_id=$1
	shift
	docker run --rm --pull=never --network none --read-only --tmpfs /tmp \
		--user node -e FILBASE_APP_STOPPED=1 \
		--mount "type=bind,source=$ROOT/data,target=/app/data" \
		--mount "type=bind,source=$ROOT/backups,target=/app/backups" \
		--mount "type=bind,source=$ROOT/scripts/sqlite-maintenance.ts,target=/app/sqlite-maintenance.ts,readonly" \
		--workdir /app --entrypoint node "$image_id" --import tsx /app/sqlite-maintenance.ts "$@"
}

lock_changes() {
	lock="$ROOT/data/.filbase-maintenance"
	mkdir "$lock" || fail "Hay mantenimiento en curso o quedó un bloqueo pendiente: $lock."
	trap 'rmdir "$lock"' EXIT
	trap 'exit 1' HUP INT TERM
}
