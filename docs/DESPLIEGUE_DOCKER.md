# Despliegue, respaldo y recuperación con Docker Compose

FILBASE se ejecuta como un proyecto Compose independiente llamado `filbase`. El archivo no crea redes, volúmenes ni recursos globales compartidos con otras aplicaciones de `studio-pi`, y ningún comando de esta guía usa opciones que actúen sobre otros proyectos.

## Requisitos y configuración

- Docker Engine con Docker Compose v2 en Linux ARM64 o AMD64.
- Una copia de este repositorio en el tag de release que se desplegará, o una imagen publicada con ese mismo tag.
- Un puerto libre y la dirección IPv4 LAN de `studio-pi`.

Copia `.env.docker.example` como `.env.docker`. La dirección `192.0.2.10` es solo documentación: reemplázala con la IP LAN real. `FILBASE_VERSION` debe coincidir exactamente con `package.json` y con el tag de la imagen; no uses `latest` en producción. `FILBASE_IMAGE` puede ser `filbase` para builds locales o el nombre completo de un registry cuando exista una imagen publicada.

| Variable               | Uso                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `FILBASE_VERSION`      | Tag inmutable e identificable de la imagen, por ejemplo `0.1.0`.                   |
| `FILBASE_IMAGE`        | Repositorio de imagen local o de registry.                                         |
| `FILBASE_BIND_ADDRESS` | IP LAN concreta donde se publica el puerto; evita escuchar en interfaces públicas. |
| `FILBASE_PORT`         | Puerto HTTP del host, predeterminado `3000`.                                       |
| `FILBASE_ORIGIN`       | URL LAN externa exacta, con esquema y puerto.                                      |

No guardes contraseñas en este archivo. La cuenta y las sesiones viven en SQLite. `.env.docker`, `data/` y `backups/` están excluidos de Git y del contexto de build. Además de enlazar una IP LAN, conserva `studio-pi` detrás del router/firewall local sin reenvío público del puerto.

## Primer despliegue desde el código

Desde la copia correspondiente al tag elegido:

```sh
cp .env.docker.example .env.docker
# Editar .env.docker y sustituir IP, origen, versión e imagen.
mkdir -p data backups
docker compose --env-file .env.docker config
docker compose --env-file .env.docker build --pull
docker compose --env-file .env.docker up -d
docker compose --env-file .env.docker ps
docker compose --env-file .env.docker logs --tail=100 app
curl --fail http://<IP_LAN>:<PUERTO>/health
```

El build usa Node 22.17.0 sobre Debian Linux en etapas separadas. Las etapas de compilación instalan Python 3, Make y `g++` para que `node-gyp` pueda compilar `better-sqlite3` y Argon2 cuando no haya binarios precompilados para ARM64 o AMD64. La etapa final recibe únicamente las dependencias ya construidas y no contiene ese toolchain. `.dockerignore` impide copiar `node_modules` o binarios del Mac. El entrypoint aplica las migraciones versionadas antes de iniciar el servidor. Si fallan, el servidor no arranca.

Si se repite un build que falló antes de instalar el toolchain, fuerza la reconstrucción de las etapas afectadas:

```sh
docker compose --env-file .env.docker build --pull --no-cache app
docker compose --env-file .env.docker up -d app
```

Después crea la primera cuenta desde el mismo contenedor, para usar exactamente la base persistente configurada:

```sh
docker compose --env-file .env.docker exec app npm run admin:setup
```

Abre el enlace LAN generado y define la contraseña. Los directorios `./data` y `./backups` pertenecen exclusivamente a esta instalación. El montaje de `data` conserva el archivo SQLite, `controlfil.db-wal`, `controlfil.db-shm`, cuenta, sesiones, catálogo y contador FIL al recrear el contenedor. No borres esos directorios con el servicio activo.

## Despliegue desde un registry

CF-15 no publica imágenes ni configura un registry. Cuando exista una imagen publicada, fija `FILBASE_IMAGE` a su repositorio y `FILBASE_VERSION` al tag inmutable; entonces el flujo es:

```sh
docker compose --env-file .env.docker config
docker compose --env-file .env.docker pull app
docker compose --env-file .env.docker up -d app
```

`pull` solo funciona si `FILBASE_IMAGE:FILBASE_VERSION` existe en un registry accesible. No lo uses para la imagen local `filbase` sin registry; en ese caso cambia al tag del código y vuelve a ejecutar `build`.

## Comprobación, versión y persistencia

```sh
docker compose --env-file .env.docker ps
docker compose --env-file .env.docker logs --tail=100 app
docker compose --env-file .env.docker images
docker inspect "$(docker compose --env-file .env.docker ps -q app)" \
  --format '{{.Config.Image}} {{index .Config.Labels "org.opencontainers.image.version"}}'
```

Para validar persistencia en una instalación de prueba, crea una cuenta y filamentos ficticios, anota el último código FIL, y recrea únicamente FILBASE:

```sh
docker compose --env-file .env.docker up -d --force-recreate app
```

