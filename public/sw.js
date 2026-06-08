// Vosa Fiji Service Worker — offline caching + PWA support

const CACHE_VERSION = 'v1';
const STATIC_CACHE = `vosa-static-${CACHE_VERSION}`;
const API_CACHE = `vosa-api-${CACHE_VERSION}`;
const IMAGE_CACHE = `vosa-images-${CACHE_VERSION}`;
const OFFLINE_URL = '/offline';

const PRECACHE_URLS = ['/', '/offline', '/manifest.json'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(cache => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k.startsWith('vosa-') && ![STATIC_CACHE, API_CACHE, IMAGE_CACHE].includes(k))
          .map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Supabase REST API — CacheFirst for offline lesson access
  if (url.hostname.includes('supabase.co') && url.pathname.startsWith('/rest/v1/')) {
    event.respondWith(cacheFirst(request, API_CACHE));
    return;
  }

  // Pexels images — CacheFirst
  if (url.hostname.includes('pexels.com')) {
    event.respondWith(cacheFirst(request, IMAGE_CACHE));
    return;
  }

  // Google Fonts — CacheFirst
  if (url.hostname.includes('fonts.gstatic.com') || url.hostname.includes('fonts.googleapis.com')) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Next.js static assets — CacheFirst
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Page navigations — NetworkFirst with offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(request).then(cached => cached || caches.match(OFFLINE_URL))
      )
    );
    return;
  }

  // Default: network then cache
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return new Response('Offline', { status: 503 });
  }
}
