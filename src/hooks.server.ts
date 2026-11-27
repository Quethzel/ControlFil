import { error, redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { getDatabase } from '#lib/server/db/runtime.js';
import { authenticate } from '#lib/server/auth/service.js';
export const handle: Handle = async ({ event, resolve }) => {
	if (
		!['GET', 'HEAD', 'OPTIONS'].includes(event.request.method) &&
		event.request.headers.get('origin') !== event.url.origin
	)
		error(403, 'Origen de solicitud no válido.');
	const firebasePreview = import.meta.env.DEV && import.meta.env.MODE === 'firebase';
	if (firebasePreview && event.route.id === '/') redirect(307, '/firebase/acceso');
	if (event.route.id?.startsWith('/firebase/')) {
		if (!firebasePreview) error(404);
		event.locals.admin = false;
		return resolve(event);
	}

	event.locals.admin = authenticate(getDatabase(), event.cookies.get('controlfil_session'));
	const publicPaths = ['/admin/login', '/admin/setup', '/admin/reset-password'];
	if (
		event.url.pathname.startsWith('/admin') &&
		!publicPaths.includes(event.url.pathname) &&
		!event.locals.admin
	)
		redirect(303, '/admin/login');
	return resolve(event);
};
