/* InvestCheck — comportamiento común: menú móvil, almacenamiento seguro y app instalable (PWA) */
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
})();
