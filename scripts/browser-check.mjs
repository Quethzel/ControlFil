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
	const catalog = page.getByRole('main', { name: 'Catálogo' });

	const firestoreRequests = `http://${address(firestore)}/**`;
	const pendingCatalog = Promise.withResolvers();
	const delayCatalog = async (route) => {
		await pendingCatalog.promise;
		await route.continue();
	};
	await page.route(firestoreRequests, delayCatalog);
	await page.goto(origin);
	await catalog.getByRole('status').filter({ hasText: 'Cargando catálogo…' }).waitFor();
	pendingCatalog.resolve();
	await page.unroute(firestoreRequests, delayCatalog);
	await page.getByText('Todavía no hay filamentos registrados', { exact: false }).waitFor();
	assert.equal(page.url(), origin + '/');
	assert.equal(await page.title(), 'FILBASE');
	assert.equal(await button('Continuar con Google').count(), 0);
	assert.equal(await link('Nuevo filamento').count(), 0);
	assert.equal(await catalog.getByRole('heading', { name: 'Catálogo', level: 1 }).count(), 1);
	assert.equal(
		await heading('Catálogo').evaluate((el) => getComputedStyle(el).clip),
		'rect(0px, 0px, 0px, 0px)'
	);
	const wordmark = link('FILBASE, catálogo');
	assert.equal((await wordmark.textContent()).trim(), 'FILBASE');
	const spacing = await wordmark.evaluate(
		(el) =>
			parseFloat(getComputedStyle(el).letterSpacing) / parseFloat(getComputedStyle(el).fontSize)
	);
	assert.ok(spacing >= 0.1 && spacing <= 0.14);
	await screenshot('inicio-claro');
	await page.goto(origin + '/acceso');
	await button('Continuar con Google').waitFor();
	await button('Explorar como invitado').waitFor();
	assert.equal(await page.title(), 'FILBASE');

	const email = 'cf34-browser@example.test';
	async function signIn({ newAccount = false } = {}) {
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
		if (newAccount) {
			await popup.getByRole('button', { name: 'Add new account' }).click();
			await popup.locator('#email-input').fill(email);
			await popup.locator('#sign-in').click();
		} else {
			await popup.getByText(email, { exact: true }).click();
		}
		return (await signedIn).json();
	}

	const { localId: uid } = await signIn({ newAccount: true });
	assert.ok(uid, 'UID de la identidad ficticia');
	await page.getByText('Esta cuenta de Google no está autorizada', { exact: false }).waitFor();
	assert.equal(new URL(page.url()).pathname, '/acceso');
	await page.goto(origin);
	await catalog.waitFor();
	await button('Cambiar modo de acceso').waitFor();
	assert.equal(await link('Nuevo filamento').count(), 0);
	await button('Cambiar modo de acceso').click();
	await button('Explorar como invitado').click();
	await page.waitForURL(origin + '/');
	await catalog.waitFor();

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
	await button('Cambiar modo de acceso').click();
	await signIn();
	await page.waitForURL(origin + '/');
	await link('Nuevo filamento').waitFor();
	await page.goto(origin);
	await catalog.waitFor();
	await link('Nuevo filamento').waitFor();
	assert.equal(await page.title(), 'FILBASE');
	await link('Configuración').click();
	await heading('Configuración de filamentos').waitFor();
	assert.equal(await page.title(), 'FILBASE');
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
	await page.getByRole('heading', { name: 'Salvia editada', exact: true, level: 1 }).waitFor();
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
	assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
	await screenshot('inicio-movil-oscuro');
	await button('Ver Coral ficticio, FIL-003').click();
	await page.getByRole('dialog').waitFor();
	assert.equal(Math.round((await page.getByRole('dialog').boundingBox()).width), 390);
	await page.keyboard.press('Escape');
	await page.getByRole('dialog').waitFor({ state: 'hidden' });
	await page.goto(origin + detail('FIL-001'));
	await heading('Salvia editada').waitFor();
	assert.equal(await page.title(), 'FILBASE');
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

	const visitor = await browser.newContext({ viewport: { width: 390, height: 844 } });
	try {
		const direct = await visitor.newPage();
		await direct.goto(origin + detail('FIL-001'));
		const name = direct.getByRole('heading', { name: 'Salvia editada', exact: true });
		await name.waitFor();
		await direct.reload();
		await name.waitFor();
		assert.equal(await direct.title(), 'FILBASE');
		assert.equal(await direct.getByRole('link', { name: 'Editar', exact: true }).count(), 0);
		await direct
			.getByRole('navigation', { name: 'Ruta de navegación' })
			.getByRole('link', { name: 'Catálogo' })
			.click();
		await direct.getByRole('main', { name: 'Catálogo' }).getByRole('searchbox').waitFor();
		assert.equal(direct.url(), origin + '/');

		const invalidFixture = `http://${address(firestore)}/v1/projects/${project}/databases/(default)/documents/manufacturers/invalid-browser-fixture`;
		const headers = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
		try {
			const response = await fetch(invalidFixture, {
				method: 'PATCH',
				headers,
				body: JSON.stringify({ fields: {} })
			});
			assert.ok(response.ok, 'El emulador acepta el documento ficticio para probar el error');
			await direct.reload();
			await direct
				.getByRole('main', { name: 'Catálogo' })
				.getByRole('alert')
				.filter({ hasText: 'No se pudo cargar el catálogo.' })
				.waitFor();
		} finally {
			assert.ok((await fetch(invalidFixture, { method: 'DELETE', headers })).ok);
		}
		await direct.getByRole('button', { name: 'Reintentar' }).click();
		await direct.getByRole('searchbox', { name: 'Buscar filamentos' }).waitFor();
	} finally {
		await visitor.close();
	}

	await authorize(true);
	await button('Cerrar sesión').click();
	await page.waitForURL(origin + '/');
	await catalog.waitFor();
	await button('Iniciar sesión').waitFor();
	assert.equal(await button('Continuar con Google').count(), 0);

	console.log(
		`Hosting en Chrome: acceso, revocación, CRUD, numeración, catálogo y PWA aprobados. Capturas: ${photos}`
	);
} finally {
	await browser.close();
}
