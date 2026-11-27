# Primera validación local

## Firebase Foundation — CF-26

En macOS ARM64 con Node.js 22.17 y Java 21, `npm ci` instaló el lockfile en una carpeta limpia. `npm run check` terminó sin errores ni advertencias, `npm test` pasó 57 pruebas y `npm run build` generó el build Node. `npm run firebase:emulators` inició Auth, Firestore y la interfaz de Emulator Suite para `demo-filbase`. `npm run test:firebase` pasó cuatro pruebas de integración. [Guía de Firebase](FIREBASE.md)

Se arrancó el build de FILBASE con SQLite temporal y datos ficticios. Respondieron el catálogo, la búsqueda por código, la ficha pública y la página de acceso. La configuración administrativa redirigió al acceso sin sesión. Los resultados incluyen las pruebas existentes de apariencia y la presencia del script de tema en el HTML servido. En CF-26 la comprobación de rutas fue por HTTP y la de Firebase se limitó a emuladores locales.

## Base local inicial

12 de noviembre de 2026. Mac, Node.js 22.17.0. Rama `feat/local-foundation`.

- `npm run check`: sin errores ni advertencias.
- `npm test`: dos pruebas aprobadas, persistencia SQLite/Drizzle y hash/verificación Argon2id.
- `npm run build`: compilación y adaptador Node correctos.
- El servidor compilado escucha en `127.0.0.1:3000`; el de desarrollo en `127.0.0.1:5173`.
- Las pruebas del navegador se ejecutan con Playwright y Chrome sin usar el perfil personal. Browser plugin not available.
- Flujo comprobado: página inicial → enlace «Comprobar estado del servidor» → JSON de `/health`. Escritorio 1280 × 800 y móvil 390 × 844. Durante la prueba se detectó y corrigió un favicon faltante al abrir el JSON.
- Repetición tras corregir el icono: aprobada en desarrollo y producción, sin errores de consola, sin pantalla de error del framework y sin desbordamiento horizontal en móvil.

La página es un arranque provisional. Estas pruebas no cubren catálogo, administración, Docker ni Raspberry Pi.

## Dependencias

La auditoría inicial de npm reporta ocho entradas: cuatro bajas asociadas a `deepmerge` a través de las herramientas Svelte y cuatro moderadas asociadas a `esbuild` a través de Drizzle Kit. No hay alertas altas ni críticas en ese reporte. No se ejecutó `npm audit fix --force`: proponía versiones antiguas incompatibles. Reevaluar actualizaciones antes del despliegue.

