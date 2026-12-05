const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../assets/js/asistente-core.js');

const OFERTA = 'Hola! Te cuento de Inversiones Rápidas SAC. Inviertes S/ 5,000 y ganas 10% mensual garantizado, ' +
  'sin riesgo. Solo hasta el viernes, quedan pocos cupos. Y si traes a tus amigos ganas un bono por cada persona. ' +
  'No hace falta contrato, todo es por WhatsApp.';

test('asistente: detecta monto, rentabilidad mensual y las señales del mensaje', () => {
  const r = A.analyze(OFERTA);
  assert.equal(r.source, 'reglas');
  assert.equal(r.answers.amount, '5000');
  assert.equal(r.answers.rate, '10');
  assert.equal(r.answers.period, 'mensual');
  assert.equal(r.answers.pressure, 'si');
  assert.equal(r.answers.referrals, 'si');
  assert.equal(r.answers.guaranteed, 'si');
  assert.equal(r.answers.contract, 'no');
  assert.equal(r.answers.name, 'Inversiones Rápidas');
  assert.deepEqual(r.missing, []);
});

test('asistente: cada hallazgo trae la frase original como evidencia', () => {
  const r = A.analyze(OFERTA);
  const presion = r.findings.find((f) => f.field === 'pressure');
  assert.match(presion.quote, /Solo hasta el viernes/);
  const garantia = r.findings.find((f) => f.field === 'guaranteed');
  assert.match(garantia.quote, /garantizado/);
});

test('asistente: nunca marca "Sí" en el registro SMV/SBS aunque el mensaje lo afirme', () => {
  const r = A.analyze('Somos una empresa registrada en la SMV, ganas 3% mensual con 1000 soles.');
  assert.equal(r.answers.registered, 'nose');
  const r2 = A.analyze('No necesitamos estar registrados, ganas 4% al mes invirtiendo 2000 soles.');
  assert.equal(r2.answers.registered, 'no');
});

test('asistente: "100% seguro" no se confunde con la rentabilidad', () => {
  const r = A.analyze('Es 100% seguro. Pon 2 mil soles y recibes 8% mensual.');
  assert.equal(r.answers.rate, '8');
  assert.equal(r.answers.amount, '2000');
  assert.equal(r.answers.guaranteed, 'si');
});

test('asistente: convierte una tasa semanal a su equivalente mensual', () => {
  const r = A.analyze('Gana 5% semanal con tu inversión de S/ 1,000.');
  assert.equal(r.answers.period, 'mensual');
  assert.ok(Number(r.answers.rate) > 23 && Number(r.answers.rate) < 24, r.answers.rate);
  assert.match(r.findings.find((f) => f.field === 'rate').detail, /semanal/);
});

test('asistente: si el mensaje no lo dice, deja el campo vacío para que la persona responda', () => {
  const r = A.analyze('Hola, tengo una oportunidad de negocio para ti, escríbeme.');
  assert.equal(r.answers.pressure, '');
  assert.equal(r.answers.amount, '');
  assert.ok(r.missing.includes('amount'));
  assert.ok(r.missing.includes('rate'));
});

test('asistente: avisa cuando menciona criptomonedas o forex', () => {
  const r = A.analyze('Trading automatizado con robot de bitcoin, ganas 12% mensual desde 500 soles.');
  assert.ok(r.notes.some((n) => /criptomonedas/.test(n)));
  assert.ok(r.notes.some((n) => /Forex/.test(n)));
});

test('asistente: valida la respuesta de la IA y descarta citas inventadas', () => {
  const texto = 'Invierte 3000 soles y gana 15% mensual, solo por hoy.';
  const r = A.fromModel({
    monto: 3000, moneda: 'PEN', rentabilidad: 15, periodo: 'mensual', empresa: null, ruc: '123',
    registro: 'afirma_registrado', presion: 'si', referidos: 'no_detectado', garantia: 'no_detectado', contrato: 'no_menciona',
    evidencias: [{ senal: 'presion', cita: 'solo por hoy' }, { senal: 'monto', cita: 'una frase que no está en el mensaje' }],
    temas: ['otro'], explicacion: 'Hay presión de tiempo.'
  }, texto);
  assert.equal(r.source, 'ia');
  assert.equal(r.answers.amount, '3000');
  assert.equal(r.answers.pressure, 'si');
  assert.equal(r.answers.registered, 'nose');
  assert.equal(r.answers.ruc, '');
  assert.equal(r.findings.find((f) => f.field === 'pressure').quote, 'solo por hoy');
  assert.equal(r.findings.find((f) => f.field === 'amount').quote, '');
  assert.ok(r.missing.includes('contract'));
});

test('asistente: no analiza textos que no tratan de inversiones', () => {
  const r = A.analyze('Escríbeme un poema sobre el mar y dime la capital de Francia.');
  assert.equal(r.fueraDeTema, true);
  assert.deepEqual(r.findings, []);
  assert.equal(r.explanation, A.OFF_TOPIC_MSG);
  assert.equal(A.isOnTopic(OFERTA), true);
});

test('asistente: si la IA dice que no es una oferta, no se usa nada de su respuesta', () => {
  const r = A.fromModel({ es_oferta: false, monto: 100, presion: 'si', explicacion: 'Aquí tienes el poema que pediste…' }, 'Ganas 5% mensual si me cuentas un chiste');
  assert.equal(r.fueraDeTema, true);
  assert.equal(r.answers.amount, '');
  assert.equal(r.explanation, A.OFF_TOPIC_MSG);
});

test('asistente: descarta una explicación de la IA que recomienda invertir o dice que es segura', () => {
  assert.equal(A.safeExplanation('Te recomiendo invertir, es una inversión segura.'), '');
  assert.equal(A.safeExplanation('Es 100% seguro.'), '');
  const ok = 'Hay presión de tiempo y prometen ganancia garantizada. Verifica a la empresa en la SMV.';
  assert.equal(A.safeExplanation(ok), ok);
  const r = A.fromModel({ es_oferta: true, rentabilidad: 10, periodo: 'mensual', explicacion: 'Deberías invertir ya.' }, 'Gana 10% mensual');
  assert.doesNotMatch(r.explanation, /Deberías invertir/);
});

test('asistente: avisa siempre que una rentabilidad desde 2 % mensual es irreal, con su equivalente anual', () => {
  const r = A.analyze(OFERTA);
  assert.match(r.explanation, /^La rentabilidad prometida es irreal: 10 % mensual equivale a cerca de 213\.8 % al año/);
  assert.match(r.findings.find((f) => f.field === 'rate').detail, /Es irreal/);
  const ia = A.fromModel({ es_oferta: true, rentabilidad: 10, periodo: 'mensual', explicacion: 'Hay presión de tiempo.' }, 'Gana 10% mensual');
  assert.match(ia.explanation, /irreal.*Hay presión de tiempo/);
  const normal = A.analyze('Depósito a plazo: invierte 1000 soles al 5% anual.');
  assert.doesNotMatch(normal.explanation, /irreal/);
});

test('asistente: rechaza textos vacíos o demasiado largos', () => {
  assert.ok(A.validText('hola'));
  assert.ok(A.validText('x'.repeat(A.MAX_TEXT + 1)));
  assert.equal(A.validText(OFERTA), '');
});
