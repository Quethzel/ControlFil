export type ThemePreference = 'auto' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_CHANGE_EVENT = 'filbase:themechange';

export function readThemePreference(root: HTMLElement): ThemePreference {
	const theme = root.dataset.theme;
	return theme === 'light' || theme === 'dark' ? theme : 'auto';
}

export function setThemePreference(root: HTMLElement, preference: ThemePreference): void {
	if (preference === 'auto') delete root.dataset.theme;
	else root.dataset.theme = preference;

	try {
		if (preference === 'auto') window.localStorage.removeItem('filbase-theme');
		else window.localStorage.setItem('filbase-theme', preference);
	} catch {
		// The current page can still use the selected theme.
	}

	if (
		typeof window !== 'undefined' &&
		typeof window.dispatchEvent === 'function' &&
		typeof CustomEvent !== 'undefined'
	) {
		window.dispatchEvent(
			new CustomEvent<ThemePreference>(THEME_CHANGE_EVENT, { detail: preference })
		);
	}
}

export function resolveTheme(root: HTMLElement, systemPrefersDark: boolean): ResolvedTheme {
	const preference = readThemePreference(root);
	if (preference === 'auto') return systemPrefersDark ? 'dark' : 'light';
	return preference;
}

export function toggleTheme(root: HTMLElement, systemPrefersDark: boolean): ThemePreference {
	const preference = resolveTheme(root, systemPrefersDark) === 'dark' ? 'light' : 'dark';
	setThemePreference(root, preference);
	return preference;
}
