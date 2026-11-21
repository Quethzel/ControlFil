import { readFileSync } from 'node:fs';
import { beforeEach, afterEach, it, expect } from 'vitest';
import { openDatabase, migrateDatabase, type Connection } from '../db/connection.js';
import {
	adminAccount,
	sessions,
	setupTokens,
	manufacturers,
	families,
	materials,
	finishes,
	filaments
} from '../db/schema.js';
import {
	issueSetup,
	setup,
	login,
	newSession,
	authenticate,
	revoke,
	digest,
	changePassword,
	changeUsername,
	recoveryUsername,
	issuePasswordReset
} from './service.js';
import { saveCatalog, deleteCatalog, catalogLists } from '../catalogs/manage.js';
import { saveFilament, setAvailability } from '../filaments/manage.js';
import { eq } from 'drizzle-orm';
let c: Connection;
beforeEach(() => {
	c = openDatabase(':memory:');
	migrateDatabase(c);
});
afterEach(() => c.close());
it('bootstrap is hashed, expires, is single-use and permits exactly one account', async () => {
	const expired = issueSetup(c);
	c.db.update(setupTokens).set({ expiresAt: 0 }).run();
	await expect(setup(c, expired, 'clave-segura-de-prueba')).rejects.toThrow();
	const token = issueSetup(c);
	expect(c.db.select().from(setupTokens).get()!.tokenHash).toBe(digest(token));
	await setup(c, token, 'clave-segura-de-prueba');
	await expect(setup(c, token, 'otra-clave-de-prueba')).rejects.toThrow();
	expect(() => issueSetup(c)).toThrow();
	expect(c.db.select().from(adminAccount).all()).toHaveLength(1);
	expect(c.db.select().from(adminAccount).get()!.passwordHash).toContain('$argon2id$');
});
it('login throttles, session is hashed, expires, revokes and password change invalidates sessions', async () => {
	await setup(c, issueSetup(c), 'clave-segura-de-prueba');
	for (let i = 0; i < 5; i++)
		expect(await login(c, 'admin', 'incorrecta', 'address-1')).toBe(
			'Usuario o contraseña incorrectos.'
		);
	expect(await login(c, 'admin', 'clave-segura-de-prueba', 'address-1')).toContain('15 minutos');
	const s = await login(c, 'admin', 'clave-segura-de-prueba', 'address-2');
	if (typeof s === 'string') throw new Error(s);
	expect(authenticate(c, s.token)).toBe(true);
	expect(c.db.select().from(sessions).get()!.tokenHash).toBe(digest(s.token));
	expect(s.expiresAt - Date.now()).toBeLessThanOrEqual(7 * 86400_000);
	revoke(c, s.token);
	expect(authenticate(c, s.token)).toBe(false);
	const expired = newSession(c);
	c.db.update(sessions).set({ expiresAt: 0 }).run();
	expect(authenticate(c, expired.token)).toBe(false);
	const active = newSession(c);
	await changePassword(c, 'clave-segura-de-prueba', 'nueva-clave-segura-123');
	expect(authenticate(c, active.token)).toBe(false);
	expect(await login(c, 'admin', 'nueva-clave-segura-123', 'address-3')).toHaveProperty('token');
});
it('catalogs and edits preserve identity, reject mismatched families and warn duplicates without blocking confirmed ones', () => {
	const m = saveCatalog(c, 'manufacturers', { name: 'Marca' })!;
	const family = saveCatalog(c, 'families', { name: 'Basic', manufacturerId: m.id })!;
	const mat = saveCatalog(c, 'materials', { name: 'PLA' })!;
	const finish = saveCatalog(c, 'finishes', { name: 'Mate' })!;
	const input = {
		familyId: family.id,
		materialId: mat.id,
		finishId: finish.id,
		colorName: 'Verde',
		hexColor: '#aabbcc',
		externalId: '001'
	};
	expect(() => saveFilament(c, undefined, input, 999, false)).toThrow();
	const first = saveFilament(c, undefined, input, m.id, false).item!;
	expect(first.code).toBe('FIL-001');
	expect(saveFilament(c, undefined, input, m.id, false).duplicate).toEqual(['FIL-001']);
	expect(saveFilament(c, undefined, input, m.id, true).item!.code).toBe('FIL-002');
	setAvailability(c, first.code, false);
	const edited = saveFilament(
		c,
		first.code,
		{ ...input, colorName: 'Verde bosque' },
		m.id,
		false
	).item!;
	expect(edited.id).toBe(first.id);
	expect(edited.createdAt).toBe(first.createdAt);
	expect(edited.available).toBe(false);
	expect(() => deleteCatalog(c, 'materials', mat.id)).toThrow();
	saveCatalog(c, 'materials', { id: mat.id, name: 'PLA renombrado' });
	expect(c.db.select().from(materials).where(eq(materials.id, mat.id)).get()!.name).toBe(
		'PLA renombrado'
	);
	expect(c.db.select().from(filaments).all()).toHaveLength(2);
	expect(catalogLists(c).materials.find((m) => m.id === mat.id)?.uses).toBe(2);
	expect(catalogLists(c).families.find((f) => f.id === family.id)?.uses).toBe(2);
});

