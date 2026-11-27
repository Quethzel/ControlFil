# Filbase — backlog y roadmap

Fecha: 12 de noviembre de 2026. Estructura de repositorio privado, Project existente y cinco milestones sin fechas confirmada por el usuario.

## Alcance y evidencia

Fuentes consultadas: conversaciones «Diseñar catálogo digital» (6acd2b56-e70c-83e8-bbc0-d09c295ceffa), «Implementación Hito 1» (6ad028de-d2e0-83e8-9ac7-35674fde08dc), «Control de filamentos físicos» (6abd5716-e634-83e8-b1d4-b7fdbc4a4b7f) y «Crear backlog y roadmap» (6af67808-5be0-83e8-9538-2b1ce78182b6).

La primera consulta recuperó únicamente las decisiones técnicas finales. Posteriormente se revisaron mensajes anteriores desde el navegador y se documentaron modelo y diseño en [Modelo y diseño V1.0](docs/MODELO_Y_DISENO_V1.md). Los criterios siguientes siguen siendo una descomposición del trabajo, no nuevas decisiones de producto.

Base aprobada: SvelteKit + TypeScript, SQLite, Drizzle ORM/Kit, sesiones persistentes, Argon2id, Vitest para lógica crítica, Docker Compose, Raspberry Pi 4 Model B de 4 GB con Linux ARM64 y acceso exclusivamente local para el MVP. Compatibilidad AMD64. Consulta sin autenticación y una cuenta administrativa. Actualizaciones manuales y versionado semántico.

## Publicación en GitHub

