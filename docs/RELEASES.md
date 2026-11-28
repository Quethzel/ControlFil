# Releases de FILBASE

GitHub Actions ejecuta **Check and unit tests** para los PR hacia `main`. La publicación de una GitHub Release estable e inmutable inicia **Release to Firebase Hosting**. El workflow comprueba que el tag `vMAJOR.MINOR.PATCH` corresponde al SHA del evento, que ese commit pertenece al historial de `main` y que la versión coincide con ambos manifiestos de npm. Después ejecuta las pruebas unitarias, los emuladores de Firebase y Hosting, y la compilación de producción. Si todo pasa, el job de despliegue comprueba de nuevo la release, obtiene credenciales temporales por OIDC y ejecuta Firebase CLI desde ese mismo SHA. El `predeploy` de Hosting vuelve a compilar y comprueba que `GCLOUD_PROJECT` coincide con `PUBLIC_FIREBASE_PROJECT_ID`.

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

El propietario o un administrador de IAM configura un pool dedicado en el proyecto `filbase`. El sitio predeterminado de Hosting debe existir y su API estar habilitada. La cuenta de despliegue recibe **Firebase Hosting Admin** y **API Keys Viewer**, los roles documentados para publicar con Firebase CLI. El principal federado recibe `roles/iam.workloadIdentityUser` solo sobre esa cuenta de servicio. Firebase CLI usa las credenciales de aplicación temporales que exporta la acción de Google. [Federación para GitHub Actions](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines) · [Roles de Firebase Hosting](https://firebase.google.com/docs/projects/iam/roles-predefined-product#firebase-hosting-roles)

En una sesión autorizada de `gcloud`, ejecuta estos comandos una vez. La condición acepta tokens del repositorio y propietario identificados por sus IDs de GitHub, del usuario `Quethzel` y del archivo de workflow de release en el tag del evento.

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

## Preparar y publicar una versión

1. El propietario elige el siguiente número **MAJOR.MINOR.PATCH**. En una rama, ejecuta `npm version <versión> --no-git-tag-version` con el árbol limpio. Revisa el cambio a `package.json` y `package-lock.json` y envíalo mediante PR. La versión del pie se incorpora durante el build. [Semantic Versioning](https://semver.org/lang/es/)
2. Tras integrar el PR, identifica el **SHA exacto** aprobado. Sustituye los valores de ejemplo y comprueba el SHA y sus manifiestos. Continúa cuando `git merge-base` devuelva éxito y el tag sea nuevo.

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

1. En **Actions → Release to Firebase Hosting**, abre la ejecución del tag. El resumen muestra el tag y SHA completo después de que Firebase CLI confirme el despliegue. Si falla la validación, una prueba o la compilación, el job de Hosting se omite. Si el job de Hosting falla o se interrumpe, comprueba el historial de Hosting antes de reintentar.
2. En **Firebase Console → filbase → Hosting → Historial de versiones**, identifica la versión activa y coteja el tag y SHA con el resumen. El [mensaje de la publicación](https://firebase.google.com/docs/hosting/manage-hosting-resources#add_a_comment_to_a_deploy) incluye también el ID de ejecución e intento de Actions. Abre el sitio, verifica la versión visible y prueba una ruta pública directa. [Sitio de FILBASE](https://filbase.web.app)

## Reintento y rollback

Para recuperar una ejecución por un fallo transitorio o una configuración corregida, el propietario puede usar **Re-run all jobs** en la ejecución original, hasta 30 días después. El reintento nativo mantiene fijos el SHA y la referencia del evento. El workflow vuelve a validar la release y ejecutar todas las pruebas. Antes de reintentar, revisa el historial activo de Hosting y las releases más recientes para evitar reemplazarlas accidentalmente. Si el código, los manifiestos o el tag publicado requieren una corrección, prepara la siguiente versión. [Reintentar ejecuciones en GitHub](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs)

Para restaurar una versión que ya estuvo operativa, espera a que termine cualquier ejecución de publicación y cancela las pendientes que el propietario haya decidido descartar. En **Firebase Console → filbase → Hosting → Historial de versiones**, localiza la versión anterior gracias a su tag y SHA o al registro histórico de la publicación manual. Abre el menú de esa versión, selecciona **Roll back** y confirma. Verifica la versión activa, la versión visible y las rutas directas pública y administrativa. La operación restaura archivos y configuración de Hosting. Firestore, sus reglas e índices y las cuentas de Authentication quedan intactos. [Rollback de Firebase Hosting](https://firebase.google.com/docs/hosting/manage-hosting-resources#roll_back_to_a_previous_version_of_your_site)
