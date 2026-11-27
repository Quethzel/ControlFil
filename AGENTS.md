# Instrucciones para agentes — Filbase

Estas instrucciones rigen tareas de desarrollo realizadas por Codex u otros agentes en este repositorio. Son reglas de trabajo, **no** una segunda especificación del producto. Ante dudas o contradicciones, consulta el Issue correspondiente y la documentación vigente; no inventes requisitos.

## Antes de comenzar

1. Comprueba la rama y el estado de Git; no sobrescribas cambios locales ni trabajo de otro agente. Sincroniza `main` solo de forma segura.
2. Lee el Issue asignado y sus criterios de aceptación, dependencias y estado en GitHub. No amplíes el alcance sin plantearlo.
3. Consulta las fuentes de verdad pertinentes:
   - [README.md](README.md): ejecución local, scripts, versión y releases.
   - [PLAN_CONTROLFIL.md](PLAN_CONTROLFIL.md): roadmap, backlog y flujo de estados congelado.
   - [docs/MODELO_Y_DISENO_V1.md](docs/MODELO_Y_DISENO_V1.md): modelo, reglas de negocio y diseño aprobado.
   - [docs/DECISIONES.md](docs/DECISIONES.md): decisiones y límites de arquitectura.
   - [docs/FIREBASE.md](docs/FIREBASE.md): transición, modelo documental y verificación con emuladores.
   - [docs/BASE_DE_DATOS.md](docs/BASE_DE_DATOS.md): esquema, migraciones e integridad SQLite.
   - [docs/ADMINISTRACION.md](docs/ADMINISTRACION.md): administración y autenticación.
   - [docs/VALIDACION_LOCAL.md](docs/VALIDACION_LOCAL.md): evidencias y límites de pruebas anteriores.
4. Si alguna referencia parece obsoleta, contrasta con el código actual y las decisiones posteriores; informa las discrepancias y actualiza solo la documentación afectada.

## Producto y arquitectura

- **Filbase** es un catálogo digital de filamentos y referencias físicas, **no** un inventario de bobinas, cantidades o consumos.
- Objetivo Firebase: SvelteKit + TypeScript, Cloud Firestore, Firebase Auth con Google, Firebase Hosting tradicional y PWA. Usa Vitest y Emulator Suite para validar cambios de Firebase.
- Implementación heredada operativa durante la transición: SvelteKit con adaptador Node, SQLite + Drizzle, sesiones locales, Docker Compose en Raspberry Pi 4 (ARM64) con acceso LAN y compatibilidad AMD64. Conserva sus rutas y configuración hasta el Issue de retirada.
- Mantén la consulta pública de solo lectura y el acceso administrativo autorizado. CF-27 define las reglas de invitado y administrador para Firebase.
- Respeta las relaciones Fabricante → Familia → Filamento y las clasificaciones independientes de material y acabado, conforme a la especificación.
- Los códigos `FIL-###` son únicos, secuenciales e inmutables; **no se reutilizan**, incluso tras eliminación. Conserva el contador y las garantías transaccionales. No alteres el esquema o la lógica de numeración sin revisar dependencias y migraciones.
- El MVP **no incorpora códigos QR** en las etiquetas físicas: se busca el código FIL manualmente.
- Conserva el lenguaje visual minimalista industrial y la experiencia responsive aprobada; reutiliza patrones y componentes existentes en lugar de introducir un diseño paralelo.

## Seguridad, datos y migraciones

- Nunca uses la base de datos real del usuario ni secretos reales para pruebas, semillas o restauraciones. Usa rutas de SQLite temporales y datos ficticios claramente separados.
- No elimines, reinicies, sobreescribas ni migres datos reales sin autorización explícita y un procedimiento seguro. `npm run db:migrate` apunta a la base configurada: verifica `DATABASE_PATH` antes de ejecutarlo. No uses `drizzle-kit push` como reemplazo de migraciones versionadas.
- Preserva relaciones, integridad referencial, transacciones y restricciones. Valida y autoriza las operaciones SQLite en servidor. En Firebase, las reglas de seguridad son la frontera de autorización.
- CF-26 usa el proyecto ficticio `demo-filbase` con emuladores locales y reglas cerradas por defecto. Firestore empezará vacío; la transición no incluye importar datos SQLite ni respaldos para el MVP Firebase. Conserva `studio-pi` intacto.
- No incluyas credenciales, tokens, contraseñas, sesiones ni información sensible en commits, logs, fixtures o exportaciones.
- CF-14 y la recuperación operativa documentada para Docker pertenecen a la implementación SQLite heredada.

## Git, revisión y entrega

- Desarrolla cada Issue en una rama específica creada a partir de `main` actualizado; nunca hagas commits funcionales directamente en `main` salvo instrucción explícita del usuario.
- No hagas force-push, rebases destructivos, limpieza de archivos ajenos ni merge a `main` sin aprobación. Si existe trabajo en curso en otra rama, no lo modifiques.
- Mantén los cambios limitados al Issue; incluye pruebas y documentación relevante. Enlaza el Issue en el Pull Request y explica qué se hizo, qué se probó y qué quedó pendiente.
- Flujo de trabajo oficial: **Backlog → Ready → In Progress → Done**. Mueve a `In Progress` al empezar; `Done` requiere criterios de aceptación comprobados e integración en `main` cuando corresponda. La revisión del PR pertenece a `In Progress`; no crear estado `Review`.
- Si no tienes acceso para cambiar campos de GitHub Project, dilo claramente; no afirmes que quedaron sincronizados.

## Comprobaciones antes de entregar

- Ejecuta, cuando el entorno y la naturaleza del cambio lo permitan: `npm run check`, `npm test`, `npm run build`.
- Añade pruebas de regresión para reglas de negocio, autorización, transacciones, importaciones/exportaciones y migraciones según corresponda. Comprueba errores y rollback, no solo el camino feliz.
- Para UI, verifica comportamiento responsivo y estados de carga, vacío y error. No declares validación en Raspberry Pi sin ejecutarla realmente en ese hardware.
- Reporta comandos, resultados y limitaciones reales. No declares éxito ni cierre de Issue sin evidencia suficiente.

## Principio de mantenimiento

Mantén este documento breve y orientado a **cómo trabajar**. Los requisitos funcionales pertenecen a los Issues; las decisiones de producto, al modelo/documentación; el estado del trabajo, a GitHub Project. Evita copiar el mismo contenido en varios lugares.
