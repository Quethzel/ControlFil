# Firebase y Emulator Suite

FILBASE usa Cloud Firestore, Firebase Authentication con Google y Firebase Hosting tradicional. SvelteKit compila la PWA estática desde `src/routes` con `adapter-static`. Las reglas de Firestore controlan el acceso del SDK web.

## Ejecutar en local

Usa la versión de Node.js del repositorio, npm y Java JDK 21 disponible en `PATH` o mediante `JAVA_HOME`. La CLI y el SDK se instalan desde el lockfile. La primera ejecución puede descargar binarios de Emulator Suite. El identificador `demo-filbase` y la clave ficticia del SDK están en el código y no requieren iniciar sesión en Firebase.

```sh
MODE=firebase-emulator npm ci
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
npm run dev
```

Abre [FILBASE local](http://127.0.0.1:5173/) para consultar el catálogo público. Las fichas como `/filamentos/FIL-001` y el catálogo con filtros también se abren directamente sin sesión. Selecciona **Cuenta** o visita `/acceso` para elegir **Continuar con Google** o **Explorar como invitado**. Google abre el selector de cuentas ficticias del emulador. Firebase Auth restaura su sesión desde el navegador. Con acceso administrativo, el menú de perfil abre **Configuración de filamentos** (`/admin/configuracion`) y **Cuenta** (`/admin/cuenta`), donde están los datos de Google y la apariencia. La base de demostración arranca vacía en cada ejecución.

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

`npm run test:firebase` inicia Auth y Firestore para `demo-filbase` y los detiene al terminar. La suite prepara y limpia sus documentos ficticios en el emulador. Las pruebas de reglas usan clientes sin sesión, con identidades de Google y con credenciales que no cumplen las condiciones del marcador. Comprueban lectura pública, protección de documentos privados y bloqueo de escrituras, incluida la autoautorización. Una identidad Google ficticia de Auth comprueba el reconocimiento, la revocación y el rechazo de escrituras REST. El contexto privilegiado prepara marcadores y datos ficticios. Las operaciones de administración y los intentos de violar las invariantes se ejecutan con clientes sujetos a las reglas. [Documentación del entorno de pruebas](https://firebase.google.com/docs/rules/unit-tests)

`npm run test:hosting` genera el build de emulador y comprueba directamente que Hosting entregue el HTML de la SPA en rutas públicas y administrativas, junto con los recursos de la PWA. `npm test` ejecuta la suite habitual sin emuladores. Las pruebas usan exclusivamente el proyecto ficticio. [Proyectos de demostración y conexión de Firestore](https://firebase.google.com/docs/emulator-suite/connect_firestore)

Para la regresión en navegador, el [guion de Chrome](../scripts/browser-check.mjs) comprueba el catálogo responsive, el acceso Google simulado, la administración y el aviso sin conexión. Requiere Google Chrome y que Node pueda resolver Playwright, por ejemplo mediante `NODE_PATH` con la ruta de un `node_modules` que lo contenga. Arranca una sesión nueva de los emuladores para que el guion pueda crear sus datos ficticios en un catálogo vacío.

```sh
npm run build:emulator
npx firebase emulators:exec --only auth,firestore,hosting --project demo-filbase "node scripts/browser-check.mjs"
```

La [validación funcional del MVP publicado](https://github.com/Quethzel/ControlFil/issues/37) registra las comprobaciones del propietario en Firebase real.

## Compilación y despliegue manual

El flujo habitual de publicación de reglas de Firestore y Hosting se inicia con una GitHub Release. Consulta la [guía de releases](RELEASES.md) para configurar Actions y OIDC, rastrear un despliegue y reintentar una ejecución. Los pasos de esta sección sirven para la configuración inicial y operaciones manuales autorizadas.

### Requisitos y configuración de Firebase Console

Usa la versión de Node.js del repositorio, instala dependencias con `MODE=firebase-emulator npm ci` y usa una cuenta con acceso al proyecto Firebase y permisos para administrar Authentication, Firestore y Hosting. Las siguientes operaciones de consola requieren autorización del propietario y afectan al proyecto real.

1. Crea o selecciona el proyecto dedicado a FILBASE. En **Hosting**, prepara el sitio tradicional predeterminado y anota su dominio. Registra una app web en **Configuración del proyecto → General** y copia la configuración del SDK web. [Configurar una app web](https://firebase.google.com/docs/web/setup) · [Sitio predeterminado de Hosting](https://firebase.google.com/docs/hosting/default-site)
2. En **Authentication → Sign-in method**, habilita Google y selecciona un correo de asistencia. En **Authentication → Settings → Authorized domains**, verifica el dominio donde se abrirá FILBASE. Añade el dominio personalizado si lo usas. [Google Sign-In](https://firebase.google.com/docs/auth/web/google-signin)
3. Crea la base Cloud Firestore `(default)` de edición Standard en la región elegida por el propietario y en modo de producción. Empieza con el catálogo vacío. [Configurar Cloud Firestore](https://firebase.google.com/docs/firestore/quickstart)
4. Publica el contenido de [firestore.rules](../firestore.rules) en **Firestore Database → Rules**, o usa el comando de reglas de la sección de publicación. Comprueba que las reglas publicadas correspondan al commit que se va a desplegar. [Publicar reglas](https://firebase.google.com/docs/firestore/security/get-started)

### Compilar localmente

Copia [.env.firebase-production.example](../.env.firebase-production.example) a `.env.firebase-production.local`. Rellena `PUBLIC_FIREBASE_API_KEY`, `PUBLIC_FIREBASE_AUTH_DOMAIN`, `PUBLIC_FIREBASE_PROJECT_ID` y `PUBLIC_FIREBASE_APP_ID` con `apiKey`, `authDomain`, `projectId` y `appId` de la app web. Estos valores son públicos y se incorporan al JavaScript. Guarda las credenciales de administración fuera del repositorio y del entorno del build cliente.

```sh
cp .env.firebase-production.example .env.firebase-production.local
# Edita .env.firebase-production.local con los valores de la app web.
npm run build
```

Este comando es local. `adapter-static` genera `build-firebase/` con un `index.html` de fallback y rutas resueltas por SvelteKit en el navegador. `firebase.json` reescribe las rutas sin archivo físico a ese HTML, por lo que una recarga de ficha o de administración arranca en la misma URL. Hosting publica solo archivos estáticos. Node se usa para compilar y ejecutar la CLI. [Fallback de SvelteKit](https://svelte.dev/docs/kit/single-page-apps) · [Rewrites de Hosting](https://firebase.google.com/docs/hosting/full-config)

### Publicar en el proyecto real

Ejecuta estos comandos únicamente con autorización explícita. Sustituye `ID_DEL_PROYECTO` por el ID real, que puede diferir del ID del sitio de Hosting. Omite el comando de reglas si ya las publicaste desde la consola.

Al desplegar Hosting, Firebase CLI entrega a `npm run build:deploy`, ejecutado por el hook `predeploy`, el ID del proyecto seleccionado en `GCLOUD_PROJECT`, incluso al ejecutar la CLI desde una terminal local. El hook exige ese valor y cancela el despliegue si falta o difiere de `PUBLIC_FIREBASE_PROJECT_ID`. Usa las mismas variables públicas que `npm run build` y vuelve a compilar `build-firebase/`. La compilación local y la de emuladores se pueden ejecutar sin un destino de despliegue. [Variables de los hooks de Firebase CLI](https://firebase.google.com/docs/cli?hl=es-419#environment_variables)

```sh
npx firebase login
npx firebase deploy --only firestore:rules --project ID_DEL_PROYECTO
npx firebase deploy --only hosting --project ID_DEL_PROYECTO
```

1. Abre el dominio HTTPS del sitio. Desde la bienvenida, la persona que administrará FILBASE inicia sesión con Google y recibe el aviso de cuenta sin autorización. En **Authentication → Users**, el propietario confirma la identidad y copia su UID.
2. En **Firestore Database → Data**, el propietario crea el documento `administrators/{uid}` con el campo booleano `enabled: true`. La sesión detecta el cambio. Para revocar, cambia el valor a `false` o elimina el documento. Las reglas vuelven a comprobar la autorización en cada escritura.
3. En una ventana privada, abre `/` y confirma que el catálogo aparece de inmediato y carece de controles administrativos. Con los registros de prueba autorizados de [CF-31](https://github.com/Quethzel/ControlFil/issues/37), abre una ficha pública directamente, recárgala, comprueba el breadcrumb con filtros y usa **Iniciar sesión** para probar un segundo Google sin marcador. Con el administrador autorizado, recarga una ruta administrativa y comprueba la sesión. Revisa la versión del pie, el modo oscuro y la instalación desde un navegador compatible. [Publicar en Firebase Hosting](https://firebase.google.com/docs/hosting/quickstart)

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
| `filamentDuplicateState/revision` | `version`, `code` | Revisión global del conjunto de posibles duplicados. Lectura por documento para administradores. Se crea con la primera alta, baja o edición que cambie familia, nombre del color o ID externo. |
| `catalogNames/{tipo}/scopes/{ámbito}/entries/{clave}` | `id` | Reserva privada por nombre. El ámbito es el fabricante para familias y es común dentro de cada uno de los otros catálogos. |
| `catalogUsage/{tipo}/entries/{id}` | `count`, `childId`, `delta` | Conteo privado de referencias directas y último cambio comprobado por las reglas. |

### Integridad de las escrituras

**Numeración.** La transacción lee el contador y pasa de `lastValue` a `lastValue + 1`. Desde una base vacía genera `FIL-001` y tras `FIL-999` continúa con `FIL-1000`. Las reglas exigen que el contador apunte a un código canónico cuyo documento se cree en ese mismo commit. La creación exige a su vez que avance el contador. El cliente no puede cambiar ni borrar el contador por separado, usar un código anterior, cambiar el UUID o sustituir la fecha de creación. La baja conserva el contador. Los fallos no consumen números y la contención da lugar a un nuevo intento con datos vigentes.

**Referencias.** Las reglas de Firestore pueden leer documentos concretos con `get` y `getAfter`. No pueden consultar todos los documentos que apuntan a una referencia. Por cada familia o filamento que cambia de relación, la transacción actualiza los conteos afectados. Las reglas comprueban tanto el cambio del conteo como el de su documento dependiente. La última referencia registrada para un hijo no puede reutilizarse para una transición en la misma dirección: una transición anterior en sentido inverso habría actualizado ese registro. Para eliminar una entrada, su conteo debe ser cero y su documento, su conteo y su reserva de nombre deben desaparecer en el mismo commit. Crear inline los cuatro catálogos y mover las tres referencias de un filamento son operaciones cubiertas por pruebas con reglas activas. [Operaciones atómicas y límites de acceso de las reglas](https://firebase.google.com/docs/firestore/security/rules-conditions#access_other_documents)

**Nombres.** El formulario normaliza a NFC y recorta los bordes. Las reglas validan el nombre y calculan la reserva con minúsculas y codificación hexadecimal de UTF-8. Crear, renombrar, mover una familia a otro fabricante o eliminar actualiza la reserva en el mismo commit y mantiene el ID del documento en la edición. Como las reglas carecen de normalización NFC general, se aceptan caracteres ASCII imprimibles, el repertorio visible de Latin-1 especificado en las reglas y algunos guiones y comillas tipográficas. Esto incluye las letras acentuadas del español. El navegador normaliza entradas descompuestas que se conviertan a ese repertorio. Las reglas bloquean escrituras directas con nombres fuera del repertorio, como emojis o alfabetos que no se pueden verificar con esta estrategia. Si se requiere NFC para Unicode arbitrario, la alternativa mínima es un punto de escritura autorizado que normalice y reserve el nombre en la misma transacción. [Funciones de cadenas en Firestore Rules](https://firebase.google.com/docs/reference/rules/rules.String)

**Posibles duplicados.** La transacción lee la revisión antes de consultar desde el servidor los filamentos de la familia. Compara el nombre del color y el ID externo con la normalización existente. El SDK web verifica la versión del documento leído al confirmar la transacción. Si otra escritura pertinente avanza la revisión, se repite la consulta con el nuevo estado. El administrador puede confirmar el conjunto de códigos mostrado para esa combinación de familia, color e ID externo. Si aparecen otras coincidencias, el formulario conserva los valores y vuelve a pedir confirmación. [Aislamiento y contención en las transacciones de Firestore](https://firebase.google.com/docs/firestore/transaction-data-contention)

Las reglas exigen que los cambios pertinentes avancen la revisión en el mismo commit y que el avance acompañe a un cambio real del código FIL indicado. Cada commit de cliente admite un solo código FIL con cambios pertinentes. Los campos ajenos a la detección, incluida la disponibilidad, se pueden modificar sin avanzar la revisión. Las reglas comprueban la autorización y el avance de la revisión. La confirmación humana y la comparación Unicode ocurren en la aplicación. Un administrador con un cliente propio puede omitir la advertencia si respeta el protocolo de escritura. Las escrituras privilegiadas mediante IAM o Admin SDK eluden las reglas y deben respetar también el protocolo para preservar la garantía de concurrencia. [Condiciones de las reglas de Firestore](https://firebase.google.com/docs/firestore/security/rules-conditions)

Cada intento de guardar o borrar añade una lectura directa de la revisión. Las altas, las bajas y las ediciones pertinentes añaden una escritura de ese documento. Las reglas de ambas operaciones pueden requerir lecturas dependientes. Cada confirmación vuelve a consultar la familia y los reintentos por contención pueden repetir lecturas. La revisión global puede causar reintentos entre familias. La consulta pública y los cambios de disponibilidad conservan su costo de operaciones. El mecanismo usa Firestore Standard en Spark. [Facturación de Cloud Firestore](https://firebase.google.com/docs/firestore/pricing)

El workflow publica las reglas primero y luego Hosting desde el mismo commit. Recarga las pestañas administrativas tras publicar la web. Durante ese intervalo, las altas, bajas y ediciones pertinentes realizadas desde la versión anterior serán rechazadas. La nueva web requiere las nuevas reglas para leer la revisión. Los filamentos existentes se incluyen en la consulta desde el primer intento y la revisión ausente empieza en cero, así que no se requiere migración de datos. [Recuperar una publicación parcial](RELEASES.md#reintento-y-rollback)

## Código y persistencia

Las rutas y el service worker residen en `src/routes` y `src/service-worker`. [public-catalog.ts](../src/lib/firebase/public-catalog.ts) resuelve las lecturas del catálogo y las fichas, y [admin-filaments.ts](../src/lib/firebase/admin-filaments.ts) contiene las escrituras transaccionales de filamentos. El navegador aplica las validaciones Zod y los cálculos OKLab. Las reglas en [firestore.rules](../firestore.rules) hacen cumplir la autorización y las invariantes de persistencia.

`npm run dev` y `npm run build:emulator` usan los emuladores aunque exista configuración de producción. `npm run build` y el predeploy de Hosting requieren la configuración pública de la app web.
