import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readThemePreference, resolveTheme, setThemePreference, toggleTheme } from './theme.js';

const template = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const bootstrap = template.match(/<script>([\s\S]+?)<\/script>/)?.[1] ?? '';

function createBrowser(value?: string) {
	const root = { dataset: {} } as HTMLElement;
	const storage = new Map<string, string>();
	if (value !== undefined) storage.set('filbase-theme', value);
	const localStorage = {
		getItem: (key: string) => storage.get(key) ?? null,
		setItem: (key: string, next: string) => storage.set(key, next),
		removeItem: (key: string) => storage.delete(key)
	};
	vi.stubGlobal('window', { localStorage });
	return { root, localStorage };
}

afterEach(() => vi.unstubAllGlobals());

describe('theme before hydration', () => {
	it('loads the preference before the SvelteKit head and body', () => {
		expect(bootstrap).not.toBe('');
		expect(template.indexOf(bootstrap)).toBeLessThan(template.indexOf('%sveltekit.head%'));
		expect(template.indexOf('%sveltekit.head%')).toBeLessThan(template.indexOf('<body'));
	});

	it.each(['light', 'dark'] as const)('applies saved %s from the initial HTML', (theme) => {
		const { root, localStorage } = createBrowser(theme);
		runInNewContext(bootstrap, { document: { documentElement: root }, localStorage });
		expect(root.dataset.theme).toBe(theme);
		expect(readThemePreference(root)).toBe(theme);
	});

	it.each([undefined, 'auto', 'invalid'])('uses the system for stored value %s', (value) => {
		const { root, localStorage } = createBrowser(value);
		runInNewContext(bootstrap, { document: { documentElement: root }, localStorage });
		expect(root.dataset.theme).toBeUndefined();
		expect(readThemePreference(root)).toBe('auto');
	});
});

describe('theme selection', () => {
	it('resolves and leaves the automatic system preference on the opposite explicit theme', () => {
		const { root, localStorage } = createBrowser();
		expect(resolveTheme(root, true)).toBe('dark');
		expect(toggleTheme(root, true)).toBe('light');
		expect(localStorage.getItem('filbase-theme')).toBe('light');
		expect(resolveTheme(root, true)).toBe('light');

		setThemePreference(root, 'auto');
		expect(resolveTheme(root, false)).toBe('light');
		expect(toggleTheme(root, false)).toBe('dark');
		expect(localStorage.getItem('filbase-theme')).toBe('dark');
	});

	it.each(['light', 'dark'] as const)('applies and persists %s through a reload', (theme) => {
		const { root, localStorage } = createBrowser();
		setThemePreference(root, theme);
		expect(root.dataset.theme).toBe(theme);
		expect(localStorage.getItem('filbase-theme')).toBe(theme);

		const reloadedRoot = { dataset: {} } as HTMLElement;
		runInNewContext(bootstrap, { document: { documentElement: reloadedRoot }, localStorage });
		expect(readThemePreference(reloadedRoot)).toBe(theme);
	});

	it('returns to the system and clears the manual preference', () => {
		const { root, localStorage } = createBrowser('dark');
		runInNewContext(bootstrap, { document: { documentElement: root }, localStorage });
		setThemePreference(root, 'auto');
		expect(root.dataset.theme).toBeUndefined();
		expect(localStorage.getItem('filbase-theme')).toBeNull();
	});

	it('allows switching when the browser denies storage', () => {
		const { root } = createBrowser();
		const restrictedBrowser = {
			document: { documentElement: root },
			get localStorage() {
				throw new Error('Storage blocked by browser');
			}
		};
		vi.stubGlobal('window', restrictedBrowser);

		runInNewContext(bootstrap, restrictedBrowser);
		expect(readThemePreference(root)).toBe('auto');
		setThemePreference(root, 'dark');
		expect(readThemePreference(root)).toBe('dark');
		setThemePreference(root, 'auto');
		expect(readThemePreference(root)).toBe('auto');
	});
});
