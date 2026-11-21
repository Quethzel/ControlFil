import { fail, redirect } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/db/runtime.js';
import { adminAccount } from '#lib/server/db/schema.js';
import { login } from '#lib/server/auth/service.js';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = ({ locals, cookies, setHeaders, url }) => {
	if (locals.admin) redirect(303, '/');
	const change = cookies.get('controlfil_account_change');
	if (change)
		cookies.delete('controlfil_account_change', {
			path: '/admin/login',
			secure: url.protocol === 'https:'
		});
	setHeaders({ 'cache-control': 'no-store' });
	return {
		configured: !!getDatabase().db.select().from(adminAccount).get(),
		accountChange: change === 'username' || change === 'password' ? change : null
	};
};
export const actions: Actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const f = await request.formData();
		const username = String(f.get('username') || '')
			.trim()
			.slice(0, 64);
		const s = await login(
			getDatabase(),
			username,
			String(f.get('password') || ''),
			getClientAddress()
		);
		if (typeof s === 'string') return fail(400, { message: s, username: username.slice(0, 64) });
		cookies.set('controlfil_session', s.token, {
			path: '/',
			httpOnly: true,
			sameSite: 'strict',
			secure: url.protocol === 'https:',
			expires: new Date(s.expiresAt)
		});
		redirect(303, '/');
	}
};
