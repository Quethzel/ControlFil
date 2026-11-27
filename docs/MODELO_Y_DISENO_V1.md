# Filbase — Modelo de datos y diseño aprobados V1.0

Recuperación: 12 de noviembre de 2026. Documento de referencia para continuar el desarrollo local; no introduce decisiones nuevas ni acredita que estas funciones estén implementadas.

El modelo conceptual y el diseño son referencia para la transición. Las secciones de SQLite, administración local y respaldos describen la arquitectura heredada. El [modelo documental de Firestore](FIREBASE.md#modelo-documental) conserva las relaciones y reglas de numeración.

## Fuentes y aprobación

Se revisó el listado completo de chats activos y archivados accesibles. Hay cuatro conversaciones asociadas al proyecto ControlFil. La fuente principal es [Diseñar catálogo digital](https://chatgpt.com/c/6acd2b56-e70c-83e8-bbc0-d09c295ceffa). La lectura conectada solo devuelve el tramo final; los detalles siguientes se recuperaron de los mensajes anteriores mediante el navegador.

- **Modelo:** MI-01 a MI-07, consolidación «Modelo de Información V1.0 — CONGELADO» y confirmación del usuario a la normalización Fabricante → Familia → Filamento.
- **Diseño:** UX-01 a UX-06. Se comprobaron aprobaciones de navegación, tarjetas opción A, filtros, ficha y el cierre «Diseño UX/UI V1.0 — CONGELADO».
- **Esquema físico:** AT-01 y AT-02, con confirmación posterior de AT-02 como aprobada. AT-04 añade las tablas técnicas de autenticación.
- **Reglas relacionadas:** RF-04, AF-05, AF-06, AF-07 revisada y ET-01/ET-06.
- [Control de filamentos físicos](https://chatgpt.com/c/6abd5716-e634-83e8-b1d4-b7fdbc4a4b7f) documenta la tablilla y la etiqueta; la propuesta inicial de QR fue descartada para el MVP por depender de direcciones que pueden cambiar. Sus ejemplos iniciales de inventario no sustituyen el alcance posterior del catálogo.
- [Implementación Hito 1](https://chatgpt.com/c/6ad028de-d2e0-83e8-9ac7-35674fde08dc) confirma el inicio de la implementación. [Crear backlog y roadmap](https://chatgpt.com/c/6af67808-5be0-83e8-9538-2b1ce78182b6) contiene la solicitud de planificación.

## 1. Modelo conceptual aprobado

Filbase es un catálogo de filamentos y muestras, no un inventario de bobinas.

| Entidad | Relación |
|---|---|
| Fabricante | Tiene múltiples familias |
| Familia | Pertenece a un fabricante y tiene múltiples filamentos |
| Filamento | Pertenece a una familia, un material y un acabado |
| Material | Puede utilizarse en múltiples filamentos y fabricantes |
| Acabado | Puede utilizarse en múltiples filamentos y fabricantes |

El fabricante del filamento se obtiene **mediante la familia**. No se duplica `manufacturer_id` en `filaments`. En el formulario se elige primero fabricante y después una familia de ese fabricante.

Material y acabado son clasificaciones independientes de la familia. Cada filamento tiene exactamente uno de cada uno; no se deducen del nombre comercial de la familia ni se almacenan como categorías compuestas «PLA Mate».

## 2. Campos del filamento

| Campo físico | Tipo SQLite | Regla aprobada |
|---|---|---|
| `id` | TEXT | Clave primaria técnica, interna, única e inmutable |
| `code` | TEXT | Público, único, automático, secuencial e inmutable: `FIL-001` |
| `family_id` | INTEGER | Relación obligatoria con familia |
| `material_id` | INTEGER | Relación obligatoria con material |
| `finish_id` | INTEGER | Relación obligatoria con acabado |
| `color_name` | TEXT | Nombre comercial obligatorio |
| `hex_color` | TEXT | Un único HEX principal obligatorio, normalizado a mayúsculas |
| `external_id` | TEXT | Opcional, editable y no único; admite guiones y ceros iniciales |
| `available` | INTEGER | Booleano `0/1`, predeterminado `1` |
| `notes` | TEXT | Opcional |
| `created_at` | INTEGER | Fecha y hora automáticas de creación |
| `updated_at` | INTEGER | Fecha y hora automáticas de modificación |

### Identificadores — MI-04 y AT-02

- El identificador técnico es distinto del código visible. UUID se planteó como opción; su formato concreto quedó para la implementación, no se congeló como obligación.
- `FIL-###` tiene un mínimo de tres dígitos: después de `FIL-999` continúa `FIL-1000`.
- El código nunca cambia ni se reutiliza, aunque el filamento deje de estar disponible.
- La tabla `counters` almacena `name` y `last_value`; la entrada `filament` gobierna la numeración.
- Incremento del contador y creación del registro en una transacción para evitar duplicados concurrentes.

### Color — MI-05

- Formato `#RRGGBB`, sin alfa. Entrada en mayúsculas o minúsculas y almacenamiento normalizado a mayúsculas.
- Un HEX principal por filamento; HEX no único.
- RGB, HSL y OKLab se calculan cuando se necesitan, no se guardan como campos redundantes.
- El HEX es una aproximación visual; la muestra física sigue siendo la referencia real.

### Fechas y disponibilidad — MI-07 y AF-05

- Fechas almacenadas como marcas de tiempo UTC y mostradas en la zona horaria del usuario; no se editan manualmente.
- No se incluyen fechas de compra/consumo, cantidad restante, historial completo de modificaciones ni `created_by`/`updated_by`.
- La administración puede eliminar definitivamente un filamento desde su ficha, con confirmación. Los códigos eliminados no se reutilizan. Marcar un filamento como no disponible conserva su ficha.

## 3. Catálogos auxiliares e integridad — MI-06 y AT-02

| Tabla | Campos principales | Unicidad |
|---|---|---|
| `manufacturers` | `id`, `name` | Nombre sin distinguir mayúsculas/minúsculas |
| `families` | `id`, `manufacturer_id`, `name` | Nombre dentro del fabricante, sin distinguir mayúsculas/minúsculas |
| `materials` | `id`, `name` | Nombre dentro de su catálogo, sin distinguir mayúsculas/minúsculas |
| `finishes` | `id`, `name` | Nombre dentro de su catálogo, sin distinguir mayúsculas/minúsculas |

- Claves primarias internas y nombres obligatorios.
- Claves foráneas habilitadas; índices de relaciones y búsquedas frecuentes.
- Restricciones de código único, HEX válido y disponibilidad `0/1`.
- Los valores se crean y renombran desde administración; los cambios se reflejan globalmente en sus filamentos.
- No eliminar valores en uso. No hay fusión de catálogos duplicados en el MVP.
- Advertir posibles duplicados de filamento por combinación de fabricante, familia, nombre de color e ID externo; no bloquear automáticamente casos legítimos.

Las seis tablas anteriores (`filaments`, cuatro auxiliares y `counters`) se complementan con `admin_account` y `sessions`. Estas dos últimas son infraestructura, no nuevas entidades del catálogo.

## 4. Diseño UX/UI aprobado

### UX-01 — Navegación

- El catálogo es la pantalla inicial, sin dashboard ni página de bienvenida definitiva.
- Consulta pública del catálogo y sus fichas, búsqueda, filtros y ordenamientos.
- No hay páginas públicas independientes de fabricantes, familias, materiales ni acabados.
- El administrador utiliza el mismo catálogo con acciones adicionales: **Nuevo filamento** y **Configuración**.
- Configuración contiene catálogos auxiliares, contraseña, respaldos y versión de la aplicación.
- Navegación compacta en móvil, evitando menús permanentes que reduzcan el espacio para el color.

### UX-02 — Tarjetas: opción A aprobada

- Muestra de color dominante y amplia; información compacta debajo, en fondo neutro.
- Datos visibles: nombre comercial, ID Filbase, fabricante y material.
- Indicador discreto de indisponibilidad; el registro no desaparece.
- Familia y acabado en el detalle, además de estar disponibles como filtros.
- El HEX escrito no se repite en todas las tarjetas: se consulta y copia desde el detalle.
- Inspiración en tablillas físicas, sin obligación de copiar su geometría ni ventanas de translucidez.

### UX-03 — Búsqueda y filtros

- Búsqueda textual siempre visible y resultados actualizados al escribir.
- Panel desplegable de filtros: fabricante, material, familia, acabado y disponibilidad; selección múltiple por categoría.
- Filtros activos como etiquetas removibles.
- Aplicación inmediata, sin botón «Aplicar». «Limpiar filtros» no borra automáticamente texto ni color: tienen controles propios.
- Control independiente para búsqueda cromática, mediante selector visual o HEX.
- Alternar cuadrícula/tabla conserva criterios. El servidor conserva los criterios en la URL y calcula la similitud OKLab después de aplicar filtros y texto.

### UX-04 — Dos niveles de detalle

| Vista | Presentación | Contenido y comportamiento |
|---|---|---|
| Rápida | Panel lateral en escritorio; pantalla completa en móvil | Color e identificación; copiar ID/HEX; abrir ficha completa |
| Completa | Página independiente con URL permanente, p. ej. `/filamentos/FIL-001` | Todas las propiedades, notas y fechas; acceso desde búsqueda manual del identificador FIL-### en el MVP |

La ficha completa agrupa identidad visual (color, nombre, código, fabricante y familia), especificaciones (material, acabado, ID externo, HEX y disponibilidad) e información adicional (notas y fechas).

Cerrar la vista rápida conserva búsqueda, filtros y posición. Ir a ficha completa y regresar conserva el contexto del catálogo cuando exista. Editar y cambiar disponibilidad requiere sesión administrativa; UX-04 reserva el control de cambio de disponibilidad a la ficha completa.

### UX-05 — Formularios

- Un formulario compartido para crear y editar, en una página dedicada, no en un panel lateral estrecho.
- Fabricante, familia, material y acabado con selectores buscables y creación de valores sin abandonar el formulario. Familias dependientes del fabricante.
- Selector visual y campo HEX sincronizados, con muestra que se actualiza durante la edición.
- ID Filbase automático al guardar; ID externo y notas opcionales; disponible por defecto.
- Errores junto al campo; conservar datos tras fallos; confirmar antes de descartar cambios.
- Advertencia de posibles duplicados no bloqueante.
- Tras guardar, confirmación y apertura de la ficha completa.

### UX-06 — Identidad visual y diseño responsivo

El cierre aprobado especifica **minimalismo industrial, tema claro y diseño responsivo**, con el color como protagonista. La identidad queda definida conceptualmente. Espaciados, tamaños, tipografía definitiva y puntos de ruptura se ajustarán al construir y probar la interfaz; no hay que presentarlos como valores exactos ya aprobados.

ET-06 aprueba CSS de Svelte con variables de diseño, iconografía Lucide y validación Zod. No se incorpora un framework visual completo al MVP.

[CF-25](https://github.com/Quethzel/ControlFil/issues/30) amplía la apariencia a Claro, Oscuro y Automático. Los tokens en `src/lib/styles/app.css` definen la interfaz para ambas paletas. El documento aplica la elección manual antes de cargar los estilos y CSS sigue el tema del sistema cuando no hay una elección manual. Las muestras siguen usando directamente el HEX del catálogo.

ET-01 establece una web responsiva preparada para una futura PWA instalable. La instalación puede quedar fuera del MVP; no se contemplan aplicaciones nativas independientes ni funcionamiento offline del catálogo en esta versión.

## 5. Respaldos — AF-06 y AT-02

- Exportación manual JSON completa y versionada: catálogo, relaciones, metadatos y contador de numeración.
- Excluir contraseñas, sesiones y secretos.
- Restauración de **reemplazo completo**, no fusión. Validar compatibilidad, presentar resumen, pedir confirmación explícita y ejecutar atómicamente.
- Mantener continuidad de `FIL-###` al restaurar; no deducirla solo de los registros presentes.
- Respaldos automáticos y recuperación de infraestructura fuera del MVP de la aplicación.

## 6. Organización de código — AT-01

Un repositorio SvelteKit. `src/routes` para páginas y sus operaciones; `src/lib/components` y `styles` para interfaz; `schemas` para validaciones compartidas; `server/db`, `filaments`, `catalogs`, `search`, `auth` y `backup` para lógica privada. Migraciones en `drizzle/`. Sin separación en proyectos frontend/backend ni repositorios genéricos adicionales.

## 7. Detalles que siguen abiertos

- Formato exacto del ID técnico y unidad concreta de las marcas UTC: decisiones de implementación, respetando persistencia e inmutabilidad.
- Tipografía, medidas y puntos de ruptura definitivos: previstos para ajuste durante construcción, no requisitos faltantes que obliguen a rediseñar el producto.
- Revisar la interacción entre el campo «Disponible» del formulario compartido (UX-05) y el cambio de disponibilidad reservado a ficha completa (UX-04) al implementar edición. No introducir silenciosamente un segundo control de cambio fuera de la ficha.
- Etiqueta física sin QR durante el MVP: imprimir FIL-###, nombre comercial y material y comprobar la búsqueda manual en Filbase. No exigir URL/dominio/IP fijo para la etiqueta. Los QR solo podrán reevaluarse en una versión futura, sin compromiso actual.
- Verificar compatibilidad real de las dependencias en Linux ARM64.
- La evidencia recuperada permite continuar con el esquema y el catálogo. Este documento no declara cerrados todos los requisitos funcionales ni todos los Issues del Hito 1.
