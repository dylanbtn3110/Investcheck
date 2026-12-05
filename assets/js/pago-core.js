/* InvestCheck — lógica de la pasarela de pago en MODO DE PRUEBA.
   No se cobra nada y el número de tarjeta nunca sale del navegador: solo se aceptan
   tarjetas de prueba documentadas en la página. Sin dependencias del DOM (tests/pago.test.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.InvestCheckPago = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var AMOUNTS = [5, 10, 20];
  var MIN_AMOUNT = 1;
  var MAX_AMOUNT = 500;
  var CODE_3DS = '123456';

  /* Tarjetas de prueba: cada una muestra un camino distinto del flujo */
  var TEST_CARDS = {
    '4242424242424242': { result: 'approved' },
    '5555555555554444': { result: 'approved' },
    '4000000000000002': { result: 'declined', reason: 'El banco rechazó el pago por fondos insuficientes.' },
    '4000000000003220': { result: '3ds' }
  };

  function digits(value) { return String(value || '').replace(/\D/g, ''); }

  function luhn(number) {
    var n = digits(number);
    if (n.length < 12) return false;
    var sum = 0;
    var dbl = false;
    for (var i = n.length - 1; i >= 0; i--) {
      var d = Number(n[i]);
      if (dbl) { d *= 2; if (d > 9) d -= 9; }
      sum += d;
      dbl = !dbl;
    }
    return sum % 10 === 0;
  }

  function brand(number) {
    var n = digits(number);
    if (/^4/.test(n)) return 'visa';
    if (/^(5[1-5]|2[2-7])/.test(n)) return 'mastercard';
    if (/^3[47]/.test(n)) return 'amex';
    return '';
  }

  var BRAND_LABEL = { visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express' };

  function formatCard(number) {
    var n = digits(number).slice(0, 19);
    if (brand(n) === 'amex') return [n.slice(0, 4), n.slice(4, 10), n.slice(10, 15)].filter(Boolean).join(' ');
    return n.replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  function formatExpiry(value) {
    var n = digits(value).slice(0, 4);
    return n.length > 2 ? n.slice(0, 2) + '/' + n.slice(2) : n;
  }

  function validateName(name) {
    var t = String(name || '').trim();
    if (t.length < 3) return 'Escribe el nombre como aparece en la tarjeta.';
    if (!/^[A-Za-zÁÉÍÓÚÑÜáéíóúñü' .-]+$/.test(t)) return 'Usa solo letras y espacios.';
    return '';
  }

  function validateCard(number) {
    var n = digits(number);
    if (!n) return 'Escribe el número de la tarjeta.';
    var b = brand(n);
    var okLength = b === 'amex' ? n.length === 15 : n.length === 16;
    if (!b || !okLength || !luhn(n)) return 'Revisa el número: no corresponde a una tarjeta válida.';
    return '';
  }

  /* Vencimiento en formato MM/AA; la tarjeta vale hasta el último día de ese mes */
  function validateExpiry(value, now) {
    var m = /^(\d{2})\/(\d{2})$/.exec(String(value || '').trim());
    if (!m) return 'Escribe el vencimiento como MM/AA.';
    var month = Number(m[1]);
    var year = 2000 + Number(m[2]);
    if (month < 1 || month > 12) return 'El mes debe estar entre 01 y 12.';
    var today = now || new Date();
    var end = new Date(year, month, 1);
    if (end <= new Date(today.getFullYear(), today.getMonth(), 1)) return 'La tarjeta está vencida.';
    if (year > today.getFullYear() + 20) return 'Revisa el año de vencimiento.';
    return '';
  }

  function validateCvv(cvv, cardBrand) {
    var n = String(cvv || '').trim();
    var len = cardBrand === 'amex' ? 4 : 3;
    if (!new RegExp('^\\d{' + len + '}$').test(n)) return 'El código de seguridad tiene ' + len + ' dígitos.';
    return '';
  }

  function validateEmail(email) {
    var t = String(email || '').trim();
    if (!t) return 'Escribe un correo para enviarte el comprobante.';
    if (t.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) return 'Revisa el correo: falta algo, por ejemplo la @.';
    return '';
  }

  function validateAmount(value) {
    var n = Number(String(value || '').replace(',', '.'));
    if (!(n >= MIN_AMOUNT)) return 'Elige un monto de al menos S/ ' + MIN_AMOUNT + '.';
    if (n > MAX_AMOUNT) return 'El monto máximo en modo de prueba es S/ ' + MAX_AMOUNT + '.';
    if (Math.round(n * 100) !== n * 100) return 'Usa como máximo dos decimales.';
    return '';
  }

  /* Valida todo el formulario y devuelve { campo: mensaje } solo con los errores */
  function validateForm(data, now) {
    var errors = {};
    var b = brand(data.card);
    var checks = {
      amount: validateAmount(data.amount),
      name: validateName(data.name),
      card: validateCard(data.card),
      expiry: validateExpiry(data.expiry, now),
      cvv: validateCvv(data.cvv, b),
      email: validateEmail(data.email)
    };
    Object.keys(checks).forEach(function (k) { if (checks[k]) errors[k] = checks[k]; });
    return errors;
  }

  /* Simula la respuesta de la pasarela. Una tarjeta válida que no es de prueba se rechaza
     sin procesarla, para que nadie use su tarjeta real en esta página. */
  function simulate(number) {
    var card = TEST_CARDS[digits(number)];
    if (!card) return { result: 'not_test', reason: 'En modo de prueba solo se aceptan las tarjetas de prueba de esta página. No uses tu tarjeta real.' };
    return { result: card.result, reason: card.reason || '' };
  }

  function verify3ds(code) {
    return String(code || '').trim() === CODE_3DS
      ? { result: 'approved', reason: '' }
      : { result: 'declined', reason: 'El código de verificación no es correcto. El banco no autorizó el pago.' };
  }

  function operationId(random) {
    var r = typeof random === 'function' ? random : Math.random;
    var s = '';
    for (var i = 0; i < 8; i++) s += '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(r() * 34)];
    return 'PRUEBA-' + s;
  }

  function last4(number) { return digits(number).slice(-4); }

  return {
    AMOUNTS: AMOUNTS,
    MIN_AMOUNT: MIN_AMOUNT,
    MAX_AMOUNT: MAX_AMOUNT,
    TEST_CARDS: TEST_CARDS,
    BRAND_LABEL: BRAND_LABEL,
    digits: digits,
    luhn: luhn,
    brand: brand,
    formatCard: formatCard,
    formatExpiry: formatExpiry,
    validateName: validateName,
    validateCard: validateCard,
    validateExpiry: validateExpiry,
    validateCvv: validateCvv,
    validateEmail: validateEmail,
    validateAmount: validateAmount,
    validateForm: validateForm,
    simulate: simulate,
    verify3ds: verify3ds,
    operationId: operationId,
    last4: last4
  };
});
