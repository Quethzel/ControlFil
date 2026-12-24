import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	CAROUSEL_POSITION_STORAGE_KEY,
	carouselScopeKey,
	clearCarouselPosition,
	resolveRestoredCarouselIndex,
	saveCarouselPosition
} from './carousel-position.js';

function createSessionBrowser() {
	const storage = new Map<string, string>();
	const sessionStorage = {
		getItem: (key: string) => storage.get(key) ?? null,
		setItem: (key: string, value: string) => storage.set(key, value),
		removeItem: (key: string) => storage.delete(key)
	};
	vi.stubGlobal('window', { sessionStorage });
	return { sessionStorage };
}

afterEach(() => {
	clearCarouselPosition();
	vi.unstubAllGlobals();
});

describe('carousel position restoration', () => {
	const items = [
		{ code: 'FIL-001' },
		{ code: 'FIL-002' },
		{ code: 'FIL-003' },
		{ code: 'FIL-004' }
	];

	it('normalizes scope keys ignoring view and page params', () => {
		expect(carouselScopeKey('/', '')).toBe('/');
		expect(carouselScopeKey('/', '?view=carousel&page=2')).toBe('/');
		expect(carouselScopeKey('/', '?material=pla&q=rojo&view=grid')).toBe('/?material=pla&q=rojo');
		expect(carouselScopeKey('/', '?q=rojo&material=pla')).toBe('/?material=pla&q=rojo');
	});

	it('restores the exact filament code when returning to the same scope', () => {
		createSessionBrowser();
		saveCarouselPosition('/', 'FIL-003', 2);

		expect(resolveRestoredCarouselIndex('/', items)).toBe(2);
		expect(resolveRestoredCarouselIndex('/?q=otro', items)).toBe(0);
	});

	it('finds the saved filament even if list order shifts slightly and clamps if removed', () => {
		createSessionBrowser();
		saveCarouselPosition('/', 'FIL-003', 2);

		const reordered = [{ code: 'FIL-004' }, { code: 'FIL-003' }, { code: 'FIL-001' }];
		expect(resolveRestoredCarouselIndex('/', reordered)).toBe(1);

		const shortened = [{ code: 'FIL-001' }, { code: 'FIL-002' }];
		expect(resolveRestoredCarouselIndex('/', shortened)).toBe(1);
	});

	it('falls back to memory when sessionStorage is blocked', () => {
		vi.stubGlobal('window', {
			get sessionStorage() {
				throw new Error('Blocked');
			}
		});
		saveCarouselPosition('/', 'FIL-004', 3);
		expect(resolveRestoredCarouselIndex('/', items)).toBe(3);
	});

	it('ignores corrupted sessionStorage entries safely', () => {
		const { sessionStorage } = createSessionBrowser();
		sessionStorage.setItem(CAROUSEL_POSITION_STORAGE_KEY, '{not-json');
		expect(resolveRestoredCarouselIndex('/', items)).toBe(0);
	});
});
