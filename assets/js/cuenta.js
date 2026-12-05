/* InvestCheck — página "Mi cuenta": registro, inicio de sesión, historial en la nube y datos.
   La cuenta es opcional: sin servidor (por ejemplo, en GitHub Pages) se explica y se oculta el acceso. */
(function () {
  'use strict';

  var Session = window.InvestCheckSession;
  var store = window.InvestCheckStorage;
  var Risk = window.InvestCheckRisk;
  if (!Session || !store) return;

  var HISTORY_KEY = 'investcheck.history';
  var DRAFT_KEY = 'investcheck.draft';
  var account = null;

  function $(id) { return document.getElementById(id); }
  function el(tag, props) {
    var node = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      if (k === 'class') node.className = props[k];
      else if (k === 'text') node.textContent = props[k];
      else node.setAttribute(k, props[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return node;
  }
  function announce(text) { if (window.InvestCheckAnnounce) window.InvestCheckAnnounce(text); }
  function openDialog(d) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }

  var access = $('cuenta-acceso');
  var panel = $('cuenta-panel');

  /* ---------- Pestañas ---------- */

  function selectTab(name, focus) {
    ['ingresar', 'registro'].forEach(function (n) {
      var on = n === name;
      var tab = $('tab-' + n);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      $('panel-' + n).hidden = !on;
    });
    if (focus) { var first = $('panel-' + name).querySelector('input'); if (first) first.focus(); }
  }
  $('tab-ingresar').addEventListener('click', function () { selectTab('ingresar', false); });
  $('tab-registro').addEventListener('click', function () { selectTab('registro', false); });
  document.querySelector('[role="tablist"]').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var next = $('tab-ingresar').getAttribute('aria-selected') === 'true' ? 'registro' : 'ingresar';
    selectTab(next, false);
    $('tab-' + next).focus();
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-goto]'), function (b) {
    b.addEventListener('click', function () { selectTab(b.getAttribute('data-goto'), true); });
  });
  if (location.hash === '#crear') selectTab('registro', false);

  /* ---------- Mostrar u ocultar contraseña ---------- */

  Array.prototype.forEach.call(document.querySelectorAll('[data-toggle-password]'), function (b) {
    b.addEventListener('click', function () {
      var input = $(b.getAttribute('data-toggle-password'));
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.textContent = show ? 'Ocultar' : 'Mostrar';
      b.setAttribute('aria-pressed', String(show));
    });
  });

  /* ---------- Errores ---------- */

  function fieldError(id, msg) {
    var input = $(id);
    var field = input.closest('.field');
    field.classList.toggle('has-error', !!msg);
    var holder = field.querySelector('.msg');
    if (holder && msg) holder.textContent = msg;
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  function formError(id, msg) {
    var p = $(id);
    p.hidden = !msg;
    p.textContent = msg || '';
  }
  function busy(form, on, text) {
    var b = form.querySelector('button[type="submit"]');
    b.disabled = on;
    if (on) { b.setAttribute('data-label', b.textContent); b.textContent = text; }
    else if (b.getAttribute('data-label')) b.textContent = b.getAttribute('data-label');
  }

  /* Las mismas reglas que valida el servidor, para avisar antes de enviar */
  var RULES = {
    'reg-name': function (v) { v = v.trim(); return v.length < 2 ? 'Escribe tu nombre (al menos 2 letras).' : ''; },
    'reg-email': function (v) { v = v.trim(); return !v ? 'Escribe tu correo.' : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Revisa el correo: falta algo, por ejemplo la @.'); },
    'reg-password': function (v) {
      if (v.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
      if (!/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(v) || !/\d/.test(v)) return 'Combina letras y números.';
      return '';
    },
    'login-email': function (v) { return v.trim() ? '' : 'Escribe tu correo.'; },
    'login-password': function (v) { return v ? '' : 'Escribe tu contraseña.'; }
  };
  Object.keys(RULES).forEach(function (id) {
    $(id).addEventListener('blur', function () { if ($(id).value) fieldError(id, RULES[id]($(id).value)); });
    $(id).addEventListener('input', function () { if ($(id).closest('.field').classList.contains('has-error')) fieldError(id, RULES[id]($(id).value)); });
  });
  $('reg-acepta').addEventListener('change', function () { if ($('reg-acepta').checked) fieldError('reg-acepta', ''); });

  function check(ids) {
    var first = null;
    ids.forEach(function (id) { if (!fieldError(id, RULES[id]($(id).value)) && !first) first = id; });
    return first;
  }

  var SERVER_FIELDS = { name: 'reg-name', email: 'reg-email', password: 'reg-password', acepta: 'reg-acepta' };

  /* ---------- Iniciar sesión ---------- */

  $('form-ingresar').addEventListener('submit', function (e) {
    e.preventDefault();
    var form = e.target;
    formError('login-error', '');
    var bad = check(['login-email', 'login-password']);
    if (bad) { $(bad).focus(); return; }
    busy(form, true, 'Ingresando…');
    Session.api('api/login', { method: 'POST', body: { email: $('login-email').value.trim(), password: $('login-password').value } }).then(function (r) {
      busy(form, false);
      if (r.offline) { showNoServer(); return; }
      if (!r.ok) { formError('login-error', (r.data && r.data.error) || 'No pudimos iniciar sesión. Intenta de nuevo.'); return; }
      $('login-password').value = '';
      Session.set(r.data);
      afterLogin('Sesión iniciada.');
    });
  });

  /* ---------- Crear cuenta ---------- */

  $('form-registro').addEventListener('submit', function (e) {
    e.preventDefault();
    var form = e.target;
    formError('registro-error', '');
    var bad = check(['reg-name', 'reg-email', 'reg-password']);
    var accepted = fieldError('reg-acepta', $('reg-acepta').checked ? '' : 'Debes aceptar cómo usamos tus datos para crear la cuenta.');
    if (bad || !accepted) { $(bad || 'reg-acepta').focus(); return; }
    busy(form, true, 'Creando cuenta…');
    Session.api('api/registro', {
      method: 'POST',
      body: { name: $('reg-name').value.trim(), email: $('reg-email').value.trim(), password: $('reg-password').value, acepta: true }
    }).then(function (r) {
      busy(form, false);
      if (r.offline) { showNoServer(); return; }
      if (!r.ok) {
        var fields = (r.data && r.data.fields) || {};
        var firstField = null;
        Object.keys(fields).forEach(function (k) {
          if (SERVER_FIELDS[k]) { fieldError(SERVER_FIELDS[k], fields[k]); if (!firstField) firstField = SERVER_FIELDS[k]; }
        });
        formError('registro-error', (r.data && r.data.error) || 'No pudimos crear la cuenta. Intenta de nuevo.');
        if (firstField) $(firstField).focus();
        return;
      }
      $('reg-password').value = '';
      Session.set(r.data);
      afterLogin('Cuenta creada.');
    });
  });

  /* ---------- Historial: se une el del navegador con el de la cuenta ---------- */

  function syncHistory() {
    return Session.api('api/cuenta', { auth: true }).then(function (r) {
      if (!r.ok) return r;
      var merged = Session.mergeHistory(store.get(HISTORY_KEY, []), r.data.history);
      store.set(HISTORY_KEY, merged);
      return Session.api('api/cuenta/historial', { method: 'PUT', auth: true, body: { history: merged } }).then(function (put) {
        account = r.data;
        account.history = put.ok ? put.data.history : merged;
        return { ok: put.ok, status: put.status };
      });
    });
  }

  function afterLogin(message) {
    syncHistory().then(function (r) {
      if (r.status === 401) { showAccess(); return; }
      var back = new URLSearchParams(location.search).get('volver');
      if (back && /^[a-z]+\.html$/.test(back)) { location.href = back; return; }
      renderPanel(true);
      announce(message + ' Tu historial está sincronizado.');
    });
  }

  $('cuenta-sincronizar').addEventListener('click', function () {
    var status = $('cuenta-sync-estado');
    status.textContent = 'Sincronizando…';
    syncHistory().then(function (r) {
      if (r.status === 401) { showAccess(); notice('Tu sesión venció. Vuelve a iniciar sesión.'); return; }
      status.textContent = r.ok ? 'Listo: tu cuenta y este navegador tienen las mismas evaluaciones.' : 'No pudimos sincronizar. Revisa tu conexión e intenta de nuevo.';
      if (r.ok) renderPanel(false);
    });
  });

  /* ---------- Vistas ---------- */

  function notice(text) {
    $('cuenta-aviso').hidden = !text;
    $('cuenta-aviso-texto').textContent = text || '';
  }

  function showNoServer() {
    $('cuenta-sin-servidor').hidden = false;
    access.hidden = true;
    panel.hidden = true;
  }

  function showAccess() {
    account = null;
    panel.hidden = true;
    access.hidden = false;
  }

  function formatDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function renderPanel(focus) {
    var s = Session.get();
    if (!s || !account) { showAccess(); return; }
    notice('');
    var user = account.user || s.user;
    $('cuenta-inicial').textContent = (user.name || '?').trim().charAt(0).toUpperCase();
    $('cuenta-nombre').textContent = user.name;
    $('cuenta-correo').textContent = user.email;
    $('cuenta-desde').textContent = user.createdAt ? 'Cuenta creada el ' + formatDate(user.createdAt) : '';
    var n = (account.history || []).length;
    $('cuenta-historial-texto').textContent = n
      ? 'Tienes ' + n + (n === 1 ? ' evaluación guardada' : ' evaluaciones guardadas') + ' en tu cuenta. Se actualizan solas cuando evalúas una oferta con la sesión iniciada.'
      : 'Aún no tienes evaluaciones en tu cuenta. Las que hagas con la sesión iniciada se guardarán aquí.';

    var box = $('cuenta-apoyos');
    box.textContent = '';
    var apoyos = account.apoyos || [];
    if (!apoyos.length) {
      box.appendChild(el('p', { class: 'muted' }, 'Aún no has apoyado el proyecto. ', el('a', { href: 'apoyar.html', text: 'Apoyar a InvestCheck' })));
    } else {
      var ul = el('ul', { class: 'history-list' });
      apoyos.forEach(function (a) {
        ul.appendChild(el('li', { class: 'history-item' },
          el('div', { class: 'meta' },
            el('strong', { text: (Risk ? Risk.formatMoney(a.amount) : 'S/ ' + a.amount) + ' · pago de prueba' }),
            el('span', { class: 'caption', text: formatDate(a.date) + ' · Operación ' + a.operation }))));
      });
      box.appendChild(ul);
    }
    access.hidden = true;
    panel.hidden = false;
    if (focus) $('cuenta-nombre').focus();
  }

  /* ---------- Cerrar sesión ---------- */

  var salir = $('dialog-salir');
  $('cuenta-salir').addEventListener('click', function () {
    $('salir-borrar').checked = false;
    salir.returnValue = 'cancel';
    openDialog(salir);
  });
  salir.addEventListener('close', function () {
    if (salir.returnValue !== 'ok') return;
    if ($('salir-borrar').checked) { store.remove(HISTORY_KEY); store.remove(DRAFT_KEY); }
    Session.clear();
    showAccess();
    selectTab('ingresar', false);
    notice('Cerraste sesión.' + ($('salir-borrar').checked ? ' También borramos las evaluaciones de este navegador.' : ''));
    $('tab-ingresar').focus();
  });

  /* ---------- Eliminar la cuenta ---------- */

  var eliminar = $('dialog-eliminar');
  $('cuenta-eliminar').addEventListener('click', function () {
    $('eliminar-password').value = '';
    fieldError('eliminar-password', '');
    openDialog(eliminar);
  });
  $('eliminar-cancelar').addEventListener('click', function () { eliminar.close(); });
  $('form-eliminar').addEventListener('submit', function (e) {
    e.preventDefault();
    var form = e.target;
    var password = $('eliminar-password').value;
    if (!fieldError('eliminar-password', password ? '' : 'Escribe tu contraseña.')) { $('eliminar-password').focus(); return; }
    busy(form, true, 'Eliminando…');
    Session.api('api/cuenta', { method: 'DELETE', auth: true, body: { password: password } }).then(function (r) {
      busy(form, false);
      if (!r.ok) {
        if (r.status === 401 && !Session.get()) { eliminar.close(); showAccess(); notice('Tu sesión venció. Vuelve a iniciar sesión.'); return; }
        fieldError('eliminar-password', (r.data && r.data.error) || 'No pudimos eliminar la cuenta. Intenta de nuevo.');
        $('eliminar-password').focus();
        return;
      }
      eliminar.close();
      Session.clear();
      showAccess();
      notice('Eliminamos tu cuenta y sus datos. Tus evaluaciones siguen en este navegador.');
      $('tab-ingresar').focus();
    });
  });

  /* ---------- Inicio ---------- */

  Session.status().then(function (s) {
    if (!s.cuentas) { showNoServer(); return; }
    if (!Session.get()) { showAccess(); return; }
    Session.api('api/cuenta', { auth: true }).then(function (r) {
      if (r.ok) { account = r.data; renderPanel(false); }
      else { showAccess(); if (r.status === 401) notice('Tu sesión venció. Vuelve a iniciar sesión.'); }
    });
  });
})();
