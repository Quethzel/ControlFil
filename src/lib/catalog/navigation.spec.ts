import { describe, expect, it } from 'vitest';
import { catalogBackHref, withCatalogReturnTo } from './navigation.js';

describe('catalog navigation helpers', () => {
	it('falls back to the catalog root when returnTo has no active query', () => {
		expect(catalogBackHref(undefined)).toBe('/');
		expect(catalogBackHref(null)).toBe('/');
		expect(catalogBackHref('')).toBe('/');
		expect(catalogBackHref('/')).toBe('/');
		expect(catalogBackHref('/?')).toBe('/');
	});

	it('preserves valid catalog query parameters and rejects external targets', () => {
		expect(catalogBackHref('/?q=salvia')).toBe('/?q=salvia');
		expect(catalogBackHref('/?material=pla&page=2')).toBe('/?material=pla&page=2');
		expect(catalogBackHref('https://example.com/?q=salvia')).toBe('/');
		expect(catalogBackHref('//example.com/?q=salvia')).toBe('/');
		expect(catalogBackHref('/admin/cuenta?foo=1')).toBe('/');
	});

	it('omits returnTo when there are no active catalog filters or query params', () => {
		expect(withCatalogReturnTo('/filamentos/FIL-009', '/')).toBe('/filamentos/FIL-009');
		expect(withCatalogReturnTo('/filamentos/FIL-009', '/?')).toBe('/filamentos/FIL-009');
		expect(withCatalogReturnTo('/filamentos/FIL-009', null)).toBe('/filamentos/FIL-009');
		expect(withCatalogReturnTo('/admin/filamentos/FIL-009', '/')).toBe('/admin/filamentos/FIL-009');
		expect(withCatalogReturnTo('/admin/filamentos/nuevo', '/')).toBe('/admin/filamentos/nuevo');
	});

	it('appends returnTo when the catalog URL has active query criteria', () => {
		expect(withCatalogReturnTo('/filamentos/FIL-009', '/?q=salvia')).toBe(
			'/filamentos/FIL-009?returnTo=%2F%3Fq%3Dsalvia'
		);
		expect(
			withCatalogReturnTo('/admin/filamentos/FIL-009', '/?q=salvia&sort=code&view=table')
		).toBe('/admin/filamentos/FIL-009?returnTo=%2F%3Fq%3Dsalvia%26sort%3Dcode%26view%3Dtable');
	});

	it('supports custom catalog base paths', () => {
		expect(withCatalogReturnTo('/filamentos/FIL-009', '/catalogo', '/catalogo')).toBe(
			'/filamentos/FIL-009'
		);
		expect(withCatalogReturnTo('/filamentos/FIL-009', '/catalogo?q=pla', '/catalogo')).toBe(
			'/filamentos/FIL-009?returnTo=%2Fcatalogo%3Fq%3Dpla'
		);
	});
});
