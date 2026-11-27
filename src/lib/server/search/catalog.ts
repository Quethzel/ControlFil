import { and, eq, inArray, or, sql } from 'drizzle-orm';
import {
	paginateCatalog,
	parseCatalogQuery as parseQuery,
	type CatalogQuery,
	type Filament
} from '../../catalog/search.js';
import type { Connection } from '../db/connection.js';
import { casefold } from '../db/connection.js';
import { families, filaments, finishes, manufacturers, materials } from '../db/schema.js';

export function parseCatalogQuery(params: URLSearchParams) {
	return parseQuery(params, (id) => {
		const value = Number(id);
		return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(value) ? value : undefined;
	});
}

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
export function getFilament(c: Connection, code: string): Filament | undefined {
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
export function searchCatalog(c: Connection, query: CatalogQuery<number>) {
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
	const rows = baseQuery(c)
		.where(and(...conditions))
		.all();
	return {
		...paginateCatalog(rows, query),
		catalogTotal: c.db
			.select({ count: sql<number>`count(*)` })
			.from(filaments)
			.get()!.count
	};
}
