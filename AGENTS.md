# Instrucciones para agentes — Filbase

Estas reglas orientan el trabajo en el repositorio. Consulta el Issue asignado y la documentación vigente para los requisitos de producto.

## Antes de comenzar

1. Comprueba la rama y el estado de Git. Preserva los cambios locales y sincroniza `main` de forma segura.
2. Lee el Issue y sus criterios de aceptación, dependencias y estado en GitHub.
3. Consulta las fuentes pertinentes: [README.md](README.md) para desarrollo y releases, [PLAN_CONTROLFIL.md](PLAN_CONTROLFIL.md) para el roadmap, [modelo y diseño](docs/MODELO_Y_DISENO_V1.md) para las reglas de producto, [decisiones](docs/DECISIONES.md) para la arquitectura y [guía Firebase](docs/FIREBASE.md) para el modelo documental, los emuladores y la publicación. Contrasta las discrepancias con el código y las decisiones posteriores.

## Producto y arquitectura

- Filbase es un catálogo digital de filamentos y muestras físicas. La etiqueta del MVP identifica la muestra mediante el código FIL impreso para búsqueda manual.
- Usa SvelteKit con TypeScript, Cloud Firestore, Firebase Authentication con Google y Firebase Hosting tradicional. Conserva la PWA y la compatibilidad con el plan Spark.
- Mantén la consulta pública de solo lectura. Firestore Security Rules son la frontera de autorización. La administración requiere Google verificado y un marcador activo en `administrators/{uid}`.
- Respeta Fabricante → Familia → Filamento y las clasificaciones independientes de material y acabado. Conserva las transacciones y la integridad de referencias.
- Los códigos `FIL-###` son únicos, secuenciales e inmutables. Preserva el contador para evitar reutilizar códigos tras una baja.
- Conserva el diseño minimalista industrial, la experiencia responsive y los patrones de interfaz existentes.

## Seguridad y datos

- Desarrolla y prueba con Emulator Suite, el proyecto local `demo-filbase` y datos ficticios. Mantén credenciales y secretos fuera de commits, logs y fixtures.
- Cualquier despliegue o cambio de datos reales requiere autorización explícita. Conserva la comprobación del proyecto en el predeploy de Hosting.

## Git, revisión y entrega

- Desarrolla cada Issue en su propia rama basada en `main` actualizado. Vincula el Issue en un PR y describe cambios, comprobaciones y limitaciones.
- Preserva el trabajo de otras ramas. Las operaciones destructivas y el merge a `main` requieren aprobación.
- El flujo del Project es **Backlog → Ready → In Progress → Done**. Pasa a `In Progress` al comenzar e incluye la revisión del PR en ese estado. `Done` requiere comprobar la aceptación y la integración en `main` cuando corresponda. Si no tienes acceso para modificar el Project, indícalo.

## Comprobaciones antes de entregar

- Ejecuta `npm run check` y `npm test`. Para compilación y rutas directas usa `npm run build:emulator` y `npm run test:hosting`. Ejecuta `npm run test:firebase` para validar acceso, persistencia y reglas.
- Añade regresiones según el cambio, incluidas operaciones rechazadas y rollback cuando aplique. En UI verifica responsive y los estados de carga, vacío y error.
- Reporta los comandos, los resultados y los límites de la validación. Deja los requisitos funcionales en el Issue y el estado de trabajo en GitHub Project.
