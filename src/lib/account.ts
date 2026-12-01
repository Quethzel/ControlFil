export function accountNavigationName(displayName?: string | null): string {
	const parts = displayName?.trim().split(/\s+/).filter(Boolean) ?? [];
	if (!parts.length) return 'Cuenta';
	// Three words can mean two given names or two surnames. Keep the first two.
	if (parts.length <= 3) return parts.slice(0, 2).join(' ');
	return `${parts[0]} ${parts.at(-2)}`;
}
