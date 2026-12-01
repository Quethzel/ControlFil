export function accountNavigationName(displayName?: string | null): string {
	const parts = displayName?.trim().split(/\s+/).filter(Boolean) ?? [];
	if (!parts.length) return 'Cuenta';
	if (parts.length < 3) return parts.join(' ');
	return `${parts[0]} ${parts.at(-2)}`;
}
