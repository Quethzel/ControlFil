import { fail } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/db/runtime.js';
import {
	catalogLists,
	catalogKind,
	saveCatalog,
	deleteCatalog,
	friendlyError
} from '#lib/server/catalogs/manage.js';
import type { Actions } from './$types';
export function load() {
	return { catalogs: catalogLists(getDatabase()) };
}
export const actions: Actions = {
	save: async ({ request }) => {
		const f = await request.formData();
		try {
			saveCatalog(getDatabase(), catalogKind(f.get('kind')), {
				id: Number(f.get('id')) || undefined,
				name: String(f.get('name') || ''),
				manufacturerId: Number(f.get('manufacturerId'))
			});
			return { message: 'Catálogo guardado.' };
		} catch (e) {
			return fail(400, { message: friendlyError(e), error: true });
		}
	},
	remove: async ({ request }) => {
		const f = await request.formData();
		try {
			deleteCatalog(getDatabase(), catalogKind(f.get('kind')), Number(f.get('id')));
			return { message: 'Valor eliminado.' };
		} catch (e) {
			return fail(400, { message: friendlyError(e), error: true });
		}
	}
};
