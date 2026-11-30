/* Specializzazioni Personale VF Pordenone — copia della pagina per aprirla anche senza connessione.
   Regola: PRIMA LA RETE, così arrivano sempre gli aggiornamenti; solo se la rete manca (o non risponde
   entro 8 secondi) si mostra l'ultima copia scaricata. Riguarda solo la pagina: i dati e i salvataggi
   vanno direttamente a Google e non passano di qui. */
var CACHE = 'specvf-pagina-v1';

// All'installazione si scarica subito una copia della pagina: così anche chi l'ha aperta una sola volta
// la ritrova senza rete (se in quel momento la rete manca, l'installazione va avanti lo stesso).
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return fetch(self.registration.scope, { cache: 'reload' }).then(function (r) { if (r.ok) return c.put(self.registration.scope, r); });
  }).catch(function () {}));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nomi) {
    return Promise.all(nomi.filter(function (n) { return n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // La pagina si conserva una volta sola (senza ?v=… o altro in coda all'indirizzo).
  var chiave = req.mode === 'navigate' ? self.registration.scope : req;
  e.respondWith(new Promise(function (risolvi) {
    var fatto = false;
    var rispondi = function (r) { if (!fatto && r) { fatto = true; risolvi(r); return true; } return false; };
    var dallaCopia = function () { return caches.match(chiave, { ignoreSearch: true }); };
    var lenta = setTimeout(function () { dallaCopia().then(rispondi); }, 8000);
    fetch(req).then(function (resp) {
      clearTimeout(lenta);
      if (resp && resp.ok) { var copia = resp.clone(); caches.open(CACHE).then(function (c) { return c.put(chiave, copia); }); }
      rispondi(resp);
    }).catch(function () {
      clearTimeout(lenta);
      dallaCopia().then(function (r) { if (!rispondi(r)) rispondi(Response.error()); });
    });
  }));
});
