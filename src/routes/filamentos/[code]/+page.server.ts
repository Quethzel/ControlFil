import { error, fail, redirect } from '@sveltejs/kit';
const env = process.env;
import { getDatabase } from '#lib/server/db/runtime.js';
import { getFilament } from '#lib/server/search/catalog.js';
import { deleteFilament, setAvailability } from '#lib/server/filaments/manage.js';
function catalogReturn(url: URL) {
	const back = url.searchParams.get('returnTo') || '/';
	return back === '/' || back.startsWith('/?') ? back : '/';
}

export function load({ params, url }: { params: { code: string }; url: URL }) {
	if (!/^FIL-\d{3,}$/.test(params.code)) error(404, 'Filamento no encontrado.');
	const item = getFilament(getDatabase(), params.code);
	if (!item) error(404, 'Filamento no encontrado.');
	return {
		item,
		returnTo: catalogReturn(url),
		demo: env.DEMO_MODE === 'true'
	};
}

export const actions: import('./$types').Actions = {
	availability: async ({ locals, request, params }) => {
		if (!locals.admin) error(403, 'Inicia sesión para modificar filamentos.');
		const f = await request.formData();
		if (!['true', 'false'].includes(String(f.get('available'))))
			return fail(400, { message: 'Disponibilidad no válida.', success: false });
		const item = setAvailability(getDatabase(), params.code, f.get('available') === 'true');
		if (!item) error(404);
		return { message: 'Disponibilidad actualizada.', success: true };
	},
	remove: async ({ locals, params, request, url }) => {
		if (!locals.admin) error(403, 'Inicia sesión para eliminar filamentos.');
		const form = await request.formData();
		if (form.get('confirmCode') !== params.code)
			return fail(400, { message: 'Confirma qué filamento quieres eliminar.', success: false });
		if (!deleteFilament(getDatabase(), params.code)) error(404, 'Filamento no encontrado.');
		redirect(303, catalogReturn(url));
	}
};
