# Firebase y Emulator Suite

[CF-26](https://github.com/Quethzel/ControlFil/issues/32) prepara Cloud Firestore y Firebase Authentication. [CF-27](https://github.com/Quethzel/ControlFil/issues/33) añade el acceso como invitado o administrador autorizado. [CF-28](https://github.com/Quethzel/ControlFil/issues/34) completa el catálogo público y las fichas. [CF-29](https://github.com/Quethzel/ControlFil/issues/35) añade la administración a la vista previa local. `npm run dev` y Docker sirven la aplicación SQLite.

## Ejecutar en local

Usa la versión de Node.js del repositorio, npm y Java JDK 21 disponible en `PATH` o mediante `JAVA_HOME`. La CLI y el SDK se instalan desde el lockfile. La primera ejecución puede descargar binarios de Emulator Suite. El identificador `demo-filbase` y la clave ficticia del SDK están en el código y no requieren iniciar sesión en Firebase.

```sh
npm ci
npm run firebase:emulators
```

La configuración de [firebase.json](../firebase.json) limita los emuladores a la interfaz local:

| Servicio | Dirección |
| --- | --- |
| Authentication | `127.0.0.1:9099` |
| Firestore | `127.0.0.1:8080` |
| Emulator Suite UI | `http://127.0.0.1:4000` |

Inicia Filbase en otra terminal.

```sh
npm run dev:firebase
```

Abre [Filbase local](http://127.0.0.1:5173/) y elige **Continuar con Google** o **Explorar como invitado**. Google abre el selector de cuentas ficticias del emulador. Firebase Auth restaura su sesión desde el navegador, donde también se guarda la elección de invitado. El [catálogo público](http://127.0.0.1:5173/firebase/catalogo) y las fichas, por ejemplo `/filamentos/FIL-001`, se pueden abrir directamente sin sesión. Los enlaces anteriores como `/firebase/filamentos/FIL-001` siguen funcionando en la vista previa. La base de demostración arranca vacía en cada ejecución. `dev:firebase` escucha en `127.0.0.1`.

### Autorizar o revocar a un administrador

1. En la pestaña **Authentication** de Emulator Suite, localiza la cuenta ficticia de Google y copia su UID. Si aún no aparece, inicia sesión una vez desde la bienvenida para crear la identidad y comprobar el aviso de cuenta sin autorización.
2. En la pestaña **Firestore**, crea `administrators/{uid}` con un único campo booleano `enabled: true`. Usa el UID de Firebase Auth y verifica que la cuenta corresponda a la identidad de Google esperada.
3. Cuando el servidor confirma el marcador, se abre el catálogo y aparecen **Nuevo filamento** y **Configuración**. Para revocar la autorización, elimina el marcador o cambia `enabled` a `false`. Las reglas consultan el marcador en cada escritura y la interfaz observa sus cambios en la sesión activa.

Las reglas permiten consultar únicamente el marcador propio con un token de Google y correo verificado. Los clientes carecen de permiso para listar o escribir marcadores. Guarda solo el campo `enabled` en esos documentos. El marcador indica autorización administrativa y la consulta se confirma con el servidor antes de mostrar ese modo. [Persistencia de Firebase Auth](https://firebase.google.com/docs/auth/web/auth-state-persistence) · [Autenticación con el emulador](https://firebase.google.com/docs/emulator-suite/connect_auth)

El acceso público cubre los documentos de primer nivel de `manufacturers`, `families`, `materials`, `finishes` y `filaments`. Firestore entrega documentos completos, así que los datos administrativos privados, el contador y la lista de autorizaciones viven fuera de esas colecciones. Los invitados y las cuentas Google sin marcador activo tienen acceso de solo lectura. Las escrituras administrativas usan reglas específicas por operación. [Reglas de seguridad de Firestore](https://firebase.google.com/docs/firestore/security/rules-conditions)

### Administrar desde Firestore

- **Configuración** permite agregar, editar y eliminar fabricantes, familias, materiales y acabados. Muestra el número de referencias y deshabilita la baja cuando un valor está en uso.
- **Nuevo filamento** usa selectores buscables con la opción de proponer nombres. Los valores propuestos se registran en la misma transacción que el filamento. El aviso de posible duplicado compara familia, nombre del color e ID externo normalizados y permite confirmar el guardado.
- Desde la ficha se puede editar, cambiar la disponibilidad y eliminar con confirmación. La edición conserva el código, el UUID, la fecha de creación y la disponibilidad.

### Lecturas del catálogo y las fichas

Al abrir el catálogo se consultan en paralelo los filamentos y las cuatro colecciones de referencia. El navegador relaciona los documentos, conserva la carga en memoria durante la vida de la pestaña y aplica texto, filtros, orden y similitud OKLab antes de paginar de 12 en 12. Los criterios viajan en la URL y el breadcrumb conserva esos criterios al regresar de una ficha. Recargar la página crea una nueva carga. Si la carga falla, **Reintentar** vuelve a consultar Firestore.

| Operación | Lecturas |
| --- | --- |
| Abrir o recargar el catálogo | Cinco consultas. Se recibe un documento por cada filamento y cada entrada de referencia. Una consulta vacía cuenta como una lectura mínima en la facturación de Firestore. |
| Buscar, filtrar, ordenar, paginar, cambiar vista, abrir una ficha desde el catálogo o regresar | Cero consultas adicionales. |
| Abrir directamente una ficha existente sin el catálogo en memoria | Un documento de filamento y cuatro referencias. |
| Abrir directamente un código inexistente con formato válido | Una consulta por documento. Un código que no cumple el formato se resuelve en el navegador. |

La carga inicial crece con la suma de los documentos públicos. Para el volumen esperado evita repetir cada nombre de referencia por filamento en Firestore y conserva el orden global de similitud. Tras confirmar una escritura, la aplicación invalida en la pestaña las colecciones modificadas y vuelve a consultar solo esas colecciones en la siguiente carga. Los cambios realizados en otras pestañas o sesiones se ven al recargar. [Facturación de lecturas de Firestore](https://firebase.google.com/docs/firestore/pricing#reads-writes-deletes)

### Ejecutar las pruebas

Detén los emuladores con Ctrl+C para liberar los puertos y ejecuta la suite.

```sh
npm run test:firebase
```

El comando inicia Auth y Firestore para `demo-filbase` y los detiene al terminar. La suite limpia solo Firestore del proyecto ficticio. Las pruebas de reglas usan clientes sin sesión, con identidades de Google y con credenciales que no cumplen las condiciones del marcador. Comprueban lectura pública, protección de documentos privados y bloqueo de escrituras, incluida la autoautorización. Una identidad Google ficticia de Auth comprueba el reconocimiento, la revocación y el rechazo de escrituras REST. El contexto privilegiado prepara marcadores y datos ficticios. Las operaciones de administración y los intentos de violar las invariantes se ejecutan con clientes sujetos a las reglas. [Documentación del entorno de pruebas](https://firebase.google.com/docs/rules/unit-tests)

`npm test` ejecuta la suite habitual sin emuladores. Las pruebas de Firebase usan exclusivamente el proyecto ficticio. Google real, cuotas, índices de producción, Hosting y PWA corresponden a etapas posteriores. [Proyectos de demostración y conexión de Firestore](https://firebase.google.com/docs/emulator-suite/connect_firestore)

### Validación de CF-27

- `npm run check` terminó sin diagnósticos, `npm test` pasó 57 pruebas y `npm run test:firebase` pasó 9. El build Node terminó con un aviso de Vite por el tamaño del módulo cliente de Firebase.
- En Chromium se verificaron el selector de Google simulado, el aviso de cuenta sin autorización, la persistencia de sesión, el cierre de sesión entre pestañas y la preferencia de invitado. También se comprobaron los estados de carga, catálogo vacío, ficha inexistente y reintento tras un error, con ventanas de 1440 × 900 y 390 × 844 y la ficha móvil en modo oscuro.
- El build Node respondió en `/health`, sirvió el catálogo y el acceso administrativo usando una base SQLite temporal, y devolvió 404 en las rutas de Firebase.

### Validación de CF-28

- En Chromium, con 14 filamentos y ocho referencias ficticias, el listado emitió cinco consultas que devolvieron 22 documentos. Cambiar texto, filtros, orden, color, vista o página y volver de una ficha no emitió más consultas. Una ficha abierta en frío emitió cinco consultas por documento y un código ausente de formato válido emitió una. Se contó la incorporación de cada destino de consulta del SDK en la red del navegador contra el emulador.
- Se revisaron escritorio (1440 × 900) y móvil (390 × 844) con temas claro y oscuro. Se verificaron tabla, cuadrícula, vista rápida, ficha directa sin sesión, regreso con filtros, carga, vacío, ausencia y reintento tras reparar una referencia ficticia.
- El build Node sirvió el catálogo, la búsqueda, la ficha y el acceso administrativo de SQLite con una base temporal de demostración.

### Validación de CF-29

- `npm run check` terminó sin diagnósticos. `npm test` pasó 57 pruebas y `npm run test:firebase` pasó 19 con las reglas reales. `npm run build` produjo el build Node con el aviso de Vite por el tamaño del módulo cliente de Firebase.
- En Chrome se verificaron el alta inline de los cuatro catálogos, el aviso y la confirmación de duplicados, la edición, el cambio de disponibilidad, la baja y la revocación durante la sesión. Se revisaron escritorio (1440 × 900, tema claro) y móvil (390 × 844, tema oscuro).
- Con SQLite temporal se comprobó el inicio de sesión heredado, el alta y edición de fabricantes y la edición y baja de un filamento en el build Node.

## Modelo documental

Los catálogos usan identificadores de documento estables y referencias mediante campos de texto. Los tipos están en [model.ts](../src/lib/firebase/model.ts).

| Documento | Campos | Relaciones e invariantes |
| --- | --- | --- |
| `manufacturers/{manufacturerId}` | `name` | Nombre único entre fabricantes. |
| `families/{familyId}` | `name`, `manufacturerId` | Fabricante obligatorio. Nombre único dentro de ese fabricante. |
| `materials/{materialId}` | `name` | Nombre único entre materiales. |
| `finishes/{finishId}` | `name` | Nombre único entre acabados. |
| `filaments/{code}` | `id`, `familyId`, `materialId`, `finishId`, `colorName`, `hexColor`, `externalId`, `available`, `notes`, `createdAt`, `updatedAt` | Familia, material y acabado obligatorios e independientes. El fabricante se obtiene desde la familia. El código público es el identificador del documento y el campo `id` conserva el identificador técnico UUID. |
| `counters/filament` | `lastValue`, `code` | El número y código canónico de la última alta. Lectura por documento para administradores. |
| `catalogNames/{tipo}/scopes/{ámbito}/entries/{clave}` | `id` | Reserva privada por nombre. El ámbito es el fabricante para familias y es común dentro de cada uno de los otros catálogos. |
| `catalogUsage/{tipo}/entries/{id}` | `count`, `childId`, `delta` | Conteo privado de referencias directas y último cambio comprobado por las reglas. |

### Integridad de las escrituras

**Numeración.** La transacción lee el contador y pasa de `lastValue` a `lastValue + 1`. Desde una base vacía genera `FIL-001` y tras `FIL-999` continúa con `FIL-1000`. Las reglas exigen que el contador apunte a un código canónico cuyo documento se cree en ese mismo commit. La creación exige a su vez que avance el contador. El cliente no puede cambiar ni borrar el contador por separado, usar un código anterior, cambiar el UUID o sustituir la fecha de creación. La baja conserva el contador. Los fallos no consumen números y la contención da lugar a un nuevo intento con datos vigentes.

**Referencias.** Las reglas de Firestore pueden leer documentos concretos con `get` y `getAfter`. No pueden consultar todos los documentos que apuntan a una referencia. Por cada familia o filamento que cambia de relación, la transacción actualiza los conteos afectados. Las reglas comprueban tanto el cambio del conteo como el de su documento dependiente. La última referencia registrada para un hijo no puede reutilizarse para una transición en la misma dirección: una transición anterior en sentido inverso habría actualizado ese registro. Para eliminar una entrada, su conteo debe ser cero y su documento, su conteo y su reserva de nombre deben desaparecer en el mismo commit. Crear inline los cuatro catálogos y mover las tres referencias de un filamento son operaciones cubiertas por pruebas con reglas activas. [Operaciones atómicas y límites de acceso de las reglas](https://firebase.google.com/docs/firestore/security/rules-conditions#access_other_documents)

**Nombres.** El formulario normaliza a NFC y recorta los bordes. Las reglas validan el nombre y calculan la reserva con minúsculas y codificación hexadecimal de UTF-8. Crear, renombrar, mover una familia a otro fabricante o eliminar actualiza la reserva en el mismo commit y mantiene el ID del documento en la edición. Como las reglas carecen de normalización NFC general, se aceptan caracteres ASCII imprimibles, el repertorio visible de Latin-1 especificado en las reglas y algunos guiones y comillas tipográficas. Esto incluye las letras acentuadas del español. El navegador normaliza entradas descompuestas que se conviertan a ese repertorio. Las reglas bloquean escrituras directas con nombres fuera del repertorio, como emojis o alfabetos que no se pueden verificar con esta estrategia. Si se requiere NFC para Unicode arbitrario, la alternativa mínima es un punto de escritura autorizado que normalice y reserve el nombre en la misma transacción. [Funciones de cadenas en Firestore Rules](https://firebase.google.com/docs/reference/rules/rules.String)

**Posibles duplicados.** Son un aviso de aplicación que el administrador puede confirmar. El SDK web consulta los filamentos de la familia antes del guardado. Dos ediciones concurrentes podrían coincidir después de la consulta. Las reglas garantizan la unicidad del código FIL y de los nombres de catálogo admitidos.

## Frontera de persistencia y camino hacia Hosting

- Actualmente, `hooks.server.ts` usa SQLite para sesiones y `+page.server.ts` y las acciones de formulario llaman a servicios de búsqueda, catálogos, filamentos y respaldos. Esos servicios usan Drizzle y `better-sqlite3` a través de `src/lib/server/db`. El adaptador Node permite ejecutar esos puntos de entrada y las dependencias nativas. Docker empaqueta la misma aplicación.
- Para Firestore, [catalog.ts](../src/lib/firebase/catalog.ts) contiene la lectura por código y [admin-filaments.ts](../src/lib/firebase/admin-filaments.ts) implementa la creación, edición, disponibilidad y baja transaccionales. [public-catalog.ts](../src/lib/firebase/public-catalog.ts) usa el SDK web para el listado, los filtros y las fichas. Ambos modos comparten la interfaz del catálogo, la ficha y la lógica de orden, paginación y similitud. Las reglas de Firestore son la frontera de autorización del navegador.
- Para pasar a Hosting tradicional, se trasladarán cargas y acciones que dependan de Node al SDK web y se retirará la dependencia del hook de sesiones de SQLite cuando las rutas tengan su reemplazo. Se conservarán componentes, estilos, validación y cálculos de color que puedan ejecutarse en el navegador.
- Una vez retiradas las dependencias de servidor de las rutas a publicar, se podrá generar HTML y recursos estáticos con `adapter-static` y un fallback de SPA. Una futura regla de Hosting servirá ese fallback al abrir directamente fichas como `/filamentos/FIL-001`. El manifiesto y el service worker se añadirán en la etapa PWA. El build de esta etapa sigue usando el adaptador Node. La elección del plan y su validación corresponden al propietario. [SvelteKit y el fallback SPA](https://svelte.dev/docs/kit/single-page-apps)

## Siguientes etapas

- [CF-30](https://github.com/Quethzel/ControlFil/issues/36) trasladará la entrada del catálogo a `/` según el flujo de acceso y conectará las fichas directamente a `/filamentos/[code]` en el build estático. El mapeo de la vista previa se podrá retirar, conservando redirecciones desde las URL temporales bajo `/firebase/`. En ese build queda pendiente comprobar la navegación directa, la sesión Google y el acceso administrativo con las reglas de Firestore.
