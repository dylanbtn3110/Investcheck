const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../assets/js/pago-core.js');

const NOW = new Date(2026, 11, 5);

test('pago: el algoritmo de Luhn valida las tarjetas de prueba', () => {
  assert.equal(P.luhn('4242 4242 4242 4242'), true);
  assert.equal(P.luhn('4242 4242 4242 4241'), false);
  assert.equal(P.validateCard('4000 0000 0000 0002'), '');
  assert.ok(P.validateCard('1234 5678 9012 3456'));
});

test('pago: reconoce la marca y da formato al número', () => {
  assert.equal(P.brand('4242'), 'visa');
  assert.equal(P.brand('5555555555554444'), 'mastercard');
  assert.equal(P.brand('378282246310005'), 'amex');
  assert.equal(P.formatCard('4242424242424242'), '4242 4242 4242 4242');
  assert.equal(P.formatCard('378282246310005'), '3782 822463 10005');
  assert.equal(P.formatExpiry('1228'), '12/28');
});

test('pago: el vencimiento no puede estar en el pasado', () => {
  assert.equal(P.validateExpiry('12/26', NOW), '');
  assert.equal(P.validateExpiry('11/26', NOW), 'La tarjeta está vencida.');
  assert.equal(P.validateExpiry('13/27', NOW), 'El mes debe estar entre 01 y 12.');
  assert.ok(P.validateExpiry('1227', NOW));
});

test('pago: el código de seguridad depende de la marca', () => {
  assert.equal(P.validateCvv('123', 'visa'), '');
  assert.ok(P.validateCvv('123', 'amex'));
  assert.equal(P.validateCvv('1234', 'amex'), '');
});

test('pago: valida el formulario completo y devuelve solo los errores', () => {
  const ok = P.validateForm({ amount: '10', name: 'Ana Pérez', card: '4242 4242 4242 4242', expiry: '12/28', cvv: '123', email: 'ana@correo.pe' }, NOW);
  assert.deepEqual(ok, {});
  const bad = P.validateForm({ amount: '0', name: 'A', card: '4242', expiry: '01/20', cvv: '1', email: 'ana' }, NOW);
  assert.deepEqual(Object.keys(bad).sort(), ['amount', 'card', 'cvv', 'email', 'expiry', 'name']);
});

test('pago: cada tarjeta de prueba lleva a un camino distinto', () => {
  assert.equal(P.simulate('4242424242424242').result, 'approved');
  assert.equal(P.simulate('4000000000000002').result, 'declined');
  assert.equal(P.simulate('4000000000003220').result, '3ds');
  assert.equal(P.verify3ds('123456').result, 'approved');
  assert.equal(P.verify3ds('000000').result, 'declined');
});

test('pago: una tarjeta real nunca se procesa', () => {
  const r = P.simulate('4111111111111111');
  assert.equal(r.result, 'not_test');
  assert.match(r.reason, /No uses tu tarjeta real/);
});

test('pago: el número de operación indica que es de prueba', () => {
  assert.match(P.operationId(() => 0.5), /^PRUEBA-[0-9A-Z]{8}$/);
});
