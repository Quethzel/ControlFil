# Decisiones de arquitectura

## Arquitectura Firebase

- SvelteKit y TypeScript sirven una SPA con `adapter-static` y Firebase Hosting tradicional. La PWA conserva en Cache Storage la página de aviso sin conexión. [Guía de despliegue y rollback](FIREBASE.md#compilación-y-despliegue-manual)
- CF-26 a CF-29 establecieron el modelo documental, la lectura pública, la administración por Google verificado con marcador por UID y las transacciones sujetas a las reglas de Firestore. [Modelo y autorización](FIREBASE.md)
- CF-30 publicó la PWA. CF-31 registró la validación del propietario. CF-32 unifica el proyecto en un solo árbol de rutas SvelteKit y retira la implementación local del repositorio. [CF-31](https://github.com/Quethzel/ControlFil/issues/37) · [CF-32](https://github.com/Quethzel/ControlFil/issues/38)

## Historial de la primera entrega

La primera implementación usó SQLite, Drizzle, sesiones locales y Docker Compose para acceso por LAN. Su código, migraciones, guías operativas y evidencias de validación se conservan en el historial de Git. [Repositorio antes de CF-32](https://github.com/Quethzel/ControlFil/tree/5c9f57002ca702576d96989cf6af6b5ea5fa2fb4) · [CF-14, respaldo JSON](https://github.com/Quethzel/ControlFil/issues/14) · [CF-16, operación de Docker](https://github.com/Quethzel/ControlFil/issues/16)

## Ajuste de formulario aprobado — 19 de noviembre de 2026

El usuario confirma búsqueda y selección en un solo control por campo y creación de valores nuevos desde ese mismo control. Al escribir un nombre sin coincidencia exacta se ofrece «Crear…»; elegirlo muestra «Nuevo» y el aviso de creación al guardar. Se retiran el botón general y el formulario auxiliar inferior. Familia depende del fabricante, incluso cuando este es nuevo. Los catálogos propuestos se resuelven/crean con el filamento en una transacción; cancelar, validación fallida o aviso de duplicado no crean valores sueltos. Se comprueban nombres nuevamente al guardar, sin distinguir mayúsculas, espacios exteriores ni representación Unicode.

## Pulido del formulario aprobado — 19 de noviembre de 2026

Tab confirma la opción activa o propone el nombre nuevo y avanza, incluida la habilitación inmediata de Familia. Se agrega × para vaciar cada selector con texto y conservar foco, sin introducirla como parada adicional de Tab. Se elimina «FIL · automático» de la vista previa de creación y se conserva el FIL real en edición. Confirmación de guardado flotante durante cuatro segundos y cierre manual, sin desplazar contenido ni reaparecer al recargar; errores y avisos que requieren decisión no se ocultan automáticamente.

## Simplificación de ficha y navegación — 19 de noviembre de 2026

Solicitud y confirmación del usuario: aviso en esquina superior derecha; switch de disponibilidad a la izquierda de Editar filamento y grupo alineado a la derecha; navegación al catálogo mediante la marca Filbase, sin enlace Catálogo. Se simplifica la ayuda de Familia y se retira el texto sobre asignación del código al crear. Confirmada expresamente la vista rápida con indicador de estado de solo lectura y switch únicamente en ficha completa. Se muestra solo Última modificación en la interfaz, conservando la fecha de creación en los datos. Se retira del footer la advertencia repetida sobre color y se mantiene su contexto en el detalle. No se modifica el modelo ni el alcance de autorización.

## Detalle compacto y footer al fondo — 19 de noviembre de 2026

Aprobado por el usuario: retirar «Ficha de filamento», renombrar la acción a «Editar» y mantener el footer al fondo de la ventana cuando el contenido es corto y después del contenido cuando la página es larga. No se fija ni superpone al contenido. El nombre del filamento ocupa el encabezado principal de la ficha, conservando su estilo visual y la jerarquía de la vista rápida.
