import { and, eq, inArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { hexSchema } from '../../schemas/filament.js';
import type { Connection } from '../db/connection.js';
import { casefold } from '../db/connection.js';
import { families, filaments, finishes, manufacturers, materials } from '../db/schema.js';
import { colorDistance, hexToOklab } from './color.js';

export const pageSize = 12;
export function parseCatalogQuery(params: URLSearchParams) {
	const ids = (key: string) => [
		...new Set(
			params
				.getAll(key)
				.filter((x) => /^[1-9]\d*$/.test(x))
				.map(Number)
				.filter(Number.isSafeInteger)
		)
	];
	const color = params.get('color')?.trim() || '';
	const hex = color ? hexSchema.safeParse(color) : null;
	const sort = z.enum(['recent', 'name', 'code']).catch('recent').parse(params.get('sort'));
	return {
		q: (params.get('q') || '').trim().slice(0, 200),
		manufacturer: ids('manufacturer'),
		family: ids('family'),
		material: ids('material'),
		finish: ids('finish'),
		available: [...new Set(params.getAll('available').filter((v) => v === '1' || v === '0'))],
		color: hex?.success ? hex.data : '',
		colorInput: color,
		colorError: hex && !hex.success ? 'Usa un HEX válido, por ejemplo #A5B9AC.' : '',
		sort,
		view: params.get('view') === 'table' ? ('table' as const) : ('grid' as const),
		page: Math.max(1, Math.min(1000000, Number(params.get('page')) || 1))
	};
}
export type CatalogQuery = ReturnType<typeof parseCatalogQuery>;
function baseQuery(c: Connection) {
	return c.db
		.select({
			code: filaments.code,
			colorName: filaments.colorName,
			hexColor: filaments.hexColor,
			externalId: filaments.externalId,
			available: filaments.available,
			notes: filaments.notes,
			createdAt: filaments.createdAt,
			updatedAt: filaments.updatedAt,
			manufacturer: manufacturers.name,
			family: families.name,
			material: materials.name,
			finish: finishes.name
		})
		.from(filaments)
		.innerJoin(families, eq(filaments.familyId, families.id))
		.innerJoin(manufacturers, eq(families.manufacturerId, manufacturers.id))
		.innerJoin(materials, eq(filaments.materialId, materials.id))
		.innerJoin(finishes, eq(filaments.finishId, finishes.id));
}
export type Filament = ReturnType<typeof getFilament> & {};
export function getFilament(c: Connection, code: string) {
	return baseQuery(c).where(eq(filaments.code, code)).get();
}
export function getCatalogOptions(c: Connection) {
	return {
		manufacturers: c.db.select().from(manufacturers).all(),
		families: c.db.select().from(families).all(),
		materials: c.db.select().from(materials).all(),
		finishes: c.db.select().from(finishes).all()
	};
}
export function searchCatalog(c: Connection, query: CatalogQuery) {
	const conditions = [];
	if (query.manufacturer.length) conditions.push(inArray(manufacturers.id, query.manufacturer));
	if (query.family.length) conditions.push(inArray(families.id, query.family));
	if (query.material.length) conditions.push(inArray(materials.id, query.material));
	if (query.finish.length) conditions.push(inArray(finishes.id, query.finish));
	if (query.available.length === 1)
		conditions.push(eq(filaments.available, query.available[0] === '1'));
	if (query.q) {
		const needle = '%' + casefold(query.q).replace(/[\\%_]/g, '\\$&') + '%';
		conditions.push(
			or(
				...[
					filaments.code,
					filaments.externalId,
					manufacturers.name,
					materials.name,
					families.name,
					filaments.colorName
				].map(
					(field) =>
						sql`casefold(coalesce(${field},'')) LIKE ${needle} ESCAPE ${String.fromCharCode(92)}`
				)
			)!
		);
	}
	let rows = baseQuery(c)
		.where(and(...conditions))
		.all();
	const byCode = (a: Filament, b: Filament) => Number(a.code.slice(4)) - Number(b.code.slice(4));
	if (query.color) {
		const target = hexToOklab(query.color);
		rows = rows
			.map((row) => ({ ...row, distance: colorDistance(target, hexToOklab(row.hexColor)) }))
			.sort((a, b) => a.distance - b.distance || byCode(a, b));
	} else
		rows.sort((a, b) =>
			query.sort === 'name'
				? a.colorName.localeCompare(b.colorName, 'es') || byCode(a, b)
				: query.sort === 'code'
					? byCode(a, b)
					: b.createdAt - a.createdAt || -byCode(a, b)
		);
	const total = rows.length,
		pages = Math.max(1, Math.ceil(total / pageSize));
	const page = Math.min(Math.trunc(query.page), pages);
	return {
		items: rows.slice((page - 1) * pageSize, page * pageSize),
		total,
		page,
		pages,
		catalogTotal: c.db
			.select({ count: sql<number>`count(*)` })
			.from(filaments)
			.get()!.count
	};
}
