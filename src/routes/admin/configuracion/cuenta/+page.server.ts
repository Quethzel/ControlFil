import { fail, redirect } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/db/runtime.js';
import { changePassword, changeUsername, getAdminUsername } from '#lib/server/auth/service.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ username: getAdminUsername(getDatabase()) });

export const actions: Actions = {
	username: async ({ request, cookies }) => {
		const form = await request.formData();
		const username = String(form.get('username') || '');
		try {
			await changeUsername(getDatabase(), username, String(form.get('current') || ''));
		} catch (e) {
			return fail(400, {
				field: 'username',
				username,
				message: e instanceof Error ? e.message : 'No se pudo cambiar el usuario.'
			});
		}
		cookies.delete('controlfil_session', { path: '/' });
		redirect(303, '/admin/login');
	},
	password: async ({ request, cookies }) => {
		const f = await request.formData();
		if (f.get('next') !== f.get('confirm'))
			return fail(400, { message: 'Las contraseñas no coinciden.', field: 'password' });
		try {
			await changePassword(
				getDatabase(),
				String(f.get('current') || ''),
				String(f.get('next') || '')
			);
		} catch (e) {
			return fail(400, {
				message: e instanceof Error ? e.message : 'No se pudo cambiar.',
				field: 'password'
			});
		}
		cookies.delete('controlfil_session', { path: '/' });
		redirect(303, '/admin/login');
	}
};
