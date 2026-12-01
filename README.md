# FILBASE

Catálogo de filamentos y muestras físicas con consulta pública y administración mediante Google autorizado. Incluye cuadrícula, tabla, búsqueda, filtros, similitud cromática OKLab, fichas compartibles por código y modo oscuro. La PWA está publicada en [Firebase Hosting](https://filbase.web.app).

## Desarrollo local

Usa la versión de Node.js indicada en `.nvmrc`, npm y Java 21 para Firestore Emulator. Puedes abrir la carpeta en VS Code y trabajar con Codex siguiendo [AGENTS.md](AGENTS.md) y el Issue asignado. Las extensiones recomendadas están en [.vscode/extensions.json](.vscode/extensions.json).

```sh
MODE=firebase-emulator npm ci
npm run firebase:emulators
```

En otra terminal, ejecuta `npm run dev` y abre [FILBASE local](http://127.0.0.1:5173/). El desarrollo usa Auth y Firestore en `127.0.0.1` con el proyecto ficticio `demo-filbase`. El catálogo local comienza vacío. La [guía de Firebase](docs/FIREBASE.md) explica cómo autorizar una identidad ficticia para probar la administración.

Para servir el build estático con el emulador de Hosting, detén los emuladores anteriores y ejecuta `npm run firebase:hosting:emulator`. Abre [Hosting local](http://127.0.0.1:5006/).

## Pruebas

La validación habitual y proporcional al riesgo comienza con:

```sh
MODE=firebase-emulator npm run check
npm test
```

Ejecuta suites adicionales cuando el alcance lo requiera:

```sh
npm run test:firebase
npm run test:hosting
```

`MODE=firebase-emulator` permite ejecutar la comprobación en un checkout limpio sin variables de producción; el comando validado sigue siendo `npm run check`. Las pruebas de Firebase corresponden a cambios en reglas, acceso, persistencia, transacciones o integridad de datos. Las de Hosting corresponden a compilación estática, rutas directas, rewrites, recursos y PWA. Los criterios de aceptación de un Issue pueden exigir suites adicionales; las releases ejecutan la validación completa antes de publicar. Libera los puertos locales antes de usar Emulator Suite. Consulta [Firebase y Emulator Suite](docs/FIREBASE.md#ejecutar-las-pruebas) y [AGENTS.md](AGENTS.md#comprobaciones-antes-de-entregar) para más detalles.

## Arquitectura y publicación

SvelteKit y TypeScript generan una aplicación estática con `adapter-static`. El navegador usa el SDK web de Firebase para Authentication y Cloud Firestore. Firestore Security Rules autorizan las operaciones y protegen los códigos FIL y las referencias de catálogo. La aplicación se sirve con Firebase Hosting tradicional.

`npm run build` genera `build-firebase/` con las variables públicas de la app web. `npm run build:emulator` genera ese mismo artefacto para `demo-filbase`. Los PR a `main` ejecutan la comprobación de tipos y las pruebas unitarias en GitHub Actions. La publicación de una GitHub Release estable e inmutable ejecuta la validación completa y publica las reglas de Firestore antes de Firebase Hosting.

La versión visible se define en `package.json` y se incorpora al compilar. El propietario decide cuándo incrementarla siguiendo SemVer. Consulta la [guía de releases](docs/RELEASES.md) para configurar OIDC, preparar una versión, verificar el commit desplegado y recuperar las reglas y Hosting.

En **Cuenta → Apariencia**, la preferencia inicial sigue el sistema. **Claro** y **Oscuro** se guardan en el navegador y se aplican también al catálogo público.

## Seguimiento e historial

- [Roadmap y backlog](PLAN_CONTROLFIL.md)
- [GitHub Project](https://github.com/users/Quethzel/projects/2)
- [Modelo y diseño aprobados](docs/MODELO_Y_DISENO_V1.md)
- [Decisiones de arquitectura](docs/DECISIONES.md)
