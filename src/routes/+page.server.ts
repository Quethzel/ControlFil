const env = process.env;
import { getDatabase } from '#lib/server/db/runtime.js';
import { getCatalogOptions, parseCatalogQuery, searchCatalog } from '#lib/server/search/catalog.js';

export function load({ url }: { url: URL }) {
	const query = parseCatalogQuery(url.searchParams);
	const c = getDatabase();
	return {
		query,
		...searchCatalog(c, query),
		options: getCatalogOptions(c),
		demo: env.DEMO_MODE === 'true'
	};
}
