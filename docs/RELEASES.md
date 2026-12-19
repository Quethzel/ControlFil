# Releases de FILBASE

GitHub Actions ejecuta **Check and unit tests** para los PR hacia `main`. La publicación de una GitHub Release estable e inmutable inicia **Release to Firebase**. El workflow comprueba que el tag `vMAJOR.MINOR.PATCH` corresponde al SHA del evento, que ese commit pertenece al historial de `main` y que la versión coincide con ambos manifiestos de npm. Después ejecuta la comprobación de tipos, las pruebas unitarias, los emuladores de Firebase y Hosting, y la compilación de producción. Si todo pasa, el job de despliegue comprueba de nuevo la release, obtiene credenciales temporales por OIDC y usa Firebase CLI desde ese mismo SHA. Ejecuta `firebase deploy --only firestore:rules --project filbase --non-interactive` para la base `(default)`. Solo tras el éxito de ese paso ejecuta `firebase deploy --only hosting --project filbase --non-interactive`. El `predeploy` de Hosting vuelve a compilar y comprueba que `GCLOUD_PROJECT` coincide con `PUBLIC_FIREBASE_PROJECT_ID`.

## Guía rápida de publicación

### 1. Actualiza la versión en tu rama

Con el árbol de trabajo limpio, sustituye `1.1.1` por la versión elegida sin el prefijo `v`. El script actualiza ambos manifiestos sin crear el commit ni el tag.

```bash
VERSION=1.1.1
npm run version:set -- "$VERSION"
git diff -- package.json package-lock.json
```

Revisa el diff y confirma que ambos archivos indican la misma versión.

```bash
git add package.json package-lock.json
git commit -m "chore: bump version to $VERSION"
git push -u origin HEAD
```

Abre o actualiza el PR hacia `main`. Cuando pase **Check and unit tests**, integra el PR y copia el SHA del commit resultante en `main`.

### 2. Verifica el commit y crea el tag anotado

En la misma terminal, sustituye `SHA_APROBADO` por el SHA que copiaste. Si cambiaste de terminal, vuelve a definir `VERSION`.

```bash
git switch main
git pull --ff-only origin main
git fetch origin --tags
COMMIT=SHA_APROBADO
git merge-base --is-ancestor "$COMMIT" origin/main && echo "Commit verificado en main"
git show "$COMMIT:package.json" | head -n 8
git show "$COMMIT:package-lock.json" | head -n 14
git tag -l "v$VERSION"
```

Continúa solo si aparece la confirmación del commit, ambos manifiestos coinciden con `$VERSION` y el último comando no devuelve ningún tag.

```bash
git tag -a "v$VERSION" "$COMMIT" -m "FILBASE v$VERSION" &&
  git push origin "refs/tags/v$VERSION"
```

### 3. Publica y verifica

