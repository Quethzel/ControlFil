import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { openDatabase, migrateDatabase, type Connection } from './connection.js';
import { manufacturers, families, materials, finishes, filaments, counters } from './schema.js';
import { createFilament } from '../filaments/create.js';
import { getFilament, parseCatalogQuery, searchCatalog } from '../search/catalog.js';
import { hexToOklab, colorDistance } from '../../catalog/color.js';

let c: Connection, directory: string;
let input: {
	familyId: number;
	materialId: number;
	finishId: number;
	colorName: string;
	hexColor: string;
};
beforeEach(() => {
	directory = mkdtempSync(join(tmpdir(), 'controlfil-catalog-'));
	c = openDatabase(join(directory, 'test.db'));
	migrateDatabase(c);
	const m = c.db.insert(manufacturers).values({ name: 'Bambu Lab' }).returning().get()!;
	const f = c.db
		.insert(families)
		.values({ name: 'Basic', manufacturerId: m.id })
		.returning()
		.get()!;
	const mat = c.db.insert(materials).values({ name: 'PLA' }).returning().get()!;
	const finish = c.db.insert(finishes).values({ name: 'Metálico' }).returning().get()!;
	input = {
		familyId: f.id,
		materialId: mat.id,
		finishId: finish.id,
		colorName: 'Verde',
		hexColor: '#a5b9ac'
	};
});
afterEach(() => {
	c.close();
	rmSync(directory, { recursive: true, force: true });
});
const search = (query = '') => searchCatalog(c, parseCatalogQuery(new URLSearchParams(query)));