Referencias de instalación consultadas: [Svelte CLI](https://svelte.dev/docs/cli/overview), [adaptadores SvelteKit](https://svelte.dev/docs/kit/adapters), [Drizzle SQLite](https://orm.drizzle.team/docs/sqlite/get-started-sqlite) y [Argon2](https://www.npmjs.com/package/argon2).

## Base de datos y catálogo público — 12 de noviembre de 2026

- Instalación limpia con `npm ci`; comprobación de tipos sin errores ni advertencias; 16 pruebas automatizadas aprobadas; compilación Node correcta.
- Pruebas de integridad, migraciones repetibles, nombres únicos, relaciones, validaciones, códigos FIL (incluido FIL-1000 y rollback), consultas y referencias OKLab.
- Navegador Chrome: escritorio 1487 × 1058 y móvil 390 × 844. Revisión interactiva y regresión automática sin errores de consola. Búsqueda, filtros combinados, tabla, copia de HEX, ficha completa/regreso, fechas en America/Monterrey, orden global por color y paginación, estados sin coincidencias, cierre del diálogo, ausencia de desbordamiento horizontal.
- Servidor compilado: base real vacía, sin aviso de demostración; `/health` responde 200 y ficha inexistente responde 404.
- La regresión espera a que termine la carga del navegador antes de escribir en los controles. Una ejecución inicial interactuó antes de la hidratación; se corrigió la espera y la prueba completa pasó.
- Referencia visual: `docs/design/catalog-reference.png`. Capturas revisadas: [escritorio](validation/catalog-desktop.png), [móvil](validation/catalog-mobile.png), [vista rápida móvil](validation/catalog-mobile-detail.png). Se conserva la composición de cuatro columnas y muestras planas que representan el HEX; datos, logo y paginación corresponden a la aplicación.
- Guion de regresión: `scripts/browser-check.mjs`. Requiere Playwright y Chrome, demo en 5173 y compilación con base real vacía en 3000; Playwright no es dependencia de ejecución de Filbase.

No se han probado todavía administración, restauración, Docker ni hardware Raspberry Pi. No constituye liberación MVP.

## Administración local — 12 de noviembre de 2026

Flujo: enlace temporal de primera cuenta → contraseña → acceso → catálogos en contexto → crear/editar filamento → ficha y disponibilidad → cierre de sesión. Chrome en 1440 × 1000 y 390 × 844. Browser plugin not available; se utiliza Playwright/Chrome ya disponible, con perfil y SQLite temporales separados de las bases reales.

19 pruebas de servidor aprobadas: se añaden bootstrap único/expiración/hash, límites de acceso, sesión/expiración/revocación/cambio de contraseña, duplicados confirmables, integridad de edición y usos de catálogos. Comprobación de tipos sin errores/advertencias y compilación Node correctas.

La prueba del navegador verifica creación de los cuatro catálogos desde el formulario sin perder el nombre escrito, HEX en minúsculas, ID externo con ceros, notas, guardado con apertura de ficha, edición manteniendo FIL y disponibilidad, advertencia/confirmación de duplicados, renombrado, bloqueo de borrado en uso, móvil sin desbordamiento, cierre de sesión, origen ajeno y escrituras sin sesión. Se revisan capturas de formulario en escritorio y móvil guardadas temporalmente fuera del repositorio.

Durante la validación se corrigieron la política de referencia del formulario de primera cuenta (conserva el origen para validar el POST), el patrón HTML del HEX y la cualificación SQL del contador de usos. La redirección de una acción sin sesión se comprueba usando el formato de respuesta JSON de SvelteKit 3 (HTTP 200 con type redirect/status 303); no es una escritura autorizada.

No se han probado Raspberry Pi, HTTPS real, otros navegadores, respaldo/restauración ni recuperación de contraseña olvidada. No se cargan registros de prueba ni contraseñas en la base del usuario.

## Recuperación local de contraseña — 19 de noviembre de 2026

Comando admin:reset-password y enlace privado temporal, sin contraseña predeterminada. Token separado del de primera cuenta, almacenado como hash y caducidad de 30 minutos. Al guardar, cambio atómico y revocación de sesiones/intentos, sin alterar catálogos. Pruebas de uso único, caducidad, invalidación de enlaces anteriores, separación de propósitos y conservación de datos. 20 pruebas aprobadas, tipos sin errores/advertencias y compilación correcta. Chrome con aplicación compilada en 390 × 844: abrir enlace, guardar nueva contraseña y acceder al catálogo, sin errores de ejecución. Browser plugin not available; Playwright/Chrome con base temporal. No se restablece la contraseña real del usuario durante las pruebas.

## Selectores integrados y creación diferida — 19 de noviembre de 2026

24 pruebas de servidor aprobadas, tipos sin errores/advertencias y compilación correcta. Nuevas pruebas de transacción con los cuatro catálogos, reutilización de nombres normalizados, rollback ante errores y advertencia de duplicado, confirmación posterior, familia por fabricante y conservación de identidad en edición.

Chrome con aplicación compilada y SQLite temporal: cuatro controles únicos, búsqueda y selección con teclado, dependencia/cambio de fabricante, badge y aviso Nuevo, cancelación sin escrituras, error de HEX con conservación de campos y sin crear catálogos, guardado atómico, aviso de duplicado sin escrituras, confirmación, edición y móvil sin desbordamiento. Comprobados título, contenido significativo y ausencia de errores de ejecución/overlay. Escritorio 1440 × 1000 y móvil 390 × 844; capturas revisadas fuera del repositorio. Browser plugin not available; Playwright/Chrome. No se modifica la base real en las pruebas. Raspberry Pi y otros navegadores no probados.

## Tab, limpieza y confirmación temporal — 19 de noviembre de 2026

24 pruebas de servidor aprobadas, tipos sin errores/advertencias y compilación correcta. Chrome con aplicación compilada y SQLite temporal, escritorio 1440 × 1000 y móvil 390 × 844: Tab sobre nombre nuevo confirma y avanza a Familia recién habilitada; flechas y Tab confirman valores existentes; × limpia texto, conserva foco y reinicia Familia; creación sin FIL provisional y edición con FIL real; aviso de guardado cerrable y caducidad de cuatro segundos. Se midió que la ficha no se desplaza durante el aviso y se comprobó que no reaparece al recargar. Sin errores de ejecución ni desbordamiento móvil. Browser plugin not available; Playwright/Chrome. Capturas revisadas fuera del repositorio.

Se corrigió durante la prueba el consumo del indicador de guardado mediante el evento de navegación y navegación superficial, evitando un bucle reactivo de estado en SvelteKit 3. Las pruebas no modifican la base real ni prueban hardware Raspberry Pi u otros navegadores.

## Ficha, disponibilidad y navegación — 19 de noviembre de 2026

24 pruebas de servidor aprobadas; comprobación de tipos sin errores/advertencias y compilación correcta. Chrome con aplicación compilada y SQLite temporal, escritorio 1440 × 1000 y móvil 390 × 844. Verificados aviso superior derecho por coordenadas, botón Editar alineado a la derecha con switch a su izquierda, estado persistente tras recarga, uso con Space, conservación del estado y mensaje ante fallo de red simulado, y rechazo de escritura pública (403). Vista rápida con indicador y sin switch; ficha pública de solo lectura. Comprobados navegación mediante marca, ausencia del enlace Catálogo, textos simplificados, solo Última modificación y footer limpio. Se preserva created_at en la base durante edición/cambio de estado. Sin errores de ejecución ni desbordamiento móvil; capturas revisadas fuera del repositorio. Browser plugin not available; Playwright/Chrome. No se modifican datos reales ni se prueba hardware Raspberry Pi u otros navegadores.

## Detalle compacto y footer — 19 de noviembre de 2026

Tipos sin errores/advertencias y compilación correcta. Chrome con aplicación compilada y SQLite temporal en 1440 × 1000 y 390 × 844: sin título «Ficha de filamento», encabezado principal único con el nombre y navegación mediante «Editar». Medición del footer en acceso/catálogo/ficha/formulario/configuración: borde inferior al final de la ventana o documento según longitud, siempre después del contenido, sin posición fija, solapamientos, desbordamiento ni errores de ejecución. Capturas de página corta, ficha en escritorio y ficha móvil revisadas fuera del repositorio. Browser plugin not available; Playwright/Chrome. Sin cambios de datos ni nuevas pruebas unitarias para este ajuste visual.

## Empaquetado Docker — 22 de noviembre de 2026

Rama `feat/docker-deployment`, macOS ARM64. `npm run check` finalizó con 0 errores y 0 advertencias; `npm test` aprobó 36 pruebas en 6 archivos, incluidas 3 comprobaciones de regresión del empaquetado; `npm run build` generó correctamente la aplicación con adapter-node. `compose.yaml` se validó como YAML y `docker-entrypoint.sh` con `sh -n`.

Se reprodujo por separado el contenido de runtime con `npm ci --omit=dev --ignore-scripts`, reconstrucción explícita de `better-sqlite3` y Argon2, y una base SQLite temporal. `node --import tsx scripts/migrate.ts` aplicó las tres migraciones y creó la base fuera del repositorio. Esta prueba detectó y corrigió que el script `prepare` no puede ejecutarse en una instalación sin dependencias de desarrollo.

Docker Engine y Compose no están instalados en este Mac (`docker: command not found`), por lo que no se ejecutaron `docker compose config`, build de imagen, healthcheck ni recreación de contenedor. Tampoco se validaron imágenes Linux AMD64 o ARM64 ni se accedió a `studio-pi`. La persistencia de cuenta, catálogo y contador dentro de un contenedor recreado permanece como validación obligatoria en un entorno Docker compatible; no se afirma como ejecutada.

### Corrección de toolchain nativo — 22 de noviembre de 2026

La primera construcción real informada desde `studio-pi` (Raspberry Pi 4, Linux ARM64) alcanzó la etapa de dependencias de producción, pero falló en `npm rebuild better-sqlite3 argon2`: `node-gyp` no encontró Python. El Dockerfile se corrigió con una etapa base de compilación que instala `python3`, `make` y `g++` con `--no-install-recommends`. Tanto el build de la aplicación como la instalación de dependencias de producción heredan esa etapa. La imagen runtime vuelve a partir de `node:22.17.0-bookworm-slim` y copia `node_modules` ya compilado, por lo que no conserva Python ni compiladores y sigue ejecutándose como `node`.

Las pruebas estáticas ahora exigen el toolchain en las etapas nativas, la limpieza de índices APT, la copia de dependencias construidas y el usuario no root en runtime. La construcción ARM64 completa debe repetirse en `studio-pi`; el intento fallido demuestra ejecución hasta `node-gyp`, no una imagen terminada ni persistencia validada.

## Apariencia y versión de compilación — CF-25

`npm run check` sin diagnósticos, `npm test` con 57 pruebas aprobadas y `npm run build` correcto. Diez pruebas nuevas cubren la inicialización desde HTML, la persistencia de Claro y Oscuro, el regreso a Automático y el almacenamiento bloqueado.

Playwright con Chromium revisó el build local en 1440 × 980 y 390 × 844 con bases SQLite temporales. Se comprobó el cambio inmediato al cambiar la apariencia del sistema, la persistencia al recargar y navegar, y la aplicación de la preferencia con la hidratación detenida. Se revisaron catálogo vacío y con datos, cuadrícula, tabla, filtros, muestras claras y oscuras, detalle, formularios, Cuenta, los cuatro catálogos de Configuración, Respaldos, navegación con teclado, diálogos, confirmaciones y errores. Se comprobaron relaciones de contraste de controles y mensajes representativos. El pie del build muestra `v0.1.1`.

La revisión local cubre Chromium. La actualización de 0.1.0 a 0.1.1 mediante `deploy.sh` y la conservación del catálogo quedan para un ensayo aislado en `studio-pi`.
