import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const { GITHUB_EVENT_NAME, GITHUB_EVENT_PATH, GITHUB_REF, GITHUB_SHA } = process.env;
const event = JSON.parse(readFileSync(GITHUB_EVENT_PATH, 'utf8'));
const tag = event.release?.tag_name;
const version = /^v((?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*))$/.exec(tag)?.[1];

if (
	GITHUB_EVENT_NAME !== 'release' ||
	event.action !== 'published' ||
	event.release?.draft !== false ||
	event.release?.prerelease !== false
) {
	throw new Error('Se requiere una GitHub Release estable publicada.');
}

if (!version || GITHUB_REF !== `refs/tags/${tag}`) {
	throw new Error('La referencia de la release debe ser un tag SemVer vMAJOR.MINOR.PATCH.');
}

// La API devuelve el estado actual, también en un reintento del evento original.
const release = JSON.parse(readFileSync(0, 'utf8'));
if (
	release.id !== event.release.id ||
	release.tag_name !== tag ||
	release.draft !== false ||
	release.prerelease !== false ||
	!release.published_at ||
	release.immutable !== true
) {
	throw new Error('La release debe seguir publicada como estable e inmutable en GitHub.');
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const taggedCommit = git('rev-parse', '--verify', `${GITHUB_REF}^{commit}`);
if (taggedCommit !== GITHUB_SHA || git('rev-parse', 'HEAD') !== taggedCommit) {
	throw new Error('El tag, el commit del evento y el checkout deben apuntar al mismo commit.');
}

try {
	git('merge-base', '--is-ancestor', taggedCommit, 'refs/remotes/origin/main');
} catch (error) {
	if (error.status !== 1) throw error;
	throw new Error('El commit del tag debe pertenecer al historial de main.');
}

const packageJson = JSON.parse(readFileSync('package.json', 'utf8'));
const packageLock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
if (
	[packageJson.version, packageLock.version, packageLock.packages?.['']?.version].some(
		(packageVersion) => packageVersion !== version
	)
) {
	throw new Error('El tag debe coincidir con la versión de package.json y package-lock.json.');
}

console.log(`Release validada: ${tag} (${taggedCommit}).`);
