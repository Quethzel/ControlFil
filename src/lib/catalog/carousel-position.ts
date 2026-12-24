import type { Filament } from './search.js';

export const CAROUSEL_POSITION_STORAGE_KEY = 'filbase-carousel-position';

type StoredPosition = {
	scope: string;
	code: string;
	index: number;
};

let memoryPosition: StoredPosition | null = null;

export function carouselScopeKey(pathname: string, search: string): string {
	const params = new URLSearchParams(search);
	params.delete('view');
	params.delete('page');
	params.sort();
	const query = params.toString();
	return query ? `${pathname}?${query}` : pathname;
}

function readStoredPosition(): StoredPosition | null {
	if (typeof window !== 'undefined') {
		try {
			const raw = window.sessionStorage.getItem(CAROUSEL_POSITION_STORAGE_KEY);
			if (!raw) return memoryPosition;
			const parsed = JSON.parse(raw) as Partial<StoredPosition>;
			if (
				typeof parsed.scope === 'string' &&
				typeof parsed.code === 'string' &&
				typeof parsed.index === 'number' &&
				Number.isFinite(parsed.index)
			) {
				return { scope: parsed.scope, code: parsed.code, index: parsed.index };
			}
			return memoryPosition;
		} catch {
			return memoryPosition;
		}
	}
	return memoryPosition;
}

export function saveCarouselPosition(scope: string, code: string, index: number): void {
	const next: StoredPosition = { scope, code, index: Math.max(0, Math.trunc(index)) };
	memoryPosition = next;
	if (typeof window !== 'undefined') {
		try {
			window.sessionStorage.setItem(CAROUSEL_POSITION_STORAGE_KEY, JSON.stringify(next));
		} catch {
			// Fall back to in-memory position when sessionStorage is unavailable.
		}
	}
}

export function resolveRestoredCarouselIndex(
	scope: string,
	items: readonly Pick<Filament, 'code'>[]
): number {
	if (items.length <= 1) return 0;
	const saved = readStoredPosition();
	if (!saved || saved.scope !== scope) return 0;
	const byCode = items.findIndex((item) => item.code === saved.code);
	if (byCode >= 0) return byCode;
	return Math.max(0, Math.min(items.length - 1, saved.index));
}

export function clearCarouselPosition(): void {
	memoryPosition = null;
	if (typeof window !== 'undefined') {
		try {
			window.sessionStorage.removeItem(CAROUSEL_POSITION_STORAGE_KEY);
		} catch {
			// Ignore storage errors.
		}
	}
}
