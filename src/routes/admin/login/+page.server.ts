import { fail, redirect } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/db/runtime.js';
import { adminAccount } from '#lib/server/db/schema.js';
import { login, newSession } from '#lib/server/auth/service.js';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = ({ locals }) => {
	if (locals.admin) redirect(303, '/');
	return { configured: !!getDatabase().db.select().from(adminAccount).get() };
};
export const actions: Actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const f = await request.formData();
		const c = getDatabase();
		const message = await login(c, String(f.get('password') || ''), getClientAddress());
		if (message) return fail(400, { message });
		const s = newSession(c);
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
