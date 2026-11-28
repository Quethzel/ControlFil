import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import config from '../firebase.json' with { type: 'json' };

const project = 'demo-filbase';
const { auth, firestore, hosting } = config.emulators;
const address = ({ host, port }) => {
	assert.equal(host, '127.0.0.1');
	return `${host}:${port}`;
};
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, address(auth));
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, address(firestore));

const origin = `http://${address(hosting)}`;
const photos = await mkdtemp(join(tmpdir(), 'filbase-browser-'));
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
	channel: 'chrome',
	// The Auth Emulator's popup relay uses the public Google API script.
	args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE apis.google.com']
});

try {
	const context = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		colorScheme: 'light',
		permissions: ['clipboard-read', 'clipboard-write']
	});
	context.setDefaultTimeout(10_000);
	const page = await context.newPage();
	const errors = [];
	page.on('pageerror', (error) => errors.push(error.message));
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text());
	});

	const heading = (name) => page.getByRole('heading', { name, exact: true });
	const button = (name) => page.getByRole('button', { name, exact: true });
	const link = (name) => page.getByRole('link', { name, exact: true });
	const count = (number) =>
		page
			.locator('.results-count')
			.filter({ hasText: new RegExp(`^\\s*${number}\\s+filamento${number === 1 ? '' : 's'}\\s*$`) })
			.waitFor();
	const detail = (code) => `/filamentos/${code}`;
	const screenshot = (name) => page.screenshot({ path: join(photos, name + '.png') });

	await page.goto(origin);
	await button('Explorar como invitado').click();
	await page.getByText('Todavía no hay filamentos registrados', { exact: false }).waitFor();
	assert.equal(await page.title(), 'Catálogo de filamentos · Filbase');
	await page.goto(origin + '/admin/configuracion');
	await link('Ir a acceso').click();

	const email = 'cf32-browser@example.test';
	const signedIn = context.waitForEvent('response', {
		predicate: (response) => {
			const url = new URL(response.url());
			return (
				url.host === address(auth) &&
				url.pathname.endsWith('/accounts:signInWithIdp') &&
				response.ok()
			);
		}
	});
	const popupPromise = page.waitForEvent('popup');
	await button('Continuar con Google').click();
	const popup = await popupPromise;
	await popup.getByRole('button', { name: 'Add new account' }).click();
	await popup.locator('#email-input').fill(email);
	await popup.locator('#sign-in').click();
	const { localId: uid } = await (await signedIn).json();
	assert.ok(uid, 'UID de la identidad ficticia');
	await page.getByText('Esta cuenta de Google no está autorizada', { exact: false }).waitFor();

	const marker = `http://${address(firestore)}/v1/projects/${project}/databases/(default)/documents/administrators/${encodeURIComponent(uid)}`;
	async function authorize(enabled) {
		const response = await fetch(marker, {
			method: 'PATCH',
			headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
			body: JSON.stringify({ fields: { enabled: { booleanValue: enabled } } })
		});
		assert.ok(response.ok, 'Solo el emulador prepara el marcador de esta identidad');
	}

	await authorize(true);
	await link('Configuración').click();
	await heading('Configuración de filamentos').waitFor();
	await page.reload();
	await heading('Configuración de filamentos').waitFor();
	await page.getByRole('combobox', { name: 'Apariencia' }).selectOption('dark');
	await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
	await page.reload();
	await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
	assert.equal(await page.locator('#theme:enabled').inputValue(), 'dark');

	await page.getByLabel('Nuevo fabricante').fill('Marca temporal');
	await button('Agregar').click();
	const temporary = page.getByRole('row').filter({ hasText: 'Marca temporal' });
	await temporary.getByRole('button', { name: 'Editar' }).click();
	await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Marca editada');
	await button('Guardar').click();
	const edited = page.getByRole('row').filter({ hasText: 'Marca editada' });
	page.once('dialog', (dialog) => dialog.accept());
	await edited.getByRole('button', { name: 'Eliminar' }).click();
	await edited.waitFor({ state: 'hidden' });

	async function create(name, hex, material, code) {
		await link('Nuevo filamento').click();
		await page.getByRole('textbox', { name: 'Nombre comercial del color' }).fill(name);
		for (const [label, value] of [
			['Fabricante', 'Marca de prueba'],
			['Familia', 'Serie ficticia'],
			['Material', material],
			['Acabado', 'Mate de prueba']
		]) {
			const field = page.getByRole('combobox', { name: label, exact: true });
			await field.fill(value);
			await field.press('Tab');
		}
		await page.getByRole('textbox', { name: 'Color HEX', exact: true }).fill(hex);
		await button('Guardar filamento').click();
		await page.waitForURL((url) => url.pathname === detail(code));
		await heading(name).waitFor();
	}

	await create('Salvia ficticia', '#A5B9AC', 'PLA', 'FIL-001');
	await link('Editar').click();
	await page.getByRole('textbox', { name: 'Nombre comercial del color' }).fill('Salvia editada');
	await button('Guardar filamento').click();
	await heading('Salvia editada').waitFor();
	await page.getByRole('switch', { name: 'Disponibilidad', checked: true }).press('Space');
	await page.getByRole('switch', { name: 'Disponibilidad', checked: false }).waitFor();

	await create('Coral ficticio', '#FF7000', 'PETG', 'FIL-002');
	await button('Eliminar filamento').click();
	await page.getByRole('dialog').getByRole('button', { name: 'Eliminar definitivamente' }).click();
	await count(1);
	await page.goto(origin + detail('FIL-002'));
	await heading('Filamento no encontrado').waitFor();
	await create('Coral ficticio', '#FF7000', 'PETG', 'FIL-003');

	await page.goto(origin + '/?sort=code');
	await count(2);
	await screenshot('escritorio');
	const search = page.getByRole('searchbox', { name: 'Buscar filamentos' });
	await search.fill('salvia');
	await count(1);
	await button('Ver Salvia editada, FIL-001').click();
	const quickView = page.getByRole('dialog');
	await quickView.getByRole('button', { name: 'Copiar HEX' }).click();
	assert.equal(await page.evaluate(() => navigator.clipboard.readText()), '#A5B9AC');
	await quickView.getByRole('link', { name: 'Ver ficha completa' }).click();
	await heading('Salvia editada').waitFor();
	await page
		.getByRole('navigation', { name: 'Ruta de navegación' })
		.getByRole('link', { name: 'Catálogo' })
		.click();
	await count(1);
	assert.equal(await search.inputValue(), 'salvia');

	await search.fill('');
	await count(2);
	await button('Filtros').click();
	await page.getByRole('checkbox', { name: 'PETG', exact: true }).check();
	await count(1);
	await button('Ver tabla').click();
	assert.match(await page.locator('tbody').innerText(), /Coral ficticio/);
	await button('Limpiar filtros').click();
	await count(2);
	await button('Buscar por color').click();
	await page.getByRole('textbox', { name: 'Color HEX', exact: true }).fill('#FF7000');
	await page.waitForURL((url) => url.searchParams.get('color') === '#FF7000');
	assert.match(await page.locator('tbody tr').first().innerText(), /Coral ficticio/);
	await search.fill('inexistente');
	await heading('Sin coincidencias').waitFor();
	await button('Mostrar todos los filamentos').click();
	await count(2);

	await page.setViewportSize({ width: 390, height: 844 });
	await button('Ver Coral ficticio, FIL-003').click();
	await page.getByRole('dialog').waitFor();
	assert.equal(Math.round((await page.getByRole('dialog').boundingBox()).width), 390);
	await page.keyboard.press('Escape');
	await page.getByRole('dialog').waitFor({ state: 'hidden' });
	await page.goto(origin + detail('FIL-001'));
	await heading('Salvia editada').waitFor();
	assert.equal(await page.title(), 'FIL-001 · Filbase');
	assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
	await screenshot('movil');

	await page.goto(origin + '/admin/filamentos/FIL-001');
	await heading('Editar FIL-001').waitFor();
	await authorize(false);
	await link('Ir a acceso').waitFor();
	await page.goto(origin + detail('FIL-001'));
	await heading('Salvia editada').waitFor();
	assert.equal(await link('Editar').count(), 0);
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	assert.deepEqual(errors, [], 'La aplicación cargó e interactuó sin errores de consola');

	await context.setOffline(true);
	await page.reload();
	await heading('Sin conexión').waitFor();
	await screenshot('sin-conexion');
	await context.setOffline(false);
	await button('Reintentar').click();
	await heading('Salvia editada').waitFor();

	console.log(
		`Hosting en Chrome: acceso, revocación, CRUD, numeración, catálogo y PWA aprobados. Capturas: ${photos}`
	);
} finally {
	await browser.close();
}
