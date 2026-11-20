import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { manufacturers, families, materials, finishes } from '../db/schema.js';
import { casefold, type Connection } from '../db/connection.js';
import { filamentSchema } from '../../schemas/filament.js';
import { saveFilament } from './manage.js';
export type CatalogFields = {
	manufacturerId: string;
	familyId: string;
	materialId: string;
	finishId: string;
};
function invalid(field: string, message: string): never {
	throw new z.ZodError([{ code: 'custom', path: [field], message }]);
}
function selection(raw: string, field: string): { id: number } | { name: string } {
	if (raw.startsWith('new:')) {
		const name = raw.slice(4).normalize('NFC').trim();
		if (!name || name.length > 200) invalid(field, 'Usa un nombre de entre 1 y 200 caracteres.');
		return { name };
	}
	const id = Number(raw);
	if (!/^\d+$/.test(raw) || !Number.isSafeInteger(id) || id < 1)
		invalid(field, 'Selecciona un valor existente o elige la opción Crear.');
	return { id };
}
class DuplicateWarning extends Error {
	constructor(public codes: string[]) {
		super('Duplicate warning');
	}
}
export function saveWithCatalogs(
	c: Connection,
	code: string | undefined,
	input: CatalogFields & {
		colorName: string;
		hexColor: string;
		externalId?: string;
		notes?: string;
	},
	confirmed = false
): ReturnType<typeof saveFilament> {
	// Validate ordinary fields before resolving any pending catalogue entries.
	const data = filamentSchema
		.omit({ familyId: true, materialId: true, finishId: true })
		.parse(input);
	const manufacturer = selection(input.manufacturerId, 'manufacturerId'),
		family = selection(input.familyId, 'familyId'),
		material = selection(input.materialId, 'materialId'),
		finish = selection(input.finishId, 'finishId');
	try {
		return c.db.transaction(
			() => {
				function resolve(
					table: typeof manufacturers | typeof materials | typeof finishes,
					s: { id: number } | { name: string },
					field: string
				) {
					if ('id' in s) {
						const row = c.db.select().from(table).where(eq(table.id, s.id)).get();
						if (!row) invalid(field, 'El valor ya no existe. Selecciona otro.');
						return row.id;
					}
					const found = c.db
						.select()
						.from(table)
						.where(sql`casefold(${table.name}) = ${casefold(s.name)}`)
						.get();
					return found?.id ?? c.db.insert(table).values({ name: s.name }).returning().get()!.id;
				}
				const manufacturerId = resolve(manufacturers, manufacturer, 'manufacturerId');
				let familyId: number;
				if ('id' in family) {
					const row = c.db.select().from(families).where(eq(families.id, family.id)).get();
					if (!row || row.manufacturerId !== manufacturerId)
						invalid('familyId', 'Selecciona una familia del fabricante elegido.');
					familyId = row.id;
				} else {
					const found = c.db
						.select()
						.from(families)
						.where(
							and(
								eq(families.manufacturerId, manufacturerId),
								sql`casefold(${families.name}) = ${casefold(family.name)}`
							)
						)
						.get();
					familyId =
						found?.id ??
						c.db.insert(families).values({ manufacturerId, name: family.name }).returning().get()!
							.id;
				}
				const materialId = resolve(materials, material, 'materialId'),
					finishId = resolve(finishes, finish, 'finishId');
				const result = saveFilament(
					c,
					code,
					{ ...data, familyId, materialId, finishId },
					manufacturerId,
					confirmed
				);
				// Returning a warning must not commit the entries resolved above.
				if (result.duplicate) throw new DuplicateWarning(result.duplicate);
				return result;
			},
			{ behavior: 'immediate' }
		);
	} catch (e) {
		if (e instanceof DuplicateWarning) return { duplicate: e.codes };
		throw e;
	}
}
