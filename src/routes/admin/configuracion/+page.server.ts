import { fail, redirect } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/db/runtime.js';
import {
	catalogLists,
	catalogKind,
	saveCatalog,
	deleteCatalog,
	friendlyError
} from '#lib/server/catalogs/manage.js';
import { changePassword } from '#lib/server/auth/service.js';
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
	},
	password: async ({ request, cookies }) => {
		const f = await request.formData();
		if (f.get('next') !== f.get('confirm'))
			return fail(400, { message: 'Las contraseñas no coinciden.', error: true });
		try {
			await changePassword(
				getDatabase(),
				String(f.get('current') || ''),
				String(f.get('next') || '')
			);
		} catch (e) {
			return fail(400, {
				message: e instanceof Error ? e.message : 'No se pudo cambiar.',
				error: true
			});
		}
		cookies.delete('controlfil_session', { path: '/' });
		redirect(303, '/admin/login');
	}
};
