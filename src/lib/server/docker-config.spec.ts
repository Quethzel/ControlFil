import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(path, 'utf8');

describe('Docker production packaging', () => {
	it('builds native dependencies inside Linux and excludes host artifacts', () => {
		const dockerfile = read('Dockerfile');
		const dockerignore = read('.dockerignore');
		const runtimeStage = dockerfile.split(
			'FROM node:${NODE_VERSION}-bookworm-slim AS runtime'
		)[1];

		expect(dockerfile).toContain('FROM node:${NODE_VERSION}-bookworm-slim AS native-build-base');
		expect(dockerfile).toContain(
			'apt-get install --yes --no-install-recommends python3 make g++'
		);
		expect(dockerfile).toContain('rm -rf /var/lib/apt/lists/*');
		expect(dockerfile).toContain('FROM native-build-base AS build');
		expect(dockerfile).toContain('FROM native-build-base AS production-dependencies');
		expect(dockerfile).toContain('npm ci');
		expect(dockerfile).toContain('npm ci --omit=dev --ignore-scripts');
		expect(dockerfile).toContain('npm rebuild better-sqlite3 argon2');
		expect(dockerfile).toContain(
			'COPY --from=production-dependencies /app/node_modules ./node_modules'
		);
		expect(dockerfile).toMatch(
			/FROM node:\$\{NODE_VERSION\}-bookworm-slim AS runtime[\s\S]*USER node/
		);
		expect(runtimeStage).not.toContain('apt-get');
		expect(runtimeStage).not.toContain('npm rebuild');
		expect(dockerfile).toContain('chmod 755 /usr/local/bin/filbase-entrypoint');
		expect(dockerignore).toMatch(/^node_modules$/m);
		expect(dockerignore).toMatch(/^data$/m);
		expect(dockerignore).toMatch(/^\.env$/m);
	});

	it('requires an immutable version and persists the complete SQLite directory', () => {
		const compose = read('compose.yaml');

		expect(compose).toContain('FILBASE_VERSION:?');
		expect(compose).not.toMatch(/image:.*latest/);
		expect(compose).toContain('./data:/app/data');
		expect(compose).toContain('DATABASE_PATH: /app/data/controlfil.db');
		expect(compose).toContain('restart: unless-stopped');
		expect(compose).toContain("fetch('http://127.0.0.1:3000/health')");
	});

	it('requires an explicit LAN address and does not expose a database port', () => {
		const compose = read('compose.yaml');

		expect(compose).toContain('FILBASE_BIND_ADDRESS:?');
		expect(compose).toContain('FILBASE_ORIGIN:?');
		expect(compose).not.toMatch(/\b5432:|\b3306:|\b6379:/);
	});
});

