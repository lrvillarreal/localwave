/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute, matchPrecache } from 'workbox-precaching';
import { NavigationRoute, registerRoute, setCatchHandler } from 'workbox-routing';
declare const self: ServiceWorkerGlobalScope & {
    __WB_MANIFEST: Array<string | {
        url: string;
        revision: string | null;
    }>;
};
const ART_CACHE = 'localwave-artwork-v1';
const MAX_ART = 80;
clientsClaim();
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
self.addEventListener('message', event => { if (event.data?.type === 'SKIP_WAITING')
    void self.skipWaiting(); });
// The built shell is used for every SPA navigation, even when offline.
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/assets\//, /^\/icons\//, /^\/__localwave_artwork\//] }));
async function readArtwork(id: string): Promise<Blob | null> {
    return new Promise(resolve => {
        const request = indexedDB.open('localwave-library');
        request.onupgradeneeded = () => request.transaction?.abort(); // UI owns schema creation/migrations.
        request.onerror = () => resolve(null);
        request.onsuccess = () => { const db = request.result; try {
            const tx = db.transaction('blobs', 'readonly');
            const get = tx.objectStore('blobs').get(id);
            let value: Blob | null = null;
            get.onsuccess = () => { const doc = get.result as {
                type?: string;
                blob?: Blob;
            } | undefined; if (doc?.type === 'artwork' && doc.blob instanceof Blob)
                value = doc.blob; };
            tx.oncomplete = () => { db.close(); resolve(value); };
            tx.onabort = tx.onerror = () => { db.close(); resolve(null); };
        }
        catch {
            db.close();
            resolve(null);
        } };
    });
}
registerRoute(({ url }) => url.origin === self.location.origin && /^\/__localwave_artwork\/[a-f0-9]{64}$/.test(url.pathname), async ({ request, url }) => {
    // Artwork is immutable by content hash. The bounded cache is derived from IndexedDB.
    const hash = url.pathname.split('/').pop()!;
    const cache = await caches.open(ART_CACHE);
    const cached = await cache.match(request);
    if (cached)
        return cached;
    const blob = await readArtwork(`artwork:${hash}`);
    if (!blob)
        return new Response('Artwork unavailable', { status: 404 });
    const response = new Response(blob, { headers: { 'Content-Type': blob.type || 'image/png', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
    try {
        await cache.put(request, response.clone());
        const keys = await cache.keys();
        for (const key of keys.slice(0, Math.max(0, keys.length - MAX_ART)))
            await cache.delete(key);
    }
    catch { /* Quota failures must not prevent artwork display. */ }
    return response;
});
setCatchHandler(async ({ request }) => request.mode === 'navigate' ? (await matchPrecache('/offline.html') ?? Response.error()) : Response.error());
self.addEventListener('activate', event => { event.waitUntil((async () => { for (const key of await caches.keys())
    if (key.startsWith('localwave-artwork-') && key !== ART_CACHE)
        await caches.delete(key); })()); });
