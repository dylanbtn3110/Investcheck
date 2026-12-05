/* InvestCheck — botón "Escuchar" en lecciones, señales de alerta y preguntas frecuentes.
   Lee el contenido en voz alta con la síntesis de voz del navegador (voz.js). Si el navegador no
   puede hablar, no se muestra el botón. Solo suena una lectura a la vez. */
(function () {
  'use strict';

  var voice = window.InvestCheckVoice;
  if (!voice || !voice.canSpeak) return;

  var active = null;
  var SKIP = '.icon, button:not(.term), .lesson-status, [data-no-voice]';
  var BLOCKS = 'h2, h3, summary, p, dt, dd, li';

  /* Arma el texto bloque por bloque para que la voz haga pausas entre título, párrafos y listas */
  function textOf(parts) {
    var out = [];
    parts.forEach(function (part) {
      if (!part) return;
      var clone = part.cloneNode(true);
      Array.prototype.forEach.call(clone.querySelectorAll(SKIP), function (n) { n.remove(); });
      var blocks = clone.matches(BLOCKS) ? [clone] : Array.prototype.slice.call(clone.querySelectorAll(BLOCKS));
      blocks = blocks.filter(function (b) { return !b.parentElement || !b.parentElement.closest(BLOCKS) || b.parentElement.closest(BLOCKS) === clone; });
      if (!blocks.length) blocks = [clone];
      blocks.forEach(function (b) {
        var t = b.textContent.replace(/\s+/g, ' ').trim();
        if (!t) return;
        out.push(/[.!?:;]$/.test(t) ? t : t + '.');
      });
    });
    return out.join(' ');
  }

  function setState(btn, on) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.querySelector('.icon').textContent = on ? 'stop_circle' : 'volume_up';
    btn.querySelector('.listen-text').textContent = on ? 'Detener' : 'Escuchar';
  }

  function makeButton(label, getParts) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-tertiary listen-btn';
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Escuchar: ' + label);
    var icon = document.createElement('span');
    icon.className = 'icon icon-sm';
    icon.setAttribute('aria-hidden', 'true');
    var text = document.createElement('span');
    text.className = 'listen-text';
    btn.appendChild(icon);
    btn.appendChild(text);
    setState(btn, false);
    btn.addEventListener('click', function () {
      if (active === btn) { voice.stop(); return; }
      if (active) voice.stop();
      active = btn;
      setState(btn, true);
      voice.speak(textOf(getParts()), function () {
        setState(btn, false);
        if (active === btn) active = null;
      });
    });
    return btn;
  }

  function cleanLabel(node) {
    return textOf([node]).replace(/\.$/, '');
  }

  /* Lecciones (Aprende) y preguntas frecuentes (Inicio): el botón va al inicio o al final del contenido */
  Array.prototype.forEach.call(document.querySelectorAll('main details.accordion'), function (d) {
    var summary = d.querySelector('summary');
    var body = d.querySelector('.accordion-body');
    if (!summary || !body) return;
    var btn = makeButton(cleanLabel(summary), function () { return [summary, body]; });
    if (d.hasAttribute('data-lesson')) body.insertBefore(btn, body.firstChild);
    else body.appendChild(btn);
    // Si se cierra el acordeón mientras se lee, se detiene la lectura
    d.addEventListener('toggle', function () { if (!d.open && active === btn) voice.stop(); });
  });

  /* Señales de alerta: tarjetas con título y explicación */
  Array.prototype.forEach.call(document.querySelectorAll('main article.card[id]'), function (art) {
    var h = art.querySelector('h2');
    if (!h) return;
    var btn = makeButton(cleanLabel(h), function () { return [art]; });
    art.appendChild(btn);
  });
})();