1. En GitHub, abre **Releases → Draft a new release**, selecciona el tag que acabas de subir y añade las notas. Publica la release como estable para iniciar el despliegue.
2. En **Actions → Release to Firebase**, confirma el tag, el SHA y el éxito de los pasos de Firestore y Hosting.
3. [Verifica la publicación en Firebase](#verificar-qué-commit-está-en-producción), comprueba la versión en FILBASE y abre una ficha mediante su URL directa.

## Configurar GitHub

1. En **Settings → General → Releases**, activa **Enable release immutability** antes de publicar la primera release automatizada. El workflow consulta la API de GitHub y exige `immutable: true`. GitHub bloquea el tag asociado y reserva su nombre incluso si se elimina la release. Conserva los tags y versiones históricas, incluida `v0.2.0`. [Releases inmutables](https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases)
2. En **Settings → Secrets and variables → Actions → Variables**, crea las variables de repositorio siguientes. La configuración del SDK web está en **Firebase Console → Configuración del proyecto → General → Tus apps**. Los identificadores de federación y los valores del SDK web son configuración pública.

   | Variable | Valor |
   | --- | --- |
   | `PUBLIC_FIREBASE_API_KEY` | `apiKey` de la app web |
   | `PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` de la app web |
   | `PUBLIC_FIREBASE_PROJECT_ID` | `filbase` |
   | `PUBLIC_FIREBASE_APP_ID` | `appId` de la app web |
   | `FIREBASE_WIF_PROVIDER` | `projects/NUMERO_DEL_PROYECTO/locations/global/workloadIdentityPools/github-filbase/providers/controlfil-release` |
   | `FIREBASE_DEPLOY_SERVICE_ACCOUNT` | `github-hosting-deploy@filbase.iam.gserviceaccount.com` |

3. Si el plan del repositorio ofrece protección de `main`, exige PR y el check **Check and unit tests** del workflow **CI**. El check estará disponible al ejecutar el primer PR. Limita los permisos de escritura del repositorio a colaboradores de confianza y restringe la creación, modificación y eliminación de tags `v*` al propietario si el plan ofrece reglas para tags. El flujo actual usa la publicación por `Quethzel` como autorización de producción y funciona sin reglas de aprobación de GitHub Environments. [Checks requeridos](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
4. Consulta **Billing and licensing → Usage** para revisar los minutos de runner Linux y **Budgets and alerts** para limitar gasto adicional en Actions, si está habilitado. Revisa también **Uso y facturación** en Firebase. El workflow usa Firebase Hosting tradicional en Spark y runners Linux estándar. [Facturación de Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions) · [Planes de Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)

## Configurar Google Cloud

El propietario o un administrador de IAM configura un pool dedicado en el proyecto `filbase`. La cuenta `github-hosting-deploy` conserva **Firebase Hosting Admin** y **API Keys Viewer**, los roles documentados para publicar Hosting con Firebase CLI. El principal federado recibe `roles/iam.workloadIdentityUser` sobre esa cuenta de servicio. Firebase CLI usa las credenciales de aplicación temporales que exporta y limpia la acción de Google. La base Firestore Standard `(default)` y el sitio predeterminado de Hosting deben existir. Ambos admiten el uso en Spark dentro de sus cuotas. La publicación selectiva de reglas y Hosting y el intercambio OIDC mediante IAM de Google Cloud no requieren pasar a Blaze ni crear claves de cuenta de servicio. El proveedor, el pool y las políticas de organización deben permitir el intercambio del token. Los cambios en la federación y en los bindings pueden tardar varios minutos en propagarse. [Federación para GitHub Actions](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines) · [Roles de Firebase Hosting](https://firebase.google.com/docs/projects/iam/roles-predefined-product#firebase-hosting-roles) · [Planes de Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)

Para una instalación nueva, ejecuta estos comandos una vez en una sesión autorizada de `gcloud`. La condición acepta tokens del repositorio y propietario identificados por sus IDs de GitHub, del usuario `Quethzel` y del archivo de workflow de release en el tag del evento. Si la federación ya está configurada, conserva ese pool, proveedor y cuenta, y continúa con la sección de permisos de reglas.

```sh
PROJECT=filbase
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
POOL=github-filbase
PROVIDER=controlfil-release
ACCOUNT=github-hosting-deploy
ACCOUNT_EMAIL="$ACCOUNT@$PROJECT.iam.gserviceaccount.com"
OIDC_CONDITION="assertion.repository_id == '1456075001' &&
  assertion.repository_owner_id == '4887841' && assertion.actor_id == '4887841' &&
  assertion.event_name == 'release' && assertion.ref_type == 'tag' &&
  assertion.ref.matches('^refs/tags/v(0|[1-9][0-9]*)[.](0|[1-9][0-9]*)[.](0|[1-9][0-9]*)$') &&
  assertion.workflow_ref == 'Quethzel/ControlFil/.github/workflows/release.yml@' + assertion.ref &&
  assertion.workflow_sha == assertion.sha"

gcloud services enable iam.googleapis.com iamcredentials.googleapis.com \
  sts.googleapis.com firebasehosting.googleapis.com --project="$PROJECT"
gcloud iam service-accounts create "$ACCOUNT" --project="$PROJECT"
gcloud projects add-iam-policy-binding "$PROJECT" \
  --member="serviceAccount:$ACCOUNT_EMAIL" --role=roles/firebasehosting.admin
gcloud projects add-iam-policy-binding "$PROJECT" \
  --member="serviceAccount:$ACCOUNT_EMAIL" --role=roles/serviceusage.apiKeysViewer

gcloud iam workload-identity-pools create "$POOL" --location=global --project="$PROJECT"
gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" \
  --location=global --workload-identity-pool="$POOL" --project="$PROJECT" \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping=google.subject=assertion.sub,attribute.repository_id=assertion.repository_id \
  --attribute-condition="$OIDC_CONDITION"
gcloud iam service-accounts add-iam-policy-binding "$ACCOUNT_EMAIL" --project="$PROJECT" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/$POOL/attribute.repository_id/1456075001"

printf 'FIREBASE_WIF_PROVIDER=projects/%s/locations/global/workloadIdentityPools/%s/providers/%s\n' \
  "$PROJECT_NUMBER" "$POOL" "$PROVIDER"
printf 'FIREBASE_DEPLOY_SERVICE_ACCOUNT=%s\n' "$ACCOUNT_EMAIL"
```

### Dar permiso para publicar reglas

Reutiliza `github-hosting-deploy` si su acceso federado está dedicado al workflow de release y coincide con la condición anterior. Ambos despliegues ya comparten commit, actor, workflow y autorización. Si la cuenta se comparte con otras automatizaciones, usa una cuenta dedicada a este workflow con los mismos permisos de Hosting y reglas. Para aislarla, limita también qué proveedor puede emitir la identidad que recibe `roles/iam.workloadIdentityUser` y ajusta `FIREBASE_DEPLOY_SERVICE_ACCOUNT` antes de la primera release coordinada.

El administrador verifica que `firestore.googleapis.com`, `firebaserules.googleapis.com` y `firebasehosting.googleapis.com` estén habilitadas en `filbase` y que `(default)` tenga reglas publicadas. Luego crea un rol personalizado de proyecto `filbaseFirestoreRulesDeployer` y lo asigna a la cuenta dedicada. La tabla recoge las operaciones que realiza Firebase CLI 15.37.0 al actualizar una publicación existente. `firebase.projects.get`, que la CLI comprueba al inicio, ya forma parte de `roles/firebasehosting.admin`. [Permisos de Firebase](https://firebase.google.com/docs/projects/iam/permissions#required_permissions) · [IAM de Firestore](https://cloud.google.com/firestore/native/docs/security/iam) · [API de Firebase Rules](https://firebase.google.com/docs/reference/rules/rest) · [Service Usage](https://cloud.google.com/service-usage/docs/access-control)

| Permiso adicional | Uso |
| --- | --- |
| `serviceusage.services.get`, `serviceusage.services.use` | Comprueba que la API de Firestore esté habilitada usando `filbase` como proyecto consumidor. |
| `datastore.databases.getMetadata` | Comprueba la existencia de `(default)`. |
| `firebaserules.rulesets.test` | Comprueba que el archivo compile. |
| `firebaserules.releases.list`, `firebaserules.rulesets.get` | Lee la publicación actual y compara el archivo con el ruleset activo. |
| `firebaserules.rulesets.create` | Carga un ruleset cuando cambia el contenido. |
| `firebaserules.releases.update` | Activa el ruleset en la publicación existente. |

```sh
PROJECT=filbase
ACCOUNT_EMAIL=github-hosting-deploy@filbase.iam.gserviceaccount.com
RULES_ROLE=filbaseFirestoreRulesDeployer
RULES_PERMISSIONS=serviceusage.services.get,serviceusage.services.use,datastore.databases.getMetadata,firebaserules.rulesets.test,firebaserules.releases.list,firebaserules.rulesets.get,firebaserules.rulesets.create,firebaserules.releases.update

gcloud services enable firestore.googleapis.com firebaserules.googleapis.com --project="$PROJECT"
gcloud iam roles create "$RULES_ROLE" --project="$PROJECT" \
  --title="FILBASE Firestore Rules Deployer" --stage=GA --permissions="$RULES_PERMISSIONS"
gcloud projects add-iam-policy-binding "$PROJECT" \
  --member="serviceAccount:$ACCOUNT_EMAIL" --role="projects/$PROJECT/roles/$RULES_ROLE"
```

Si todavía falta la publicación de reglas de `(default)`, créala como administrador durante la configuración inicial. Esa operación requiere `firebaserules.releases.create`. Firebase CLI también intenta crear la publicación si la actualización falla. Ante un error, comprueba primero que exista y que la cuenta pueda actualizarla. [Primera publicación de reglas](https://firebase.google.com/docs/firestore/security/get-started#deploying_rules)

Los permisos `firebaserules.*` de la tabla se conceden sobre el proyecto. El selector de Firebase CLI y `firebase.json` delimitan la operación de este workflow a las reglas de Firestore de `(default)`. El rol personalizado excluye borrado de releases y rulesets, escrituras de índices, acceso a documentos, creación de bases, cambios de Authentication y habilitación de APIs. La comprobación preliminar genérica de Firebase CLI 15.37.0 consulta permisos de índices incluso con `--only firestore:rules`. La CLI registra esa comprobación en modo debug y continúa. La ruta de despliegue selectivo omite las operaciones de índices. Revisa este comportamiento cuando actualices `firebase-tools`. [Comprobación IAM de la CLI](https://github.com/firebase/firebase-tools/blob/v15.37.0/src/requirePermissions.ts) · [Despliegue selectivo](https://firebase.google.com/docs/rules/manage-deploy#deploy_your_updates)

## Preparar y publicar una versión

1. El propietario elige el siguiente número **MAJOR.MINOR.PATCH**. En una rama, ejecuta `npm version <versión> --no-git-tag-version` con el árbol limpio. Revisa el cambio a `package.json` y `package-lock.json` y envíalo mediante PR. La versión del pie se incorpora durante el build. [Semantic Versioning](https://semver.org/lang/es/)
2. Tras integrar el PR, identifica el **SHA exacto** aprobado. La release ejecuta el workflow de ese commit. Para la primera publicación coordinada, comprueba que el SHA ya incluye el paso de reglas. Sustituye los valores de ejemplo y comprueba el SHA y sus manifiestos. Continúa cuando `git merge-base` devuelva éxito y el tag sea nuevo.

   ```sh
   VERSION=0.2.1
   COMMIT=SHA_APROBADO
   git fetch origin main --tags
   git merge-base --is-ancestor "$COMMIT" origin/main
   git show "$COMMIT:package.json"
   git show "$COMMIT:package-lock.json" | head -n 14
   git tag -l "v$VERSION"
   ```

3. Crea y envía el tag anotado sobre ese commit.

   ```sh
   git tag -a "v$VERSION" "$COMMIT" -m "FILBASE v$VERSION"
   git push origin "refs/tags/v$VERSION"
   ```

4. Como `Quethzel`, abre **Releases → Draft a new release**. Selecciona el tag existente, redacta o genera las notas y verifica la referencia antes de pulsar **Publish release** como versión estable. Publica una versión a la vez y comprueba el resultado antes de publicar la siguiente. GitHub permite como máximo una ejecución pendiente por grupo de concurrencia con la configuración usada aquí. Una nueva en cola puede sustituir a la pendiente. [Gestionar releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository) · [Concurrencia en Actions](https://docs.github.com/en/actions/concepts/workflows-and-actions/concurrency)

## Verificar qué commit está en producción

1. En **Actions → Release to Firebase**, abre la ejecución del tag. El resumen del job de despliegue registra tag, SHA completo y resultado de cada paso. Un fallo en validación, pruebas o compilación omite el job. Un fallo en reglas deja el paso de Hosting en `skipped`.
2. En **Firebase Console → filbase → Firestore Database → Rules**, selecciona `(default)` y coteja las reglas activas con `git show SHA_APROBADO:firestore.rules`. La confirmación de la CLI indica que Firebase aceptó la publicación. Las reglas pueden tardar hasta un minuto para consultas y listeners nuevos y hasta diez minutos para listeners activos. [Propagación de reglas](https://firebase.google.com/docs/firestore/security/get-started#deploying_rules)
3. En **Firebase Console → filbase → Hosting → Historial de versiones**, identifica la versión activa y coteja el tag y SHA con el resumen. El mensaje de la publicación incluye también el ID de ejecución e intento de Actions. Abre el sitio, verifica la versión visible y prueba una ruta pública directa. [Mensaje de despliegue](https://firebase.google.com/docs/hosting/manage-hosting-resources#add_a_comment_to_a_deploy) · [Sitio de FILBASE](https://filbase.web.app)

Cada release ejecuta el paso de reglas, incluso si el PR solo cambió Hosting. Firebase CLI 15.37.0 compila el archivo, compara nombre y contenido con las reglas activas, reutiliza el ruleset cuando coinciden y vuelve a aplicar su referencia. Esto mantiene el mismo origen para el sitio y sus reglas y corrige cambios manuales que diverjan de Git. Las releases sin cambios de reglas también dependen de la disponibilidad de la API y de los permisos del rol.

## Reintento y rollback

Firestore Rules y Hosting se publican por separado. Si la CLI falla o la ejecución se interrumpe, verifica ambos recursos activos en consola antes de actuar. La API pudo aceptar una operación antes de que terminara el paso. Si las reglas nuevas están activas mientras sigue el sitio anterior, sus escrituras pueden fallar. En v1.0.0 afecta a las altas, bajas y ediciones de filamentos que cambian los campos usados para detectar duplicados. Tras publicar Hosting y mientras se propagan las reglas, verifica el acceso y recarga las pestañas administrativas. [Compatibilidad de la nueva revisión de duplicados](FIREBASE.md#integridad-de-las-escrituras)

Para completar una publicación tras un fallo transitorio o una configuración corregida, el propietario puede usar **Re-run all jobs** en la ejecución original hasta 30 días después. El reintento mantiene fijos el SHA y la referencia y repite validación, pruebas y despliegues en el mismo orden. Comprueba primero que sea la release que debe seguir activa. Si se requiere corregir el código, los manifiestos o el tag publicado, prepara la siguiente versión. [Reintentar ejecuciones en GitHub](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs)

Para volver a un par de reglas y sitio conocido como compatible, espera a que termine cualquier publicación activa y coordina una ventana de mantenimiento con el propietario. Consulta el historial de publicaciones para identificar ambos estados anteriores. Si las reglas nuevas están activas, revisa que las reglas anteriores sigan siendo seguras y compatibles con los documentos actuales. Con autorización explícita, y desde un checkout limpio del SHA anterior, ejecuta `npm exec --no -- firebase deploy --only firestore:rules --project filbase --non-interactive` con la CLI instalada para ese commit. También puedes publicar ese archivo en **Firestore Database → Rules** en `(default)`. Si también cambió el sitio, restaura la versión correspondiente mediante **Hosting → Historial de versiones → Roll back**. Revisa ambos estados, espera la propagación y verifica las rutas pública y administrativa. El rollback de Hosting solo restaura archivos y configuración del sitio. Si las reglas anteriores requieren una corrección para seguir siendo compatibles, publica una nueva versión coordinada. [Gestionar versiones de reglas](https://firebase.google.com/docs/rules/manage-deploy) · [Rollback de Firebase Hosting](https://firebase.google.com/docs/hosting/manage-hosting-resources#roll_back_to_a_previous_version_of_your_site)
