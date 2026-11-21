import { fail, redirect } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/db/runtime.js';
import { recoveryUsername, resetPassword } from '#lib/server/auth/service.js';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = ({ url, setHeaders }) => {
	setHeaders({ 'referrer-policy': 'same-origin', 'cache-control': 'no-store' });
	const token = url.searchParams.get('token') || '';
	return { token, username: recoveryUsername(getDatabase(), token) };
};
export const actions: Actions = {
	default: async ({ request }) => {
		const f = await request.formData();
		const password = String(f.get('password') || '');
		if (password !== f.get('confirm'))
			return fail(400, { message: 'Las contraseñas no coinciden.' });
		try {
			await resetPassword(getDatabase(), String(f.get('token') || ''), password);
		} catch (e) {
			return fail(400, {
				message: e instanceof Error ? e.message : 'No se pudo restablecer la contraseña.'
			});
		}
		redirect(303, '/admin/login');
	}
};
