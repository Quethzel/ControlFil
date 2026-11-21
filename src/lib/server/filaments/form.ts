import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { filaments, families } from '../db/schema.js';
import { getDatabase } from '../db/runtime.js';
import { catalogLists, friendlyError } from '../catalogs/manage.js';
import { saveWithCatalogs } from './deferred-catalogs.js';
import type { RequestEvent } from '@sveltejs/kit';
export function formLoad(code?: string) {
	const c = getDatabase();
	const item = code ? c.db.select().from(filaments).where(eq(filaments.code, code)).get() : null;
	if (code && !item) error(404, 'Filamento no encontrado.');
	return {
		item,
		catalogs: catalogLists(c),
		manufacturerId: item
			? c.db.select().from(families).where(eq(families.id, item.familyId)).get()!.manufacturerId
			: null
	};
}
export async function saveForm(event: RequestEvent, code?: string) {
	const f = await event.request.formData();
	const values = {
		manufacturerId: String(f.get('manufacturerId') || ''),
		familyId: String(f.get('familyId') || ''),
		materialId: String(f.get('materialId') || ''),
		finishId: String(f.get('finishId') || ''),
		colorName: String(f.get('colorName') || ''),
		hexColor: String(f.get('hexColor') || ''),
		externalId: String(f.get('externalId') || ''),
		notes: String(f.get('notes') || ''),
		available: true
	};
	let result;
	try {
		result = saveWithCatalogs(getDatabase(), code, values, f.get('confirmDuplicate') === 'yes');
	} catch (e) {
		const errors =
			e instanceof z.ZodError
				? Object.fromEntries(e.issues.map((i) => [i.path[0], i.message]))
				: {};
		return fail(400, { values, errors, message: friendlyError(e) });
	}
	if (result.duplicate)
		return fail(409, {
			values,
			errors: {},
			duplicate: result.duplicate,
			message: 'Ya existe un filamento parecido. Revisa los códigos antes de guardar otro.'
		});
	redirect(303, `/filamentos/${result.item!.code}?saved=1`);
}
