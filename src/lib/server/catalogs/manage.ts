import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { manufacturers, families, materials, finishes, filaments } from '../db/schema.js';
import type { Connection } from '../db/connection.js';
export const kinds = ['manufacturers', 'families', 'materials', 'finishes'] as const;
export type Kind = (typeof kinds)[number];
const tables = { manufacturers, families, materials, finishes };
export function catalogKind(value: unknown): Kind {
	return z.enum(kinds).parse(value);
}
export function saveCatalog(
	c: Connection,
	kind: Kind,
	input: { id?: number; name: string; manufacturerId?: number }
) {
	const name = z.string().trim().min(1, 'Escribe un nombre.').max(200).parse(input.name);
	const table = tables[kind];
	if (kind === 'families') {
		const manufacturerId = z.number().int().positive().parse(input.manufacturerId);
		if (input.id)
			return c.db
				.update(families)
				.set({ name, manufacturerId })
				.where(eq(families.id, input.id))
				.returning()
				.get();
		return c.db.insert(families).values({ name, manufacturerId }).returning().get();
	}
	if (input.id)
		return c.db.update(table).set({ name }).where(eq(table.id, input.id)).returning().get();
	return c.db.insert(table).values({ name }).returning().get();
}
export function deleteCatalog(c: Connection, kind: Kind, id: number) {
	return c.db.delete(tables[kind]).where(eq(tables[kind].id, id)).run();
}
export function catalogLists(c: Connection) {
	return {
		manufacturers: c.db
			.select({
				id: manufacturers.id,
				name: manufacturers.name,
				uses: sql<number>`(select count(*) from families where manufacturer_id = ${sql.raw('manufacturers.id')})`
			})
			.from(manufacturers)
			.orderBy(manufacturers.name)
			.all(),
		families: c.db
			.select({
				id: families.id,
				name: families.name,
				manufacturerId: families.manufacturerId,
				uses: sql<number>`(select count(*) from filaments where family_id = ${sql.raw('families.id')})`
			})
			.from(families)
			.orderBy(families.name)
			.all(),
		materials: c.db
			.select({
				id: materials.id,
				name: materials.name,
				uses: sql<number>`(select count(*) from filaments where material_id = ${sql.raw('materials.id')})`
			})
			.from(materials)
			.orderBy(materials.name)
			.all(),
		finishes: c.db
			.select({
				id: finishes.id,
				name: finishes.name,
				uses: sql<number>`(select count(*) from filaments where finish_id = ${sql.raw('finishes.id')})`
			})
			.from(finishes)
			.orderBy(finishes.name)
			.all()
	};
}
export function friendlyError(e: unknown) {
	const s = e instanceof Error ? e.message : '';
	if (s.includes('UNIQUE'))
		return 'Ya existe un valor con ese nombre en este catálogo o fabricante.';
	if (s.includes('FOREIGN KEY'))
		return 'No se puede completar: el valor está en uso o una relación ya no existe.';
	if (e instanceof z.ZodError) return 'Comprueba los campos obligatorios y sus valores.';
	return 'No se pudo guardar. Revisa los datos e inténtalo de nuevo.';
}
