import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';

const script = resolve('scripts/validate-release.mjs');
let repo: string;
let releaseCommit: string;
let mainTip: string;
let outsideMain: string;
const published = { id: 210, tag_name: 'v1.2.3', draft: false, prerelease: false };
const apiRelease = { ...published, immutable: true, published_at: '2026-01-01T00:00:00Z' };

function git(...args: string[]) {
	return execFileSync('git', args, {
		cwd: repo,
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'pipe']
	}).trim();
}

function writeJson(file: string, value: object) {
	const path = join(repo, file);
	writeFileSync(path, JSON.stringify(value));
	return path;
}

function validate({
	release = published,
	currentRelease = { ...apiRelease, ...release },
	sha = releaseCommit,
	checkout = sha,
	event = 'release',
	action = 'published',
	ref = `refs/tags/${release.tag_name}`
} = {}) {
	git('checkout', '--detach', checkout);
	return spawnSync(process.execPath, [script], {
		cwd: repo,
		encoding: 'utf8',
		input: JSON.stringify(currentRelease),
		env: {
			...process.env,
			GITHUB_EVENT_NAME: event,
			GITHUB_EVENT_PATH: writeJson('event.json', { action, release }),
			GITHUB_REF: ref,
			GITHUB_SHA: sha
		}
	});
}

beforeAll(() => {
	repo = mkdtempSync(join(tmpdir(), 'filbase-release-'));
	git('init', '-b', 'main');
	git('config', 'user.name', 'FILBASE Test');
	git('config', 'user.email', 'test@example.invalid');
	git('config', 'commit.gpgsign', 'false');
	git('config', 'tag.gpgsign', 'false');
	writeJson('package.json', { version: '1.2.3' });
	writeJson('package-lock.json', { version: '1.2.3', packages: { '': { version: '1.2.3' } } });
	git('add', 'package.json', 'package-lock.json');
	git('commit', '-m', 'Release commit');
	releaseCommit = git('rev-parse', 'HEAD');
	git('tag', '-a', 'v1.2.3', '-m', 'Stable release');
	git('tag', 'v1.2.4');
	git('commit', '--allow-empty', '-m', 'Later main commit');
	mainTip = git('rev-parse', 'HEAD');
	writeJson('package.json', { version: '1.2.5' });
	writeJson('package-lock.json', { version: '1.2.5', packages: { '': { version: '1.2.3' } } });
	git('commit', '-am', 'Divergent root lockfile version');
	git('tag', 'v1.2.5');
	git('update-ref', 'refs/remotes/origin/main', 'HEAD');
	git('checkout', '--detach', releaseCommit);
	git('commit', '--allow-empty', '-m', 'Commit outside main');
	outsideMain = git('rev-parse', 'HEAD');
	git('tag', 'v1.2.6');
});

afterAll(() => {
	if (repo) rmSync(repo, { recursive: true, force: true });
});

it('accepts an annotated tag on the exact commit even when main has advanced', () => {
	const result = validate();
	expect(result.status, result.stderr).toBe(0);
	expect(result.stdout).toContain(releaseCommit);
});

it.each(['1.2.3', 'v01.2.3', 'v1.2.3-rc.1', 'v1.2.3+build', 'v1.2'])('rejects tag %s', (tag) => {
	const result = validate({ release: { ...published, tag_name: tag } });
	expect(result.status).toBe(1);
	expect(result.stderr).toContain('tag SemVer');
});

it.each([
	{ event: 'pull_request' },
	{ event: 'push' },
	{ action: 'edited' },
	{ release: { ...published, draft: true } },
	{ release: { ...published, prerelease: true } }
])('rejects an event other than publication of a stable release (%j)', (options) => {
	const result = validate(options);
	expect(result.status).toBe(1);
	expect(result.stderr).toContain('Release estable publicada');
});

it.each([{ immutable: false }, { published_at: '' }, { id: 211 }])(
	'rejects a current release record that fails validation (%j)',
	(changes) => {
		const result = validate({ currentRelease: { ...apiRelease, ...changes } });
		expect(result.status).toBe(1);
		expect(result.stderr).toContain('estable e inmutable');
	}
);

it('rejects mismatches between the fetched tag, event SHA and checkout', () => {
	for (const result of [validate({ sha: mainTip }), validate({ checkout: mainTip })]) {
		expect(result.status).toBe(1);
		expect(result.stderr).toContain('apuntar al mismo commit');
	}
});

it('rejects tagged commits outside main', () => {
	const result = validate({ release: { ...published, tag_name: 'v1.2.6' }, sha: outsideMain });
	expect(result.status).toBe(1);
	expect(result.stderr).toContain('historial de main');
});

it('rejects a tag version different from the manifests', () => {
	const result = validate({ release: { ...published, tag_name: 'v1.2.4' } });
	expect(result.status).toBe(1);
	expect(result.stderr).toContain('versión de package.json y package-lock.json');
});

it('rejects a lockfile whose root version differs from its top-level version', () => {
	const result = validate({
		release: { ...published, tag_name: 'v1.2.5' },
		sha: git('rev-parse', 'v1.2.5')
	});
	expect(result.status).toBe(1);
	expect(result.stderr).toContain('versión de package.json y package-lock.json');
});
