# Firebase y Emulator Suite

[CF-26](https://github.com/Quethzel/ControlFil/issues/32) prepara Cloud Firestore y Firebase Authentication en local. La aplicación que se ejecuta con `npm run dev` o Docker sigue usando SQLite. La prueba de Firebase se ejecuta desde Vitest y queda fuera de las rutas y del build de la aplicación.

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

Detén los emuladores con Ctrl+C para liberar los puertos antes de ejecutar la prueba automatizada:

```sh
npm run test:firebase
```

Este comando inicia Auth y Firestore para `demo-filbase`, ejecuta la prueba y detiene ambos servicios al terminar. Las pruebas limpian únicamente Firestore del proyecto ficticio, escriben catálogos de ejemplo y crean filamentos. Comprueban lectura desde el servidor, creaciones concurrentes, referencias inexistentes, códigos borrados y el paso de `FIL-999` a `FIL-1000`. Una identidad desechable verifica la conexión a Auth. Se comprueba que las reglas rechazan lecturas y escrituras tanto sin sesión como con esa identidad. Las operaciones exitosas usan el contexto privilegiado de `@firebase/rules-unit-testing`, disponible solo en el emulador. [Documentación del entorno de pruebas](https://firebase.google.com/docs/rules/unit-tests)

`npm test` ejecuta la suite habitual sin emuladores. Los comandos de Firebase usan siempre el proyecto ficticio y arrancan sin guardar datos entre sesiones. La cobertura de CF-26 se limita al comportamiento del emulador. Google real, cuotas, índices de producción, hosting y PWA se validarán en sus respectivos Issues. [Proyectos de demostración y conexión de Firestore](https://firebase.google.com/docs/emulator-suite/connect_firestore)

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
4. Una baja elimina el filamento y conserva el contador. Ninguna operación puede bajar o borrar el contador ni cambiar el código de un filamento existente. En CF-26, el acceso de clientes a ambos documentos está cerrado. Las futuras reglas de escritura deberán proteger estas invariantes incluso frente a escrituras directas de un cliente autenticado.

## Frontera de persistencia y camino hacia Hosting

- Actualmente, `hooks.server.ts` usa SQLite para sesiones y `+page.server.ts` y las acciones de formulario llaman a servicios de búsqueda, catálogos, filamentos y respaldos. Esos servicios usan Drizzle y `better-sqlite3` a través de `src/lib/server/db`. El adaptador Node permite ejecutar esos puntos de entrada y las dependencias nativas. Docker empaqueta la misma aplicación.
- Para Firestore, [catalog.ts](../src/lib/firebase/catalog.ts) contiene dos operaciones concretas y tipadas, lectura por código y creación transaccional. Reciben una instancia de Firestore y reutilizan la validación de filamentos y HEX. Las rutas y servicios SQLite conservan sus llamadas. Las reglas de Firestore son la frontera de autorización para las futuras rutas del navegador.
- Para pasar a Hosting tradicional, se trasladarán cargas y acciones que dependan de Node al SDK web y se retirará la dependencia del hook de sesiones de SQLite cuando las rutas tengan su reemplazo. Se conservarán componentes, estilos, validación y cálculos de color que puedan ejecutarse en el navegador.
- Una vez retiradas las dependencias de servidor de las rutas a publicar, se podrá generar HTML y recursos estáticos con `adapter-static` y un fallback de SPA. Una futura regla de Hosting servirá ese fallback al abrir directamente fichas como `/filamentos/FIL-001`. El manifiesto y el service worker se añadirán en la etapa PWA. El build de esta etapa sigue usando el adaptador Node. La elección del plan y su validación corresponden al propietario. [SvelteKit y el fallback SPA](https://svelte.dev/docs/kit/single-page-apps)

## Siguiente etapa

[CF-27](https://github.com/Quethzel/ControlFil/issues/33) introduce el flujo con Google, la autorización independiente mediante una lista administrada fuera de la app y el acceso directo de invitado de solo lectura. Las pruebas deberán comprobar que autenticarse no basta para escribir, que el invitado solo puede leer el catálogo y que un cliente no puede incorporarse a la lista de autorización. El MVP en Firestore empieza con una base vacía.
