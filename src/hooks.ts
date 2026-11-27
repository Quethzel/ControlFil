export function reroute({ url }: { url: URL }) {
	if (
		import.meta.env.DEV &&
		import.meta.env.MODE === 'firebase' &&
		/^\/filamentos\/[^/]+\/?$/.test(url.pathname)
	) {
		return `/firebase${url.pathname}`;
	}
}
