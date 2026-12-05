import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanAnswers, composeReport, correoConfig, permitirEnvio, validEmail } from '../netlify/lib/correo-core.mjs';

const BASE = { amount: 5000, rate: 10, period: 'mensual', registered: 'no', pressure: 'si', referrals: 'si', guaranteed: 'si', contract: 'no', name: 'Club Lima' };

test('valida el correo y rechaza listas, espacios y saltos de línea', () => {
  assert.equal(validEmail(' Ana.Perez@Gmail.com '), 'ana.perez@gmail.com');
  for (const bad of ['', 'ana', 'ana@gmail', 'a b@gmail.com', 'ana@gmail.com,otro@gmail.com', 'ana@gmail.com\nBcc: x@y.com', 'ana..p@gmail.com']) {
    assert.equal(validEmail(bad), null, bad);
  }
});

test('solo acepta respuestas con valores permitidos', () => {
  assert.ok(cleanAnswers(BASE).answers);
  assert.ok(cleanAnswers({ ...BASE, registered: 'quizas' }).error);
  assert.ok(cleanAnswers({ ...BASE, amount: 0 }).error);
  assert.ok(cleanAnswers({ ...BASE, rate: 'abc' }).error);
  assert.ok(cleanAnswers(null).error);
  const { answers } = cleanAnswers({ ...BASE, extra: 'ignorar' });
  assert.equal(answers.extra, undefined);
});

test('el nombre queda en una línea, sin etiquetas y corto', () => {
  const { answers } = cleanAnswers({ ...BASE, name: 'Hola\r\nBcc: x@y.com <script>' + 'a'.repeat(200) });
  assert.ok(!/[\r\n<>]/.test(answers.name));
  assert.ok(answers.name.length <= 80);
});

test('el resumen recalcula el riesgo en el servidor', () => {
  const r = composeReport(cleanAnswers(BASE).answers, new Date('2026-12-05T15:00:00Z'));
  assert.equal(r.level, 'high');
  assert.match(r.subject, /^InvestCheck: Riesgo alto en Club Lima \(6 de 6 señales\)$/);
  assert.match(r.text, /6 de 6 señales de alerta detectadas/);
  assert.match(r.text, /QUÉ VERIFICAR ANTES DE DECIDIR/);
  assert.match(r.html, /Riesgo alto/);
  assert.match(r.text, /No es una recomendación de inversión/);
});

test('una oferta sin señales da riesgo bajo', () => {
  const r = composeReport(cleanAnswers({ ...BASE, rate: 5, period: 'anual', registered: 'si', pressure: 'no', referrals: 'no', guaranteed: 'no', contract: 'si' }).answers);
  assert.equal(r.level, 'low');
});

test('escapa el HTML del nombre', () => {
  const r = composeReport({ ...cleanAnswers(BASE).answers, name: 'A & "B"' });
  assert.ok(r.html.includes('A &amp; &quot;B&quot;'));
});

test('limita los envíos por destinatario', async () => {
  const data = new Map();
  const store = { get: async (k) => data.get(k) || null, setJSON: async (k, v) => { data.set(k, v); } };
  const now = new Date('2026-12-05T15:00:00Z');
  const results = [];
  for (let i = 0; i < 4; i++) results.push(await permitirEnvio(store, '1.2.3.4', 'ana@gmail.com', now, {}));
  assert.deepEqual(results, [true, true, true, false]);
  assert.equal(await permitirEnvio(store, '1.2.3.4', 'otra@gmail.com', now, {}), true);
});

test('sin cuenta de Gmail configurada, el envío queda desactivado', () => {
  assert.equal(correoConfig({}), null);
  assert.deepEqual(correoConfig({ CORREO_USUARIO: 'proyecto@gmail.com', CORREO_CLAVE: 'abcd efgh ijkl mnop' }), { user: 'proyecto@gmail.com', pass: 'abcdefghijklmnop' });
});