Comprueba de nuevo el acceso, el catálogo y que el siguiente registro recibe el FIL posterior. `docker compose down` conserva los bind mounts; aun así, no uses opciones destructivas ni elimines `data/`. Esta prueba debe hacerse con datos ficticios o con un respaldo consistente conforme al futuro CF-16, nunca improvisando sobre datos reales.

## Permisos de mantenimiento

En studio-pi, ejecuta los scripts con `sudo` desde el checkout de confianza. El usuario del servicio sigue siendo `node` (UID/GID 1000 con la imagen y Docker sin remapeo). Comprueba el propietario de los montajes existentes con `sudo stat -c '%u:%g %a %n' data backups`. Para directorios **nuevos**, con ese mismo mapeo, usa `sudo install -d -m 0700 -o 1000 -g 1000 data backups`. Conserva permisos y propietario de la instalación vigente. Con remapeo de usuarios, usa el UID/GID correspondiente en el host.

## Respaldo operativo SQLite

El respaldo JSON de la administración conserva el catálogo, pero no la cuenta, sesiones ni todo el estado interno. Para operación y recuperación usa el respaldo SQLite de CF-16:

```sh
sudo ./scripts/backup.sh
```

El script actúa exclusivamente sobre el proyecto Compose `filbase`. Ejecuta la Online Backup API de SQLite en un contenedor auxiliar con la misma imagen y usuario no root, por lo que incorpora las transacciones confirmadas aunque la base use WAL. Crea en `./backups` un `.db` único y su `.db.json`, con fecha UTC, versión de aplicación, versión SQLite, migraciones aplicadas, tamaño y SHA-256. Antes de informar éxito abre la copia y ejecuta `PRAGMA integrity_check` y `foreign_key_check`. Los archivos se crean con modo `0600` y el directorio con `0700`; los metadatos no contienen contraseñas, tokens ni filas del catálogo.

No muevas ni renombres por separado el `.db` y su `.json`. Para volver a verificar una copia desde la imagen activa:

```sh
sudo ./scripts/backup.sh --verify NOMBRE.db
```

Un backup en `./backups` sigue estando en la misma microSD. Después de verificarlo, conserva una segunda copia fuera del equipo, incluyendo ambos archivos. Si admin no puede leer el par, prepara una copia de transferencia fuera de los montajes, en un directorio privado de admin, con `sudo install -m 0600 -o admin` para cada archivo. Desde el Mac:

```sh
scp studio-pi:RUTA_PRIVADA/NOMBRE.db studio-pi:RUTA_PRIVADA/NOMBRE.db.json ~/Backups/Filbase/
shasum -a 256 ~/Backups/Filbase/NOMBRE.db
```

Compara el resultado con `sha256` en el JSON. Para disco externo, copia igualmente el par y expulsa el medio de forma segura. No registres el contenido del respaldo en Git.

## Actualización manual controlada

1. Conserva disponibles la imagen/tag actual y el repositorio en el commit correspondiente.
2. Edita `.env.docker` con `FILBASE_VERSION` y `FILBASE_IMAGE` de destino. El tag debe ser inmutable.
3. Para una imagen construida desde este checkout ejecuta `sudo ./scripts/deploy.sh local`. Para una imagen publicada, ejecuta `sudo ./scripts/deploy.sh registry`.

El script valida Compose, identifica las versiones actual y destino, crea y verifica obligatoriamente un respaldo con el contenedor todavía en la versión actual y solo después ejecuta `build` o `pull` y recrea `app`. `registry` hace `pull app`; `local` construye sin intentar descargar una imagen local inexistente. Nunca ejecuta `down`, no usa `sudo` y fija `--project-name filbase`, de modo que no actúa sobre otros proyectos Docker.

El entrypoint de la nueva imagen aplica migraciones antes de iniciar el servidor. Por ello no ejecutes manualmente `up`, `run`, `start` ni `db:migrate` con la imagen nueva antes del respaldo. Al final, el script espera `healthy`, verifica la etiqueta de versión y muestra los últimos logs. Si el backup o su verificación falla, termina antes de `build`, `pull` o `up`.

Si la aplicación no alcanza `healthy` o una migración falla:

1. No borres `data/`, `backups/` ni la imagen anterior.
2. Guarda `docker compose --project-name filbase --env-file .env.docker logs --tail=200 app`.
3. No supongas que cambiar solo la imagen revierte el esquema. Determina si la versión anterior acepta la base ya migrada.
4. Si no existe compatibilidad demostrada, mantén el servicio detenido y restaura el backup previo con su imagen exacta siguiendo la sección siguiente.

## Restauración explícita y recuperación

La restauración completa reemplaza cuenta, sesiones, catálogo, contador y esquema. Requiere el par de backup dentro de `backups/`, la imagen local compatible y confirmación textual:

```sh
sudo ./scripts/restore.sh backups/filbase-<version>-<fecha>.db <version>
```

