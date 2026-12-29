/* global self, caches, fetch, URL, Response */
const CACHE_NAME = 'workhard-pwa-v2'
const APP_SHELL = [
  '/index.html',
  '/manifest.webmanifest',
  '/app-icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  // Never intercept cross-origin, API, Firebase auth/internal paths, or sw.js itself
  if (url.origin !== self.location.origin) return
  if (
    url.pathname === '/api' ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/__/') ||
    url.pathname === '/sw.js'
  ) {
    return
  }

  // HTML navigations: Network-first so deploys appear immediately; never cache non-HTML
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const ct = (response.headers.get('content-type') || '').toLowerCase()
          if (
            response &&
            response.ok &&
            response.type === 'basic' &&
            ct.includes('text/html')
          ) {
            const copy = response.clone()
            event.waitUntil(
              caches
                .open(CACHE_NAME)
                .then((cache) => cache.put('/index.html', copy)),
            )
          }
          return response
        })
        .catch(() =>
          caches
            .match('/index.html')
            .then(
              (cached) =>
                cached ||
                new Response('Offline — please reconnect and refresh.', {
                  status: 503,
                  headers: { 'Content-Type': 'text/plain; charset=utf-8' },
                }),
            ),
        ),
    )
    return
  }

  // Manifest: network-first so PWA updates apply quickly
  if (url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone()
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)),
            )
          }
          return response
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || new Response('{}', { status: 503 })),
        ),
    )
    return
  }

  // Static hashed assets & icons: Stale-While-Revalidate (NEVER cache HTML fallback into JS/CSS keys!)
  const isStaticAsset =
    url.pathname.startsWith('/assets/') ||
    /\.(?:png|svg|ico|webp|woff2?|css|js)$/i.test(url.pathname)

  if (!isStaticAsset) return

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          const ct = (response.headers.get('content-type') || '').toLowerCase()
          if (
            response &&
            response.ok &&
            response.type === 'basic' &&
            !ct.includes('text/html')
          ) {
            const copy = response.clone()
            void caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(
          () =>
            cached ||
            new Response('', { status: 503, statusText: 'Offline' }),
        )

      event.waitUntil(networkFetch)
      return cached || networkFetch
    }),
  )
})
