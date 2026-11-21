import { fail, redirect, type Cookies } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/db/runtime.js';
import { changePassword, changeUsername, getAdminUsername } from '#lib/server/auth/service.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const edit = url.searchParams.get('edit');
	return {
		username: getAdminUsername(getDatabase()),
		edit: edit === 'username' || edit === 'password' ? edit : null
	};
};

function returnToLogin(cookies: Cookies, url: URL, field: 'username' | 'password') {
	const secure = url.protocol === 'https:';
	cookies.delete('controlfil_session', { path: '/', secure });
	cookies.set('controlfil_account_change', field, {
		path: '/admin/login',
		httpOnly: true,
		secure,
		sameSite: 'strict',
		maxAge: 60
	});
	redirect(303, '/admin/login');
}

export const actions: Actions = {
	username: async ({ request, cookies, url }) => {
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
		returnToLogin(cookies, url, 'username');
	},
	password: async ({ request, cookies, url }) => {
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
		returnToLogin(cookies, url, 'password');
	}
};