- [Repositorio privado](https://github.com/Quethzel/ControlFil)
- [Project privado existente](https://github.com/users/Quethzel/projects/2)
- [Issues](https://github.com/Quethzel/ControlFil/issues): 20 tareas, sin duplicados en el repositorio recién creado.
- [Milestones](https://github.com/Quethzel/ControlFil/milestones): cinco hitos, sin fechas.

La implementación local de catálogo, autenticación y administración está integrada en `main` mediante PR #21 y #22. Las tareas cerradas corresponden a aceptación local, no a una instalación Raspberry Pi ni a la salida del MVP.

## Roadmap vigente — corte 21 de noviembre de 2026

Los cinco hitos proceden de la conversación de arquitectura. Su uso como milestones sin fechas fue confirmado por el usuario. Sin responsables asignados.

| Hito | Resultado verificable | Dependencia |
|---|---|---|
| H1 — Preparación del entorno | Aplicación base ejecutable y entorno de Raspberry Pi verificado | Ninguna |
| H2 — Base de datos y lógica | Modelo persistente, validaciones e identificadores probados | H1 |
| H3 — Catálogo público | Consulta, búsqueda y similitud cromática operativas | H2 |
| H4 — Administración | Edición protegida y respaldo/restauración probados | H2; integración con H3 |
| H5 — Despliegue y validación | MVP validado en Raspberry Pi, computadora, iPad y teléfono | H3 y H4 |

H3 y H4 pueden desarrollarse en paralelo tras H2; el orden de la tabla no impone una dependencia artificial entre ambos.

## Flujo de trabajo congelado — 21 de noviembre de 2026

**Estados oficiales de trabajo:** `Backlog → Ready → In Progress → Done`. No se añade `Review` como estado independiente; revisión, PR y pruebas forman parte de `In Progress`.

| Estado | Política de entrada y salida |
|---|---|
| **Backlog** | Trabajo identificado, aún no seleccionado, con decisiones o dependencias por resolver. |
| **Ready** | Alcance, criterios de aceptación y dependencias definidos; tarea ejecutable sin decisiones bloqueantes. Pasar a `In Progress` únicamente al iniciar trabajo efectivo. |
| **In Progress** | Implementación o validación en curso. Límite recomendado: **una tarea activa a la vez**. Si se pausa, volver a `Ready` si continúa preparada o a `Backlog` si deja de estarlo. |
| **Done** | Criterios de aceptación verificados y cambios integrados en `main` cuando aplica. Una implementación local puede cerrar su Issue funcional sin afirmar que el MVP completo se desplegó en Raspberry Pi. |

**Asignación acordada para GitHub Project:**

- **Backlog:** CF-01, CF-16, CF-17, CF-18, CF-19, CF-20.
- **Ready:** CF-03, CF-14, CF-15. CF-03 requiere acceso a la Raspberry Pi para ejecutarse; si no está disponible, se mantiene en Backlog hasta contar con el hardware. CF-15 tiene dependencias de software satisfechas, aunque su validación ARM64 puede requerir hardware.
- **In Progress:** ninguno.
- **Done:** CF-02, CF-04, CF-05, CF-06, CF-07, CF-08, CF-09, CF-10, CF-11, CF-12, CF-13.

La asignación anterior es **la configuración objetivo** del campo Status en GitHub Project; no debe confundirse con el estado abierto/cerrado de Issues. Los 11 Issues terminados están cerrados; los restantes siguen abiertos hasta pasar los criterios.

### Fechas objetivo de los hitos

Las fechas siguientes son metas de planificación **orientativas, no compromisos ni fechas límite**. Sin fechas de día específicas: evitar precisión ficticia. Los hitos ya finalizados registran el mes de su realización.

| Hito | Mes objetivo / realización | Estado |
|---|---|---|
| H1 — Preparación del entorno | Diciembre 2026 (objetivo) | Parcial: falta CF-01 y verificación de Raspberry Pi CF-03 |
| H2 — Base de datos y lógica | Noviembre 2026 (realizado localmente) | Completado |
| H3 — Catálogo público | Noviembre 2026 (realizado localmente) | Completado |
| H4 — Administración | Diciembre 2026 (objetivo) | Parcial: CF-14 pendiente |
| H5 — Despliegue y validación | Enero 2027 (objetivo) | Pendiente |

El roadmap muestra meses objetivo; para usar el campo **Due date** de un milestone de GitHub sería necesario acordar un día concreto, que por ahora no se ha fijado. La próxima tarea de desarrollo es **CF-14**, que estará en `Ready` hasta su inicio explícito. No avanzar CF-14 solo por este cambio de planificación.

## Backlog publicado en GitHub Issues

Se publicaron 20 Issues; se actualizan los existentes conforme avanza la implementación. Los identificadores CF se conservan en los títulos para seguimiento.

| ID | Hito | Título candidato | Criterio de aceptación propuesto |
|---|---|---|---|
| CF-01 | H1 | Registrar las decisiones V1.0 y verificar el alcance | Recuperar requisitos, modelo y UX completos; separar aprobaciones de propuestas; enlazar fuentes |
| CF-02 | H1 | Preparar la aplicación SvelteKit y TypeScript | Instalación y ejecución reproducibles; compilación correcta; estructura conforme AT-01 |
| CF-03 | H1 | Verificar Raspberry Pi y Docker Compose | Documentar Linux ARM64, Docker y Compose disponibles sin alterar otras aplicaciones |
| CF-04 | H2 | Implementar esquema SQLite y migraciones | Tablas, restricciones y relaciones conformes AT-02; migraciones versionadas aplicables sin reconstruir datos |
| CF-05 | H2 | Implementar identificadores FIL y validaciones | Secuencia sin duplicados; HEX, campos obligatorios y relaciones probados con Vitest |
| CF-06 | H2 | Implementar consultas del catálogo | Búsqueda parcial sin distinguir mayúsculas sobre código, ID externo, fabricante, material, familia y nombre de color; filtros combinables |
| CF-07 | H2 | Implementar similitud cromática OKLab | Calcular en servidor después de filtros; guardar HEX original; ordenar globalmente antes de paginar; pruebas de conversión y orden |
| CF-08 | H3 | Construir cuadrícula y tabla del catálogo | Ambas vistas consultan datos y permiten recorrer todos los resultados; seguir UX aprobado |
| CF-09 | H3 | Construir ficha individual de filamento | Mostrar campos aprobados; acceso directo estable a cada ficha y manejo de registro inexistente |
| CF-10 | H3 | Integrar búsqueda, filtros y color | Conservar criterios en URL y orden de similitud entre páginas; estados vacíos y errores comprensibles |
| CF-11 | H4 | Crear cuenta administrativa inicial | Una cuenta; sin credenciales universales; contraseña inicial fuera de configuración permanente |
| CF-12 | H4 | Implementar autenticación y autorización | Argon2id; token de sesión aleatorio con hash en SQLite; caducidad máxima de siete días; revocación; cookies protegidas; límite de intentos y comprobación de origen |
| CF-13 | H4 | Implementar gestión de filamentos y catálogos | Formularios y operaciones conforme requisitos originales; validación en servidor y acceso restringido |
| CF-14 | H4 | Implementar exportación y restauración JSON | JSON completo y versionado con contador; excluir secretos y sesiones; validar, resumir, confirmar y reemplazar atómicamente sin fusionar |
| CF-15 | H5 | Preparar imagen Docker y persistencia | ARM64 y AMD64; Compose; SQLite y auxiliares persisten al recrear contenedor; variables de entorno documentadas |
| CF-16 | H5 | Documentar respaldo, actualización y recuperación | Respaldo SQLite consistente; actualización manual con migraciones; recuperación con versión y respaldo compatibles |
| CF-17 | H5 | Validar MVP en dispositivos de la red local | Evidencia de catálogo y administración en computadora, iPad y teléfono conectados a Raspberry Pi |
| CF-18 | H5 | Preparar versión MVP | Pruebas críticas aprobadas, versión semántica visible en configuración y guía de instalación reproducible |

CF-04 depende de CF-01 y CF-02; CF-05/06/07 de CF-04; CF-08/09/10 de las consultas correspondientes. CF-13 y CF-14 dependen de CF-12 y del modelo. CF-17 y CF-18 requieren integración completa. Las pruebas críticas forman parte de cada entrega, no se posponen todas a H5.

## Línea física vinculada — ubicación en roadmap por confirmar

La tablilla está congelada en 50 × 65 × 2 mm, R3, marco de 1 mm, ventanas de 15 × 12 mm con espesores de 0.4, 0.8, 1.2 y 1.6 mm. Etiqueta de 46 × 12 mm, estilo Pantone + minimalismo industrial, con FIL-###, nombre comercial y material, **sin QR en el MVP**. La consulta digital se realiza buscando manualmente el identificador FIL-### desde la aplicación local. Se descarta la propuesta de enlace impreso a GitHub Pages o a una dirección local cambiante.

| ID | Título candidato | Criterio propuesto |
|---|---|---|
| CF-19 | Documentar y verificar tablilla V1.0 | Conservar geometría aprobada y verificar archivos físicos disponibles; no marcar fabricación como realizada sin evidencia |
| CF-20 | Validar etiqueta física sin QR y correspondencia con catálogo | Probar impresión a 46 × 12 mm, legibilidad de FIL-###, nombre comercial y material; buscar manualmente FIL-### en Filbase y comprobar que la ficha corresponde a la muestra |

Confirmar si estos entregables forman parte de la liberación MVP de software o de una línea física independiente. **Decisión vigente:** no incluir QR en el MVP por dependencia de dominio/IP/URL, que podría cambiar después de imprimir las etiquetas. Los QR quedan solo como opción futura sin compromiso ni tarea de implementación.

## Transición a Firebase

[CF-26 — Firebase Foundation](https://github.com/Quethzel/ControlFil/issues/32) establece el [modelo documental y los emuladores](docs/FIREBASE.md). [CF-27 — Auth](https://github.com/Quethzel/ControlFil/issues/33) depende de esa base. La planificación local de Raspberry Pi y SQLite que figura en este documento corresponde a la línea heredada.

## Índice de Issues

- [CF-01 — #1](https://github.com/Quethzel/ControlFil/issues/1)
- [CF-02 — #2](https://github.com/Quethzel/ControlFil/issues/2)
- [CF-03 — #3](https://github.com/Quethzel/ControlFil/issues/3)
- [CF-04 — #4](https://github.com/Quethzel/ControlFil/issues/4)
- [CF-05 — #5](https://github.com/Quethzel/ControlFil/issues/5)
- [CF-06 — #6](https://github.com/Quethzel/ControlFil/issues/6)
- [CF-07 — #7](https://github.com/Quethzel/ControlFil/issues/7)
- [CF-08 — #8](https://github.com/Quethzel/ControlFil/issues/8)
- [CF-09 — #9](https://github.com/Quethzel/ControlFil/issues/9)
- [CF-10 — #10](https://github.com/Quethzel/ControlFil/issues/10)
- [CF-11 — #11](https://github.com/Quethzel/ControlFil/issues/11)
- [CF-12 — #12](https://github.com/Quethzel/ControlFil/issues/12)
- [CF-13 — #13](https://github.com/Quethzel/ControlFil/issues/13)
- [CF-14 — #14](https://github.com/Quethzel/ControlFil/issues/14)
- [CF-15 — #15](https://github.com/Quethzel/ControlFil/issues/15)
- [CF-16 — #16](https://github.com/Quethzel/ControlFil/issues/16)
- [CF-17 — #17](https://github.com/Quethzel/ControlFil/issues/17)
- [CF-18 — #18](https://github.com/Quethzel/ControlFil/issues/18)
- [CF-19 — #19](https://github.com/Quethzel/ControlFil/issues/19)
- [CF-20 — #20](https://github.com/Quethzel/ControlFil/issues/20)

Para futuras ampliaciones, buscar tareas abiertas y cerradas por intención antes de crear un Issue. Reutilizar los milestones y el Project existentes. Las dependencias se documentan con enlaces entre Issues; no son bloqueos automáticos de GitHub.

## Decisiones pendientes antes de una estructura nueva

- Determinar si la línea física es condición de salida del MVP.
- Modelo y diseño recuperados en la documentación local; cotejar los requisitos funcionales restantes antes de cerrar CF-01.
- Fechas, asignaciones y cualquier cambio de arquitectura quedan sin definir; no se asumen.

## Estado sincronizado — 21 de noviembre de 2026

Versión de desarrollo: **Filbase 0.1.0**, definida en `package.json` y mostrada en el footer del build. Es versionamiento de compilación, **no** una release MVP publicada. Últimos cambios: [PR #21](https://github.com/Quethzel/ControlFil/pull/21), [PR #22](https://github.com/Quethzel/ControlFil/pull/22), renombramiento a Filbase y versión visible incorporados en `main`.

| Hito | Estado verificable | Issues |
|---|---|---|
| H1 — Preparación del entorno | Parcial: aplicación local lista, Raspberry Pi/Docker sin verificar | CF-02 cerrado; CF-01 y CF-03 abiertos |
| H2 — Base de datos y lógica | Completado localmente y fusionado a `main` | CF-04 a CF-07 cerrados |
| H3 — Catálogo público | Completado localmente y fusionado a `main` | CF-08 a CF-10 cerrados |
| H4 — Administración | Parcial: cuenta, sesiones, autorización y gestión completadas; respaldo/restore no iniciado | CF-11 a CF-13 cerrados; **CF-14 abierto** |
| H5 — Despliegue y validación | Pendiente: Docker, persistencia, Raspberry Pi, pruebas y release | CF-15 a CF-18 abiertos |
| Línea física | Diseño aprobado; tablilla y etiqueta sin QR aún no validadas físicamente | CF-19 y CF-20 abiertos, sin milestone |

**11 Issues cerrados; 9 abiertos** sobre 20. Los cierres significan implementación y pruebas locales registradas en [validación local](docs/VALIDACION_LOCAL.md). No implican validación en Raspberry Pi. El cierre de CF-01 exige cotejar alcance restante y CF-03 depende de verificación del hardware.

**Orden recomendado de continuación:** CF-14 (JSON export/restore) → CF-15 (Docker/SQLite persistente), con CF-03 (verificación de Raspberry Pi) tan pronto se disponga del hardware → CF-16 (backup, actualizaciones y recuperación) → CF-17 (dispositivos LAN) → CF-18 (release MVP). CF-01 debe cerrarse tras cotejo funcional; no bloquear indebidamente trabajo ya implementado. CF-19/20 continúan independientes hasta resolver si condicionan el MVP.

**Cambio respecto a notas históricas:** los párrafos inferiores reflejan evidencias obtenidas durante el desarrollo en rama `feat/local-foundation`; cuando dicen «pendiente de revisión/integración», están superados por su merge del 21 de noviembre de 2026. CF-14 aún no se ha implementado.

## Historial de implementación local

Base SvelteKit, esquema SQLite/migraciones, códigos FIL y validaciones, consultas, OKLab, cuadrícula/tabla, búsqueda/filtros y ficha pública implementados y verificados. CF-02, CF-04, CF-05, CF-06, CF-07, CF-08 y CF-10 cumplen los criterios de esta entrega local. CF-09 incorpora ficha completa, edición y control administrativo de disponibilidad. CF-01 conserva pendiente el cotejo funcional restante. H1 no está completo: falta verificar Raspberry Pi (CF-03).

Evidencia: [validación local](docs/VALIDACION_LOCAL.md). Administración y autenticación están implementadas; respaldos y despliegue permanecen pendientes. La demostración contiene datos ficticios separados de la base real.

### Administración local

Implementados CF-11 y CF-12 (cuenta única mediante enlace temporal local, Argon2id, sesiones persistentes, revocación, límite de intentos y origen) y CF-13 (catálogos y formulario compartido, creación en contexto, duplicados, conservación de datos y protección de relaciones). CF-09 incorpora edición y disponibilidad autenticadas desde la ficha completa. Los nuevos filamentos empiezan disponibles; el formulario de edición conserva disponibilidad y la ficha contiene su único control de cambio. La ficha completa permite a la administración eliminar filamentos con confirmación. La numeración FIL sigue avanzando tras cada eliminación.

Las tareas permanecen abiertas hasta integrar la rama y registrar la evidencia de revisión. CF-14 y el despliegue permanecen pendientes. Guía: [Administración local](docs/ADMINISTRACION.md).

### Ajuste UX de selectores — 19 de noviembre de 2026

CF-13 incorpora la mejora aprobada: selector único con búsqueda y opción Crear, badge Nuevo y creación diferida con el filamento. Se elimina el formulario auxiliar inferior. Transacción completa, reutilización de coincidencias al guardar y rollback ante error o advertencia de duplicado. Las tareas y el PR siguen pendientes de revisión/integración.

## Extensión del backlog — despliegue y automatización (22 de noviembre de 2026)

**Decisión de infraestructura:** `studio-pi` es una Raspberry Pi 4 ARM64 compartida para varias aplicaciones. FILBASE debe desplegarse como **proyecto Docker Compose independiente**, con datos SQLite persistentes y sin afectar los contenedores de otras aplicaciones. En el MVP, los despliegues serán **manuales, versionados y controlados**; no se habilitan actualizaciones automáticas.

| Issue | Alcance | Clasificación |
|---|---|---|
| [CF-15 — #15](https://github.com/Quethzel/ControlFil/issues/15) | Imagen ARM64/AMD64, Compose aislado, persistencia de SQLite/WAL, configuración, reinicio, salud, tags versionados y despliegue manual reproducible | H5, **Ready** |
| [CF-16 — #16](https://github.com/Quethzel/ControlFil/issues/16) | Respaldo consistente, migraciones, actualización y recuperación de datos | H5, pendiente |
| [CF-21 — #24](https://github.com/Quethzel/ControlFil/issues/24) | Automatizar validaciones, build y publicación de imágenes multiarquitectura versionadas mediante GitHub Actions | **Backlog posterior al MVP**, sin milestone |
| [CF-22 — #25](https://github.com/Quethzel/ControlFil/issues/25) | Evaluar y eventualmente implementar actualizaciones automáticas seguras con controles de migración, backup, salud y recuperación | **Backlog posterior al MVP**, sin milestone |

CF-21 depende de CF-15. CF-22 depende de CF-15, CF-16 y CF-21, además de una versión estable validada (CF-17/18); su registro no implica autorización para activar actualizaciones automáticas. No se instalará Watchtower ni se configurarán actualizaciones desatendidas durante el MVP.

El contador histórico de 20 Issues y las instantáneas de avance más antiguas en este documento son registros de su fecha original, **no el total vigente**. Al 22 de noviembre se incorporan estos dos Issues nuevos; los números #21–#23 corresponden a Pull Requests y no a IDs CF. Los estados visuales de GitHub Project requieren sincronización en el tablero y no se dan por modificados por esta documentación.


## Avance de despliegue y nuevas mejoras — 22 de noviembre de 2026

**CF-15 completado e integrado:** [PR #26](https://github.com/Quethzel/ControlFil/pull/26) fusionado a `main` mediante squash (commit `2aba05c`); [Issue #15](https://github.com/Quethzel/ControlFil/issues/15) cerrado. Primera compilación real ARM64 falló por falta de toolchain Python/Make/C++ y se corrigió en `b97331c`. La reconstrucción en Raspberry Pi 4 `studio-pi`, Debian 13 ARM64, Docker 29.10.0, Compose v5.8.0 fue exitosa. Contenedor `filbase:0.1.0` `healthy`, migraciones iniciales correctas, acceso desde Mac a través de LAN. Se creó un administrador, los filamentos `FIL-001` y `FIL-002`; tras recrear solo FILBASE se conservaron cuenta y catálogo, y el siguiente fue `FIL-003`. **AMD64 aún requiere prueba real**. El servidor aloja datos ficticios y no constituye despliegue productivo con respaldo y recuperación verificados.

**Nuevos Issues:**

| Identificador | GitHub | Prioridad y decisión |
|---|---|---|
| CF-23 | [#27 — Estabilizar dirección LAN de studio-pi](https://github.com/Quethzel/ControlFil/issues/27) | Requisito previo a release: preferir **reserva DHCP en router**, evaluar `studio-pi.local`/mDNS; VPN/Tailscale solo si aparece necesidad futura de acceso remoto, no para fijar IP local |
| CF-24 | [#28 — Primer administrador desde la web](https://github.com/Quethzel/ControlFil/issues/28) | Mejora UX candidata al MVP, condicionada a **autorización inicial segura** que impida apropiación por un visitante de la LAN; no abrir bootstrap simplemente porque no existe administrador |
| CF-25 | [#30 — Dark Mode y preparación de FILBASE 0.1.1](https://github.com/Quethzel/ControlFil/issues/30) | Preferencia de apariencia y versión de compilación tras integrar [CF-16](https://github.com/Quethzel/ControlFil/pull/29). Actualización entre versiones reservada para el ensayo aislado |

**Dependencias actualizadas:** CF-16 debe cubrir respaldo consistente antes de migraciones que se ejecutan al arrancar contenedores. CF-17 ya tiene evidencia parcial desde Mac, pendiente iPad y teléfono. CF-18 requiere estabilidad LAN (CF-23); se decidirá si CF-24 entra al MVP tras seleccionar su mecanismo de seguridad. Los workflows automatizados siguen en [CF-21/#24](https://github.com/Quethzel/ControlFil/issues/24) y [CF-22/#25](https://github.com/Quethzel/ControlFil/issues/25), posteriores al MVP. Nota: los identificadores **CF** no siempre coinciden con los números **#** de GitHub debido a los Pull Requests.

La asignación de nuevos Issues al tablero y sus estados Kanban (Backlog, Ready, etc.) deben confirmarse en GitHub Projects; documentar aquí no modifica automáticamente el tablero.
