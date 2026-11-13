import { error } from '@sveltejs/kit';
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
