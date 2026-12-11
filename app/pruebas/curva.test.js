// La curva de "lo que quedó" en el Historial: pasa por cada mes y no inventa picos.
const test = require('node:test');
const assert = require('node:assert/strict');
const Curva = require('../logica/curva.js');

const tramos = d => [...d.matchAll(/C([^C]+)/g)].map(m => m[1].trim().split(/[ ,]+/).map(Number));

test('sin puntos no hay curva', () => {
  assert.equal(Curva.camino([]), '');
});

test('con un punto solo se ubica ahí', () => {
  assert.equal(Curva.camino([[0, 5]]), 'M0,5');
});

test('pasa exactamente por cada punto', () => {
  const d = Curva.camino([[0, 0], [10, 10], [20, 10], [30, 0]]);
  assert.ok(d.startsWith('M0,0'), d);
  const t = tramos(d);
  assert.equal(t.length, 3);
  assert.deepEqual(t.map(c => c.slice(4)), [[10, 10], [20, 10], [30, 0]]);
});

test('no se sale de lo que dicen los datos entre dos meses', () => {
  const d = Curva.camino([[0, 0], [10, 10], [20, 10], [30, 0]]);
  for (const c of tramos(d)) for (const y of [c[1], c[3]]) assert.ok(y >= 0 && y <= 10, `control y=${y} fuera de [0,10] en ${d}`);
});

test('un tramo plano sigue plano', () => {
  const t = tramos(Curva.camino([[0, 4], [10, 4], [20, 4]]));
  for (const c of t) assert.deepEqual([c[1], c[3], c[5]], [4, 4, 4]);
});

test('todos los números son finitos, también con meses en la misma x', () => {
  for (const p of [[[0, 1], [0, 2], [10, 3]], [[0, 0], [10, 0]], [[5, 5], [6, -5], [7, 5], [8, -5]]]) {
    const d = Curva.camino(p);
    assert.ok(!/NaN|Infinity/.test(d), d);
  }
});
