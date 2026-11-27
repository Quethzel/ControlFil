import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import viteConfig from '../vite.config.js';

const projectId = 'filbase-build-check';
const configForMode = (mode: string) => viteConfig({ command: 'build', mode });

beforeEach(() => {
	vi.stubEnv('PUBLIC_FIREBASE_API_KEY', 'build-test-key');
	vi.stubEnv('PUBLIC_FIREBASE_AUTH_DOMAIN', 'filbase-build-check.invalid');
	vi.stubEnv('PUBLIC_FIREBASE_PROJECT_ID', projectId);
	vi.stubEnv('PUBLIC_FIREBASE_APP_ID', '1:123456:web:buildtest');
});

afterEach(() => vi.unstubAllEnvs());

it.each([undefined, '', '  '])('el predeploy exige un proyecto de Firebase CLI (%j)', (target) => {
	vi.stubEnv('GCLOUD_PROJECT', target);
	expect(() => configForMode('firebase-deploy')).toThrow('debe proporcionar GCLOUD_PROJECT');
});

it('el predeploy rechaza un proyecto distinto al de la app web', () => {
	vi.stubEnv('GCLOUD_PROJECT', 'filbase-other-project');
	expect(() => configForMode('firebase-deploy')).toThrow('debe coincidir');
});

it('el predeploy genera la misma configuración web que el build local para el proyecto correcto', () => {
	vi.stubEnv('GCLOUD_PROJECT', projectId);
	const deployment = configForMode('firebase-deploy').define?.__FIREBASE_CONFIG__;
	vi.stubEnv('GCLOUD_PROJECT', undefined);
	expect(deployment).toBe(configForMode('firebase-production').define?.__FIREBASE_CONFIG__);
	expect(JSON.parse(deployment)).toMatchObject({ projectId });
});

it('el build de emuladores ignora el destino y las variables de producción', () => {
	vi.stubEnv('GCLOUD_PROJECT', 'filbase-other-project');
	expect(configForMode('firebase').define?.__FIREBASE_CONFIG__).toBe('null');
});
