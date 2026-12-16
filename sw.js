/* Taules en joc s'ha mogut a Aprenem amb jocs 3r (https://laia-ia.github.io/aprenem-amb-jocs-3r/).
   Aquest service worker substitueix l'antic: esborra la memòria cau vella i es dona de baixa. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('taules-en-joc-')).map(k => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then(cs => cs.forEach(c => c.navigate(c.url).catch(() => {}))));
});
