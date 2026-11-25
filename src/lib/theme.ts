export type ThemePreference = 'auto' | 'light' | 'dark';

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
}
