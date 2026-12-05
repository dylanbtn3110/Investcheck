/* InvestCheck — asistente de evaluación (agente IA).
   La persona pega o dicta el mensaje de la oferta; el asistente propone respuestas con la frase
   del mensaje que las respalda y, si la persona acepta, llena el formulario para que lo revise.
   Con IA configurada en el servidor usa la IA; si no, analiza con reglas en el navegador. */
(function () {
  'use strict';

  var A = window.InvestCheckAsistente;
  var Risk = window.InvestCheckRisk;
  var Session = window.InvestCheckSession;
  var Voice = window.InvestCheckVoice;
  var root = document.getElementById('asistente');
  if (!A || !root) return;

  var ta = document.getElementById('asistente-texto');
  var field = document.getElementById('asistente-field');
  var errMsg = field.querySelector('.msg');
  var modeNote = document.getElementById('asistente-modo');
  var iaRow = document.getElementById('asistente-ia-row');
  var iaCheck = document.getElementById('asistente-ia');
  var analyzeBtn = document.getElementById('asistente-analizar');
  var dictBtn = document.getElementById('asistente-dictar');
  var status = document.getElementById('asistente-estado');
  var out = document.getElementById('asistente-resultado');
  var iaAvailable = false;
  var listening = null;

  var FIELD_LABELS = Object.assign({ period: 'Cada cuánto pagan la ganancia' }, A.LABELS);
  var VALUE_TEXT = { si: 'Sí', no: 'No', nose: 'No sé' };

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
  function announce(text) { if (window.InvestCheckAnnounce) window.InvestCheckAnnounce(text); }

  function setError(msg) {
    field.classList.toggle('has-error', !!msg);
    if (msg) errMsg.textContent = msg;
    ta.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  /* ---------- Modo de análisis: con IA (servidor) o con reglas (navegador) ---------- */

  modeNote.textContent = 'El análisis se hace en tu navegador: el texto no sale de tu equipo.';
  if (Session) {
    Session.status().then(function (s) {
      iaAvailable = !!s.ia;
      if (iaAvailable) {
        iaRow.hidden = false;
        modeNote.textContent = 'Puedes analizarlo con IA para una lectura más completa. Si la desactivas, el análisis se hace solo en tu navegador.';
      }
    });
  }

  /* ---------- Dictado por voz ---------- */

  function setDictating(on) {
    dictBtn.setAttribute('aria-pressed', String(on));
    dictBtn.querySelector('.icon').textContent = on ? 'stop_circle' : 'mic';
    dictBtn.querySelector('.label').textContent = on ? 'Detener dictado' : 'Dictar';
  }

  if (Voice && Voice.canListen) {
    dictBtn.hidden = false;
    dictBtn.addEventListener('click', function () {
      if (listening) { listening.stop(); return; }
      var base = ta.value.trim();
      listening = Voice.listen({
        onresult: function (fin, interim) {
          ta.value = [base, fin, interim].filter(Boolean).join(' ');
          if (field.classList.contains('has-error')) setError('');
        },
        onerror: function (code) { status.textContent = Voice.errorText(code); },
        onend: function () {
          listening = null;
          setDictating(false);
          if (/^Escuchando/.test(status.textContent)) status.textContent = '';
          ta.focus();
        }
      });
      if (listening) {
        setDictating(true);
        status.textContent = 'Escuchando… Lee el mensaje en voz alta y toca “Detener dictado” al terminar.';
      }
    });
  }

  /* ---------- Análisis ---------- */

  function busy(on, msg) {
    analyzeBtn.disabled = on;
    analyzeBtn.setAttribute('aria-busy', String(on));
    status.textContent = msg || '';
  }

  ta.addEventListener('input', function () { if (field.classList.contains('has-error')) setError(''); });

  analyzeBtn.addEventListener('click', function () {
    if (listening) listening.stop();
    var text = ta.value;
    var err = A.validText(text);
    if (err) { setError(err); ta.focus(); return; }
    setError('');
    out.textContent = '';
    if (iaAvailable && iaCheck.checked && Session) {
      busy(true, 'Analizando el mensaje con IA…');
      Session.api('api/asistente', { method: 'POST', body: { texto: text.trim() }, timeout: 20000 }).then(function (r) {
        busy(false);
        if (r.ok && r.data && r.data.answers) render(r.data);
        else {
          var why = r.data && r.data.error ? r.data.error : 'No pudimos conectarnos con la IA.';
          render(A.analyze(text), why + ' Hicimos el análisis en tu navegador.');
        }
      });
    } else {
      render(A.analyze(text));
    }
  });

  function valueText(f, r) {
    if (f.field === 'amount' && Risk) return Risk.formatMoney(Number(f.value));
    if (f.field === 'rate' && Risk) return (Risk.formatPercent(Number(f.value)) + ' ' + (r.answers.period || '')).trim();
    return VALUE_TEXT[f.value] || f.value;
  }

  function speechFor(r) {
    var parts = [r.explanation];
    r.findings.forEach(function (f) {
      var v = valueText(f, r);
      if (f.field === 'amount') v = v.replace('S/', '').trim() + ' soles';
      parts.push(f.label + ': ' + v + '.');
    });
    r.notes.forEach(function (n) { parts.push(n); });
    return parts.join(' ');
  }

  function render(r, warning) {
    out.textContent = '';
    var title = el('h3', { class: 't-h3', id: 'asistente-res-title', tabindex: '-1', text: r.fueraDeTema ? 'Este texto no es una oferta de inversión' : 'Esto encontramos en el mensaje' });
    var source = el('span', { class: 'source-badge' }, icon(r.source === 'ia' ? 'auto_awesome' : 'rule', 'icon-sm'), r.source === 'ia' ? 'Analizado con IA' : 'Analizado en tu navegador');
    var box = el('div', { class: 'card card-tint assistant-result' }, el('div', { class: 'assistant-head' }, title, source));
    if (warning) box.appendChild(el('p', { class: 'caption', text: warning }));
    box.appendChild(el('p', { class: 'assistant-explanation', text: r.explanation }));

    if (!r.fueraDeTema) {
      if (r.findings.length) {
        var list = el('ul', { class: 'finding-list', 'aria-label': 'Respuestas propuestas' });
        r.findings.forEach(function (f) {
          list.appendChild(el('li', {},
            el('div', { class: 'finding-head' }, el('strong', { text: f.label }), el('span', { class: 'finding-value', text: valueText(f, r) })),
            f.quote ? el('blockquote', { class: 'finding-quote', text: '«' + f.quote + '»' }) : null,
            f.detail ? el('p', { class: 'caption', text: f.detail }) : null
          ));
        });
        box.appendChild(list);
      }
      r.notes.forEach(function (n) { box.appendChild(el('div', { class: 'note' }, icon('info'), el('p', { text: n }))); });
      if (r.missing.length) {
        box.appendChild(el('p', { class: 'caption', text: 'El mensaje no dice: ' + r.missing.map(function (m) { return FIELD_LABELS[m] || m; }).join(', ') + '. Lo completas tú en el formulario.' }));
      }
      var actions = el('div', { class: 'btn-row', style: 'margin-top: var(--space-md);' });
      actions.appendChild(el('button', { type: 'button', class: 'btn', onclick: function () {
        if (Voice) Voice.stop();
        if (window.InvestCheckWizard) window.InvestCheckWizard.fill(r.answers);
        root.open = false;
        announce('Llenamos el formulario con lo que encontramos. Revisa cada respuesta y cambia lo que no corresponda.');
      } }, icon('edit_note', 'icon-sm'), 'Usar estas respuestas'));
      if (Voice && Voice.canSpeak) {
        var label = el('span', { text: 'Escuchar' });
        var ic = icon('volume_up', 'icon-sm');
        var listen = el('button', { type: 'button', class: 'btn btn-secondary', 'aria-pressed': 'false' }, ic, label);
        var reset = function () { listen.setAttribute('aria-pressed', 'false'); ic.textContent = 'volume_up'; label.textContent = 'Escuchar'; };
        listen.addEventListener('click', function () {
          if (listen.getAttribute('aria-pressed') === 'true') { Voice.stop(); reset(); return; }
          listen.setAttribute('aria-pressed', 'true'); ic.textContent = 'stop_circle'; label.textContent = 'Detener lectura';
          Voice.speak(speechFor(r), reset);
        });
        actions.appendChild(listen);
      }
      box.appendChild(actions);
      box.appendChild(el('p', { class: 'caption', style: 'margin-top: var(--space-md);', text: 'El asistente puede equivocarse. Tú confirmas cada respuesta y el resultado no es una recomendación de inversión.' }));
    }
    out.appendChild(box);
    title.focus();
  }
})();
