# Base de datos local heredada (SQLite)

Esta guía aplica a la aplicación Node actual. El modelo de Cloud Firestore se describe en [Firebase y emuladores](FIREBASE.md).

El esquema Drizzle implementa las seis tablas de AT-02: `manufacturers`, `families`, `materials`, `finishes`, `filaments` y `counters`. Las tablas de cuenta y sesiones corresponden al hito de administración y aún no se han añadido.

## Instalación y migraciones

1. Instalar dependencias con `npm ci`.
2. Ejecutar `npm run db:migrate` antes de arrancar. Usa `DATABASE_PATH`, predeterminado `./data/controlfil.db`.
3. Ejecutar `npm run dev`.

Los cambios de esquema se generan con `npm run db:generate` y se revisan antes de aplicarlos. No usar `drizzle-kit push` ni reconstruir bases para actualizar datos existentes. En desarrollo local las migraciones se ejecutan explícitamente; la imagen Docker sí las aplica automáticamente en `docker-entrypoint.sh` antes de iniciar el servidor. Toda actualización Docker debe crear y verificar primero el respaldo operativo documentado en [DESPLIEGUE_DOCKER.md](DESPLIEGUE_DOCKER.md).

## Decisiones de implementación

- IDs técnicos: UUID aleatorios de Node.js guardados como TEXT. Nunca se envían al catálogo público.
- Marcas temporales: milisegundos UTC, con presentación en la zona horaria del dispositivo tras la hidratación.
- Claves foráneas activas, tiempo de espera de bloqueo y modo WAL en cada conexión.
- Unicidad de nombres mediante índices de expresión con `casefold()`: NFC, espacios exteriores eliminados y conversión a minúsculas. Funciona también con letras acentuadas. Toda conexión que escriba debe registrar esta función; usar `openDatabase` incluso en scripts y migraciones. Herramientas SQLite externas sin la función no deben escribir en la base.
- El servicio de creación valida con Zod y obtiene `FIL-###` mediante incremento e inserción en una transacción `IMMEDIATE`. Un fallo revierte ambas operaciones. La futura administración debe autorizar antes de invocar este servicio; no hay endpoint público de escritura.
- Fabricante derivado de la familia; sin duplicar la relación en filamentos.
- Solo se guarda HEX normalizado. Los filtros y la búsqueda textual se aplican en SQL; la distancia OKLab se calcula en servidor sobre los candidatos y se ordena globalmente antes de paginar de 12 en 12.
- Estado vacío real distinto de consulta sin coincidencias. Los no disponibles siguen siendo consultables y filtrables.

## Demostración separada

`npm run db:seed-demo` crea `data/demo.db` con 16 registros ficticios y rechaza modificar una base que ya tenga filamentos. No escribe en el catálogo real predeterminado. Para usarla, arrancar con `DATABASE_PATH=./data/demo.db DEMO_MODE=true npm run dev`.

No se han implementado importación/restauración JSON ni administración. Al implementarlas se deberá conservar `counters`, validar relaciones y efectuar el reemplazo de catálogo atómicamente según AF-06.
