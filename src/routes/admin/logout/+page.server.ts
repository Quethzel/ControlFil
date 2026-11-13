import { redirect } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/db/runtime.js';
import { revoke } from '#lib/server/auth/service.js';
export const actions = {
	default: ({ cookies }: import('./$types').RequestEvent) => {
		revoke(getDatabase(), cookies.get('controlfil_session') || '');
		cookies.delete('controlfil_session', { path: '/' });
		redirect(303, '/admin/login');
	}
};