describe('migraciones e integridad', () => {
	it('reaplica migraciones sin perder registros y persiste al reabrir', () => {
		const item = createFilament(c, input);
		migrateDatabase(c);
		c.close();
		c = openDatabase(join(directory, 'test.db'));
		expect(getFilament(c, item.code)?.hexColor).toBe('#A5B9AC');
		expect(c.sqlite.pragma('foreign_keys', { simple: true })).toBe(1);
	});
	it('impide duplicados de catálogo incluso en Unicode y espacios', () => {
		expect(() => c.db.insert(finishes).values({ name: ' METÁLICO ' }).run()).toThrow();
		expect(() => c.db.insert(manufacturers).values({ name: 'bambu lab' }).run()).toThrow();
	});
	it('permite repetir una familia en otro fabricante, pero no dentro del mismo', () => {
		const m = c.db.insert(manufacturers).values({ name: 'Otro' }).returning().get()!;
		expect(() =>
			c.db.insert(families).values({ name: 'Basic', manufacturerId: m.id }).run()
		).not.toThrow();
		expect(() =>
			c.db.insert(families).values({ name: 'basic', manufacturerId: 1 }).run()
		).toThrow();
	});
	it('no permite borrar catálogos en uso ni romper las relaciones', () => {
		createFilament(c, input);
		expect(() => c.db.delete(families).where(eq(families.id, input.familyId)).run()).toThrow();
		expect(() => c.db.delete(manufacturers).run()).toThrow();
	});
	it('rechaza HEX o disponibilidad inválidos incluso desde SQL directo', () => {
		const item = createFilament(c, input);
		expect(() =>
			c.sqlite
				.prepare('UPDATE filaments SET hex_color = ? WHERE code = ?')
				.run('#GGGGGG', item.code)
		).toThrow();
		expect(() =>
			c.sqlite.prepare('UPDATE filaments SET available = 3 WHERE code = ?').run(item.code)
		).toThrow();
	});
});
describe('identidad y validación', () => {
	it('normaliza HEX y conserva id externo con ceros; HEX e id externo pueden repetirse', () => {
		const a = createFilament(c, { ...input, externalId: '001-ABC' }),
			b = createFilament(c, { ...input, externalId: '001-ABC' });
		expect(a.externalId).toBe('001-ABC');
		expect(a.hexColor).toBe('#A5B9AC');
		expect(b.code).toBe('FIL-002');
		expect(a.id).not.toBe(b.id);
	});
	it('revierte el contador si falla la inserción', () => {
		createFilament(c, input);
		expect(() => createFilament(c, { ...input, familyId: 99999 })).toThrow();
		expect(createFilament(c, input).code).toBe('FIL-002');
	});
	it('continúa después de FIL-999 y no reutiliza códigos de filamentos no disponibles', () => {
		const a = createFilament(c, { ...input, available: false });
		expect(a.available).toBe(false);
		c.db.update(counters).set({ lastValue: 999 }).where(eq(counters.name, 'filament')).run();
		expect(createFilament(c, input).code).toBe('FIL-1000');
	});
	it('rechaza campos vacíos, alfa y relaciones de formato inválido', () => {
		for (const invalid of [
			{ colorName: ' ' },
			{ hexColor: '#ABCD' },
			{ hexColor: '#FFFFFFFF' },
			{ materialId: 0 }
		])
			expect(() => createFilament(c, { ...input, ...invalid })).toThrow();
	});
});
describe('consultas y paginación', () => {
	it('busca sin distinguir mayúsculas, incluyendo Unicode, y trata comodines literalmente', () => {
		createFilament(c, { ...input, colorName: 'ÓXIDO 100%_real', externalId: '001-X' });
		expect(search('q=óxido').total).toBe(1);
		expect(search('q=METÁLICO').total).toBe(0);
		expect(search('q=001-x').total).toBe(1);
		expect(search('q=%25_').total).toBe(1);
		expect(search('q=ZZ%25').total).toBe(0);
	});
	it('combina filtros y mantiene los no disponibles en consulta general', () => {
		createFilament(c, input);
		createFilament(c, { ...input, available: false });
		expect(search().total).toBe(2);
		expect(search('manufacturer=1&material=1&available=0').total).toBe(1);
		expect(search('material=900').total).toBe(0);
	});
	it('ordena globalmente por similitud antes de paginar y ajusta páginas fuera de rango', () => {
		for (let i = 0; i < 25; i++)
			createFilament(c, {
				...input,
				colorName: `Gris ${i}`,
				hexColor: `#${(i * 10).toString(16).padStart(2, '0').repeat(3)}`
			});
		const first = search('color=%23FFFFFF'),
			second = search('color=%23FFFFFF&page=2');
		expect(first.total).toBe(25);
		expect(first.items).toHaveLength(12);
		expect(first.items[0].colorName).toBe('Gris 24');
		expect(second.items[0].colorName).toBe('Gris 12');
		expect(search('page=999').page).toBe(3);
		expect(search('color=%23FFFFFF&q=Gris+0').items[0].colorName).toBe('Gris 0');
	});
	it('informa color inválido sin romper catálogo ni crear filtros por entradas malformadas', () => {
		const query = parseCatalogQuery(new URLSearchParams('color=invalid&manufacturer=NaN&page=-1'));
		expect(query.colorError).toBeTruthy();
		expect(query.color).toBe('');
		expect(query.manufacturer).toEqual([]);
		expect(query.page).toBe(1);
	});
});
describe('referencias OKLab', () => {
	it('convierte negro, blanco y rojo según las matrices publicadas', () => {
		expect(hexToOklab('#000000')).toEqual([0, 0, 0]);
		const white = hexToOklab('#FFFFFF'),
			red = hexToOklab('#FF0000');
		expect(white[0]).toBeCloseTo(1, 6);
		expect(white[1]).toBeCloseTo(0, 6);
		expect(white[2]).toBeCloseTo(0, 6);
		expect(red[0]).toBeCloseTo(0.627955, 5);
		expect(red[1]).toBeCloseTo(0.224863, 5);
		expect(red[2]).toBeCloseTo(0.125846, 5);
		expect(colorDistance(red, red)).toBe(0);
	});
});
