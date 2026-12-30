import { describe, expect, it } from 'vitest';
import {
	pageSize,
	paginateCatalog,
	parseCatalogQuery,
	resolveCatalogView,
	type Filament
} from './search.js';

function makeFilament(index: number): Filament {
	return {
		code: `FIL-${String(index).padStart(3, '0')}`,
		colorName: `Color ${index}`,
		hexColor: '#A5B9AC',
		externalId: null,
		printTempMinC: null,
		printTempMaxC: null,
		dryingTempC: null,
		dryingHours: null,
		available: true,
		notes: null,
		createdAt: index,
		updatedAt: index,
		manufacturer: 'Marca',
		family: 'Familia',
		material: 'PLA',
		finish: 'Mate'
	};
}

describe('catalog view resolution', () => {
	const parse = (search = '') =>
		parseCatalogQuery(new URLSearchParams(search), (value) => value || undefined);

	it('defaults to carousel on mobile and grid on desktop/tablet', () => {
		const query = parse();
		expect(query.explicitView).toBeNull();
		expect(query.view).toBe('grid');
		expect(resolveCatalogView(query, true)).toBe('carousel');
		expect(resolveCatalogView(query, false)).toBe('grid');
	});

	it('allows switching to grid on mobile and ignores table view on mobile', () => {
		expect(resolveCatalogView(parse('view=grid'), true)).toBe('grid');
		expect(resolveCatalogView(parse('view=carousel'), true)).toBe('carousel');
		expect(resolveCatalogView(parse('view=table'), true)).toBe('carousel');
	});

	it('preserves grid and table on desktop/tablet and falls back from carousel to grid', () => {
		expect(resolveCatalogView(parse('view=grid'), false)).toBe('grid');
		expect(resolveCatalogView(parse('view=table'), false)).toBe('table');
		expect(resolveCatalogView(parse('view=carousel'), false)).toBe('grid');
	});
});

describe('catalog pagination and full carousel list', () => {
	it('returns both the paginated page slice and the full ordered list', () => {
		const rows = Array.from({ length: pageSize + 5 }, (_, i) => makeFilament(i + 1));
		const query = parseCatalogQuery(new URLSearchParams('sort=code&page=2'), (v) => v || undefined);

		const result = paginateCatalog(rows, query);
		expect(result.total).toBe(pageSize + 5);
		expect(result.pages).toBe(2);
		expect(result.page).toBe(2);
		expect(result.items).toHaveLength(5);
		expect(result.items[0].code).toBe('FIL-013');
		expect(result.allItems).toHaveLength(pageSize + 5);
		expect(result.allItems[0].code).toBe('FIL-001');
		expect(result.allItems.at(-1)?.code).toBe('FIL-017');
	});
});
