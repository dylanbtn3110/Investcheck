/* InvestCheck — página "Apoya el proyecto": pasarela de pago en MODO DE PRUEBA.
   Caminos que se pueden evaluar: pago aprobado, rechazado, con verificación del banco (3-D Secure)
   y tarjeta real (que nunca se procesa). Si hay sesión, el apoyo se guarda en la cuenta. */
(function () {
  'use strict';

  var P = window.InvestCheckPago;
  var Session = window.InvestCheckSession;
  var store = window.InvestCheckStorage;
  var Risk = window.InvestCheckRisk;
  function $(id) { return document.getElementById(id); }
  var form = $('form-pago');
  if (!P || !form) return;

  var resultBox = $('pago-resultado');
  var submit = $('pay-submit');
  var FIELDS = { name: 'pay-name', card: 'pay-card', expiry: 'pay-exp', cvv: 'pay-cvv', email: 'pay-email' };
  var ORDER = ['amount', 'name', 'card', 'expiry', 'cvv', 'email'];
  var APOYOS_KEY = 'investcheck.apoyos';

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
  function money(n) { return Risk ? Risk.formatMoney(n) : 'S/ ' + n.toFixed(2); }

  /* ---------- Monto ---------- */

  function amountValue() {
    var r = form.querySelector('input[name="monto"]:checked');
    if (!r) return '';
    return r.value === 'otro' ? $('pay-other').value.trim().replace(',', '.') : r.value;
  }
  function amountNumber() { return Math.round(Number(amountValue()) * 100) / 100; }
  function updateButton() {
    var ok = !P.validateAmount(amountValue());
    submit.textContent = ok ? 'Pagar ' + money(amountNumber()) : 'Pagar';
  }

  Array.prototype.forEach.call(form.querySelectorAll('input[name="monto"]'), function (r) {
    r.addEventListener('change', function () {
      var other = r.value === 'otro' && r.checked;
      $('pay-other-wrap').hidden = !other;
      if (other) $('pay-other').focus();
      setError('amount', '');
      updateButton();
    });
  });
  $('pay-other').addEventListener('input', function () { setError('amount', ''); updateButton(); });

  /* ---------- Errores ---------- */

  function fieldOf(key) { return key === 'amount' ? $('pay-amount-field') : $(FIELDS[key]).closest('.field'); }
  function setError(key, msg) {
    var field = fieldOf(key);
    field.classList.toggle('has-error', !!msg);
    var holder = field.querySelector('.msg');
    if (holder && msg) holder.textContent = msg;
    if (FIELDS[key]) $(FIELDS[key]).setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  function formError(msg) { $('pay-error').hidden = !msg; $('pay-error').textContent = msg || ''; }

  var VALIDATE = {
    name: function () { return P.validateName($('pay-name').value); },
    card: function () { return P.validateCard($('pay-card').value); },
    expiry: function () { return P.validateExpiry($('pay-exp').value); },
    cvv: function () { return P.validateCvv($('pay-cvv').value, P.brand($('pay-card').value)); },
    email: function () { return P.validateEmail($('pay-email').value); }
  };
  Object.keys(FIELDS).forEach(function (key) {
    var input = $(FIELDS[key]);
    input.addEventListener('blur', function () { if (input.value) setError(key, VALIDATE[key]()); });
  });

  /* ---------- Formato mientras se escribe ---------- */

  function updateBrand() {
    var b = P.brand($('pay-card').value);
    $('pay-card-brand').textContent = b ? 'Tarjeta ' + P.BRAND_LABEL[b] : '';
    $('pay-cvv-hint').textContent = b === 'amex' ? 'Los 4 dígitos del frente.' : 'Los 3 dígitos del reverso.';
  }
  $('pay-card').addEventListener('input', function () {
    var input = $('pay-card');
    input.value = P.formatCard(input.value);
    updateBrand();
    if (fieldOf('card').classList.contains('has-error')) setError('card', '');
  });
  $('pay-exp').addEventListener('input', function (e) {
    var input = $('pay-exp');
    if (e.inputType && e.inputType.indexOf('delete') === 0) return;
    input.value = P.formatExpiry(input.value);
  });
  $('pay-cvv').addEventListener('input', function () { $('pay-cvv').value = P.digits($('pay-cvv').value).slice(0, 4); });

  Array.prototype.forEach.call(document.querySelectorAll('[data-card]'), function (b) {
    b.addEventListener('click', function () {
      $('pay-card').value = P.formatCard(b.getAttribute('data-card'));
      updateBrand();
      setError('card', '');
      var next = !$('pay-name').value ? 'pay-name' : (!$('pay-exp').value ? 'pay-exp' : 'pay-cvv');
      $(next).focus();
      announce('Tarjeta de prueba ' + b.getAttribute('data-card').slice(-4) + ' colocada');
    });
  });

  var s = Session && Session.get();
  if (s && s.user && s.user.email) $('pay-email').value = s.user.email;

  /* ---------- Pago ---------- */

  function processing(on) {
    submit.disabled = on;
    form.setAttribute('aria-busy', String(on));
    if (on) submit.textContent = 'Procesando pago de prueba…';
    else updateButton();
  }

  function clearCard() {
    $('pay-card').value = '';
    $('pay-exp').value = '';
    $('pay-cvv').value = '';
    updateBrand();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    formError('');
    var data = {
      amount: amountValue(), name: $('pay-name').value, card: $('pay-card').value,
      expiry: $('pay-exp').value, cvv: $('pay-cvv').value, email: $('pay-email').value
    };
    var errors = P.validateForm(data);
    ORDER.forEach(function (k) { setError(k, errors[k] || ''); });
    var first = ORDER.filter(function (k) { return errors[k]; })[0];
    if (first) {
      if (first === 'amount') (form.querySelector('input[name="monto"]:checked') || form.querySelector('input[name="monto"]')).focus();
      else $(FIELDS[first]).focus();
      return;
    }
    var sim = P.simulate(data.card);
    if (sim.result === 'not_test') { setError('card', sim.reason); $('pay-card').focus(); return; }
    processing(true);
    window.setTimeout(function () {
      processing(false);
      if (sim.result === '3ds') open3ds(data);
      else finish(sim, data);
    }, 1200);
  });

  /* ---------- Verificación del banco (simulada) ---------- */

  var tds = $('dialog-3ds');
  var pending = null;
  function open3ds(data) {
    pending = data;
    $('tds-code').value = '';
    $('tds-code').closest('.field').classList.remove('has-error');
    if (typeof tds.showModal === 'function') tds.showModal(); else tds.setAttribute('open', '');
    $('tds-code').focus();
  }
  function close3ds(result) {
    var data = pending;
    pending = null;
    if (tds.open) tds.close();
    if (data) finish(result, data);
  }
  $('form-3ds').addEventListener('submit', function (e) {
    e.preventDefault();
    var code = $('tds-code').value.trim();
    if (!/^\d{6}$/.test(code)) {
      $('tds-code').closest('.field').classList.add('has-error');
      $('tds-code').setAttribute('aria-invalid', 'true');
      $('tds-code').focus();
      return;
    }
    close3ds(P.verify3ds(code));
  });
  var cancelled = { result: 'declined', reason: 'Cancelaste la verificación del banco, así que el pago no se realizó.' };
  $('tds-cancelar').addEventListener('click', function () { close3ds(cancelled); });
  tds.addEventListener('cancel', function (e) { e.preventDefault(); close3ds(cancelled); });

  /* ---------- Resultado y comprobante ---------- */

  function saveLocal(rec) {
    var list = store ? store.get(APOYOS_KEY, []) : [];
    if (!Array.isArray(list)) list = [];
    list.unshift(rec);
    if (store) store.set(APOYOS_KEY, list.slice(0, 50));
  }

  function row(label, value) { return el('div', {}, el('dt', { text: label }), el('dd', { text: value })); }

  function finish(sim, data) {
    form.hidden = true;
    resultBox.hidden = false;
    resultBox.textContent = '';
    var title;
    if (sim.result === 'approved') {
      var rec = {
        amount: amountNumber(), operation: P.operationId(), date: new Date().toISOString(),
        brand: P.brand(data.card), last4: P.last4(data.card)
      };
      saveLocal(rec);
      clearCard();
      title = el('h2', { class: 't-h3', tabindex: '-1', text: 'Gracias por tu apoyo' });
      var accountNote = el('p', { class: 'caption', role: 'status' });
      resultBox.appendChild(el('div', { class: 'card pay-result is-ok' },
        el('span', { class: 'pay-result-icon' }, icon('check_circle')),
        title,
        el('p', { text: 'Tu pago de prueba fue aprobado. No se realizó ningún cobro.' }),
        el('dl', { class: 'receipt' },
          row('Operación', rec.operation),
          row('Fecha', new Date(rec.date).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' })),
          row('Monto', money(rec.amount)),
          row('Tarjeta', (P.BRAND_LABEL[rec.brand] || 'Tarjeta') + ' terminada en ' + rec.last4),
          row('Comprobante enviado a', data.email.trim() + ' (simulado)')),
        accountNote,
        el('div', { class: 'btn-row' },
          el('button', { type: 'button', class: 'btn btn-secondary', onclick: function () { window.print(); } }, icon('print', 'icon-sm'), 'Imprimir comprobante'),
          el('button', { type: 'button', class: 'btn btn-tertiary', onclick: function () { backToForm(true); } }, 'Hacer otro apoyo'),
          el('a', { class: 'btn btn-tertiary', href: 'index.html' }, 'Volver al inicio'))
      ));
      if (Session && Session.get()) {
        accountNote.textContent = 'Guardando el apoyo en tu cuenta…';
        Session.api('api/apoyos', { method: 'POST', auth: true, body: { amount: rec.amount, operation: rec.operation } }).then(function (r) {
          accountNote.textContent = r.ok ? 'Guardamos este apoyo en tu cuenta.' : 'No pudimos guardarlo en tu cuenta, pero el pago de prueba sí se completó.';
        });
      } else if (Session) {
        Session.status().then(function (st) {
          if (!st.cuentas) return;
          accountNote.appendChild(document.createTextNode('¿Quieres guardar tus apoyos? '));
          accountNote.appendChild(el('a', { href: 'cuenta.html#crear', text: 'Crea una cuenta' }));
        });
      }
      announce('Pago de prueba aprobado. Gracias por tu apoyo.');
    } else {
      title = el('h2', { class: 't-h3', tabindex: '-1', text: 'No se pudo completar el pago' });
      resultBox.appendChild(el('div', { class: 'card pay-result is-error' },
        el('span', { class: 'pay-result-icon' }, icon('error')),
        title,
        el('p', { text: sim.reason }),
        el('p', { class: 'caption', text: 'No se realizó ningún cobro.' }),
        el('div', { class: 'btn-row' },
          el('button', { type: 'button', class: 'btn', onclick: function () { backToForm(false); } }, 'Intentar con otra tarjeta'),
          el('a', { class: 'btn btn-tertiary', href: 'index.html' }, 'Volver al inicio'))
      ));
      announce('No se pudo completar el pago. ' + sim.reason);
    }
    title.focus();
  }

  function backToForm(newPayment) {
    clearCard();
    resultBox.hidden = true;
    resultBox.textContent = '';
    form.hidden = false;
    if (newPayment) {
      var def = form.querySelector('input[name="monto"][value="10"]');
      def.checked = true;
      $('pay-other-wrap').hidden = true;
      $('pay-other').value = '';
      updateButton();
      def.focus();
    } else {
      $('pay-card').focus();
    }
  }

  updateButton();
})();
