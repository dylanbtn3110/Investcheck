const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../assets/js/glosario.js');

test('encuentra siglas y palabras completas, con tildes', () => {
  const hits = G.scan('Verifica en la SMV o la SBS; tener RUC de la SUNAT no basta. Mira la liquidez y la diversificación.');
  assert.deepEqual(hits.map((h) => h.id), ['smv', 'sbs', 'ruc', 'sunat', 'liquidez', 'diversificacion']);
  assert.equal(hits[5].text, 'diversificación');
});

test('no marca partes de otras palabras', () => {
  assert.deepEqual(G.scan('Las SMVs, RUCA y la emisora no cuentan.'), []);
  assert.deepEqual(G.scan('Esa comisionista no aplica.'), []);
});

test('las siglas distinguen mayúsculas; las palabras no', () => {
  assert.deepEqual(G.scan('la smv y la sbs'), []);
  assert.deepEqual(G.scan('Rentabilidad alta').map((h) => h.id), ['rentabilidad']);
});

test('cada término se marca una sola vez por página', () => {
  const used = {};
  assert.equal(G.scan('La SMV supervisa.', used).length, 1);
  assert.deepEqual(G.scan('Otra vez la SMV y el emisor.', used).map((h) => h.id), ['emisor']);
});

test('reconoce variantes: plurales y esquemas piramidales', () => {
  const ids = G.scan('Cobran comisiones y es un esquema piramidal con interés compuesto.').map((h) => h.id);
  assert.deepEqual(ids, ['comisiones', 'piramide', 'interes']);
  assert.equal(G.scan('Es una pirámide.')[0].id, 'piramide');
});

test('todos los términos tienen una definición corta', () => {
  G.TERMS.forEach((t) => {
    assert.ok(t.def.length > 20 && t.def.length < 200, t.id);
    assert.equal(G.byId(t.id), t);
  });
});
