export const catalogHref = '/';

export function catalogBackHref(returnTo?: string | null, base = catalogHref): string {
	return returnTo?.startsWith(`${base}?`) && returnTo.length > base.length + 1 ? returnTo : base;
}

export function withCatalogReturnTo(
	href: string,
	target?: string | null,
	base = catalogHref
): string {
	const back = catalogBackHref(target, base);
	return back === base ? href : `${href}?returnTo=${encodeURIComponent(back)}`;
}
