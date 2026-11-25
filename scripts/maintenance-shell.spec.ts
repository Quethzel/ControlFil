import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

it.each([
	['backup.sh'],
	['deploy.sh', 'local'],
	['restore.sh', 'backups/test.db', '0.1.0', '--empty']
])('%s rechaza un contenedor de otro directorio antes de modificarlo', (...args) => {
	const root = mkdtempSync(join(tmpdir(), 'filbase-shell-'));
	try {
		for (const directory of ['scripts', 'data', 'backups', 'bin']) mkdirSync(join(root, directory));
		for (const script of [args[0], 'maintenance-common.sh']) {
			copyFileSync(`scripts/${script}`, join(root, 'scripts', script));
		}
		writeFileSync(join(root, '.env.docker'), '');
		writeFileSync(
			join(root, 'bin/docker'),
			`#!/bin/sh
case "$1" in
	compose)
		case "$*" in
			*" config") exit 0 ;;
			*" ps -q --all app") echo abc123 ;;
			*) exit 19 ;;
		esac ;;
	inspect) echo bind:/otra-instalacion/data ;;
	*) exit 19 ;;
esac
`,
			{ mode: 0o755 }
		);
		const result = spawnSync('sh', [join(root, 'scripts', args[0]), ...args.slice(1)], {
			encoding: 'utf8',
			env: {
				...process.env,
				FILBASE_PROJECT: 'filbase',
				FILBASE_ENV_FILE: '.env.docker',
				PATH: `${root}/bin:${process.env.PATH}`
			}
		});
		expect(result.status).toBe(1);
		expect(result.stderr).toContain('del contenedor no pertenece');
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
