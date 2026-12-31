// Cache simples: shell e dados ficam disponíveis offline; a rede tem prioridade para buscar versões novas.
const CACHE = 'omicron-v2.1.0';
const SHELL = ['./', 'index.html', 'assets/style.css', 'assets/modules.css', 'assets/app.js', 'assets/charts.js', 'assets/quant.js', 'assets/lab.js', 'assets/treino.js', 'assets/mapa.js', 'assets/ordem.js', 'assets/landing.js', 'assets/ferramentas.js', 'assets/extras.js', 'assets/fonts/space-grotesk-latin.woff2', 'assets/fonts/rubik-latin.woff2', 'assets/fonts/commissioner-greek.woff2', 'assets/icon.svg', 'manifest.webmanifest', 'data/catalog.json', 'data/om_O3.json', 'data/quantopian.json', 'data/quantecon.json', 'data/recursos.json', 'data/treino.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
