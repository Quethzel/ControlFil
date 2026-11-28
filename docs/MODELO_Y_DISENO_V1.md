# Filbase — Modelo de datos y diseño aprobados V1.0

El modelo conceptual y el diseño aprobados en noviembre de 2026 son la referencia de producto. El [modelo documental de Firestore](FIREBASE.md#modelo-documental) especifica la persistencia vigente.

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

El fabricante del filamento se obtiene **mediante la familia**. La ficha obtiene ese dato a partir de la referencia de familia. En el formulario se elige primero fabricante y después una familia de ese fabricante.

Material y acabado son clasificaciones independientes de la familia. Cada filamento tiene exactamente uno de cada uno; no se deducen del nombre comercial de la familia ni se almacenan como categorías compuestas «PLA Mate».

## 2. Campos del filamento

| Campo | Regla aprobada |
|---|---|
| ID técnico | Interno, único e inmutable |
| Código FIL | Público, único, automático, secuencial e inmutable |
| Familia, material y acabado | Tres referencias obligatorias |
| Nombre del color | Nombre comercial obligatorio |
| HEX | Color principal obligatorio, normalizado a mayúsculas |
| ID externo | Opcional, editable, admite guiones y ceros iniciales |
| Disponibilidad | Booleano. Disponible por defecto |
| Notas | Opcionales |
| Creación y modificación | Fechas y horas automáticas |

### Identificadores — MI-04 y AT-02

- El filamento guarda un UUID técnico y se consulta públicamente mediante el código FIL.
- `FIL-###` tiene un mínimo de tres dígitos: después de `FIL-999` continúa `FIL-1000`.
- El código nunca cambia ni se reutiliza, aunque el filamento deje de estar disponible.
- El documento `counters/filament` gobierna la numeración.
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

- Fabricantes, materiales y acabados tienen nombres únicos en sus respectivos catálogos. El nombre de cada familia es único dentro de su fabricante.
- Los nombres se comparan sin distinguir mayúsculas según el repertorio admitido en el [modelo documental](FIREBASE.md#integridad-de-las-escrituras).
- Los valores se crean y renombran desde administración. Los cambios se reflejan globalmente en sus filamentos.
- Se impide eliminar valores en uso. La administración advierte de posibles duplicados de filamento por fabricante, familia, nombre de color e ID externo y permite confirmar el guardado.

## 4. Diseño UX/UI aprobado

### UX-01 — Navegación

- El catálogo público abre directamente en `/`, igual que las fichas y las URL con filtros. La pantalla `/acceso` permite iniciar sesión con Google o explorar como invitado.
- Consulta pública del catálogo y sus fichas, búsqueda, filtros y ordenamientos.
- No hay páginas públicas independientes de fabricantes, familias, materiales ni acabados.
- El administrador utiliza el mismo catálogo con acciones adicionales: **Nuevo filamento** y **Configuración**.
- El menú de perfil abre **Configuración de filamentos** para administrar los catálogos auxiliares y **Cuenta** para consultar los datos de Google y cambiar la apariencia. La versión de la aplicación aparece al pie.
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
- Alternar cuadrícula/tabla conserva criterios. El navegador conserva los criterios en la URL y calcula la similitud OKLab después de aplicar filtros y texto.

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

La PWA se instala desde un navegador compatible. Si la red falla al navegar, el service worker presenta una página de aviso. [PWA y actualizaciones](FIREBASE.md#pwa-actualizaciones-y-rollback)

## 5. Organización de código

Las páginas viven en `src/routes`. La interfaz usa `src/lib/components` y `src/lib/styles`; el acceso a Firestore y Auth vive en `src/lib/firebase`. Las validaciones y cálculos compartidos viven en `src/lib/schemas` y `src/lib/catalog`.

La [etiqueta física del MVP](https://github.com/Quethzel/ControlFil/issues/20) lleva el código FIL, el nombre comercial y el material. La correspondencia se comprueba con la búsqueda manual del código.
