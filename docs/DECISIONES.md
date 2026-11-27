# Decisiones de arquitectura

## Transición a Firebase — CF-26

- SvelteKit y TypeScript se mantienen. El objetivo usa Cloud Firestore, Firebase Auth con Google, Firebase Hosting tradicional y PWA.
- La app Node, SQLite, Drizzle, la autenticación local y Docker siguen operativos durante la transición. Firestore empezará vacío y el MVP Firebase prescinde de respaldos, restauraciones y tareas programadas.
- CF-26 valida el modelo y las conexiones con Emulator Suite. CF-27 abre la lectura pública del catálogo y reconoce administradores mediante un marcador por UID de Google verificado. CF-29 habilita las escrituras directas de administradores con reglas específicas y transacciones. Los nombres se limitan al repertorio que las reglas pueden verificar con NFC y comparación sin distinguir mayúsculas. El [modelo documental y la guía local](FIREBASE.md) describen la frontera de persistencia y el proceso de autorización. [Issue CF-27](https://github.com/Quethzel/ControlFil/issues/33)
- CF-30 usa un árbol de rutas Firebase cliente con `adapter-static` y fallback SPA para Hosting tradicional. La compilación SQLite conserva sus rutas y `adapter-node`. Las dos variantes comparten componentes de interfaz. La PWA conserva en Cache Storage solo una página estática para fallos de conexión. [Guía de despliegue y rollback](FIREBASE.md#compilación-y-despliegue-manual)

## Primera entrega local (histórico)

### Decisiones de la primera entrega

- SvelteKit y TypeScript; SQLite con Drizzle ORM/Kit.
- Consulta de lectura y una única cuenta administrativa.
- Argon2id, sesiones revocables persistentes de siete días y autorización en servidor.
- Similitud cromática OKLab en servidor después de aplicar filtros; orden global antes de paginar.
- Vitest para lógica crítica; pruebas manuales en computadora, iPad y teléfono.
- Docker Compose, SQLite persistente y actualizaciones manuales con respaldo.
- MVP en Raspberry Pi 4 Model B de 4 GB, Linux ARM64 y exclusivamente en red local; compatibilidad AMD64.
- Desarrollo y pruebas inicialmente en el Mac. Prueba temprana de compatibilidad en Raspberry Pi antes de finalizar el MVP.

Fuentes: [Diseñar catálogo digital](https://chatgpt.com/c/6acd2b56-e70c-83e8-bbc0-d09c295ceffa), [Implementación Hito 1](https://chatgpt.com/c/6ad028de-d2e0-83e8-9ac7-35674fde08dc) y confirmaciones de este chat.

### Modelo y diseño recuperados

La lectura conectada devolvía únicamente el tramo final. Se revisaron los mensajes anteriores mediante el navegador y se recuperaron el modelo conceptual congelado, AT-01, AT-02 y las decisiones UX-01 a UX-06. Ver [Modelo de datos y diseño V1.0](MODELO_Y_DISENO_V1.md) para campos, relaciones, restricciones, comportamiento y fuentes.

La falta de acceso al modelo y al diseño ya no bloquea su implementación. El cierre de CF-01 requiere además cotejar el conjunto de requisitos funcionales; no se ha marcado cerrado por recuperar solamente estas dos áreas.

### Alcance de la primera entrega

Base ejecutable de SvelteKit con adaptador Node, TypeScript y Vitest. Página provisional de arranque y ruta `/health` para comprobar que el servidor responde; no es el diseño final del catálogo ni una comprobación de disponibilidad de la base de datos.

Las comprobaciones de SQLite y Argon2id validan las dependencias nativas en el Mac. No sustituyen las pruebas Linux ARM64 y AMD64 ni implementan autenticación o el modelo del catálogo.

Docker no está instalado en el Mac al iniciar esta entrega. CF-03 y la validación en Raspberry Pi siguen pendientes. No se ha desplegado ni modificado la Raspberry Pi.

## Ajuste de formulario aprobado — 19 de noviembre de 2026

El usuario confirma búsqueda y selección en un solo control por campo y creación de valores nuevos desde ese mismo control. Al escribir un nombre sin coincidencia exacta se ofrece «Crear…»; elegirlo muestra «Nuevo» y el aviso de creación al guardar. Se retiran el botón general y el formulario auxiliar inferior. Familia depende del fabricante, incluso cuando este es nuevo. Los catálogos propuestos se resuelven/crean con el filamento en una transacción; cancelar, validación fallida o aviso de duplicado no crean valores sueltos. Se comprueban nombres nuevamente al guardar, sin distinguir mayúsculas, espacios exteriores ni representación Unicode.

## Pulido del formulario aprobado — 19 de noviembre de 2026

Tab confirma la opción activa o propone el nombre nuevo y avanza, incluida la habilitación inmediata de Familia. Se agrega × para vaciar cada selector con texto y conservar foco, sin introducirla como parada adicional de Tab. Se elimina «FIL · automático» de la vista previa de creación y se conserva el FIL real en edición. Confirmación de guardado flotante durante cuatro segundos y cierre manual, sin desplazar contenido ni reaparecer al recargar; errores y avisos que requieren decisión no se ocultan automáticamente.

## Simplificación de ficha y navegación — 19 de noviembre de 2026

Solicitud y confirmación del usuario: aviso en esquina superior derecha; switch de disponibilidad a la izquierda de Editar filamento y grupo alineado a la derecha; navegación al catálogo mediante la marca Filbase, sin enlace Catálogo. Se simplifica la ayuda de Familia y se retira el texto sobre asignación del código al crear. Confirmada expresamente la vista rápida con indicador de estado de solo lectura y switch únicamente en ficha completa. Se muestra solo Última modificación en la interfaz, conservando Creación en SQLite. Se retira del footer la advertencia repetida sobre color y se mantiene su contexto en el detalle. No se modifica el modelo ni el alcance de autorización.

## Detalle compacto y footer al fondo — 19 de noviembre de 2026

Aprobado por el usuario: retirar «Ficha de filamento», renombrar la acción a «Editar» y mantener el footer al fondo de la ventana cuando el contenido es corto y después del contenido cuando la página es larga. No se fija ni superpone al contenido. El nombre del filamento ocupa el encabezado principal de la ficha, conservando su estilo visual y la jerarquía de la vista rápida.
