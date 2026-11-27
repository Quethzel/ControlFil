import { defineConfig } from 'vitest/config';
import adapterNode from '@sveltejs/adapter-node';
import adapterStatic from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { loadEnv } from 'vite';
import appPackage from './package.json' with { type: 'json' };

function productionFirebaseConfig(deploy: boolean) {
	const targetProject = process.env.GCLOUD_PROJECT;
	if (deploy && !targetProject?.trim()) {
		throw new Error('Firebase CLI debe proporcionar GCLOUD_PROJECT en el hook de Hosting.');
	}

	const env = loadEnv('firebase-production', process.cwd(), 'PUBLIC_FIREBASE_');
	const config = {
		apiKey: env.PUBLIC_FIREBASE_API_KEY?.trim(),
		authDomain: env.PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
		projectId: env.PUBLIC_FIREBASE_PROJECT_ID?.trim(),
		appId: env.PUBLIC_FIREBASE_APP_ID?.trim()
	};
	if (!config.apiKey || !config.authDomain || !config.projectId || !config.appId) {
		throw new Error('Completa las variables de .env.firebase-production.example para compilar.');
	}
	if (config.projectId.startsWith('demo-')) {
		throw new Error('El build Firebase de producción requiere un proyecto Firebase real.');
	}
	if (deploy && targetProject !== config.projectId) {
		throw new Error('PUBLIC_FIREBASE_PROJECT_ID debe coincidir con el proyecto de despliegue.');
	}
	return config;
}

export default defineConfig(({ mode }) => {
	const deploy = mode === 'firebase-deploy';
	const production = mode === 'firebase-production' || deploy;
	const firebase = production || mode === 'firebase';

	return {
		define: {
			__APP_VERSION__: JSON.stringify(appPackage.version),
			__FIREBASE_CONFIG__: JSON.stringify(production ? productionFirebaseConfig(deploy) : null)
		},
		plugins: [
			sveltekit({
				compilerOptions: {
					// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},
				adapter: firebase
					? adapterStatic({ pages: 'build-firebase', fallback: 'index.html' })
					: adapterNode(),
				...(firebase && {
					files: {
						// Resolve Firebase's service worker and hooks independently of the Node build.
						src: 'src/firebase-app',
						routes: 'src/routes-firebase',
						appTemplate: 'src/app.html'
					}
				})
			})
		],
		test: {
			expect: { requireAssertions: true },
			projects: [
				{
					extends: './vite.config.ts',
					test: {
						name: 'server',
						environment: 'node',
						include: ['src/**/*.{test,spec}.{js,ts}', 'scripts/**/*.{test,spec}.{js,ts}'],
						exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
					}
				}
			]
		}
	};
});
