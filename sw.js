// 코드를 바꿔 배포할 때는 VERSION 을 올린다.
const PREFIX = 'condolence-';
const VERSION = `${PREFIX}v14`;
const FILES = ['./', 'index.html', 'styles.css', 'text.js', 'format.js', 'logic.js', 'db.js', 'app.js',
  'home.js', 'entry.js', 'detail.js', 'backup.js', 'compare.js', 'sent.js', 'start.js', 'manifest.webmanifest',
  'icons/logo.png', 'icons/stars1.svg', 'icons/stars2.svg', 'icons/stars3.svg',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION)
    .then((c) => c.match(e.request, { ignoreSearch: true }))
    .then((hit) => hit || fetch(e.request)));
});
