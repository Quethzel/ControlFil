# Filbase

Catálogo de filamentos y muestras físicas. MVP local en Raspberry Pi.

## Colaboración con agentes

Para desarrollar Issues con Codex u otros agentes, consulta [AGENTS.md](AGENTS.md): reglas permanentes sobre arquitectura, seguridad de datos, ramas, PR, validaciones y fuentes de verdad. Los requisitos particulares siguen en los Issues.

## Plan y seguimiento

- [Backlog y roadmap completos](PLAN_CONTROLFIL.md)
- [GitHub Project privado — ControlFil](https://github.com/users/Quethzel/projects/2)
- [Issues con criterios de aceptación y dependencias](https://github.com/Quethzel/ControlFil/issues)
- [Cinco milestones sin fechas comprometidas](https://github.com/Quethzel/ControlFil/milestones)

## Base aprobada

SvelteKit + TypeScript, SQLite, Drizzle, Vitest, una cuenta administrativa con sesiones y Argon2id, Docker Compose y Raspberry Pi 4 de 4 GB con Linux ARM64 y acceso exclusivamente local para el MVP. Compatibilidad AMD64.

## Estado

La base de datos y el catálogo público están integrados en `main`: cuadrícula, tabla, búsqueda, filtros, similitud OKLab, vista rápida y ficha completa. La administración local permite crear cuenta, iniciar sesión, gestionar catálogos y crear/editar filamentos. CF-14 (respaldo/restauración JSON) y la validación del despliegue en Raspberry Pi siguen pendientes. La implementación Docker de CF-15 está preparada en su rama y requiere revisión e integración.

El [modelo y diseño aprobados](docs/MODELO_Y_DISENO_V1.md) documenta las fuentes recuperadas. El backlog conserva separadas las decisiones originales, los criterios de implementación y las tareas aún pendientes.

## Desarrollo local (Mac)

Requisitos: Node.js 22.17 o posterior compatible (ver `.nvmrc`) y npm. No se necesita Docker para desarrollar en el Mac.

```sh
npm ci
npm run db:migrate
npm run dev
```

Abrir http://127.0.0.1:5173. El servidor de desarrollo solo escucha en el equipo local por defecto. La base predeterminada `data/controlfil.db` comienza vacía. La interfaz muestra el estado de catálogo vacío hasta que existan registros; no se cargan productos automáticamente. Para empezar a cargar tus datos, ejecuta `npm run admin:setup` y sigue el enlace privado. Consulta [Administración local](docs/ADMINISTRACION.md).

Para probar con datos ficticios en una base separada:

```sh
npm run db:seed-demo
DATABASE_PATH=./data/demo.db DEMO_MODE=true npm run dev
```

La carga de demostración solo admite un archivo llamado `demo.db` y rechaza sobrescribirlo si ya contiene filamentos. Sus marcas y colores son ilustrativos, no datos comerciales verificados. `DEMO_MODE=true` muestra un aviso visible.

```sh
npm run check
npm test
npm run build
```

Las pruebas comprueban migraciones, persistencia, restricciones, numeración y rollback, búsqueda, filtros, paginación, referencias numéricas OKLab y autenticación/sesiones, catálogos administrativos y edición. Usan bases temporales y no crean una cuenta administrativa.

Para probar el servidor compilado:

```sh
HOST=127.0.0.1 PORT=3000 ORIGIN=http://127.0.0.1:3000 npm start
```

Abrir http://127.0.0.1:3000 y `/health`. Esta última ruta solo verifica que el servidor responde.

Los comandos de desarrollo, migración y arranque leen `.env` si existe; `.env.example` documenta sus variables sin secretos. Los datos locales y respaldos se excluyen de Git. No copiar `node_modules` ni binarios de macOS a la Raspberry Pi: se instalarán o construirán para Linux ARM64.

## Docker y despliegue manual

La imagen de producción y el proyecto Compose independiente conservan SQLite y sus archivos WAL/SHM en `./data`, fuera del ciclo de vida del contenedor. La guía [Despliegue, respaldo y recuperación con Docker Compose](docs/DESPLIEGUE_DOCKER.md) documenta configuración LAN, tags inmutables, respaldo SQLite consistente, actualización bloqueada por verificación, restauración explícita y recuperación desde copia externa. Los despliegues siguen siendo manuales; no se añaden Actions, Watchtower ni actualizaciones desatendidas.

Si npm 10.9.2 falla con `edgesOut` al resolver dependencias, puede usarse `npm exec --yes --package=npm@11 -- npm ci` sin actualizar npm globalmente.

## Versionamiento y releases

La versión se define en `package.json`. Vite la incorpora al compilar y el pie de página muestra la versión del build en uso.

1. Al preparar una liberación, actualiza ambos manifiestos con `npm version <versión> --no-git-tag-version`. Para CF-25 la versión acordada es `0.1.1`.
2. Una vez integrado el cambio en `main`, crea y publica un tag que coincida con la versión, por ejemplo `v0.1.1`, sobre el commit que vas a liberar. Crea la release de GitHub desde ese tag y resume los cambios.
3. Compila desde ese tag y despliega el build. La versión del pie cambia al servir la nueva compilación.

## Apariencia

En **Configuración → Cuenta → Apariencia** puedes elegir **Claro**, **Oscuro** o **Automático (sistema)**. Automático es el valor inicial y sigue los cambios de apariencia del dispositivo en el momento. Una elección manual se guarda en el navegador y se aplica también al catálogo público de ese navegador. Volver a Automático elimina la elección guardada.

## Próximos pasos

Ver [decisiones](docs/DECISIONES.md) y [base de datos](docs/BASE_DE_DATOS.md). CF-01 mantiene pendiente el cotejo de los requisitos funcionales restantes; modelo y diseño ya se recuperaron. CF-02 y CF-04 a CF-13 ya están completados e integrados en `main`. CF-01 (cotejo restante), CF-03 (verificación Raspberry Pi), CF-14 (respaldo/restauración), CF-15 a CF-18 (despliegue y release), CF-19 y CF-20 (línea física) permanecen abiertos. La imagen y Compose de CF-15 están preparados para revisión; la ejecución Docker en Linux ARM64/AMD64 y las pruebas en Raspberry Pi siguen pendientes. La aplicación todavía no es el MVP.
