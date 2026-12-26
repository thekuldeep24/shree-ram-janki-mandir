// ============================================
// Service Worker - Shree Ram Janki Mandir PWA
// Network-first for HTML/Content so edits appear immediately,
// with offline cache fallback for Aartis and UI assets.
// ============================================

const CACHE_NAME = 'srjm-mandir-v13';
const CORE_ASSETS = [
    '/',
    '/index.html',
    '/pratahaarti.html',
    '/sandhya.html',
    '/aartisangrah.html',
    '/gallery.html',
    '/bhajan.html',
    '/parv.html',
    '/gyaan.html',
    '/style.css',
    '/script.js',
    '/js/components.js',
    '/js/content-loader.js',
    '/manifest.webmanifest',
    '/gallery/applogo.png',
    '/gallery/icon-192.png',
    '/gallery/icon-512.png',
    '/gallery/icon-maskable-192.png',
    '/gallery/icon-maskable-512.png',
    '/gallery/gurudev.jpg',
    '/shankh.mp3',
    '/content/site-config.json',
    '/content/aarti/manifest.json',
    '/content/aarti/pratah.txt',
    '/content/aarti/sandhya.txt',
    '/content/aarti/sangrah.txt',
    '/content/gallery.json',
    '/content/bhajan.json',
    '/content/parv.json'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(CORE_ASSETS))
            .catch(() => {})
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // Network-first: always gets fresh content when online, falls back to cache offline
    event.respondWith(
        fetch(req)
            .then((networkRes) => {
                if (networkRes && networkRes.status === 200) {
                    const clone = networkRes.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
                }
                return networkRes;
            })
            .catch(() => caches.match(req, { ignoreSearch: true }))
    );
});