El script comprueba que los metadatos exigen esa misma versión, verifica que la imagen compatible está disponible, solicita escribir `RESTAURAR <archivo>`, crea y verifica otro respaldo de la instalación vigente después de detener únicamente el contenedor identificado por sus montajes. Después valida de nuevo SHA-256, integridad, relaciones y migraciones; copia a un temporal, aparta el `.db` vigente con sufijo `.pre-restore-<fecha>`, aparta también los auxiliares WAL/SHM/journal y publica la copia con un renombrado atómico. Si falla antes de publicar, devuelve los auxiliares y mantiene el servicio detenido. El servicio queda detenido: revisa el resultado, fija `.env.docker` a la versión compatible y arráncalo deliberadamente.

```sh
sudo docker compose --project-name filbase --env-file .env.docker up -d --no-deps app
sudo docker compose --project-name filbase --env-file .env.docker ps
sudo docker compose --project-name filbase --env-file .env.docker logs --tail=100 app
```

Comprueba inicio de sesión, catálogo, `FIL-001`–`FIL-003` y que el siguiente alta de prueba recibe el número siguiente esperado. Si se desconoce qué aplicación corresponde al backup, no restaures: recupera primero el tag indicado en los metadatos. La herramienta falla de forma segura ante una versión diferente; una imagen anterior por sí sola nunca se presenta como rollback del esquema.

### Recuperación total de microSD

1. Instala Docker/Compose y clona el repositorio en el tag exacto indicado por el backup externo.
2. Crea `.env.docker`, `data/` vacío y `backups/`; no arranques todavía FILBASE.
3. Construye u obtiene la imagen versionada sin ejecutar contenedores ni migraciones.
4. Copia desde el medio externo el `.db` y `.db.json` a `backups/` y compara SHA-256.
5. Confirma que `data/` no contiene `controlfil.db`, `controlfil.db-wal` ni `controlfil.db-shm` y ejecuta `sudo ./scripts/restore.sh backups/<archivo>.db <version> --empty`. Esta excepción explícita solo se admite para un directorio nuevo; se niega si encuentra una base existente.
6. Arranca y verifica cuenta, catálogo y contador.

### Restauración de prueba aislada (FIL-001, FIL-002 y FIL-003)

En un checkout temporal separado, configura `127.0.0.1:3300` y su origen en `.env.docker`. Usa un nombre de proyecto exclusivo como `filbase-test-restauracion`. Prepara directorios nuevos, copia el par ficticio a `backups/` con propietario del usuario del contenedor y verifica las rutas antes de arrancar.

```sh
sudo docker compose -p filbase-test-restauracion --env-file .env.docker config
# Sustituye NOMBRE.db y VERSION por los valores reales del respaldo.
sudo FILBASE_PROJECT=filbase-test-restauracion ./scripts/restore.sh backups/NOMBRE.db VERSION --empty
sudo docker compose -p filbase-test-restauracion --env-file .env.docker up -d --no-deps app
```

Confirma cuenta, `FIL-001`–`FIL-003` y la asignación de `FIL-004` en la instancia aislada. `--empty` exige ausencia de contenedor para ese proyecto y ausencia de base y auxiliares. Los scripts rechazan contenedores cuyos montajes pertenecen a otro checkout.

## Reversión de imagen

1. Detén nuevas escrituras y registra la versión actual.
2. Cambia `FILBASE_VERSION` a un tag anterior conocido y compatible.
3. Obtén esa imagen con `pull app` si está publicada, o cambia el repositorio al tag correspondiente y ejecuta `build`.
4. Ejecuta `docker compose --env-file .env.docker up -d app` y revisa salud y logs.

Esto revierte solamente la imagen. No revierte migraciones ni datos y no promete compatibilidad de una base ya migrada con código anterior. Si no hay compatibilidad demostrada, usa la restauración explícita del backup previo junto con su imagen exacta.

## Matriz de validación

| Entorno                               | Estado en CF-15                                                                                                                               |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| macOS ARM64, comprobaciones de código | `npm run check`, `npm test` y `npm run build` ejecutables localmente.                                                                         |
| Docker local                          | Pendiente si Docker Engine no está instalado; no se afirma arranque ni persistencia de contenedor.                                            |
| Linux AMD64                           | Dockerfile compatible por imagen base y build nativo; requiere ejecución y evidencia en host o emulación compatible.                          |
| Linux ARM64 / Raspberry Pi 4          | Dockerfile compatible por imagen base multi-arquitectura y build nativo; requiere ejecución, persistencia y evidencia directa en `studio-pi`. |

Los scripts de CF-16 tienen pruebas automatizadas locales, pero su ejecución real con Docker, el ciclo actualización/recuperación, permisos de bind mounts y la restauración aislada siguen pendientes de validación en Linux ARM64 (`studio-pi`) y Linux AMD64.

No se modifica ni despliega nada en `studio-pi` durante CF-16. Tampoco se incorporan Actions, publicación automática, Watchtower ni actualizaciones desatendidas.
