const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.Calculos = require('../logica/calculos.js');
const D = require('../logica/dias.js');

test('rangos une días seguidos', () => {
  assert.equal(D.rangos(['2026-12-08', '2026-12-09', '2026-12-10']), '8 al 10 dic');
});

test('rangos cruza meses y separa tramos', () => {
  assert.equal(D.rangos(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-03', '2026-12-05', '2026-12-06']), '29 nov al 1 dic, 3 dic y 5 al 6 dic');
});

test('rangos vacío', () => { assert.equal(D.rangos([]), ''); });

test('esPropio distingue lo que anotó la persona', () => {
  assert.equal(D.esPropio({origen: 'manual'}), true);
  assert.equal(D.esPropio({}), true);
  assert.equal(D.esPropio({origen: 'voz'}), true);
  assert.equal(D.esPropio({origen: 'fijo'}), false);
  assert.equal(D.esPropio({origen: 'extracto'}), false);
  assert.equal(D.esPropio({origen: 'manual', ejemplo: true}), false);
});

const diasDocs = {'2026-12': {'2026-12-02': 'listo', '2026-12-03': 'listo', '2026-12-05': 'sin-recuerdo'}};
const movimientos = [
  {tipo: 'gasto', monto: 5, fecha: '2026-12-04', origen: 'manual'},
  {tipo: 'gasto', monto: 30, fecha: '2026-12-06', origen: 'fijo'},
  {tipo: 'gasto', monto: 9, fecha: '2026-12-07', ejemplo: true},
  {tipo: 'gasto', monto: 9, fecha: '2026-13-01', origen: 'manual'}];
const hoy = '2026-12-08';

test('diasPendientes deja fuera los listos y los que tienen algo propio', () => {
  assert.deepEqual(D.diasPendientes({inicio: '2026-12-01', hoy, diasDocs, movimientos}),
    {fechas: ['2026-12-01', '2026-12-05', '2026-12-06', '2026-12-07'], sinRecuerdo: ['2026-12-05']});
});

test('diasPendientes vacío si el inicio es hoy, futuro, falta o no es una fecha', () => {
  for (const inicio of ['2026-12-08', '2026-12-20', undefined, 'basura'])
    assert.deepEqual(D.diasPendientes({inicio, hoy, diasDocs, movimientos}), {fechas: [], sinRecuerdo: []}, String(inicio));
});

test('racha cuenta los días listos seguidos hasta ayer y suma hoy si está listo', () => {
  const args = {inicio: '2026-12-01', hoy, movimientos};
  assert.equal(D.racha({...args, diasDocs}), 0);
  const listos = {'2026-12': {...diasDocs['2026-12'], '2026-12-06': 'listo', '2026-12-07': 'listo'}};
  assert.equal(D.racha({...args, diasDocs: listos}), 2);
  assert.equal(D.racha({...args, diasDocs: listos, movimientos: [...movimientos, {tipo: 'gasto', monto: 1, fecha: hoy, origen: 'voz'}]}), 3);
});

test('racha no cuenta antes del inicio', () => {
  const todos = {'2026-12': {'2026-12-05': 'listo', '2026-12-06': 'listo', '2026-12-07': 'listo'}};
  assert.equal(D.racha({inicio: '2026-12-06', hoy, diasDocs: todos, movimientos: []}), 2);
});

test('un mes confirmado (por ejemplo, cargado de extractos) no deja días pendientes', () => {
  const mesesDocs = {'2026-11': {confirmado: true}, '2026-10': {confirmado: false}};
  const r = D.diasPendientes({inicio: '2026-10-30', hoy: '2026-12-03', diasDocs: {}, movimientos: [], mesesDocs});
  assert.deepEqual(r.fechas, ['2026-10-30', '2026-10-31', '2026-12-01', '2026-12-02']);
  assert.equal(D.racha({inicio: '2026-10-30', hoy: '2026-12-01', diasDocs: {}, movimientos: [], mesesDocs}), 30);
});

test('rangos en inglés', () => {
  const Textos = require('../logica/textos.js');
  Textos.ponerIdioma('en');
  try {
    assert.equal(D.rangos(['2026-12-08', '2026-12-09', '2026-12-10']), 'Dec 8–10');
    assert.equal(D.rangos(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-03', '2026-12-05', '2026-12-06']), 'Nov 29 to Dec 1, Dec 3 and Dec 5–6');
  } finally { Textos.ponerIdioma('es'); }
});
