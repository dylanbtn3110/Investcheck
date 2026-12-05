/* InvestCheck — comportamiento común: menú móvil, almacenamiento seguro, app instalable (PWA)
   y sesión opcional de la cuenta */
(function () {
  'use strict';

  /* localStorage puede fallar (modo privado, datos bloqueados): todo va en try/catch */
  var storage = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem(key, JSON.stringify(value)); return true; }
      catch (e) { return false; }
    },
    remove: function (key) {
      try { window.localStorage.removeItem(key); } catch (e) { /* sin acción */ }
    }
  };
  window.InvestCheckStorage = storage;

  /* Menú desplegable en móvil y tablet */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    var icon = toggle.querySelector('.icon');
    var setOpen = function (open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      if (icon) icon.textContent = open ? 'close' : 'menu';
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' && !nav.contains(e.target) && !toggle.contains(e.target)) {
        setOpen(false);
      }
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
  }

  /* ---------- App instalable y uso sin conexión (PWA) ---------- */

  var secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if ('serviceWorker' in navigator && secure) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* el sitio funciona igual sin él */ });
    });
  }

  var installEvent = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installEvent = e;
    document.dispatchEvent(new CustomEvent('investcheck:installable'));
  });
  window.addEventListener('appinstalled', function () { installEvent = null; });

  window.InvestCheckInstall = {
    available: function () { return !!installEvent; },
    installed: function () {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    },
    isIOS: function () { return /iphone|ipad|ipod/i.test(navigator.userAgent); },
    prompt: function () {
      if (!installEvent) return Promise.resolve(false);
      var ev = installEvent;
      installEvent = null;
      ev.prompt();
      return ev.userChoice.then(function (c) { return c && c.outcome === 'accepted'; }, function () { return false; });
    }
  };

  /* ---------- Cuenta opcional: sesión y llamadas al servidor ---------- */

  var SESSION_KEY = 'investcheck.session';
  var HISTORY_KEY = 'investcheck.history';
  var statusPromise = null;
  var syncTimer = null;

  /* Llama a la API del sitio. Nunca lanza: devuelve { ok, status, data, offline } */
  function api(path, opts) {
    opts = opts || {};
    var headers = { Accept: 'application/json' };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    var current = session.get();
    if (opts.auth && current) headers.Authorization = 'Bearer ' + current.token;
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = controller ? window.setTimeout(function () { controller.abort(); }, opts.timeout || 15000) : null;
    return fetch(path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller ? controller.signal : undefined,
      cache: 'no-store'
    }).then(function (res) {
      var type = res.headers.get('content-type') || '';
      if (type.indexOf('application/json') === -1) {
        return { ok: false, status: res.status, data: null, offline: true };
      }
      return res.json().then(function (data) {
        if (res.status === 401 && opts.auth) session.clear();
        return { ok: res.ok, status: res.status, data: data, offline: false };
      });
    }).catch(function () {
      return { ok: false, status: 0, data: null, offline: true };
    }).then(function (r) {
      if (timer) window.clearTimeout(timer);
      return r;
    });
  }

  function firstName(name) {
    var n = String(name || '').trim().split(/\s+/)[0] || '';
    return n.length > 14 ? n.slice(0, 13) + '…' : n;
  }

  function updateNav() {
    var s = session.get();
    Array.prototype.forEach.call(document.querySelectorAll('.nav-account-label'), function (label) {
      label.textContent = s ? firstName(s.user.name) : 'Ingresar';
    });
    Array.prototype.forEach.call(document.querySelectorAll('.nav-account a'), function (a) {
      var name = s ? 'Mi cuenta, ' + s.user.name : 'Ingresar o crear una cuenta';
      a.setAttribute('aria-label', name);
      a.setAttribute('title', name);
    });
  }

  var session = {
    get: function () {
      var s = storage.get(SESSION_KEY, null);
      return s && typeof s.token === 'string' && s.user && s.user.email ? s : null;
    },
    set: function (s) { storage.set(SESSION_KEY, { token: s.token, user: s.user }); updateNav(); },
    clear: function () { storage.remove(SESSION_KEY); updateNav(); },
    api: api,
    /* ¿Hay servidor? En GitHub Pages o con un servidor local simple no lo hay */
    status: function () {
      if (!statusPromise) {
        statusPromise = api('api/estado', { timeout: 8000 }).then(function (r) {
          return r.ok && r.data && r.data.ok ? { cuentas: !!r.data.cuentas, ia: !!r.data.ia, correo: !!r.data.correo } : { cuentas: false, ia: false, correo: false };
        });
      }
      return statusPromise;
    },
    /* Sube el historial a la cuenta (si hay sesión) poco después de cada cambio */
    queueHistorySync: function () {
      if (!session.get()) return;
      if (syncTimer) window.clearTimeout(syncTimer);
      syncTimer = window.setTimeout(function () {
        var history = storage.get(HISTORY_KEY, []);
        api('api/cuenta/historial', { method: 'PUT', auth: true, body: { history: Array.isArray(history) ? history : [] } });
      }, 800);
    },
    /* Une el historial del navegador con el de la cuenta (sin duplicados, máximo 20) */
    mergeHistory: function (local, remote) {
      var byId = {};
      (Array.isArray(remote) ? remote : []).concat(Array.isArray(local) ? local : []).forEach(function (e) {
        if (e && e.id !== undefined) byId[e.id] = e;
      });
      return Object.keys(byId).map(function (k) { return byId[k]; })
        .sort(function (a, b) { return Date.parse(b.date) - Date.parse(a.date); })
        .slice(0, 20);
    }
  };
  window.InvestCheckSession = session;
  updateNav();
})();
