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

- Aplica validación proporcional al riesgo. Por defecto ejecuta `npm run check` y `npm test`; son la base para cambios de código y no es necesario lanzar todas las suites en cada ajuste.
- Añade `npm run test:firebase` cuando el cambio alcance Firestore Security Rules, Authentication, acceso, persistencia, transacciones, integridad de datos o configuración de Firebase. Añade `npm run build:emulator` y `npm run test:hosting` cuando alcance compilación estática, rutas directas, rewrites o headers de Hosting, service worker, PWA o configuración de build. Ejecuta la regresión de navegador y las comprobaciones responsive cuando cambien flujos o comportamiento visible. Usa el build de producción cuando se modifiquen su configuración, el proceso de release o el despliegue y existan las variables necesarias.
- Cumple siempre las suites adicionales exigidas por el Issue o sus criterios de aceptación. Los workflows de release conservan la validación completa antes de publicar; esta política no autoriza a eliminar, desactivar ni reducir cobertura existente.
- Añade regresiones según el cambio, incluidas operaciones rechazadas y rollback cuando aplique. En UI verifica responsive y los estados de carga, vacío y error.
- Reporta los comandos, los resultados, las suites adicionales aplicadas o no aplicables y los límites de la validación. Deja los requisitos funcionales en el Issue y el estado de trabajo en GitHub Project.
