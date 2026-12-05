/* InvestCheck — service worker: permite instalar la app y abrirla sin conexión.
   Estrategia: primero la red (siempre la versión más reciente) y, si no hay conexión, la copia guardada.
   Las llamadas a la API nunca se guardan. */
var CACHE = 'investcheck-v1';
var FONTS = 'investcheck-fuentes-v1';

var CORE = [
  './',
  'index.html',
  'evaluar.html',
  'aprende.html',
  'senales.html',
  'verificar.html',
  'nosotros.html',
  'ayuda.html',
  'apoyar.html',
  'cuenta.html',
  'manifest.webmanifest',
  'assets/css/tokens.css',
  'assets/css/base.css',
  'assets/css/components.css',
  'assets/js/main.js',
  'assets/js/i18n.js',
  'assets/js/risk.js',
  'assets/js/verificar.js',
  'assets/js/extras-core.js',
  'assets/js/ajustes.js',
  'assets/js/evaluar.js',
  'assets/js/aprende.js',
  'assets/js/ayuda.js',
  'assets/js/compartir.js',
  'assets/js/verificar-extras.js',
  'assets/js/voz.js',
  'assets/js/escuchar.js',
  'assets/js/glosario.js',
  'assets/js/senales3d.js',
  'assets/js/pago-core.js',
  'assets/js/pago.js',
  'assets/js/cuenta.js',
  'assets/js/asistente-core.js',
  'assets/js/asistente.js',
  'assets/img/isotipo.svg',
  'assets/img/isotipo-negativo.svg',
  'assets/img/favicon.svg',
  'assets/img/icon-192.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // Se guarda cada archivo por separado: si uno falla, el resto igual queda disponible
      return Promise.all(CORE.map(function (url) { return cache.add(url).catch(function () { return null; }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== FONTS; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // Fuentes e íconos de Google Fonts: copia guardada y se actualiza en segundo plano
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(caches.open(FONTS).then(function (cache) {
      return cache.match(req).then(function (hit) {
        var update = fetch(req).then(function (res) { cache.put(req, res.clone()); return res; }).catch(function () { return hit; });
        return hit || update;
      });
    }));
    return;
  }

  if (url.origin !== self.location.origin || url.pathname.indexOf('/api/') > -1) return;

  event.respondWith(
    fetch(req).then(function (res) {
      if (res.ok && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('index.html');
        return Response.error();
      });
    })
  );
});