it('recovery is isolated from setup, single-use, expires, invalidates sessions and preserves filaments', async () => {
	const { resetPassword } = await import('./service.js');
	expect(() => issuePasswordReset(c)).toThrow();
	const originalSetup = issueSetup(c);
	await setup(c, originalSetup, 'original-password-123');
	const active = newSession(c);
	c.db.insert(manufacturers).values({ name: 'Marca real' }).run();
	const obsolete = issuePasswordReset(c);
	const token = issuePasswordReset(c);
	await expect(resetPassword(c, obsolete, 'replacement-password-123')).rejects.toThrow();
	await expect(resetPassword(c, originalSetup, 'replacement-password-123')).rejects.toThrow();
	await expect(setup(c, token, 'replacement-password-123')).rejects.toThrow();
	await resetPassword(c, token, 'replacement-password-123');
	expect(authenticate(c, active.token)).toBe(false);
	expect(await login(c, 'admin', 'original-password-123', 'local')).toBe(
		'Usuario o contraseña incorrectos.'
	);
	expect(await login(c, 'admin', 'replacement-password-123', 'local')).toHaveProperty('token');
	expect(c.db.select().from(manufacturers).get()!.name).toBe('Marca real');
	await expect(resetPassword(c, token, 'other-password-123')).rejects.toThrow();
	const expired = issuePasswordReset(c);
	c.db.update(setupTokens).set({ expiresAt: 0 }).run();
	await expect(resetPassword(c, expired, 'other-password-123')).rejects.toThrow();
});

it('supports custom setup and renaming with password confirmation and private recovery', async () => {
	const password = 'clave-segura-de-prueba';
	const token = issueSetup(c);
	await expect(setup(c, token, password, ' ')).rejects.toThrow();
	await setup(c, token, password, '  Quétzel  ');
	const session = await login(c, 'QUÉTZEL', password, 'local');
	if (typeof session === 'string') throw new Error(session);
	await expect(changeUsername(c, 'Nuevo usuario', 'incorrecta')).rejects.toThrow();
	expect(authenticate(c, session.token)).toBe(true);
	await changeUsername(c, 'Nuevo usuario', password);
	expect(authenticate(c, session.token)).toBe(false);
	expect(await login(c, 'Quétzel', password, 'local')).toBe('Usuario o contraseña incorrectos.');
	expect(await login(c, 'nuevo usuario', password, 'local')).toHaveProperty('token');
	expect(recoveryUsername(c, token)).toBeUndefined();
	const reset = issuePasswordReset(c);
	expect(recoveryUsername(c, reset)).toBe('Nuevo usuario');
	c.db.update(setupTokens).set({ expiresAt: 0 }).run();
	expect(recoveryUsername(c, reset)).toBeUndefined();
});

it('adds admin to an existing account without changing the password or session', async () => {
	const password = 'clave-segura-de-prueba';
	await setup(c, issueSetup(c), password);
	const { passwordHash } = c.db.select().from(adminAccount).get()!;
	const previous = openDatabase(':memory:');
	try {
		for (const file of ['0000_real_peter_quill', '0001_living_centennial']) {
			previous.sqlite.exec(readFileSync(`drizzle/${file}.sql`, 'utf8'));
		}
		previous.sqlite
			.prepare('insert into admin_account (id, password_hash) values (1, ?)')
			.run(passwordHash);
		const session = newSession(previous);
		previous.sqlite.exec(readFileSync('drizzle/0002_admin_username.sql', 'utf8'));
		expect(authenticate(previous, session.token)).toBe(true);
		expect(previous.db.select().from(adminAccount).get()).toMatchObject({
			username: 'admin',
			passwordHash
		});
		expect(await login(previous, 'admin', password, 'local')).toHaveProperty('token');
	} finally {
		previous.close();
	}
});
