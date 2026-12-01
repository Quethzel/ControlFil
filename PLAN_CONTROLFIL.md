# FILBASE — Roadmap y backlog

**Actualizado:** 1 de diciembre de 2026.
**Fuente de verdad para estados:** [GitHub Project](https://github.com/users/Quethzel/projects/2) y [GitHub Issues](https://github.com/Quethzel/ControlFil/issues). Este documento expresa el rumbo aprobado; los estados de la tabla son una instantánea y no reemplazan el tablero.

## Visión y alcance

FILBASE es un catálogo digital de filamentos de impresión 3D con consulta pública y administración restringida. Se conserva la identidad visual sobria, el diseño responsive, las vistas de cuadrícula y tabla, la búsqueda, los filtros, la similitud cromática OKLab, las fichas individuales y la numeración permanente `FIL-###`.

**Arquitectura vigente del producto:**

- **Aplicación:** SvelteKit + TypeScript, compilación estática y funcionamiento como PWA.
- **Publicación:** Firebase Hosting tradicional, con HTTPS y rutas públicas compartibles; URL actual: <https://filbase.web.app>.
- **Datos:** Cloud Firestore, región `northamerica-south1`. El catálogo público admite lectura sin iniciar sesión.
- **Acceso:** Firebase Authentication con Google. Los permisos de escritura requieren una identidad Google válida y un documento `administrators/{uid}` con `enabled: true`, conforme a Firestore Security Rules.
- **Administración:** CRUD de filamentos, fabricantes, familias, materiales y acabados. Nombres únicos, integridad de referencias, contador transaccional y códigos no reutilizables en la operación habitual.
- **Calidad:** Vitest y Firebase Emulator Suite para pruebas, más comprobaciones manuales en Hosting real.
- **Costo:** objetivo de operar en el plan Spark de Firebase, sujeto a límites y uso efectivos.

El proyecto se desarrolla en el repositorio [Quethzel/ControlFil](https://github.com/Quethzel/ControlFil). El nombre visible del producto es **FILBASE**.

## Flujo de trabajo

Estados del Project: **Backlog → Ready → In Progress → Done**. La revisión de código, las pruebas y el Pull Request forman parte de `In Progress`; no hay columna `Review` separada. Se recomienda una tarea de desarrollo activa a la vez.

- Cada implementación se desarrolla en una rama independiente basada en `main`, vinculada a un Issue y presentada mediante PR.
- El propietario revisa y realiza el merge. Los cambios aprobados se integran a `main`.
- Los Issues que dejan de tener sentido por un cambio de estrategia se cierran como **Not planned**, no como Done.
- Los Issues terminados de etapas anteriores permanecen cerrados como historial de trabajo realizado.
- La versión visible de la aplicación se controla desde el repositorio y se publica mediante entregas versionadas; los tags son obligatorios para releases.

## Roadmap vigente

No se han establecido fechas de entrega. Los hitos originales describen el desarrollo histórico; la continuación se organiza por resultados y no por plazos ficticios.

| Etapa | Entrega | Situación |
|---|---|---|
| Fundamentos de Firebase | Modelo, SDK, reglas iniciales y emuladores | **Done — CF-26** |
| Acceso y autorización | Invitados de solo lectura y administradores Google autorizados | **Done — CF-27** |
| Catálogo público | Firestore, fichas, búsqueda, filtros, ordenamiento y OKLab | **Done — CF-28** |
| Administración | CRUD protegido, validaciones, reservas de nombres y secuencia FIL | **Done — CF-29** |
| Publicación web | Firebase Hosting, enlaces directos, HTTPS y PWA | **Done — CF-30** |
| Validación del MVP | Pruebas reales de acceso, seguridad, CRUD, diseño adaptable y PWA | **Done — CF-31** |
| Simplificación técnica | Retirar implementación heredada y documentación de arquitectura obsoleta | **Done — CF-32** |
| Entrega automatizada | CI en PR, releases inmutables y publicación coordinada de reglas y Hosting | **Done — CF-33** |
| Refinamientos del producto | Inicio en catálogo, controles responsive, navegación y cuenta Google | **Done — CF-34 a CF-37** |
| Refinamiento UI/UX | Cabecera, footer, tema, modal de información y vista rápida | **Issue abierto — CF-40** |
| Recuperación de datos | Diseñar exportación y restauración recuperable de Firestore | **Issue abierto — CF-38** |
| Etiquetas desde FILBASE | Evaluar generación de etiquetas físicas sin doble captura | **Issue abierto — CF-39** |
| Línea física | Verificar tablilla y etiqueta asociadas al catálogo | **Issues abiertos — CF-19 y CF-20** |

**MVP de software validado:** la aplicación se desplegó en Firebase, se probó como invitado y administrador, se comprobó una cuenta Google no autorizada, la revocación y restauración de permisos, el CRUD, la secuencia de códigos, filtros y ordenamientos, Dark Mode, diseño adaptable y la PWA en iPhone y Chrome en incógnito. Registro de aceptación: [CF-31](https://github.com/Quethzel/ControlFil/issues/37).

## Trabajo abierto

Al corte de este documento, GitHub Issues conserva los siguientes frentes abiertos. El estado operativo de cada uno —Backlog, Ready o In Progress— se consulta en el Project; un Issue abierto no implica por sí solo que esté en ejecución.

- [CF-40 — Refinar cabecera, footer e interacciones del catálogo](https://github.com/Quethzel/ControlFil/issues/68): mejora visual y accesible sin cambiar Firebase, reglas, autenticación, infraestructura ni despliegue.
- [CF-38 — Diseñar exportación y restauración recuperable](https://github.com/Quethzel/ControlFil/issues/52): definir formato, integridad, seguridad y restauración verificable antes de implementar.
- [CF-39 — Evaluar generación de etiquetas físicas](https://github.com/Quethzel/ControlFil/issues/53): comparar el flujo actual con una posible generación PDF o SVG, sin decisión de implementación.
- [CF-19 — Tablilla de muestra](https://github.com/Quethzel/ControlFil/issues/19) y [CF-20 — Etiqueta física](https://github.com/Quethzel/ControlFil/issues/20): completar la verificación de la línea física.

## Entregas recientes completadas

- [CF-32](https://github.com/Quethzel/ControlFil/issues/38) retiró SQLite, Drizzle, la autenticación local y la operación heredada del árbol vigente. Ese material permanece únicamente en el historial de Git.
- [CF-33](https://github.com/Quethzel/ControlFil/issues/47) incorporó CI para Pull Requests y releases inmutables con validación completa, OIDC y publicación ordenada de Firestore Security Rules y Hosting. FILBASE alcanzó la serie estable 1.0.x.
- [CF-34 a CF-37](https://github.com/Quethzel/ControlFil/issues/48) consolidaron el catálogo como inicio, refinaron sus controles y navegación e incorporaron el menú de perfil y la pantalla de cuenta Google.

## Backlog físico independiente

La línea física complementa el catálogo, pero **no condiciona la aceptación del MVP de software**.

### CF-19 — Tablilla de muestra

[Issue #19](https://github.com/Quethzel/ControlFil/issues/19). Geometría V1.0 congelada: **50 × 65 × 2 mm**, esquinas **R3**, marco de **1 mm** y cuatro ventanas de **15 × 12 mm** con espesores **0.4, 0.8, 1.2 y 1.6 mm**. Pendiente: documentar archivos y verificar físicamente la muestra; no declarar fabricación sin evidencia.

### CF-20 — Etiqueta física y correspondencia digital

[Issue #20](https://github.com/Quethzel/ControlFil/issues/20). Etiqueta **46 × 12 mm**, estilo Pantone + minimalismo industrial, con **`FIL-###`**, nombre comercial y material. Validar impresión, legibilidad y correspondencia mediante búsqueda del código en <https://filbase.web.app>. La identificación de la muestra se fundamenta en el código visible y no depende de enlaces impresos.

## Registro de cambios de enfoque

La implementación inicial permitió validar modelo de datos, numeración, interfaces, autenticación y procedimientos operativos. Después se adoptó Firebase como arquitectura definitiva para la aplicación. Las tareas históricas completadas conservan su estado y sus PRs; no son instrucciones de instalación actuales.

| Decisión | Issues |
|---|---|
| Desarrollo funcional inicial completado | CF-01 a CF-16, según sus registros individuales |
| Configuración de red histórica completada | CF-23 |
| Apariencia y versionamiento completados | CF-25 |
| Arquitectura y despliegue Firebase completados | CF-26 a CF-31 |
| Simplificación de la implementación heredada completada | CF-32 |
| CI, releases y despliegue coordinado completados | CF-33 |
| Refinamientos de catálogo, navegación y cuenta completados | CF-34 a CF-37 |
| Objetivos sustituidos por Firebase y cerrados como **Not planned** | CF-17, CF-18, CF-21, CF-22, CF-24 |
| Pendientes posteriores a 1.0.x conservados | CF-38, CF-39, CF-40 |
| Pendientes físicos conservados | CF-19, CF-20 |

Los números `CF-##` y los números `#` de GitHub son distintos debido a Pull Requests y otras entradas intermedias.

## Referencias de trabajo

- [GitHub Project](https://github.com/users/Quethzel/projects/2)
- [Listado de Issues](https://github.com/Quethzel/ControlFil/issues)
- [Guía Firebase](docs/FIREBASE.md)
- [Modelo y diseño V1.0](docs/MODELO_Y_DISENO_V1.md)
- [CF-26 / #32 — Fundación Firebase](https://github.com/Quethzel/ControlFil/issues/32)
- [CF-27 / #33 — Acceso y autorización](https://github.com/Quethzel/ControlFil/issues/33)
- [CF-28 / #34 — Catálogo público](https://github.com/Quethzel/ControlFil/issues/34)
- [CF-29 / #35 — Administración](https://github.com/Quethzel/ControlFil/issues/35)
- [CF-30 / #36 — Hosting y PWA](https://github.com/Quethzel/ControlFil/issues/36)
- [CF-31 / #37 — Validación MVP](https://github.com/Quethzel/ControlFil/issues/37)
- [CF-32 / #38 — Simplificación técnica](https://github.com/Quethzel/ControlFil/issues/38)
- [CF-33 / #47 — CI, releases y despliegue](https://github.com/Quethzel/ControlFil/issues/47)
- [CF-34 / #48 — Identidad FILBASE e inicio](https://github.com/Quethzel/ControlFil/issues/48)
- [CF-35 / #49 — Controles del catálogo](https://github.com/Quethzel/ControlFil/issues/49)
- [CF-36 / #50 — Navegación tras guardar](https://github.com/Quethzel/ControlFil/issues/50)
- [CF-37 / #51 — Perfil y cuenta Google](https://github.com/Quethzel/ControlFil/issues/51)
- [CF-38 / #52 — Recuperación de datos Firestore](https://github.com/Quethzel/ControlFil/issues/52)
- [CF-39 / #53 — Etiquetas físicas desde FILBASE](https://github.com/Quethzel/ControlFil/issues/53)
- [CF-40 / #68 — Refinamiento UI/UX](https://github.com/Quethzel/ControlFil/issues/68)

Para futuras ampliaciones, revisar Issues abiertos y cerrados antes de crear uno nuevo. No reactivar tareas canceladas sin una decisión explícita que justifique el cambio.
