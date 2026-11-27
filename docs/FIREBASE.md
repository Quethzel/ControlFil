# Firebase y Emulator Suite

[CF-30](https://github.com/Quethzel/ControlFil/issues/36) prepara el catálogo y la administración de Firestore como PWA para Firebase Hosting tradicional. Las reglas y el modelo de Firebase se mantienen desde CF-26 a CF-29. `npm run dev`, `npm run build` y Docker siguen usando SQLite.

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
| Hosting (al ejecutar `firebase:hosting:emulator`) | `http://127.0.0.1:5006` |

Inicia Filbase en otra terminal.

```sh
npm run dev:firebase
```

Abre [Filbase local](http://127.0.0.1:5173/) y elige **Continuar con Google** o **Explorar como invitado**. Google abre el selector de cuentas ficticias del emulador. Firebase Auth restaura su sesión desde el navegador, donde también se guarda la elección de invitado. En una visita nueva sin filtros, `/` muestra la bienvenida hasta que se elige un modo. Las fichas como `/filamentos/FIL-001` y el catálogo con filtros se abren directamente sin sesión. Usa `/acceso` para elegir modo y `/admin/configuracion` para administrar los catálogos y elegir la apariencia. La base de demostración arranca vacía en cada ejecución.

Para probar el artefacto que sirve Hosting, detén los emuladores anteriores y ejecuta:

```sh
npm run firebase:hosting:emulator
```

Abre [Filbase en Hosting local](http://127.0.0.1:5006/). El comando genera los archivos estáticos y los sirve con las mismas rutas, rewrites y encabezados del despliegue. Esta variante usa únicamente `demo-filbase` y los emuladores en loopback, aunque exista un archivo de configuración de producción. El service worker se registra en el build estático servido por Hosting.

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
npm run test:hosting
```

El comando inicia Auth y Firestore para `demo-filbase` y los detiene al terminar. La suite limpia solo Firestore del proyecto ficticio. Las pruebas de reglas usan clientes sin sesión, con identidades de Google y con credenciales que no cumplen las condiciones del marcador. Comprueban lectura pública, protección de documentos privados y bloqueo de escrituras, incluida la autoautorización. Una identidad Google ficticia de Auth comprueba el reconocimiento, la revocación y el rechazo de escrituras REST. El contexto privilegiado prepara marcadores y datos ficticios. Las operaciones de administración y los intentos de violar las invariantes se ejecutan con clientes sujetos a las reglas. [Documentación del entorno de pruebas](https://firebase.google.com/docs/rules/unit-tests)

`npm run test:hosting` genera el build de emulador y comprueba directamente que Hosting entregue el HTML de la SPA en rutas públicas y administrativas, junto con los recursos de la PWA. `npm test` ejecuta la suite habitual sin emuladores. Las pruebas usan exclusivamente el proyecto ficticio. [Proyectos de demostración y conexión de Firestore](https://firebase.google.com/docs/emulator-suite/connect_firestore)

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

### Validación de CF-30

- `npm run check` terminó sin diagnósticos. `npm test` pasó 63 pruebas, `npm run test:firebase` pasó 19 y `npm run test:hosting` pasó 2. Compilaron el build Node y ambos builds estáticos. El build de producción se verificó con valores ficticios y mostró el aviso de Vite por el tamaño del módulo cliente de Firebase. Las pruebas del predeploy cubren destino ausente, distinto y coincidente, además de la separación de emuladores.
- El emulador de Hosting sirvió el build estático. Chromium comprobó fichas directas y recargas, URL de filtros y página, breadcrumbs, modos de acceso, sesión Google simulada, administración y revocación. Se revisaron 1440 × 900 y 390 × 844, incluida la persistencia de apariencia.
- Chromium instaló y abrió la PWA. Se comprobó el aviso sin conexión, el reintento, la activación del worker tras otra compilación y el borrado de su caché anterior. El build Node conservó el acceso, la apariencia y la administración con SQLite temporal.

## Compilación y despliegue manual

### Requisitos y configuración de Firebase Console

Usa la versión de Node.js del repositorio, npm, `npm ci` y una cuenta con acceso al proyecto Firebase y permisos para administrar Authentication, Firestore y Hosting. Las siguientes operaciones de consola requieren autorización del propietario y afectan al proyecto real.

1. Crea o selecciona el proyecto dedicado a FILBASE. En **Hosting**, prepara el sitio tradicional predeterminado y anota su dominio. Registra una app web en **Configuración del proyecto → General** y copia la configuración del SDK web. [Configurar una app web](https://firebase.google.com/docs/web/setup) · [Sitio predeterminado de Hosting](https://firebase.google.com/docs/hosting/default-site)
2. En **Authentication → Sign-in method**, habilita Google y selecciona un correo de asistencia. En **Authentication → Settings → Authorized domains**, verifica el dominio donde se abrirá FILBASE. Añade el dominio personalizado si lo usas. [Google Sign-In](https://firebase.google.com/docs/auth/web/google-signin)
3. Crea la base Cloud Firestore `(default)` de edición Standard en la región elegida por el propietario y en modo de producción. Empieza con el catálogo vacío. [Configurar Cloud Firestore](https://firebase.google.com/docs/firestore/quickstart)
4. Publica el contenido de [firestore.rules](../firestore.rules) en **Firestore Database → Rules**, o usa el comando de reglas de la sección de publicación. Comprueba que las reglas publicadas correspondan al commit que se va a desplegar. [Publicar reglas](https://firebase.google.com/docs/firestore/security/get-started)

### Compilar localmente

Copia [.env.firebase-production.example](../.env.firebase-production.example) a `.env.firebase-production.local`. Rellena `PUBLIC_FIREBASE_API_KEY`, `PUBLIC_FIREBASE_AUTH_DOMAIN`, `PUBLIC_FIREBASE_PROJECT_ID` y `PUBLIC_FIREBASE_APP_ID` con `apiKey`, `authDomain`, `projectId` y `appId` de la app web. Estos valores son públicos y se incorporan al JavaScript. Guarda las credenciales de administración fuera del repositorio y del entorno del build cliente.

```sh
cp .env.firebase-production.example .env.firebase-production.local
# Edita .env.firebase-production.local con los valores de la app web.
npm run build:firebase
```

Este comando es local. `adapter-static` genera `build-firebase/` con un `index.html` de fallback y rutas resueltas por SvelteKit en el navegador. `firebase.json` reescribe las rutas sin archivo físico a ese HTML, por lo que una recarga de ficha o de administración arranca en la misma URL. Hosting publica solo archivos estáticos. Node se usa para compilar y ejecutar la CLI. SQLite mantiene `adapter-node`, sus rutas y su salida `build/`. [Fallback de SvelteKit](https://svelte.dev/docs/kit/single-page-apps) · [Rewrites de Hosting](https://firebase.google.com/docs/hosting/full-config)

### Publicar en el proyecto real

Ejecuta estos comandos únicamente con autorización explícita. Sustituye `ID_DEL_PROYECTO` por el ID real, que puede diferir del ID del sitio de Hosting. Omite el comando de reglas si ya las publicaste desde la consola.

Al desplegar Hosting, Firebase CLI entrega al hook `predeploy` el ID del proyecto seleccionado en `GCLOUD_PROJECT`, incluso al ejecutar la CLI desde una terminal local. El hook exige ese valor y cancela el despliegue si falta o difiere de `PUBLIC_FIREBASE_PROJECT_ID`. Usa las mismas variables públicas que `npm run build:firebase` y vuelve a compilar `build-firebase/`. La compilación local y la de emuladores se pueden ejecutar sin un destino de despliegue. [Variables de los hooks de Firebase CLI](https://firebase.google.com/docs/cli?hl=es-419#environment_variables)

```sh
npx firebase login
npx firebase deploy --only firestore:rules --project ID_DEL_PROYECTO
npx firebase deploy --only hosting --project ID_DEL_PROYECTO
```

1. Abre el dominio HTTPS del sitio. Desde la bienvenida, la persona que administrará FILBASE inicia sesión con Google y recibe el aviso de cuenta sin autorización. En **Authentication → Users**, el propietario confirma la identidad y copia su UID.
2. En **Firestore Database → Data**, el propietario crea el documento `administrators/{uid}` con el campo booleano `enabled: true`. La sesión detecta el cambio. Para revocar, cambia el valor a `false` o elimina el documento. Las reglas vuelven a comprobar la autorización en cada escritura.
3. En una ventana privada, elige **Explorar como invitado** y confirma que el catálogo aparece y carece de controles administrativos. Con los registros de prueba autorizados de [CF-31](https://github.com/Quethzel/ControlFil/issues/37), abre una ficha pública directamente, recárgala, comprueba el breadcrumb con filtros y prueba un segundo Google sin marcador. Con el administrador autorizado, recarga una ruta administrativa y comprueba la sesión. Revisa la versión del pie, el modo oscuro y la instalación desde un navegador compatible. [Publicar en Firebase Hosting](https://firebase.google.com/docs/hosting/quickstart)

### PWA, actualizaciones y rollback

El manifiesto configura FILBASE como aplicación independiente con inicio y alcance en `/`. Hosting envía `Cache-Control: no-cache` para revalidar sus archivos. El service worker pide las navegaciones a la red y guarda una sola página estática de «Sin conexión» como fallback. Deja pasar los recursos del SDK, las escrituras y las peticiones del namespace reservado `/__/`. Firestore conserva su caché de memoria y Auth su persistencia de sesión habitual. Al instalar una nueva compilación, el worker precarga la página de aviso, activa el nuevo caché y borra los cachés anteriores de FILBASE. Una recarga obtiene el HTML vigente y sus módulos con hash. Las pestañas abiertas pueden seguir en la versión anterior hasta navegar o recargar.

Para volver a una versión de la web, abre **Hosting → Historial de versiones** del sitio, selecciona la versión anterior conocida y usa **Roll back**. Esto restaura los archivos y la configuración de Hosting. Verifica la versión del pie y recarga una ruta pública y otra administrativa. Si solo existe la primera publicación, aún no hay una versión web anterior. Los documentos de Firestore, sus reglas y las cuentas de Authentication quedan fuera de este procedimiento. [Historial y rollback de Hosting](https://firebase.google.com/docs/hosting/manage-hosting-resources#roll_back_to_a_previous_version_of_your_site)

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
