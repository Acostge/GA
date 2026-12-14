// Service worker de GA: guarda la app para abrirla sin internet.
// Los datos de Google Sheets NO se guardan aquí (la app guarda su propia copia).
// Si cambias index.html y no ves los cambios, sube el número de VERSION.
const VERSION = 'ga-v2';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.jpg'];

self.addEventListener('install', e => {
  // Se guarda cada archivo por separado: si uno falta, los demás igual se guardan.
  e.waitUntil(
    caches.open(VERSION)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Apps Script y otros: siempre a la red
  // Red primero (para ver cambios nuevos), caché si no hay internet
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('index.html')))
  );
});
