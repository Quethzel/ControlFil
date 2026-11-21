import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { families, filaments } from '../db/schema.js';
import { filamentSchema } from '../../schemas/filament.js';
import { casefold, type Connection } from '../db/connection.js';
import { createFilament } from './create.js';
export function saveFilament(
	c: Connection,
	code: string | undefined,
	input: unknown,
	manufacturerId: number,
	confirmed: boolean
) {
	const data = filamentSchema.parse(input);
	const family = c.db.select().from(families).where(eq(families.id, data.familyId)).get();
	if (!family || family.manufacturerId !== manufacturerId)
		throw new z.ZodError([
			{
				code: 'custom',
				path: ['familyId'],
				message: 'Selecciona una familia del fabricante elegido.'
			}
		]);
	return c.db.transaction(
		(tx) => {
			const duplicates = tx
				.select({ code: filaments.code })
				.from(filaments)
				.where(
					and(
						eq(filaments.familyId, data.familyId),
						sql`casefold(${filaments.colorName}) = ${casefold(data.colorName)}`,
						sql`coalesce(casefold(${filaments.externalId}), '') = ${casefold(data.externalId || '')}`
					)
				)
				.all()
				.filter((r) => r.code !== code);
			if (duplicates.length && !confirmed) return { duplicate: duplicates.map((r) => r.code) };
			if (!code) return { item: createFilament(c, data) };
			const current = tx.select().from(filaments).where(eq(filaments.code, code)).get();
			if (!current) throw new Error('Registro inexistente.');
			const { available, ...changes } = data;
			return {
				item: tx
					.update(filaments)
					.set({ ...changes, updatedAt: Date.now() })
					.where(eq(filaments.code, code))
					.returning()
					.get()!
			};
		},
		{ behavior: 'immediate' }
	);
}
export function setAvailability(c: Connection, code: string, available: boolean) {
	return c.db
		.update(filaments)
		.set({ available, updatedAt: Date.now() })
		.where(eq(filaments.code, code))
		.returning()
		.get();
}

export function deleteFilament(c: Connection, code: string) {
	return c.db
		.delete(filaments)
		.where(eq(filaments.code, code))
		.returning({ code: filaments.code })
		.get();
}
