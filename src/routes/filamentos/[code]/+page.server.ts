import { error, fail } from '@sveltejs/kit';
const env = process.env;
import { getDatabase } from '#lib/server/db/runtime.js';
import { getFilament } from '#lib/server/search/catalog.js';
export function load({ params, url }: { params: { code: string }; url: URL }) {
	if (!/^FIL-\d{3,}$/.test(params.code)) error(404, 'Filamento no encontrado.');
	const item = getFilament(getDatabase(), params.code);
	if (!item) error(404, 'Filamento no encontrado.');
	const back = url.searchParams.get('returnTo') || '/';
	return {
		item,
		returnTo: back === '/' || back.startsWith('/?') ? back : '/',
		demo: env.DEMO_MODE === 'true'
	};
}

export const actions: import('./$types').Actions = {
	availability: async ({ locals, request, params }) => {
		if (!locals.admin) error(403, 'Inicia sesión para modificar filamentos.');
		const f = await request.formData();
		if (!['true', 'false'].includes(String(f.get('available'))))
			return fail(400, { message: 'Disponibilidad no válida.', success: false });
		const { setAvailability } = await import('#lib/server/filaments/manage.js');
		const item = setAvailability(getDatabase(), params.code, f.get('available') === 'true');
		if (!item) error(404);
		return { message: 'Disponibilidad actualizada.', success: true };
	}
};
