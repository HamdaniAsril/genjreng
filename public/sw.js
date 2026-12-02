// Service worker Genjreng: cache dulu, jaringan kemudian. Tanpa skipWaiting otomatis:
// versi baru aktif setelah semua tab versi lama ditutup, atau saat pemakai mengetuk "Muat ulang"
// (halaman mengirim pesan SKIP_WAITING, lihat src/app/update.ts).
const PREFIX = 'genjreng-';
// Diisi plugin build (vite.config.ts) dengan versi isi aplikasi. Karena sw.js ikut berubah
// tiap kali isi berubah, browser menjalankan install ulang untuk versi baru.
const VERSION = '__VERSION__';
const NAME = PREFIX + VERSION;
const INDEX = new URL('./index.html', self.location.href).href;

async function isComplete(cache, files) {
  for (const f of files) {
    if (!(await cache.match('./' + f))) return false;
  }
  return true;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const res = await fetch('./precache.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('precache.json gagal dimuat');
      const { version, files } = await res.json();
      // Server sudah memegang versi lain: gagalkan agar worker lama tetap melayani.
      if (version !== VERSION) throw new Error('versi precache tidak cocok');
      const existed = await caches.has(NAME);
      const cache = await caches.open(NAME);
      if (existed && (await isComplete(cache, files))) return;
      try {
        await cache.addAll(files.map((f) => new Request('./' + f, { cache: 'reload' })));
      } catch (err) {
        if (!existed) await caches.delete(NAME);
        throw err;
      }
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== NAME).map((k) => caches.delete(k)));
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(NAME);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const index = await cache.match(INDEX);
        if (index) return index;
      }
      return fetch(req);
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
