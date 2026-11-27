# Filbase

Catálogo de filamentos y muestras físicas. La aplicación actual funciona en local y está en transición hacia Firebase.

## Colaboración con agentes

Para desarrollar Issues con Codex u otros agentes, consulta [AGENTS.md](AGENTS.md): reglas permanentes sobre arquitectura, seguridad de datos, ramas, PR, validaciones y fuentes de verdad. Los requisitos particulares siguen en los Issues.

## Plan y seguimiento

- [Backlog y roadmap completos](PLAN_CONTROLFIL.md)
- [GitHub Project privado — ControlFil](https://github.com/users/Quethzel/projects/2)
- [Issues con criterios de aceptación y dependencias](https://github.com/Quethzel/ControlFil/issues)
- [Cinco milestones sin fechas comprometidas](https://github.com/Quethzel/ControlFil/milestones)

## Arquitectura en transición

La aplicación heredada usa SvelteKit + TypeScript con adaptador Node, SQLite, Drizzle, Vitest, una cuenta administrativa con sesiones y Argon2id, y Docker Compose para acceso en LAN.

La variante Firebase incluye catálogo público, fichas directas por código y administración con Google autorizado. `npm run build:firebase` compila la PWA estática para Firebase Hosting tradicional. `npm run firebase:hosting:emulator` la sirve localmente con Auth y Firestore ficticios. La [guía de Firebase y Emulator Suite](docs/FIREBASE.md) incluye las variables públicas, el despliegue manual y el rollback web.

## Estado

El catálogo público incluye cuadrícula, tabla, búsqueda, filtros, similitud OKLab, vista rápida y ficha completa. La administración local permite crear cuenta, iniciar sesión, gestionar catálogos y crear o editar filamentos. El build actual incluye Dark Mode, consulta y administración sobre SQLite. La [validación local](docs/VALIDACION_LOCAL.md) y la [guía de Docker](docs/DESPLIEGUE_DOCKER.md) registran la evidencia de la línea heredada.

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

En SQLite puedes elegir la apariencia en **Configuración → Cuenta → Apariencia**. En Firebase, el mismo selector aparece en **Configuración**, debajo de los catálogos. **Automático (sistema)** es el valor inicial. Una elección de **Claro** u **Oscuro** se guarda en el navegador y se aplica también al catálogo público. Volver a Automático elimina la elección guardada.

## Próximos pasos

La validación del MVP Firebase parte de un Firestore vacío y requiere el despliegue autorizado y las pruebas del propietario. [CF-31](https://github.com/Quethzel/ControlFil/issues/37) · [Decisiones](docs/DECISIONES.md) · [Base de datos SQLite](docs/BASE_DE_DATOS.md)
