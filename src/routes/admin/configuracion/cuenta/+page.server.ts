import { fail, redirect } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/db/runtime.js';
import { changePassword } from '#lib/server/auth/service.js';
import type { Actions } from './$types';

export const actions: Actions = {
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
