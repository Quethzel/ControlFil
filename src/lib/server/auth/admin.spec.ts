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
	changePassword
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
		expect(await login(c, 'incorrecta', 'address-1')).toBe('Contraseña incorrecta.');
	expect(await login(c, 'clave-segura-de-prueba', 'address-1')).toContain('15 minutos');
	expect(await login(c, 'clave-segura-de-prueba', 'address-2')).toBeNull();
	const s = newSession(c);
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
	expect(await login(c, 'nueva-clave-segura-123', 'address-3')).toBeNull();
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
	const { issuePasswordReset, resetPassword } = await import('./service.js');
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
	expect(await login(c, 'original-password-123', 'local')).not.toBeNull();
	expect(await login(c, 'replacement-password-123', 'local')).toBeNull();
	expect(c.db.select().from(manufacturers).get()!.name).toBe('Marca real');
	await expect(resetPassword(c, token, 'other-password-123')).rejects.toThrow();
	const expired = issuePasswordReset(c);
	c.db.update(setupTokens).set({ expiresAt: 0 }).run();
	await expect(resetPassword(c, expired, 'other-password-123')).rejects.toThrow();
});
