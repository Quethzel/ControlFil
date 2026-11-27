# Firebase y Emulator Suite

[CF-26](https://github.com/Quethzel/ControlFil/issues/32) prepara Cloud Firestore y Firebase Authentication. [CF-27](https://github.com/Quethzel/ControlFil/issues/33) añade el acceso como invitado o administrador autorizado. [CF-28](https://github.com/Quethzel/ControlFil/issues/34) completa el catálogo público y las fichas en la vista previa local. `npm run dev` y Docker sirven la aplicación SQLite.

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
3. Recarga la bienvenida o vuelve a iniciar sesión para comprobar que se abre el catálogo y aparece **Administrador**. Para revocar la autorización, elimina el marcador o cambia `enabled` a `false`. La interfaz vuelve a verificarlo al cargar la sesión o cambiar el token de Firebase.

Las reglas permiten consultar únicamente el marcador propio con un token de Google y correo verificado. Los clientes carecen de permiso para listar o escribir marcadores. Guarda solo el campo `enabled` en esos documentos. El marcador indica autorización administrativa y la consulta se confirma con el servidor antes de mostrar ese modo. [Persistencia de Firebase Auth](https://firebase.google.com/docs/auth/web/auth-state-persistence) · [Autenticación con el emulador](https://firebase.google.com/docs/emulator-suite/connect_auth)

El acceso público cubre los documentos de primer nivel de `manufacturers`, `families`, `materials`, `finishes` y `filaments`. Firestore entrega documentos completos, así que los datos administrativos privados, el contador y la lista de autorizaciones viven fuera de esas colecciones. Las escrituras desde cualquier cliente, incluidos administradores autorizados, se mantienen denegadas hasta CF-29. [Reglas de seguridad de Firestore](https://firebase.google.com/docs/firestore/security/rules-conditions)

### Lecturas del catálogo y las fichas

Al abrir el catálogo se consultan en paralelo los filamentos y las cuatro colecciones de referencia. El navegador relaciona los documentos, conserva la carga en memoria durante la vida de la pestaña y aplica texto, filtros, orden y similitud OKLab antes de paginar de 12 en 12. Los criterios viajan en la URL y el breadcrumb conserva esos criterios al regresar de una ficha. Recargar la página crea una nueva carga. Si la carga falla, **Reintentar** vuelve a consultar Firestore.

| Operación | Lecturas |
| --- | --- |
| Abrir o recargar el catálogo | Cinco consultas. Se recibe un documento por cada filamento y cada entrada de referencia. Una consulta vacía cuenta como una lectura mínima en la facturación de Firestore. |
| Buscar, filtrar, ordenar, paginar, cambiar vista, abrir una ficha desde el catálogo o regresar | Cero consultas adicionales. |
| Abrir directamente una ficha existente sin el catálogo en memoria | Un documento de filamento y cuatro referencias. |
| Abrir directamente un código inexistente con formato válido | Una consulta por documento. Un código que no cumple el formato se resuelve en el navegador. |

La carga inicial crece con la suma de los documentos públicos. Para el volumen esperado evita repetir cada nombre de referencia por filamento en Firestore y conserva el orden global de similitud. El catálogo puede quedar desactualizado hasta recargar la pestaña. CF-29 deberá refrescar la carga después de una escritura confirmada para mostrar los cambios en la misma sesión. [Facturación de lecturas de Firestore](https://firebase.google.com/docs/firestore/pricing#reads-writes-deletes)

### Ejecutar las pruebas

Detén los emuladores con Ctrl+C para liberar los puertos y ejecuta la suite.

```sh
npm run test:firebase
```

El comando inicia Auth y Firestore para `demo-filbase` y los detiene al terminar. La suite limpia solo Firestore del proyecto ficticio. Las pruebas de reglas usan clientes sin sesión, con identidades de Google y con credenciales que no cumplen las condiciones del marcador. Comprueban lectura pública, protección de documentos privados y bloqueo de escrituras, incluida la autoautorización. Una identidad Google ficticia de Auth comprueba el reconocimiento y la revocación. El contexto privilegiado prepara los datos de prueba y prueba de forma aislada la transacción de CF-26, que incluye concurrencia, referencias inválidas y numeración. [Documentación del entorno de pruebas](https://firebase.google.com/docs/rules/unit-tests)

`npm test` ejecuta la suite habitual sin emuladores. Las pruebas de Firebase usan exclusivamente el proyecto ficticio. Google real, cuotas, índices de producción, Hosting y PWA corresponden a etapas posteriores. [Proyectos de demostración y conexión de Firestore](https://firebase.google.com/docs/emulator-suite/connect_firestore)

### Validación de CF-27

- `npm run check` terminó sin diagnósticos, `npm test` pasó 57 pruebas y `npm run test:firebase` pasó 9. El build Node terminó con un aviso de Vite por el tamaño del módulo cliente de Firebase.
- En Chromium se verificaron el selector de Google simulado, el aviso de cuenta sin autorización, la persistencia de sesión, el cierre de sesión entre pestañas y la preferencia de invitado. También se comprobaron los estados de carga, catálogo vacío, ficha inexistente y reintento tras un error, con ventanas de 1440 × 900 y 390 × 844 y la ficha móvil en modo oscuro.
- El build Node respondió en `/health`, sirvió el catálogo y el acceso administrativo usando una base SQLite temporal, y devolvió 404 en las rutas de Firebase.

### Validación de CF-28

- En Chromium, con 14 filamentos y ocho referencias ficticias, el listado emitió cinco consultas que devolvieron 22 documentos. Cambiar texto, filtros, orden, color, vista o página y volver de una ficha no emitió más consultas. Una ficha abierta en frío emitió cinco consultas por documento y un código ausente de formato válido emitió una. Se contó la incorporación de cada destino de consulta del SDK en la red del navegador contra el emulador.
- Se revisaron escritorio (1440 × 900) y móvil (390 × 844) con temas claro y oscuro. Se verificaron tabla, cuadrícula, vista rápida, ficha directa sin sesión, regreso con filtros, carga, vacío, ausencia y reintento tras reparar una referencia ficticia.
- El build Node sirvió el catálogo, la búsqueda, la ficha y el acceso administrativo de SQLite con una base temporal de demostración.

## Modelo documental

Los catálogos usan identificadores de documento estables y referencias mediante campos de texto. Los tipos están en [model.ts](../src/lib/firebase/model.ts).

| Documento | Campos | Relaciones e invariantes |
| --- | --- | --- |
| `manufacturers/{manufacturerId}` | `name` | Nombre único entre fabricantes. |
| `families/{familyId}` | `name`, `manufacturerId` | Fabricante obligatorio. Nombre único dentro de ese fabricante. |
| `materials/{materialId}` | `name` | Nombre único entre materiales. |
| `finishes/{finishId}` | `name` | Nombre único entre acabados. |
| `filaments/{code}` | `id`, `familyId`, `materialId`, `finishId`, `colorName`, `hexColor`, `externalId`, `available`, `notes`, `createdAt`, `updatedAt` | Familia, material y acabado obligatorios e independientes. El fabricante se obtiene desde la familia. El código público es el identificador del documento y el campo `id` conserva el identificador técnico UUID. |
| `counters/filament` | `lastValue` | Último número asignado. Entero seguro y monotónico. Al crear el primer filamento se parte de cero. |

Los nombres de catálogo se comparan con NFC, sin espacios exteriores y sin distinguir mayúsculas, igual que en SQLite. El código y el UUID son inmutables. El HEX se almacena en mayúsculas; ID externo y notas pueden ser nulos. Los nuevos registros están disponibles por defecto y las fechas utilizan la marca de tiempo del servidor de Firestore.

Firestore no aporta claves foráneas ni unicidad por nombre. Las futuras operaciones de catálogo deberán aplicar la unicidad incluso con escrituras concurrentes, conservar los identificadores al renombrar y rechazar borrar referencias en uso. CF-26 escribe los catálogos de prueba desde el entorno de pruebas y comprueba sus referencias al crear un filamento. La detección de posibles duplicados de filamento pertenece al flujo de aplicación y conserva el comportamiento de aviso del modelo V1.

### Asignación de códigos FIL

1. Una transacción lee el contador y las referencias de familia, fabricante, material y acabado.
2. Calcula `lastValue + 1`, genera el código canónico con al menos tres dígitos y verifica que el documento correspondiente esté libre.
3. Crea el filamento y avanza el contador en el mismo commit. Una transacción que falla no consume un código. Firestore vuelve a intentar la transacción ante cambios concurrentes de documentos leídos.
4. Una baja elimina el filamento y conserva el contador. Ninguna operación puede bajar o borrar el contador ni cambiar el código de un filamento existente. CF-27 habilita la lectura de filamentos y mantiene el contador y las escrituras cerrados a los clientes. CF-29 deberá proteger estas invariantes incluso frente a escrituras directas de un cliente autenticado.

## Frontera de persistencia y camino hacia Hosting

- Actualmente, `hooks.server.ts` usa SQLite para sesiones y `+page.server.ts` y las acciones de formulario llaman a servicios de búsqueda, catálogos, filamentos y respaldos. Esos servicios usan Drizzle y `better-sqlite3` a través de `src/lib/server/db`. El adaptador Node permite ejecutar esos puntos de entrada y las dependencias nativas. Docker empaqueta la misma aplicación.
- Para Firestore, [catalog.ts](../src/lib/firebase/catalog.ts) contiene la lectura por código y la creación transaccional de CF-26. [public-catalog.ts](../src/lib/firebase/public-catalog.ts) usa el SDK web para el listado, los filtros y las fichas. Ambos modos comparten la interfaz del catálogo, la ficha y la lógica de orden, paginación y similitud. Las reglas de Firestore son la frontera de autorización del navegador.
- Para pasar a Hosting tradicional, se trasladarán cargas y acciones que dependan de Node al SDK web y se retirará la dependencia del hook de sesiones de SQLite cuando las rutas tengan su reemplazo. Se conservarán componentes, estilos, validación y cálculos de color que puedan ejecutarse en el navegador.
- Una vez retiradas las dependencias de servidor de las rutas a publicar, se podrá generar HTML y recursos estáticos con `adapter-static` y un fallback de SPA. Una futura regla de Hosting servirá ese fallback al abrir directamente fichas como `/filamentos/FIL-001`. El manifiesto y el service worker se añadirán en la etapa PWA. El build de esta etapa sigue usando el adaptador Node. La elección del plan y su validación corresponden al propietario. [SvelteKit y el fallback SPA](https://svelte.dev/docs/kit/single-page-apps)

## Siguientes etapas

- [CF-29](https://github.com/Quethzel/ControlFil/issues/35) habilita la administración únicamente con Google verificado y un marcador activo comprobado en las reglas para cada escritura. La autorización deberá acompañarse de reglas específicas para el contador, la numeración FIL, las relaciones y las demás invariantes.
- [CF-30](https://github.com/Quethzel/ControlFil/issues/36) trasladará la entrada del catálogo a `/` según el flujo de acceso y conectará las fichas directamente a `/filamentos/[code]` en el build estático. El mapeo de la vista previa se podrá retirar, conservando redirecciones desde las URL temporales bajo `/firebase/`.
