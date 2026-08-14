/*
 * FINTRACK SA — sw.js
 *
 * Why this file exists: browsers refuse to register a service worker from a
 * file:// URL, and a service worker is required for real offline / installable
 * PWA behaviour. This file is intentionally tiny — it only caches the app
 * shell (index.html, manifest, icons). ALL application logic, financial
 * calculations and data storage live in index.html and IndexedDB, never here.
 * Serve the folder over http://localhost or HTTPS for this to activate;
 * opening index.html directly as a file:// URL still works, just without
 * offline caching or "Add to Home Screen" install prompts.
 */
const CACHE_NAME = 'fintrack-sa-v1';
const SHELL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    ).then(() => self.clients.claim())
  );
});

// Cache-first for the app shell so FINTRACK SA keeps working offline;
// falls back to the network (and updates the cache) for anything else.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
