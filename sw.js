/* Taules en joc · permet fer servir l'app sense connexió un cop publicada a internet */
importScripts('js/versio.js');
const CACHE = 'taules-en-joc-' + self.VERSIO.numero;
const FILES = ['./', './index.html', './css/estils.css', './js/versio.js', './js/nucli.js', './js/visuals.js', './js/jocs.js', './js/taula.js', './js/eines.js', './js/pares.js', './js/nuvol-config.js', './js/nuvol.js', './privacitat.html', './js/app.js', './manifest.webmanifest', './img/icona.svg', './img/icona-180.png', './img/icona-192.png', './img/icona-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin) return; // el núvol (Firebase) va directe, sense memòria cau
  // primer la xarxa (per rebre les actualitzacions) i, si no n'hi ha, la memòria
  // només desem les respostes bones (així una pàgina d'error no substitueix la còpia bona)
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(m => m || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined))));
});
