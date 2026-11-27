# Administración local heredada

Esta guía aplica a la cuenta y las sesiones sobre SQLite. El acceso con Google y el modo invitado de Firebase se trabajan en [CF-27](https://github.com/Quethzel/ControlFil/issues/33).

La administración usa la misma base que el catálogo. Para tus filamentos reales utiliza `data/controlfil.db`; los registros ficticios permanecen en `data/demo.db`. Cada base tiene su propia cuenta.

## Primera cuenta

Detén el servidor si está ejecutándose y abre una terminal en el repositorio:

```sh
npm run db:migrate
npm run admin:setup
npm run dev
```

Abre el enlace privado que imprimió `admin:setup`, confirma o cambia el usuario inicial `admin` y crea una contraseña de 12 a 200 caracteres. En Administración, inicia sesión con ambos datos. El enlace caduca a los 30 minutos, solo permite la primera cuenta y no se almacena en texto claro. Volver a ejecutar el comando antes de crearla invalida el enlace anterior. Si la cuenta ya existe, el comando no la sustituye ni cambia su contraseña.

El enlace utiliza `http://localhost:5173` por defecto. Si el servidor está en otra dirección, genera el enlace con `SETUP_ORIGIN=http://127.0.0.1:5180 npm run admin:setup`, ajustando dirección y puerto. No se guardan contraseñas en `.env` ni se crean credenciales universales. El usuario elige su contraseña; las pruebas no crean la cuenta real.

Para usar datos reales, no inicies el servidor con `DATABASE_PATH=./data/demo.db DEMO_MODE=true`. Si tienes `.env`, verifica que `DATABASE_PATH=./data/controlfil.db` y `DEMO_MODE=false`.

## Cargar filamentos

1. Entra a Configuración y crea fabricantes, familias, materiales y acabados. También puedes proponerlos desde cada selector de «Nuevo filamento»: escribe el nombre y elige «Crear…». El badge «Nuevo» indica que se creará al guardar el filamento; cancelar o fallar la validación no deja valores sueltos.
2. Abre Nuevo filamento. En un único control por campo, busca/elige fabricante, una familia de ese fabricante, material y acabado, o propone un valor nuevo. Escribe el nombre del color, el HEX o color visual y opcionalmente ID externo y notas.
3. Guarda. Se asigna automáticamente el código FIL y se abre la ficha. Los posibles duplicados se advierten y necesitan confirmación; no se prohíben casos legítimos.
4. Desde la ficha puedes editar los datos y cambiar la disponibilidad. Los filamentos nuevos comienzan disponibles; la edición no incluye otro control de disponibilidad. Usa Eliminar filamento en la ficha para borrar un registro de forma definitiva. La confirmación muestra su nombre y código. El código eliminado no se reutiliza. La edición conserva el código y la fecha de creación.

Renombrar valores de catálogo actualiza sus usos globalmente. Eliminar solo está permitido si no existen familias/filamentos que los referencien. El contador muestra familias para fabricantes y filamentos para los demás catálogos.

## Acceso y sesiones

- Contraseña con Argon2id; tokens aleatorios de 256 bits, guardados como SHA-256 en SQLite.
- Cookie HttpOnly, SameSite Strict, Secure cuando el servidor usa HTTPS. El modo HTTP local es compatible con el entorno aprobado; no se han realizado pruebas de despliegue en Raspberry Pi.
- Caducidad absoluta de siete días. Salir revoca la sesión en servidor. Cambiar el usuario o la contraseña desde Configuración → Cuenta revoca todas las sesiones. Para cambiar el usuario, confirma la contraseña actual. Al iniciar sesión, el nombre admite mayúsculas o minúsculas.
- Máximo de cinco intentos de acceso por dirección en quince minutos, con contador persistente. Comprobación de origen en escrituras y autorización en rutas administrativas y disponibilidad.
- Migración aditiva `0001_living_centennial.sql`: admin_account, sessions, setup_tokens y login_attempts. No elimina ni reinicia el catálogo o la numeración FIL.

Respaldos/restauración JSON (CF-14), despliegue Docker/Raspberry Pi siguen pendientes. Esta entrega permite cargar datos reales en local; no es una versión MVP liberada.

Para actualizar una instalación existente, ejecuta `npm run db:migrate`. La migración `0002_admin_username.sql` asigna el usuario `admin` a la cuenta existente y conserva la contraseña y las sesiones.

## Si olvidaste el usuario o la contraseña

Desde la carpeta del repositorio ejecuta `npm run admin:reset-password`. El enlace privado muestra tu usuario mientras esté vigente. Si necesitas cambiar la contraseña, elige una nueva ahí mismo. El enlace caduca en 30 minutos, es de un solo uso y generar otro invalida el anterior. No se necesita conocer la contraseña anterior; solo se puede generar desde la terminal del equipo con acceso a la base. La cuenta y el catálogo se conservan. Al guardar se revocan todas las sesiones y se limpia el bloqueo de intentos de acceso.

El comando debe utilizar la misma DATABASE_PATH que el servidor. Para la demostración: `DATABASE_PATH=./data/demo.db npm run admin:reset-password`. Para otra dirección del servidor utiliza SETUP_ORIGIN. Generar el enlace no modifica la contraseña hasta que se guarda una nueva.

## Atajos y confirmaciones del formulario

Tab confirma la opción resaltada con las flechas o propone el nombre nuevo escrito y pasa al siguiente campo. La × vacía el selector y conserva el foco; en Fabricante también limpia Familia. La vista previa de creación no muestra un código provisional, y la edición conserva el FIL real. «Filamento guardado» aparece como aviso flotante durante cuatro segundos, se puede cerrar y no vuelve al recargar. Los errores y las decisiones de duplicados siguen visibles hasta resolverlos.

## Ficha, estado y navegación

Filbase en la cabecera siempre lleva al catálogo; se retira el enlace Catálogo del menú. En la ficha completa, el switch Disponible/No disponible se sitúa a la izquierda de Editar filamento, alineados a la derecha. Solo una sesión administrativa puede cambiarlo; se bloquea mientras guarda y conserva el estado anterior si falla la conexión. La vista rápida y la ficha pública usan un indicador de solo lectura.

Los avisos de guardado aparecen arriba a la derecha, duran cuatro segundos y permiten cierre manual. La ficha muestra Última modificación; la fecha de creación permanece almacenada y no se elimina. El formulario omite la explicación del código automático y Familia indica «Elige primero un fabricante». El footer conserva la identificación de Filbase y elimina la leyenda repetida del color; la advertencia contextual de la muestra permanece en el detalle.
