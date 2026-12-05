/* InvestCheck — ajustes y apoyo transversal a todas las páginas.
   US30 lector de pantalla (región de avisos), US31 alto contraste, US32 reducir movimiento,
   US33 tutorial, US25 aviso de recordatorios, US42 idioma, US45 encuesta breve.
   Todo se guarda en localStorage de este navegador. */
(function () {
  'use strict';

  var store = window.InvestCheckStorage;
  var I18n = window.InvestCheckI18n;
  var Core = window.InvestCheckCore;
  var SETTINGS_KEY = 'investcheck.settings';
  var ONBOARD_KEY = 'investcheck.onboarded';
  var SURVEY_KEY = 'investcheck.survey';
  var REMINDERS_KEY = 'investcheck.reminders';
  var HISTORY_KEY = 'investcheck.history';
  var root = document.documentElement;
  if (!store) return;

  function el(tag, props) {
    var node = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      if (k === 'class') node.className = props[k];
      else if (k === 'text') node.textContent = props[k];
      else if (k === 'onclick') node.addEventListener('click', props[k]);
      else node.setAttribute(k, props[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return node;
  }
  function icon(name, extra) { return el('span', { class: 'icon' + (extra ? ' ' + extra : ''), 'aria-hidden': 'true', text: name }); }

  /* ---------- Ajustes guardados ---------- */

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var settings = Object.assign({ contrast: false, motion: !!prefersReduced, lang: 'es', alerts: true, dyslexia: false, textSize: 'm', ruler: false, theme: 'light' }, store.get(SETTINGS_KEY, {}));

  function save() { store.set(SETTINGS_KEY, settings); }
  // Idiomas disponibles: español e inglés (un idioma guardado que ya no existe vuelve a español)
  if (settings.lang !== 'es' && settings.lang !== 'en') { settings.lang = 'es'; save(); }

  /* ---------- Región de avisos para lector de pantalla (US30) ---------- */

  var live = el('div', { class: 'sr-only', id: 'a11y-live', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  document.body.appendChild(live);
  function announce(text) {
    live.textContent = '';
    window.setTimeout(function () { live.textContent = text; }, 50);
  }
  window.InvestCheckAnnounce = announce;

  /* ---------- Aplicar ajustes ---------- */

  var nativeScroll = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (opts) {
    if (settings.motion && opts && typeof opts === 'object') opts = Object.assign({}, opts, { behavior: 'auto' });
    return nativeScroll.call(this, opts);
  };

  function applyContrast() { root.classList.toggle('hc', !!settings.contrast); }
  function applyMotion() { root.classList.toggle('reduce-motion', !!settings.motion); }
  /* Avisa antes y después de cambiar el idioma (el glosario quita o vuelve a poner sus términos) */
  function langEvent(name) { try { document.dispatchEvent(new CustomEvent(name, { detail: settings.lang })); } catch (e) { /* navegador antiguo */ } }
  function applyLang() { langEvent('investcheck:before-lang'); if (I18n) I18n.setLang(settings.lang); langEvent('investcheck:lang'); }

  /* ---------- Lectura: modo dislexia, tamaño de texto y guía de lectura ---------- */

  var TEXT_SIZES = [
    { id: 's', label: 'A−', name: 'Texto pequeño' },
    { id: 'm', label: 'A', name: 'Texto normal' },
    { id: 'l', label: 'A+', name: 'Texto grande' },
    { id: 'xl', label: 'A++', name: 'Texto muy grande' }
  ];

  function loadDyslexiaFont() {
    if (document.getElementById('fuente-dislexia')) return;
    var link = el('link', { id: 'fuente-dislexia', rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap' });
    document.head.appendChild(link);
  }

  var rulerEl = null;
  function moveRuler(e) {
    var point = e.touches ? e.touches[0] : e;
    if (!rulerEl || !point) return;
    rulerEl.hidden = false;
    rulerEl.style.transform = 'translateY(' + Math.round(point.clientY - rulerEl.offsetHeight / 2) + 'px)';
  }
  function applyRuler(on) {
    if (on && !rulerEl) {
      rulerEl = el('div', { class: 'reading-ruler', 'aria-hidden': 'true' });
      rulerEl.hidden = true;
      document.body.appendChild(rulerEl);
      document.addEventListener('pointermove', moveRuler, { passive: true });
      document.addEventListener('touchmove', moveRuler, { passive: true });
    } else if (!on && rulerEl) {
      document.removeEventListener('pointermove', moveRuler);
      document.removeEventListener('touchmove', moveRuler);
      rulerEl.remove();
      rulerEl = null;
    }
  }

  function applyReading() {
    root.classList.toggle('dyslexia', !!settings.dyslexia);
    if (settings.dyslexia) loadDyslexiaFont();
    TEXT_SIZES.forEach(function (t) { root.classList.toggle('text-' + t.id, t.id !== 'm' && settings.textSize === t.id); });
    applyRuler(!!settings.ruler);
  }

  /* ---------- Tema: claro, oscuro o según el sistema ---------- */

  var THEMES = [
    { id: 'light', label: 'Claro', icon: 'light_mode' },
    { id: 'dark', label: 'Oscuro', icon: 'dark_mode' },
    { id: 'system', label: 'Sistema', icon: 'contrast' }
  ];
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function applyTheme() {
    var dark = settings.theme === 'dark' || (settings.theme === 'system' && !!(darkQuery && darkQuery.matches));
    root.classList.toggle('dark', dark);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0B1220' : '#1D4ED8');
  }
  if (darkQuery) {
    var onSystemTheme = function () { if (settings.theme === 'system') applyTheme(); };
    if (darkQuery.addEventListener) darkQuery.addEventListener('change', onSystemTheme);
    else if (darkQuery.addListener) darkQuery.addListener(onSystemTheme);
  }

  applyContrast();
  applyMotion();
  applyReading();
  applyTheme();

  /* ---------- Utilidades de diálogo ---------- */

  function makeDialog(id, labelledBy) {
    var d = el('dialog', { class: 'dialog', id: id, 'aria-labelledby': labelledBy });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    document.body.appendChild(d);
    return d;
  }

  function openDialog(d) {
    if (typeof d.showModal === 'function') d.showModal();
    else d.setAttribute('open', '');
  }

  function switchRow(id, label, hint, checked, onChange) {
    var input = el('input', { type: 'checkbox', role: 'switch', id: id, class: 'switch-input' });
    input.checked = checked;
    input.addEventListener('change', function () { onChange(input.checked); });
    return el('div', { class: 'setting-row' },
      el('div', {}, el('label', { for: id, class: 'setting-label', text: label }), el('p', { class: 'caption', id: id + '-hint', text: hint })),
      input
    );
  }

  /* ---------- Panel de ajustes ---------- */

  function buildSettings() {
    var d = makeDialog('ajustes-dialog', 'ajustes-title');
    var body = el('div', {});
    d.appendChild(body);

    function render() {
      body.textContent = '';
      body.appendChild(el('h2', { id: 'ajustes-title', text: 'Ajustes' }));

      var langs = el('fieldset', { class: 'setting-fieldset' }, el('legend', { text: 'Idioma' }));
      var choices = el('div', { class: 'choices', role: 'group' });
      (I18n ? I18n.LANGS : [{ code: 'es', label: 'Español (Perú)' }]).forEach(function (l) {
        var input = el('input', { type: 'radio', name: 'lang', value: l.code });
        input.checked = settings.lang === l.code;
        input.addEventListener('change', function () {
          settings.lang = l.code; save(); applyLang();
          announce(l.label);
          render();
        });
        choices.appendChild(el('label', { class: 'choice' }, input, el('span', { 'data-no-i18n': '', text: l.label })));
      });
      langs.appendChild(choices);
      langs.appendChild(el('p', { class: 'caption', style: 'margin-top: var(--space-sm);', 'data-no-i18n': '',
        text: settings.lang === 'en' ? 'English covers the navigation, the check flow and the main pages. Anything not translated stays in Spanish.' : '' }));
      body.appendChild(langs);

      var themes = el('div', { class: 'choices', role: 'radiogroup', 'aria-labelledby': 'set-theme-label' });
      THEMES.forEach(function (t) {
        var input = el('input', { type: 'radio', name: 'theme', value: t.id });
        input.checked = (settings.theme || 'light') === t.id;
        input.addEventListener('change', function () { settings.theme = t.id; save(); applyTheme(); announce('Tema ' + t.label.toLowerCase()); });
        themes.appendChild(el('label', { class: 'choice' }, input, el('span', {}, el('span', { class: 'icon icon-sm', 'aria-hidden': 'true', text: t.icon }), ' ' + t.label)));
      });
      body.appendChild(el('div', { class: 'setting-row setting-row-wrap' },
        el('div', {}, el('p', { class: 'setting-label', id: 'set-theme-label', text: 'Tema' }), el('p', { class: 'caption', text: 'El modo oscuro cansa menos la vista de noche. “Sistema” sigue la configuración de tu equipo.' })),
        themes));

      body.appendChild(switchRow('set-contrast', 'Alto contraste', 'Mejora la lectura con colores más intensos (contraste mínimo 7:1).', settings.contrast, function (v) {
        settings.contrast = v; save(); applyContrast(); announce(v ? 'Alto contraste activado' : 'Alto contraste desactivado');
      }));
      body.appendChild(switchRow('set-motion', 'Reducir movimiento', 'Las transiciones aparecen de inmediato.', settings.motion, function (v) {
        settings.motion = v; save(); applyMotion(); announce(v ? 'Movimiento reducido' : 'Movimiento normal');
      }));

      body.appendChild(switchRow('set-alerts', 'Avisos de ofertas parecidas', 'Te avisamos cuando una evaluación se parece a otra que ya guardaste.', settings.alerts !== false, function (v) {
        settings.alerts = v; save(); announce(v ? 'Avisos activados' : 'Avisos desactivados');
      }));

      var reading = el('fieldset', { class: 'setting-fieldset', style: 'margin-top: var(--space-lg);' }, el('legend', { text: 'Lectura' }));
      reading.appendChild(switchRow('set-dyslexia', 'Modo dislexia', 'Letra más legible, más espacio entre letras y líneas, y sin cursivas.', !!settings.dyslexia, function (v) {
        settings.dyslexia = v; save(); applyReading(); announce(v ? 'Modo dislexia activado' : 'Modo dislexia desactivado');
      }));
      var sizes = el('div', { class: 'choices', role: 'radiogroup', 'aria-labelledby': 'set-size-label' });
      TEXT_SIZES.forEach(function (t) {
        var input = el('input', { type: 'radio', name: 'text-size', value: t.id, 'aria-label': t.name });
        input.checked = (settings.textSize || 'm') === t.id;
        input.addEventListener('change', function () { settings.textSize = t.id; save(); applyReading(); announce(t.name); });
        sizes.appendChild(el('label', { class: 'choice' }, input, el('span', { 'aria-hidden': 'true', text: t.label })));
      });
      reading.appendChild(el('div', { class: 'setting-row setting-row-wrap' },
        el('div', {}, el('p', { class: 'setting-label', id: 'set-size-label', text: 'Tamaño del texto' }), el('p', { class: 'caption', text: 'Agranda o reduce todo el sitio.' })),
        sizes));
      reading.appendChild(switchRow('set-ruler', 'Guía de lectura', 'Resalta la línea donde está el cursor o el dedo para no perderte al leer.', !!settings.ruler, function (v) {
        settings.ruler = v; save(); applyReading(); announce(v ? 'Guía de lectura activada' : 'Guía de lectura desactivada');
      }));
      body.appendChild(reading);

      /* App instalable (PWA): en Android y escritorio abre el instalador; en iPhone explica cómo agregarla */
      var Install = window.InvestCheckInstall;
      if (Install && !Install.installed()) {
        var canPrompt = Install.available();
        var installHint = canPrompt
          ? 'Agrega InvestCheck a tu pantalla de inicio. También funciona sin conexión.'
          : (Install.isIOS() ? 'En iPhone: toca Compartir y luego “Agregar a inicio”.' : 'Desde el menú del navegador: “Instalar aplicación” o “Agregar a la pantalla de inicio”.');
        var installRow = el('div', { class: 'setting-row' },
          el('div', {}, el('p', { class: 'setting-label', text: 'Instalar la app' }), el('p', { class: 'caption', text: installHint })));
        if (canPrompt) {
          installRow.appendChild(el('button', { type: 'button', class: 'btn btn-secondary', onclick: function () {
            Install.prompt().then(function (ok) { announce(ok ? 'InvestCheck se instaló' : 'Instalación cancelada'); render(); });
          } }, icon('install_mobile', 'icon-sm'), 'Instalar'));
        }
        body.appendChild(installRow);
      }

      body.appendChild(el('div', { class: 'btn-row', style: 'margin-top: var(--space-lg);' },
        el('button', { type: 'button', class: 'btn btn-secondary', onclick: function () { d.close(); showTutorial(true); } }, icon('play_circle', 'icon-sm'), 'Ver tutorial'),
        el('a', { class: 'btn btn-tertiary', href: 'ayuda.html' }, icon('help', 'icon-sm'), 'Centro de ayuda')
      ));
      body.appendChild(el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'btn', autofocus: '', onclick: function () { d.close(); }, text: 'Cerrar' })
      ));
      if (I18n) I18n.apply(body, settings.lang);
    }
    render();
    // El navegador avisa que la app es instalable un poco después de cargar la página
    document.addEventListener('investcheck:installable', render);
    return d;
  }

  var settingsDialog = null;
  function openSettings() {
    if (!settingsDialog) settingsDialog = buildSettings();
    openDialog(settingsDialog);
  }
  window.InvestCheckOpenSettings = openSettings;

  function mountHeaderButton() {
    var container = document.querySelector('.site-header .container');
    var toggle = container && container.querySelector('.nav-toggle');
    if (!container) return;
    var btn = el('button', { type: 'button', class: 'nav-toggle settings-btn', 'aria-haspopup': 'dialog', 'aria-label': 'Ajustes', title: 'Ajustes' }, icon('tune'));
    btn.addEventListener('click', openSettings);
    container.insertBefore(btn, toggle);
  }

  /* ---------- Tutorial del primer uso (US33) ---------- */

  var TUTORIAL = [
    { icon: 'waving_hand', title: 'Así funciona InvestCheck', text: 'Te guiamos en tu primera evaluación. Son 4 pasos cortos y no hace falta saber de finanzas.' },
    { icon: 'edit_note', title: 'Registra una oferta', text: 'Escribe el monto, la ganancia que te prometen y quién la ofrece. Si no sabes algo, elige “No sé”.' },
    { icon: 'flag', title: 'Revisa las señales', text: 'Comprobamos 6 señales de alerta, como presión para decidir rápido o ganancias garantizadas.' },
    { icon: 'verified_user', title: 'Mira tu resultado', text: 'Verás un nivel de riesgo con color, ícono y texto, y qué verificar antes de decidir. No te recomendamos invertir ni dejar de invertir.' }
  ];

  function showTutorial() {
    var d = makeDialog('tutorial-dialog', 'tutorial-title');
    var i = 0;
    var body = el('div', {});
    d.appendChild(body);
    function finish() {
      store.set(ONBOARD_KEY, true);
      d.close();
      d.remove();
    }
    d.addEventListener('cancel', function () { store.set(ONBOARD_KEY, true); });
    function render() {
      var s = TUTORIAL[i];
      body.textContent = '';
      var dots = el('div', { class: 'dots', role: 'img', 'aria-label': 'Paso ' + (i + 1) + ' de ' + TUTORIAL.length });
      TUTORIAL.forEach(function (_, k) { dots.appendChild(el('span', { class: k === i ? 'on' : '' })); });
      var next = el('button', { type: 'button', class: 'btn', onclick: function () {
        if (i < TUTORIAL.length - 1) { i++; render(); } else { finish(); }
      }, text: i < TUTORIAL.length - 1 ? 'Siguiente' : 'Comenzar' });
      body.appendChild(el('div', { class: 'tutorial-icon' }, icon(s.icon)));
      body.appendChild(el('h2', { id: 'tutorial-title', text: s.title, tabindex: '-1' }));
      body.appendChild(el('p', { class: 'muted', text: s.text }));
      body.appendChild(dots);
      body.appendChild(el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'btn btn-tertiary', onclick: finish, text: 'Saltar' }),
        next
      ));
      if (I18n) I18n.apply(body, settings.lang);
      next.focus();
      announce(s.title);
    }
    render();
    openDialog(d);
  }

  /* ---------- Recordatorios vencidos o por vencer (US25) ---------- */

  function showReminderBanner() {
    if (!Core) return;
    var list = store.get(REMINDERS_KEY, []);
    if (!Array.isArray(list) || !list.length) return;
    var due = Core.dueReminders(list, new Date());
    if (!due.length) return;
    var main = document.getElementById('contenido');
    if (!main) return;
    var history = store.get(HISTORY_KEY, []);
    var names = due.map(function (r) {
      var e = history.filter(function (h) { return h.id === r.id; })[0];
      return (e && e.name) || 'Oferta sin nombre';
    });
    var banner = el('div', { class: 'container', style: 'padding-top: var(--space-md);' },
      el('div', { class: 'note', role: 'status' }, icon('notifications_active'),
        el('p', {}, el('strong', { text: 'Recordatorio: ' }),
          'revisa ' + names.join(', ') + ' antes de la fecha límite que guardaste. ',
          el('a', { href: 'evaluar.html#historial', text: 'Ver historial' }))));
    main.insertBefore(banner, main.firstChild);
    announce('Tienes ' + due.length + ' recordatorio' + (due.length > 1 ? 's' : '') + ' por revisar');
  }

  /* ---------- Encuesta breve de satisfacción, solo en inicio y tras 3 evaluaciones (US45) ---------- */

  var QUESTIONS = [
    { id: 'claro', text: '¿Qué tan claro fue el resultado?', options: ['Muy claro', 'Más o menos', 'Confuso'] },
    { id: 'facil', text: '¿Qué tan fácil fue completar la evaluación?', options: ['Fácil', 'Normal', 'Difícil'] },
    { id: 'volver', text: '¿Volverías a usar InvestCheck antes de decidir?', options: ['Sí', 'Tal vez', 'No'] }
  ];

  function maybeSurvey() {
    if (!/(^|\/)(index\.html)?$/.test(location.pathname)) return;
    var history = store.get(HISTORY_KEY, []);
    var state = store.get(SURVEY_KEY, {});
    if (!Array.isArray(history) || history.length < 3 || state.done) return;
    if (state.later && Date.now() - state.later < 3 * 86400000) return;

    var main = document.getElementById('contenido');
    if (!main) return;
    var card = el('section', { class: 'container', 'aria-labelledby': 'survey-title', style: 'padding-top: var(--space-md);' });
    var inner = el('div', { class: 'card card-tint' });
    card.appendChild(inner);

    function renderIntro() {
      inner.textContent = '';
      inner.appendChild(el('h2', { class: 't-h3', id: 'survey-title', text: '¿Cómo va tu experiencia?' }));
      inner.appendChild(el('p', { class: 'muted', text: 'Ya hiciste tres evaluaciones. Son 3 preguntas de opción y nos ayudan a mejorar.' }));
      inner.appendChild(el('div', { class: 'btn-row', style: 'margin-top: var(--space-md);' },
        el('button', { type: 'button', class: 'btn', text: 'Responder', onclick: renderForm }),
        el('button', { type: 'button', class: 'btn btn-tertiary', text: 'Más tarde', onclick: function () {
          store.set(SURVEY_KEY, { later: Date.now() }); card.remove();
        } })
      ));
      if (I18n) I18n.apply(inner, settings.lang);
    }

    function renderForm() {
      inner.textContent = '';
      var form = el('form', { novalidate: '' });
      form.appendChild(el('h2', { class: 't-h3', id: 'survey-title', text: 'Encuesta breve' }));
      QUESTIONS.forEach(function (q) {
        var fs = el('fieldset', { class: 'field', style: 'margin-top: var(--space-md);' }, el('legend', { text: q.text }));
        var ch = el('div', { class: 'choices', role: 'group' });
        q.options.forEach(function (o) {
          var input = el('input', { type: 'radio', name: q.id, value: o });
          ch.appendChild(el('label', { class: 'choice' }, input, el('span', { text: o })));
        });
        fs.appendChild(ch);
        form.appendChild(fs);
      });
      var err = el('p', { class: 'caption', role: 'alert', style: 'color: var(--color-risk-high); margin-top: var(--space-sm);' });
      form.appendChild(err);
      form.appendChild(el('div', { class: 'btn-row', style: 'margin-top: var(--space-md);' },
        el('button', { type: 'submit', class: 'btn', text: 'Enviar' }),
        el('button', { type: 'button', class: 'btn btn-tertiary', text: 'Más tarde', onclick: function () { store.set(SURVEY_KEY, { later: Date.now() }); card.remove(); } })
      ));
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var answers = {};
        var ok = QUESTIONS.every(function (q) {
          var c = form.querySelector('input[name="' + q.id + '"]:checked');
          if (c) answers[q.id] = c.value;
          return !!c;
        });
        if (!ok) { err.textContent = 'Responde las tres preguntas para enviar.'; return; }
        store.set(SURVEY_KEY, { done: true, date: new Date().toISOString(), answers: answers });
        inner.textContent = '';
        inner.appendChild(el('p', { role: 'status' }, icon('check_circle'), ' Gracias. Tus respuestas se guardaron solo en este navegador.'));
        announce('Gracias por responder la encuesta');
        window.setTimeout(function () { card.remove(); }, 4000);
      });
      inner.appendChild(form);
      if (I18n) I18n.apply(inner, settings.lang);
    }

    renderIntro();
    main.insertBefore(card, main.firstChild);
  }

  /* ---------- Inicio ---------- */

  function init() {
    mountHeaderButton();
    applyLang();
    showReminderBanner();
    maybeSurvey();
    if (!store.get(ONBOARD_KEY, false) && /(^|\/)(index\.html)?$/.test(location.pathname)) showTutorial(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
