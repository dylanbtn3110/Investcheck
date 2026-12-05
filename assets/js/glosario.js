/* InvestCheck — glosario emergente.
   Marca la primera aparición de cada término difícil (SMV, SBS, RUC, liquidez…) y, al tocarlo,
   muestra una definición corta. Solo en español: en otros idiomas el texto queda como está. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.InvestCheckGlosario = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TERMS = [
    { id: 'smv', title: 'SMV', re: 'SMV', flags: '',
      def: 'Superintendencia del Mercado de Valores. Supervisa a las empresas que ofrecen acciones, bonos, fondos y otras inversiones al público en el Perú.' },
    { id: 'sbs', title: 'SBS', re: 'SBS', flags: '',
      def: 'Superintendencia de Banca, Seguros y AFP. Supervisa a bancos, financieras, cajas, cooperativas de ahorro, aseguradoras y AFP.' },
    { id: 'sunat', title: 'SUNAT', re: 'SUNAT', flags: '',
      def: 'La entidad que cobra los impuestos y entrega el RUC. No supervisa inversiones ni autoriza a captar dinero.' },
    { id: 'ruc', title: 'RUC', re: 'RUC', flags: '',
      def: 'Registro Único de Contribuyentes: el número de una empresa ante la SUNAT para pagar impuestos. Tener RUC no la autoriza a recibir dinero del público.' },
    { id: 'rentabilidad', title: 'Rentabilidad', re: 'rentabilidad(?:es)?', flags: 'i',
      def: 'Lo que ganas sobre lo que invertiste, en porcentaje por mes o por año. Una rentabilidad alta casi siempre viene con un riesgo alto.' },
    { id: 'liquidez', title: 'Liquidez', re: 'liquidez', flags: 'i',
      def: 'Qué tan rápido puedes recuperar tu dinero sin perder parte de él.' },
    { id: 'piramide', title: 'Esquema piramidal', re: 'esquemas? piramidal(?:es)?|esquemas? Ponzi|pirámides?', flags: 'i',
      def: 'Negocio que paga a los primeros con el dinero de los que entran después. Se cae cuando dejan de entrar personas y la mayoría pierde.' },
    { id: 'emisor', title: 'Emisor', re: 'emisor(?:es)?', flags: 'i',
      def: 'La empresa o persona que ofrece la inversión y recibe tu dinero.' },
    { id: 'diversificacion', title: 'Diversificación', re: 'diversificaci[oó]n|diversificar', flags: 'i',
      def: 'Repartir tu dinero en varias inversiones para no depender de una sola.' },
    { id: 'comisiones', title: 'Comisiones', re: 'comisi(?:ó|o)n(?:es)?', flags: 'i',
      def: 'Lo que te cobran por manejar tu dinero o por entrar o salir de una inversión. Reducen tu ganancia.' },
    { id: 'interes', title: 'Interés compuesto', re: 'inter[eé]s compuesto', flags: 'i',
      def: 'Ganar intereses también sobre los intereses que ya ganaste. Con el tiempo, la ganancia crece más rápido.' }
  ];

  /* Busca una palabra completa (también con tildes y eñes) */
  TERMS.forEach(function (t) {
    t.regex = new RegExp('(^|[^\\p{L}\\p{N}])(' + t.re + ')(?![\\p{L}\\p{N}])', 'u' + t.flags);
  });

  function byId(id) {
    for (var i = 0; i < TERMS.length; i++) if (TERMS[i].id === id) return TERMS[i];
    return null;
  }

  /* Devuelve las apariciones de términos aún no usados, sin solaparse, en orden.
     `used` es un objeto { id: true } que se actualiza: cada término se marca una sola vez. */
  function scan(text, used) {
    used = used || {};
    var found = [];
    TERMS.forEach(function (t) {
      if (used[t.id]) return;
      var m = t.regex.exec(text);
      if (!m) return;
      found.push({ id: t.id, index: m.index + m[1].length, length: m[2].length, text: m[2] });
    });
    found.sort(function (a, b) { return a.index - b.index; });
    var out = [];
    var end = 0;
    found.forEach(function (f) {
      if (f.index < end) return;
      out.push(f);
      used[f.id] = true;
      end = f.index + f.length;
    });
    return out;
  }

  /* ---------- DOM (solo en el navegador) ---------- */

  var SKIP = 'a, button, h1, h2, h3, h4, h5, h6, label, legend, summary, input, textarea, select, option, script, style, dialog, code, .icon, .term, .eyebrow, .label, .caption, [data-no-glossary]';
  var pop = null;
  var openBtn = null;

  function closePop() {
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
    openBtn = null;
  }

  function place(btn) {
    var r = btn.getBoundingClientRect();
    var w = Math.min(320, window.innerWidth - 32);
    pop.style.width = w + 'px';
    var left = Math.max(16, Math.min(r.left + window.scrollX, window.scrollX + window.innerWidth - w - 16));
    pop.style.left = left + 'px';
    pop.style.top = (r.bottom + window.scrollY + 8) + 'px';
    // Si no cabe abajo, se muestra arriba del término
    var h = pop.offsetHeight;
    if (r.bottom + 8 + h > window.innerHeight && r.top - 8 - h > 0) pop.style.top = (r.top + window.scrollY - 8 - h) + 'px';
  }

  function openPop(btn) {
    var t = byId(btn.getAttribute('data-term'));
    if (!t) return;
    if (openBtn === btn) { closePop(); return; }
    closePop();
    pop.querySelector('.term-pop-title').textContent = t.title;
    pop.querySelector('.term-pop-def').textContent = t.def;
    pop.hidden = false;
    place(btn);
    btn.setAttribute('aria-expanded', 'true');
    openBtn = btn;
  }

  function buildPop() {
    pop = document.createElement('div');
    pop.className = 'term-pop';
    pop.id = 'glosario-def';
    pop.setAttribute('role', 'note');
    pop.setAttribute('data-no-i18n', '');
    pop.hidden = true;
    var title = document.createElement('p');
    title.className = 'term-pop-title';
    var def = document.createElement('p');
    def.className = 'term-pop-def';
    pop.appendChild(title);
    pop.appendChild(def);
    document.body.appendChild(pop);
    document.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('button.term');
      if (btn) { openPop(btn); return; }
      if (!pop.contains(e.target)) closePop();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && openBtn) { var b = openBtn; closePop(); b.focus(); }
    });
    window.addEventListener('resize', closePop);
  }

  function wrap(rootNode) {
    if (!rootNode) return;
    if (!pop) buildPop();
    var used = {};
    var walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = n.parentElement;
        if (!p || p.closest(SKIP) || p.closest('[hidden]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var hits = scan(node.nodeValue, used);
      if (!hits.length) return;
      var text = node.nodeValue;
      var frag = document.createDocumentFragment();
      var pos = 0;
      hits.forEach(function (h) {
        if (h.index > pos) frag.appendChild(document.createTextNode(text.slice(pos, h.index)));
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'term';
        b.setAttribute('data-term', h.id);
        b.setAttribute('aria-expanded', 'false');
        b.setAttribute('aria-controls', 'glosario-def');
        b.title = 'Ver qué significa';
        b.textContent = h.text;
        frag.appendChild(b);
        pos = h.index + h.length;
      });
      if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
      node.parentNode.replaceChild(frag, node);
    });
  }

  /* Devuelve el texto original (antes de traducir la página a otro idioma) */
  function unwrap(rootNode) {
    closePop();
    Array.prototype.forEach.call((rootNode || document).querySelectorAll('button.term'), function (b) {
      var parent = b.parentNode;
      parent.replaceChild(document.createTextNode(b.textContent), b);
      parent.normalize();
    });
  }

  function currentLang() {
    var store = window.InvestCheckStorage;
    var s = store ? store.get('investcheck.settings', {}) : {};
    return (s && s.lang) || 'es';
  }

  if (typeof document !== 'undefined' && typeof window !== 'undefined' && document.querySelector) {
    var main = document.querySelector('main');
    if (main) {
      if (currentLang() === 'es') wrap(main);
      document.addEventListener('investcheck:before-lang', function (e) { if (e.detail !== 'es') unwrap(main); });
      document.addEventListener('investcheck:lang', function (e) { if (e.detail === 'es' && !main.querySelector('button.term')) wrap(main); });
    }
  }

  return { TERMS: TERMS, scan: scan, byId: byId };
});
