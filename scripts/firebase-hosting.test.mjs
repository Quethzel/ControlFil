import assert from 'node:assert/strict';
import { test } from 'node:test';
import config from '../firebase.json' with { type: 'json' };

const { host, port } = config.emulators.hosting;
const origin = `http://${host}:${port}`;

async function get(path) {
	const response = await fetch(origin + path, { redirect: 'manual' });
	assert.equal(response.status, 200, path);
	return response;
}

test('Hosting sirve el mismo HTML estático para las rutas de la SPA', async () => {
	const index = await get('/');
	assert.match(index.headers.get('cache-control'), /\bno-cache\b/);
	const shell = await index.text();
	assert.deepEqual(shell.match(/<title>[^<]*<\/title>/g), ['<title>FILBASE</title>']);
	for (const path of [
		'/filamentos/FIL-001',
		'/?material=pla&page=2',
		'/acceso',
		'/admin/configuracion',
		'/admin/cuenta',
		'/admin/filamentos/nuevo',
		'/admin/filamentos/FIL-001'
	]) {
		const response = await get(path);
		assert.match(response.headers.get('content-type'), /text\/html/, path);
		assert.match(response.headers.get('cache-control'), /\bno-cache\b/, path);
		assert.equal(await response.text(), shell, path);
	}

	const entry = shell.match(/href="(\/_app\/immutable\/entry\/start\.[^"]+\.js)"/);
	assert.ok(entry, 'El HTML referencia un módulo cliente con ruta absoluta');
	assert.match((await get(entry[1])).headers.get('content-type'), /javascript/);
});

test('Hosting entrega el manifiesto, los iconos y los recursos offline', async () => {
	const response = await get('/manifest.webmanifest');
	assert.match(response.headers.get('content-type'), /(?:manifest\+)?json/);
	const manifest = await response.json();
	assert.equal(manifest.name, 'FILBASE');
	assert.equal(manifest.short_name, 'FILBASE');
	assert.equal(manifest.start_url, '/');
	assert.equal(manifest.scope, '/');
	assert.equal(manifest.display, 'standalone');
	for (const size of [192, 512]) {
		const icon = manifest.icons.find((icon) => icon.sizes === `${size}x${size}`);
		assert.ok(icon, `Icono de ${size} × ${size}`);
		const response = await get(icon.src);
		assert.equal(response.headers.get('content-type'), 'image/png');
		const png = Buffer.from(await response.arrayBuffer());
		assert.equal(png.toString('ascii', 12, 16), 'IHDR');
		assert.equal(png.readUInt32BE(16), size);
		assert.equal(png.readUInt32BE(20), size);
	}

	const worker = await get('/service-worker.js');
	assert.match(worker.headers.get('content-type'), /javascript/);
	assert.match(worker.headers.get('cache-control'), /\bno-cache\b/);
	const offline = await (await get('/offline.html')).text();
	assert.match(offline, /<title>FILBASE<\/title>/);
	assert.match(offline, /<h1>Sin conexión<\/h1>/);
});
