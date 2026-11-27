import { version } from '$app/env';
import { self } from '$app/service-worker';

const cachePrefix = 'filbase-offline-';
const cacheName = cachePrefix + version;
const offlinePage = '/offline.html';

self.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(cacheName);
			await cache.add(new Request(offlinePage, { cache: 'reload' }));
			await self.skipWaiting();
		})()
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const stale = (await caches.keys()).filter(
				(name) => name.startsWith(cachePrefix) && name !== cacheName
			);
			await Promise.all(stale.map((name) => caches.delete(name)));
			await self.clients.claim();
		})()
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (
		request.method !== 'GET' ||
		request.mode !== 'navigate' ||
		url.origin !== self.location.origin ||
		url.pathname.startsWith('/__/')
	)
		return;

	// Only substitute a static message when the document cannot reach the network.
	event.respondWith(
		fetch(request).catch(
			async () => (await caches.match(offlinePage, { cacheName })) ?? Response.error()
		)
	);
});
