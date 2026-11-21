import { beforeEach, afterEach, it, expect } from 'vitest';
import { openDatabase, migrateDatabase, type Connection } from '../db/connection.js';
import { manufacturers, families, materials, finishes, filaments, counters } from '../db/schema.js';
import { deleteCatalog } from '../catalogs/manage.js';
import { deleteFilament } from './manage.js';
import { saveWithCatalogs } from './deferred-catalogs.js';
let c: Connection;
const proposed = {
	manufacturerId: 'new:Marca',
	familyId: 'new:Basic',
	materialId: 'new:PLA',
	finishId: 'new:Mate',
	colorName: 'Verde',
	hexColor: '#aabbcc',
	externalId: '001'
};
beforeEach(() => {
	c = openDatabase(':memory:');
	migrateDatabase(c);
});
afterEach(() => c.close());
const counts = () =>
	[manufacturers, families, materials, finishes, filaments].map(
		(t) => c.db.select().from(t).all().length
	);
it('creates all four values and filament atomically, then reuses case-insensitive names', () => {
	const first = saveWithCatalogs(c, undefined, proposed).item!;
	expect(first.code).toBe('FIL-001');
	expect(counts()).toEqual([1, 1, 1, 1, 1]);
	const second = saveWithCatalogs(c, undefined, {
		...proposed,
		manufacturerId: 'new: MARCA ',
		familyId: 'new: basic ',
		materialId: 'new: pla ',
		finishId: 'new: MATE ',
		colorName: 'Otro'
	}).item!;
	expect(second.familyId).toBe(first.familyId);
	expect(counts()).toEqual([1, 1, 1, 1, 2]);
});
it('does not create anything on invalid fields or missing relation', () => {
	expect(() => saveWithCatalogs(c, undefined, { ...proposed, hexColor: 'bad' })).toThrow();
	expect(counts()).toEqual([0, 0, 0, 0, 0]);
	expect(() => saveWithCatalogs(c, undefined, { ...proposed, finishId: '999' })).toThrow();
	expect(counts()).toEqual([0, 0, 0, 0, 0]);
	expect(c.db.select().from(counters).all()).toHaveLength(0);
	expect(() => saveWithCatalogs(c, undefined, { ...proposed, materialId: 'new:   ' })).toThrow();
	expect(counts()).toEqual([0, 0, 0, 0, 0]);
});
it('duplicate warning rolls back proposed values; explicit confirmation creates them', () => {
	saveWithCatalogs(c, undefined, proposed);
	const next = { ...proposed, finishId: 'new:Brillante' };
	expect(saveWithCatalogs(c, undefined, next).duplicate).toEqual(['FIL-001']);
	expect(counts()).toEqual([1, 1, 1, 1, 1]);
	expect(c.db.select().from(counters).get()!.lastValue).toBe(1);
	expect(saveWithCatalogs(c, undefined, next, true).item!.code).toBe('FIL-002');
	expect(counts()).toEqual([1, 1, 1, 2, 2]);
});
it('families stay within their manufacturer; edits preserve identity and availability', () => {
	const first = saveWithCatalogs(c, undefined, proposed).item!;
	expect(() =>
		saveWithCatalogs(c, undefined, {
			...proposed,
			manufacturerId: 'new:Other',
			familyId: String(first.familyId)
		})
	).toThrow();
	expect(counts()).toEqual([1, 1, 1, 1, 1]);
	const other = saveWithCatalogs(c, undefined, { ...proposed, manufacturerId: 'new:Other' }).item!;
	expect(other.familyId).not.toBe(first.familyId);
	const edit = saveWithCatalogs(c, first.code, {
		...proposed,
		materialId: 'new:PETG',
		colorName: 'Editado'
	}).item!;
	expect(edit.code).toBe(first.code);
	expect(edit.id).toBe(first.id);
	expect(edit.createdAt).toBe(first.createdAt);
	expect(edit.available).toBe(first.available);
});

it('frees catalog relationships without reusing a deleted filament code', () => {
	const first = saveWithCatalogs(c, undefined, proposed).item!;
	const manufacturer = c.db.select().from(manufacturers).get()!;
	expect(() => deleteCatalog(c, 'families', first.familyId)).toThrow();
	expect(deleteFilament(c, first.code)?.code).toBe(first.code);
	expect(deleteFilament(c, first.code)).toBeUndefined();
	expect(deleteCatalog(c, 'families', first.familyId).changes).toBe(1);
	expect(deleteCatalog(c, 'manufacturers', manufacturer.id).changes).toBe(1);
	expect(saveWithCatalogs(c, undefined, proposed).item!.code).toBe('FIL-002');
});
