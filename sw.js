// Service worker: lưu app để chạy offline + lưu các ô bản đồ đã xem
const APP = 'dibien-app-v7', TILES = 'dibien-tiles-v1', MAX_TILES = 4000;
const SHELL = ['./', 'index.html', 'app.js', 'weather.js', 'coast.js', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'lib/leaflet.js', 'lib/fonts.css', 'lib/fonts/bvp-400-latin-ext.woff2', 'lib/fonts/bvp-400-latin.woff2', 'lib/fonts/bvp-400-vietnamese.woff2', 'lib/fonts/bvp-500-latin-ext.woff2', 'lib/fonts/bvp-500-latin.woff2', 'lib/fonts/bvp-500-vietnamese.woff2', 'lib/fonts/bvp-600-latin-ext.woff2', 'lib/fonts/bvp-600-latin.woff2', 'lib/fonts/bvp-600-vietnamese.woff2', 'lib/fonts/bvp-800-latin-ext.woff2', 'lib/fonts/bvp-800-latin.woff2', 'lib/fonts/bvp-800-vietnamese.woff2',
   'lib/leaflet.css', 'lib/images/marker-icon.png', 'lib/images/marker-icon-2x.png', 'lib/images/marker-shadow.png',
  'lib/images/layers.png', 'lib/images/layers-2x.png'];

self.addEventListener('install', (e) => {
  // cache: 'reload' = bỏ qua bộ nhớ đệm HTTP, luôn lấy bản mới nhất từ máy chủ
  e.waitUntil(caches.open(APP).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== APP && k !== TILES).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function trimTiles() {
  const c = await caches.open(TILES), keys = await c.keys();
  for (let i = 0; i < keys.length - MAX_TILES; i++) await c.delete(keys[i]);
}
let n = 0;
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.hostname === 'tile.openstreetmap.org') {
    e.respondWith(caches.open(TILES).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      try {
        const res = await fetch(e.request);
        if (res.ok) { c.put(e.request, res.clone()); if (++n % 100 === 0) trimTiles(); }
        return res;
      } catch (err) { return new Response('', { status: 504 }); }
    }));
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // App: dùng mạng nếu có (để cập nhật), mất mạng thì lấy bản đã lưu
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const cp = res.clone(); caches.open(APP).then((c) => c.put(e.request, cp)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
