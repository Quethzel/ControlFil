import { fail, redirect } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/db/runtime.js';
import { setup } from '#lib/server/auth/service.js';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = ({ url, setHeaders }) => {
	setHeaders({ 'referrer-policy': 'same-origin', 'cache-control': 'no-store' });
	return { token: url.searchParams.get('token') || '' };
};
export const actions: Actions = {
	default: async ({ request }) => {
		const f = await request.formData();
		const username = String(f.get('username') || '');
		const password = String(f.get('password') || '');
		if (password !== f.get('confirm'))
			return fail(400, { message: 'Las contraseñas no coinciden.', username });
		try {
			await setup(getDatabase(), String(f.get('token') || ''), password, username);
		} catch (e) {
			return fail(400, {
				message: e instanceof Error ? e.message : 'No se pudo crear la cuenta.',
				username
			});
		}
		redirect(303, '/admin/login');
	}
};
