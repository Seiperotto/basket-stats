// Apre l'app dalla memoria del telefono (funziona offline) e intanto scarica la versione nuova.
// shortcut: un aggiornamento si vede alla riapertura successiva, non subito; se servisse subito, avviso "nuova versione" nella pagina
const CACHE = 'basket';
const SDK = 'https://www.gstatic.com/firebasejs/13.5.0/';
const FILE = ['./', 'index.html', 'logic.js', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'logo.png',
  SDK + 'firebase-app.js', SDK + 'firebase-firestore.js', SDK + 'firebase-auth.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = e.request.url;
  // solo i file dell'app e la libreria: il traffico dei dati di Firebase passa diretto
  if (e.request.method !== 'GET' || !(u.startsWith(self.location.origin) || u.startsWith(SDK))) return;
  // l'apertura della pagina (mode navigate) non si può rifare con opzioni: si richiede per indirizzo
  const req = e.request.mode === 'navigate' ? e.request.url : e.request;
  const net = caches.open(CACHE).then(c => fetch(req, { cache: 'no-cache' })
    .then(r => (r.ok && c.put(e.request, r.clone()), r)));
  e.waitUntil(net.catch(() => {}));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || net));
});
