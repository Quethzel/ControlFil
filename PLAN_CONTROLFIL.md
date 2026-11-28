# FILBASE — Roadmap y backlog

**Actualizado:** 28 de noviembre de 2026.  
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
| Simplificación técnica | Retirar implementación heredada y documentación de arquitectura obsoleta | **In Progress — CF-32** |
| Línea física | Verificar tablilla y etiqueta asociadas al catálogo | **Backlog — CF-19 y CF-20** |

**MVP de software validado:** la aplicación se desplegó en Firebase, se probó como invitado y administrador, se comprobó una cuenta Google no autorizada, la revocación y restauración de permisos, el CRUD, la secuencia de códigos, filtros y ordenamientos, Dark Mode, diseño adaptable y la PWA en iPhone y Chrome en incógnito. Registro de aceptación: [CF-31](https://github.com/Quethzel/ControlFil/issues/37).

## Trabajo actual: CF-32

[CF-32 — Retirar implementación heredada](https://github.com/Quethzel/ControlFil/issues/38) es la siguiente tarea de ingeniería:

1. Eliminar código, adaptadores, dependencias, scripts, migraciones y autenticación que ya no utilice la aplicación Firebase.
2. Revisar documentación y archivos de orientación del repositorio para que describan exclusivamente la arquitectura vigente.
3. Preservar lógica de negocio, UI/UX, reglas de seguridad, pruebas y compilación estática.
4. Validar el proyecto con pruebas y build y presentar un PR independiente hacia `main`.
5. No modificar sistemas desplegados fuera de Firebase ni borrar datos de la instalación histórica.

**Fuera de alcance de CF-32:** migrar datos históricos, reiniciar datos de prueba de Firestore, crear funcionalidades, añadir respaldos o automatizar el despliegue. El reinicio excepcional de los datos de prueba queda **pospuesto** por decisión del propietario y requiere un procedimiento separado y explícito.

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
| Objetivos sustituidos por Firebase y cerrados como **Not planned** | CF-17, CF-18, CF-21, CF-22, CF-24 |
| Pendientes físicos conservados | CF-19, CF-20 |
| Simplificación técnica activa | CF-32 |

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

Para futuras ampliaciones, revisar Issues abiertos y cerrados antes de crear uno nuevo. No reactivar tareas canceladas sin una decisión explícita que justifique el cambio.
