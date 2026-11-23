# Despliegue manual con Docker Compose

FILBASE se ejecuta como un proyecto Compose independiente llamado `filbase`. El archivo no crea redes, volúmenes ni recursos globales compartidos con otras aplicaciones de `studio-pi`, y ningún comando de esta guía usa opciones que actúen sobre otros proyectos.

## Requisitos y configuración

- Docker Engine con Docker Compose v2 en Linux ARM64 o AMD64.
- Una copia de este repositorio en el tag de release que se desplegará, o una imagen publicada con ese mismo tag.
- Un puerto libre y la dirección IPv4 LAN de `studio-pi`.

Copia `.env.docker.example` como `.env.docker`. La dirección `192.0.2.10` es solo documentación: reemplázala con la IP LAN real. `FILBASE_VERSION` debe coincidir exactamente con `package.json` y con el tag de la imagen; no uses `latest` en producción. `FILBASE_IMAGE` puede ser `filbase` para builds locales o el nombre completo de un registry cuando exista una imagen publicada.

| Variable | Uso |
|---|---|
| `FILBASE_VERSION` | Tag inmutable e identificable de la imagen, por ejemplo `0.1.0`. |
| `FILBASE_IMAGE` | Repositorio de imagen local o de registry. |
| `FILBASE_BIND_ADDRESS` | IP LAN concreta donde se publica el puerto; evita escuchar en interfaces públicas. |
| `FILBASE_PORT` | Puerto HTTP del host, predeterminado `3000`. |
| `FILBASE_ORIGIN` | URL LAN externa exacta, con esquema y puerto. |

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

## Reversión básica de imagen

1. Detén nuevas escrituras y registra la versión actual.
2. Cambia `FILBASE_VERSION` a un tag anterior conocido y compatible.
3. Obtén esa imagen con `pull app` si está publicada, o cambia el repositorio al tag correspondiente y ejecuta `build`.
4. Ejecuta `docker compose --env-file .env.docker up -d app` y revisa salud y logs.

Esto revierte solamente la imagen. No revierte migraciones ni datos y no promete compatibilidad de una base ya migrada con código anterior. El respaldo consistente, la compatibilidad de migraciones y la recuperación completa pertenecen a CF-16; antes de una actualización con datos reales debe seguirse ese procedimiento cuando esté disponible.

## Matriz de validación

| Entorno | Estado en CF-15 |
|---|---|
| macOS ARM64, comprobaciones de código | `npm run check`, `npm test` y `npm run build` ejecutables localmente. |
| Docker local | Pendiente si Docker Engine no está instalado; no se afirma arranque ni persistencia de contenedor. |
| Linux AMD64 | Dockerfile compatible por imagen base y build nativo; requiere ejecución y evidencia en host o emulación compatible. |
| Linux ARM64 / Raspberry Pi 4 | Dockerfile compatible por imagen base multi-arquitectura y build nativo; requiere ejecución, persistencia y evidencia directa en `studio-pi`. |

No se modifica ni despliega nada en `studio-pi` durante CF-15. Tampoco se incorporan Actions, publicación automática, Watchtower, actualizaciones desatendidas ni recuperación completa.

