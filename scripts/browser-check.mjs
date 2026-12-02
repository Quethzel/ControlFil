import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import config from '../firebase.json' with { type: 'json' };
import appPackage from '../package.json' with { type: 'json' };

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
		hasTouch: true,
		colorScheme: 'light',
		permissions: ['clipboard-read', 'clipboard-write']
	});
	context.setDefaultTimeout(10_000);
	const page = await context.newPage();
	const errors = [];
	const firestoreOrigin = `http://${address(firestore)}`;
	const documentPath = `/v1/projects/${project}/databases/(default)/documents`;
	const isCommit = (url) =>
		url.origin === firestoreOrigin && url.pathname === `${documentPath}:commit`;
	let expectCommitRejection = false;
	page.on('pageerror', (error) => errors.push(error.message));
	page.on('console', (message) => {
		if (
			expectCommitRejection &&
			message.text().includes('403 (Forbidden)') &&
			isCommit(new URL(message.location().url, origin))
		)
			return;
		if (message.type() === 'error') errors.push(message.text());
	});

	const heading = (name) => page.getByRole('heading', { name, exact: true });
	const button = (name) => page.getByRole('button', { name, exact: true });
	const link = (name) => page.getByRole('link', { name, exact: true });
	const addFilament = link('Nuevo filamento');
	const count = (number) =>
		page
			.locator('.results-count')
			.filter({ hasText: new RegExp(`^\\s*${number}\\s+filamento${number === 1 ? '' : 's'}\\s*$`) })
			.waitFor();
	const detail = (code) => `/filamentos/${code}`;
	const screenshot = (name) => page.screenshot({ path: join(photos, name + '.png') });
	const catalog = page.getByRole('main', { name: 'Catálogo' });
	const primaryNavigation = page.getByRole('navigation', { name: 'Principal' });
	const search = page.getByRole('searchbox', { name: 'Buscar filamentos' });
	const filters = button('Filtros');
	const colorSearch = button('Buscar por color');
	const appInfo = button('Información de FILBASE');
	const themeToggle = page.locator('.theme-toggle');
	const gridView = button('Ver cuadrícula');
	const tableView = button('Ver tabla');
	const sort = page.getByRole('combobox', { name: 'Ordenar filamentos' });
	const hex = page.getByRole('textbox', { name: 'Color HEX', exact: true });
	const viewSelected = (name) => page.getByRole('button', { name, pressed: true }).waitFor();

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
	await count(0);
	assert.equal(await sort.inputValue(), 'recent');
	assert.equal(page.url(), origin + '/');
	assert.equal(await page.title(), 'FILBASE');
	assert.equal(await button('Continuar con Google').count(), 0);
	assert.equal(await addFilament.count(), 0);
	assert.equal(await link('Cuenta').getAttribute('href'), '/acceso');
	assert.equal((await link('Cuenta').textContent()).trim(), '');
	assert.equal(await link('Cuenta').getAttribute('title'), 'Cuenta');
	assert.equal(
		await page.locator('.app-header').evaluate((el) => getComputedStyle(el).borderBottomWidth),
		'0px'
	);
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
	await button('Cambiar a tema oscuro').click();
	await button('Cambiar a tema claro').waitFor();
	assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
	assert.equal(await page.evaluate(() => localStorage.getItem('filbase-theme')), 'dark');
	await page.evaluate(() => {
		localStorage.removeItem('filbase-theme');
		delete document.documentElement.dataset.theme;
	});
	await page.reload();
	await button('Cambiar a tema oscuro').waitFor();
	assert.equal(
		(await page.locator('.app-footer').textContent()).trim(),
		`FILBASE • v${appPackage.version} | ${new Date().getFullYear()}`
	);
	assert.equal(
		await page.locator('.app-footer').evaluate((el) => getComputedStyle(el).borderTopWidth),
		'0px'
	);
	await appInfo.press('Enter');
	const infoDialog = page.getByRole('dialog', { name: 'Información de FILBASE' });
	const closeInfo = infoDialog.getByRole('button', { name: 'Cerrar información' });
	const repository = infoDialog.getByRole('link', { name: 'Repositorio en GitHub' });
	await infoDialog.waitFor();
	await infoDialog.getByText('FILBASE', { exact: true }).waitFor();
	await infoDialog
		.getByText(
			'Catálogo digital para organizar y consultar filamentos y muestras físicas de impresión 3D.'
		)
		.waitFor();
	assert.equal(await repository.getAttribute('href'), 'https://github.com/Quethzel/ControlFil');
	assert.equal(await infoDialog.getByRole('tablist').count(), 0);
	assert.equal(await closeInfo.evaluate((el) => el === document.activeElement), true);
	await screenshot('informacion');
	await closeInfo.click();
	await infoDialog.waitFor({ state: 'hidden' });
	assert.equal(await appInfo.evaluate((el) => el === document.activeElement), true);
	await appInfo.click();
	await page.keyboard.press('Escape');
	await infoDialog.waitFor({ state: 'hidden' });
	await appInfo.click();
	await page.mouse.click(2, 2);
	await infoDialog.waitFor({ state: 'hidden' });
	await screenshot('inicio-claro');
	await link('Cuenta').click();
	await button('Continuar con Google').waitFor();
	await button('Explorar como invitado').waitFor();
	assert.equal(await page.title(), 'FILBASE');

	const email = 'cf37-browser@example.test';
	const displayName = 'Juan Carlos Pérez García';
	const navigationName = 'Juan Pérez';
	const avatarURL = origin + '/icons/filbase-192.png?perfil=cf37';
	const profile = button(navigationName);
	const options = page.locator('.account-options');
	async function signIn({
		newAccount = false,
		accountEmail = email,
		name = displayName,
		photo = avatarURL
	} = {}) {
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
			await popup.locator('#email-input').fill(accountEmail);
			await popup.locator('#display-name-input').fill(name);
			if (photo) await popup.locator('#profile-photo-input').fill(photo);
			await popup.locator('#sign-in').click();
		} else {
			await popup.getByText(accountEmail, { exact: true }).click();
		}
		return (await signedIn).json();
	}

	const { localId: uid } = await signIn({ newAccount: true });
	assert.ok(uid, 'UID de la identidad ficticia');
	await page.getByText('Esta cuenta de Google no está autorizada', { exact: false }).waitFor();
	assert.equal(new URL(page.url()).pathname, '/acceso');
	await page.goto(origin);
	await catalog.waitFor();
	await link('Cuenta').waitFor();
	assert.equal(await addFilament.count(), 0);
	assert.equal(await profile.count(), 0);
	await page.goto(origin + '/admin/cuenta');
	await link('Ir a acceso').click();
	await page.getByText('Esta cuenta de Google no está autorizada', { exact: false }).waitFor();
	await button('Explorar como invitado').click();
	await page.waitForURL(origin + '/');
	await catalog.waitFor();

	async function authorize(enabled, identity = uid) {
		const marker = `http://${address(firestore)}/v1/projects/${project}/databases/(default)/documents/administrators/${encodeURIComponent(identity)}`;
		const response = await fetch(marker, {
			method: 'PATCH',
			headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
			body: JSON.stringify({ fields: { enabled: { booleanValue: enabled } } })
		});
		assert.ok(response.ok, 'Solo el emulador prepara el marcador de esta identidad');
	}

	await authorize(true);
	await link('Cuenta').click();
	await signIn();
	await page.waitForURL(origin + '/');
	await addFilament.waitFor();
	assert.equal(await primaryNavigation.getByRole('link', { name: 'Nuevo filamento' }).count(), 0);
	assert.equal(await addFilament.getAttribute('href'), '/admin/filamentos/nuevo');
	assert.equal(await addFilament.evaluate((el) => getComputedStyle(el).position), 'static');
	await page.goto(origin);
	await catalog.waitFor();
	await addFilament.waitFor();
	assert.equal(await page.title(), 'FILBASE');
	const avatar = profile.locator('img');
	await avatar.waitFor();
	await page.waitForFunction(
		(src) => Array.from(document.images).some((img) => img.src === src && img.naturalWidth > 0),
		avatarURL
	);
	assert.equal(await avatar.getAttribute('src'), avatarURL);
	assert.equal(await profile.getAttribute('aria-expanded'), 'false');
	assert.equal(await profile.getAttribute('aria-controls'), await options.getAttribute('id'));
	await profile.press('Enter');
	assert.equal(await profile.getAttribute('aria-expanded'), 'true');
	await page.keyboard.press('Tab');
	assert.ok(
		await link('Configuración de filamentos').evaluate((el) => el === document.activeElement)
	);
	await page.keyboard.press('Escape');
	await options.waitFor({ state: 'hidden' });
	assert.ok(await profile.evaluate((el) => el === document.activeElement));
	await avatar.click();
	await options.waitFor();
	await page.locator('.app-footer').click();
	await options.waitFor({ state: 'hidden' });
	await profile.press('Enter');
	await page.keyboard.press('Shift+Tab');
	await options.waitFor({ state: 'hidden' });
	assert.ok(await themeToggle.evaluate((el) => el === document.activeElement));

	await page.route(avatarURL, (route) =>
		route.fulfill({ contentType: 'image/png', body: 'imagen ficticia inválida' })
	);
	await page.reload();
	await profile.locator('.avatar svg').waitFor();
	assert.equal(await avatar.count(), 0);
	await page.unroute(avatarURL);
	await page.reload();
	await avatar.waitFor();

	await profile.click();
	await screenshot('perfil-escritorio');
	await options.getByRole('link', { name: 'Cuenta', exact: true }).click();
	await heading('Cuenta').waitFor();
	await options.waitFor({ state: 'hidden' });
	assert.equal(new URL(page.url()).pathname, '/admin/cuenta');
	assert.equal(await page.locator('[aria-current="page"]').textContent(), 'Cuenta');
	await page
		.getByText(displayName, { exact: true })
		.filter({ visible: true })
		.and(page.locator('dd'))
		.waitFor();
	await page.getByText(email, { exact: true }).waitFor();
	const theme = page.getByRole('combobox', { name: 'Apariencia' });
	const enabledTheme = theme.and(page.locator(':enabled'));
	const background = () =>
		page.locator('html').evaluate((element) => getComputedStyle(element).backgroundColor);

	async function selectAndReloadTheme(value) {
		const attribute = value === 'auto' ? null : value;
		await theme.selectOption(value);
		await page.waitForFunction(
			(expected) => document.documentElement.getAttribute('data-theme') === expected,
			attribute
		);
		await page.reload();
		assert.equal(await enabledTheme.inputValue(), value);
		assert.equal(await page.locator('html').getAttribute('data-theme'), attribute);
		const resolved =
			value === 'auto'
				? (await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches))
					? 'dark'
					: 'light'
				: value;
		await button(resolved === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro').waitFor();
	}

	await page.emulateMedia({ colorScheme: 'dark' });
	await selectAndReloadTheme('light');
	const lightBackground = await background();
	await selectAndReloadTheme('auto');
	const darkBackground = await background();
	assert.notEqual(darkBackground, lightBackground);
	await page.emulateMedia({ colorScheme: 'light' });
	assert.equal(await background(), lightBackground);
	await selectAndReloadTheme('dark');
	assert.equal(await background(), darkBackground);

	await page.setViewportSize({ width: 320, height: 800 });
	assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
	const nameWidth = await profile.locator('.account-name').evaluate((el) => el.clientWidth);
	assert.ok(nameWidth >= 36, 'El nombre conserva espacio para texto y puntos suspensivos a 320 px');
	await screenshot('cuenta-movil');
	await profile.tap();
	await options.waitFor();
	const mobileMenu = await options.boundingBox();
	assert.ok(mobileMenu.x >= 0 && mobileMenu.x + mobileMenu.width <= 320);
	assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
	await screenshot('perfil-movil');
	await link('Configuración de filamentos').tap();
	await heading('Configuración de filamentos').waitFor();
	await options.waitFor({ state: 'hidden' });
	await page.setViewportSize({ width: 1440, height: 900 });
	assert.equal(await page.title(), 'FILBASE');
	await page.getByRole('tab', { name: 'Fabricantes', exact: true }).waitFor();
	assert.equal(await theme.count(), 0);
	assert.equal(await background(), darkBackground);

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

	const colorName = page.getByRole('textbox', { name: 'Nombre comercial del color' });
	const save = button('Guardar filamento');
	const saving = button('Guardando…');
	const toast = page.locator('.saved-toast');
	const createdNotice = (code) => toast.filter({ hasText: `${code} creado correctamente` });

	async function fillFilament(name, hexColor, material) {
		await colorName.fill(name);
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
		await hex.fill(hexColor);
	}

	async function openDetail(name, code) {
		await button(`Ver ${name}, ${code}`).click();
		await page.getByRole('dialog').getByRole('link', { name: 'Ver ficha completa' }).click();
		await page.waitForURL((url) => url.pathname === detail(code));
		await heading(name).waitFor();
	}

	const createURL = origin + '/admin/filamentos/nuevo';
	await wordmark.click();
	await count(0);
	await addFilament.click();
	await fillFilament('Salvia ficticia', 'mal', 'PLA');
	await save.click();
	assert.equal(page.url(), createURL);
	assert.equal(await hex.inputValue(), 'mal');
	assert.equal(await colorName.inputValue(), 'Salvia ficticia');
	assert.ok(await hex.evaluate((field) => field.validity.patternMismatch));
	assert.equal(await toast.count(), 0);
	await hex.fill('#A5B9AC');

	// Enviar el commit sin credenciales solo al emulador y devolver su rechazo al SDK.
	const rejectCommit = async (route) => {
		const response = await fetch(`${firestoreOrigin}${documentPath}:commit`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: route.request().postData()
		});
		assert.equal(response.status, 403);
		await route.fulfill({
			status: response.status,
			contentType: 'application/json',
			body: await response.text()
		});
	};
	expectCommitRejection = true;
	await page.route(isCommit, rejectCommit);
	await save.click();
	await page.getByRole('alert').filter({ hasText: 'Firestore rechazó la operación.' }).waitFor();
	await page.unroute(isCommit, rejectCommit);
	expectCommitRejection = false;
	assert.equal(page.url(), createURL);
	assert.equal(await colorName.inputValue(), 'Salvia ficticia');
	assert.equal(await hex.inputValue(), '#A5B9AC');
	assert.equal(await toast.count(), 0);
	await screenshot('error-de-alta');
	const discard = page.waitForEvent('dialog');
	const leave = wordmark.click();
	const warningDialog = await discard;
	assert.match(warningDialog.message(), /cambios sin guardar/);
	await warningDialog.dismiss();
	await leave;
	assert.equal(page.url(), createURL);

	const pendingCommit = Promise.withResolvers();
	let commitCount = 0;
	const holdCommit = async (route) => {
		commitCount++;
		await pendingCommit.promise;
		await route.continue();
	};
	await page.route(isCommit, holdCommit);
	try {
		const commitRequested = page.waitForRequest((request) => isCommit(new URL(request.url())));
		await save.click();
		await commitRequested;
		assert.equal(await saving.isDisabled(), true);
		await page.locator('form.admin-form').evaluate((form) => {
			form.requestSubmit();
			form.requestSubmit();
		});
		assert.equal(page.url(), createURL);
		assert.equal(await toast.count(), 0);
	} finally {
		pendingCommit.resolve();
	}
	await page.waitForURL(origin + '/');
	await createdNotice('FIL-001').waitFor();
	assert.equal(await toast.count(), 1);
	await count(1);
	assert.equal(commitCount, 1);
	await page.unroute(isCommit, holdCommit);
	const counter = await fetch(`${firestoreOrigin}${documentPath}/counters/filament`, {
		headers: { Authorization: 'Bearer owner' }
	});
	assert.equal((await counter.json()).fields.lastValue.integerValue, '1');
	await screenshot('alta-escritorio');
	await page.reload();
	await count(1);
	assert.equal(await toast.count(), 0);

	await addFilament.click();
	await fillFilament('Salvia ficticia', '#A5B9AC', 'PLA');
	await save.click();
	await page.getByText('Posibles duplicados: FIL-001').waitFor();
	assert.equal(page.url(), createURL);
	assert.equal(await colorName.inputValue(), 'Salvia ficticia');
	assert.equal(await toast.count(), 0);
	page.once('dialog', (dialog) => dialog.accept());
	await wordmark.click();
	await count(1);
	await search.fill('salvia');
	await page.waitForURL(origin + '/?q=salvia');
	await openDetail('Salvia ficticia', 'FIL-001');
	await link('Editar').click();
	await colorName.fill('Salvia editada');
	await save.click();
	await heading('Salvia editada').waitFor();
	assert.equal(new URL(page.url()).pathname, detail('FIL-001'));
	assert.equal(new URL(page.url()).searchParams.get('returnTo'), '/?q=salvia');
	await toast.filter({ hasText: 'Filamento guardado.' }).waitFor();
	assert.equal(await toast.count(), 1);
	await button('Cerrar confirmación').click();
	assert.equal(await toast.count(), 0);
	await page.getByRole('switch', { name: 'Disponibilidad', checked: true }).press('Space');
	await page.getByRole('switch', { name: 'Disponibilidad', checked: false }).waitFor();

	await wordmark.click();
	await addFilament.click();
	await fillFilament('Coral ficticio', '#FF7000', 'PETG');
	await save.click();
	await createdNotice('FIL-002').waitFor();
	await openDetail('Coral ficticio', 'FIL-002');
	await button('Eliminar filamento').click();
	await page.getByRole('dialog').getByRole('button', { name: 'Eliminar definitivamente' }).click();
	await count(1);
	await page.goto(origin + detail('FIL-002'));
	await heading('Filamento no encontrado').waitFor();
	await page.setViewportSize({ width: 390, height: 844 });
	const filteredCatalog = '/?q=salvia&sort=code&view=table&available=0';
	await page.goto(origin + filteredCatalog);
	await count(1);
	await addFilament.tap();
	await page.waitForURL((url) => url.searchParams.get('returnTo') === filteredCatalog);
	await fillFilament('Coral ficticio', '#FF7000', 'PETG');
	await save.tap();
	await page.waitForURL(origin + filteredCatalog);
	const mobileNotice = createdNotice('FIL-003');
	await mobileNotice.waitFor();
	const noticeBox = await mobileNotice.boundingBox();
	assert.ok(noticeBox.x >= 0 && noticeBox.x + noticeBox.width <= 390);
	await count(1);
	assert.equal(await sort.inputValue(), 'code');
	assert.equal(await tableView.getAttribute('aria-pressed'), 'true');
	assert.equal(await search.inputValue(), 'salvia');
	assert.match(await page.locator('tbody').innerText(), /Salvia editada/);
	assert.doesNotMatch(await page.locator('tbody').innerText(), /Coral ficticio/);
	await screenshot('alta-movil-con-filtros');
	await page.setViewportSize({ width: 1440, height: 900 });

	await page.goto(origin + '/?sort=code');
	await count(2);
	assert.equal(await background(), darkBackground);
	await screenshot('escritorio');
	await search.fill('salvia');
	await count(1);
	assert.equal(new URL(page.url()).searchParams.get('q'), 'salvia');
	await button('Ver Salvia editada, FIL-001').click();
	const quickView = page.getByRole('dialog');
	await quickView.getByRole('button', { name: 'Copiar HEX' }).click();
	await quickView.waitFor();
	assert.equal(await page.evaluate(() => navigator.clipboard.readText()), '#A5B9AC');
	await page.mouse.click(20, 450);
	await quickView.waitFor({ state: 'hidden' });
	await button('Ver Salvia editada, FIL-001').click();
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
	for (const [control, label] of [
		[filters, 'Filtros'],
		[colorSearch, 'Buscar por color'],
		[gridView, 'Ver cuadrícula'],
		[tableView, 'Ver tabla'],
		[addFilament, 'Nuevo filamento']
	]) {
		assert.equal((await control.textContent()).trim(), '');
		assert.equal(await control.getAttribute('title'), label);
		const rect = await control.boundingBox();
		assert.ok(rect.width >= 44 && rect.height >= 44, label);
	}
	for (const control of [filters, colorSearch]) {
		assert.equal(
			await control.evaluate((el) => getComputedStyle(el).borderTopColor),
			'rgba(0, 0, 0, 0)'
		);
	}
	const toolbarX = await Promise.all(
		[filters, colorSearch, search].map(async (control) => (await control.boundingBox()).x)
	);
	assert.deepEqual(
		toolbarX,
		toolbarX.toSorted((a, b) => a - b)
	);
	const filterPanel = page.getByRole('region', { name: 'Filtros del catálogo' });
	await filters.press('Enter');
	assert.equal(await filters.getAttribute('aria-expanded'), 'true');
	assert.equal(await filters.getAttribute('aria-controls'), await filterPanel.getAttribute('id'));
	assert.equal(await filters.evaluate((el) => getComputedStyle(el).outlineStyle), 'solid');
	const filterColumns = () =>
		filterPanel.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
	assert.equal(await filterColumns(), 5);
	const petg = page.getByRole('checkbox', { name: 'PETG', exact: true });
	const pla = page.getByRole('checkbox', { name: 'PLA', exact: true });
	await petg.check();
	await count(1);
	await pla.check();
	await count(2);
	assert.equal(new URL(page.url()).searchParams.getAll('material').length, 2);
	await button('Quitar filtro PLA').click();
	await count(1);
	await filters.press('Space');
	await filterPanel.waitFor({ state: 'hidden' });
	assert.equal(await filters.getAttribute('aria-expanded'), 'false');
	assert.ok(await filters.evaluate((el) => el.classList.contains('active')));
	await filters.press('Enter');
	assert.equal(await petg.isChecked(), true);
	await screenshot('catalogo-filtros-escritorio');
	await tableView.press('Space');
	await viewSelected('Ver tabla');
	assert.equal(await gridView.getAttribute('aria-pressed'), 'false');
	assert.equal(new URL(page.url()).searchParams.get('view'), 'table');
	assert.match(await page.locator('tbody').innerText(), /Coral ficticio/);
	await button('Limpiar filtros').click();
	await count(2);
	assert.equal(new URL(page.url()).searchParams.has('material'), false);
	const firstRow = page.locator('tbody tr').first();
	assert.match(await firstRow.innerText(), /Salvia editada/);
	for (const option of ['recent', 'name']) {
		await sort.selectOption(option);
		await page.waitForURL((url) => url.searchParams.get('sort') === option);
		assert.match(await firstRow.innerText(), /Coral ficticio/);
	}
	await page.reload();
	await count(2);
	assert.equal(await sort.inputValue(), 'name');
	assert.equal(await tableView.getAttribute('aria-pressed'), 'true');
	await colorSearch.click();
	await hex.fill('mal');
	await page.getByRole('alert').filter({ hasText: 'Usa un HEX válido' }).waitFor();
	assert.equal(await hex.getAttribute('aria-invalid'), 'true');
	await hex.fill('#A5B9AC');
	await page.waitForURL((url) => url.searchParams.get('color') === '#A5B9AC');
	await page.getByText('Similitud de color', { exact: true }).waitFor();
	assert.equal(await sort.count(), 0);
	assert.match(await firstRow.innerText(), /Salvia editada/);
	assert.equal(new URL(page.url()).searchParams.get('sort'), 'name');
	await colorSearch.click();
	assert.ok(await colorSearch.evaluate((el) => el.classList.contains('active')));
	await button('Quitar color').click();
	await sort.waitFor();
	assert.equal(await sort.inputValue(), 'name');
	assert.match(await firstRow.innerText(), /Coral ficticio/);
	await search.fill('inexistente');
	await heading('Sin coincidencias').waitFor();
	await count(0);
	await button('Mostrar todos los filamentos').click();
	await count(2);

	await page.setViewportSize({ width: 768, height: 900 });
	assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
	await screenshot('catalogo-768');
	const mobileEmulation = await context.newCDPSession(page);
	for (const width of [320, 390]) {
		await page.setViewportSize({ width, height: 844 });
		const safeAreaBottom = width === 390 ? 34 : 0;
		await mobileEmulation.send('Emulation.setSafeAreaInsetsOverride', {
			insets: { bottom: safeAreaBottom }
		});
		const countBox = await page.locator('.results-count').boundingBox();
		const orderBox = await sort.boundingBox();
		assert.ok(Math.abs(countBox.y + countBox.height / 2 - orderBox.y - orderBox.height / 2) < 2);
		await filters.tap();
		await filterPanel.waitFor();
		assert.ok((await filterColumns()) <= 2);
		assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		const add = await addFilament.boundingBox();
		const content = await filterPanel.boundingBox();
		assert.ok(add.x > content.x + content.width, 'El control flotante queda fuera del contenido');
		assert.ok(add.x + add.width <= width - 12);
		assert.equal(844 - add.y - add.height, 12 + safeAreaBottom);
		assert.equal(await addFilament.evaluate((el) => getComputedStyle(el).position), 'fixed');
		await screenshot(`catalogo-filtros-${width}`);
		await filters.tap();
		await search.tap();
		await addFilament.waitFor({ state: 'hidden' });
		await search.blur();
		await addFilament.waitFor();
		await colorSearch.tap();
		await hex.tap();
		await addFilament.waitFor({ state: 'hidden' });
		await colorSearch.tap();
		await addFilament.waitFor();
		await tableView.tap();
		await viewSelected('Ver tabla');
		assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		await gridView.tap();
		await viewSelected('Ver cuadrícula');
	}
	await screenshot('inicio-movil-oscuro');
	await appInfo.tap();
	const mobileInfo = await infoDialog.boundingBox();
	assert.ok(mobileInfo.x >= 12 && mobileInfo.x + mobileInfo.width <= 378);
	assert.ok(mobileInfo.y >= 12 && mobileInfo.y + mobileInfo.height <= 832);
	await screenshot('informacion-movil');
	await closeInfo.tap();
	await infoDialog.waitFor({ state: 'hidden' });
	await addFilament.tap();
	await page.waitForURL((url) => url.pathname === '/admin/filamentos/nuevo');
	await mobileEmulation.send('Emulation.setSafeAreaInsetsOverride', { insets: {} });
	await mobileEmulation.detach();
	await page.getByRole('textbox', { name: 'Nombre comercial del color' }).waitFor();
	await wordmark.tap();
	await count(2);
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

	await page.goto(origin + '/admin/cuenta');
	await heading('Cuenta').waitFor();
	await profile.press('Enter');
	await page.keyboard.press('Tab');
	await options.waitFor();
	await authorize(false);
	await link('Ir a acceso').waitFor();
	await heading('Cuenta').waitFor({ state: 'hidden' });
	await options.waitFor({ state: 'hidden' });
	assert.equal(await page.getByText(email, { exact: true }).count(), 0);
	assert.ok(await link('Cuenta').evaluate((el) => el === document.activeElement));
	await page.goto(origin + '/admin/filamentos/FIL-001');
	await link('Ir a acceso').waitFor();
	await page.goto(origin);
	await count(2);
	assert.equal(await addFilament.count(), 0);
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
		await direct.goto(origin + '/admin/cuenta');
		await direct.getByRole('link', { name: 'Ir a acceso' }).waitFor();
		assert.equal(await direct.getByText(email, { exact: true }).count(), 0);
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
		assert.equal(await direct.getByRole('link', { name: 'Nuevo filamento' }).count(), 0);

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
	await profile.waitFor();
	await profile.click();
	await button('Cerrar sesión').click();
	await page.waitForURL(origin + '/');
	await catalog.waitFor();
	await link('Cuenta').waitFor();
	assert.equal(await addFilament.count(), 0);
	assert.equal(await button('Continuar con Google').count(), 0);
	await link('Cuenta').click();
	await button('Continuar con Google').waitFor();
	assert.equal(await page.getByRole('alert').count(), 0);

	const noPhoto = 'Ada Lovelace';
	const { localId: noPhotoUid } = await signIn({
		newAccount: true,
		accountEmail: 'cf37-sin-foto@example.test',
		name: noPhoto,
		photo: null
	});
	await page.getByText('Esta cuenta de Google no está autorizada', { exact: false }).waitFor();
	await authorize(true, noPhotoUid);
	await page.waitForURL(origin + '/');
	await button(noPhoto).locator('.avatar svg').waitFor();
	assert.equal(await button(noPhoto).locator('img').count(), 0);

	console.log(
		`Hosting en Chrome: perfil, cuenta, tema, acceso, revocación, CRUD, catálogo y PWA aprobados. Capturas: ${photos}`
	);
} finally {
	await browser.close();
}
