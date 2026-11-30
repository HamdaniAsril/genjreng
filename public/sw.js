// Service worker Genjreng: cache dulu, jaringan kemudian. Tanpa skipWaiting:
// versi baru aktif setelah semua tab versi lama ditutup.
const PREFIX = 'genjreng-';
const INDEX = new URL('./index.html', self.location.href).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const res = await fetch('./precache.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('precache.json gagal dimuat');
      const { version, files } = await res.json();
      const name = PREFIX + version;
      const cache = await caches.open(name);
      try {
        await cache.addAll(files.map((f) => new Request('./' + f, { cache: 'reload' })));
      } catch (err) {
        await caches.delete(name);
        throw err;
      }
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Cache dibuat berurutan; yang terbaru milik worker ini, sisanya versi lama.
      const keys = (await caches.keys()).filter((k) => k.startsWith(PREFIX));
      await Promise.all(keys.slice(0, -1).map((k) => caches.delete(k)));
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const index = await caches.match(INDEX);
        if (index) return index;
      }
      return fetch(req);
    })(),
  );
});
