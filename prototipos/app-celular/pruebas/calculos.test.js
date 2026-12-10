const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../calculos.js');

test('mesDe usa mes si viene y si no la fecha', () => {
  assert.equal(C.mesDe({mes: '2026-07', fecha: '2026-06-26'}), '2026-07');
  assert.equal(C.mesDe({fecha: '2026-12-03'}), '2026-12');
});

test('resumenMes separa ingreso, gasto y ahorro', () => {
  const g = [
    {tipo: 'ingreso', monto: 2500, fecha: '2026-07-10'},
    {tipo: 'ingreso', monto: 2500, fecha: '2026-07-24'},
    {tipo: 'gasto', monto: 900, categoria: 'carro', fecha: '2026-07-07'},
    {tipo: 'gasto', monto: -275.02, categoria: 'anual', fecha: '2026-07-20'},
    {tipo: 'ahorro', monto: 6000, categoria: 'ahorro', fecha: '2026-07-18'},
    {monto: 10, categoria: 'otros', fecha: '2026-07-01'},
    {tipo: 'gasto', monto: 99, categoria: 'otros', fecha: '2026-08-01'}
  ];
  const r = C.resumenMes(g, '2026-07');
  assert.equal(r.mes, '2026-07');
  assert.equal(r.entro, 5000);
  assert.equal(r.salio, 634.98);
  assert.equal(r.ahorro, 6000);
  assert.equal(r.resultado, 4365.02);
  assert.equal(r.n, 6);
  assert.deepEqual(r.porCategoria, {carro: 900, anual: -275.02, otros: 10});
  assert.ok(Math.abs(r.tasa - 4365.02 / 5000) < 1e-9);
});

test('resumenMes sin ingresos da tasa null', () => {
  const r = C.resumenMes([{tipo: 'gasto', monto: 50, categoria: 'otros', fecha: '2026-09-02'}], '2026-09');
  assert.equal(r.tasa, null);
  assert.equal(r.resultado, -50);
});

test('resumenMes con un tipo raro lo cuenta como gasto', () => {
  const r = C.resumenMes([{tipo: 'cuota', monto: 20, categoria: 'otros', fecha: '2026-09-02'}], '2026-09');
  assert.equal(r.salio, 20);
});

test('listaMeses ordena y agrega el actual', () => {
  const g = [{fecha: '2026-07-01', monto: 1}, {fecha: '2026-09-03', monto: 1}, {fecha: '2026-07-09', monto: 1}];
  assert.deepEqual(C.listaMeses(g, '2026-12'), ['2026-12', '2026-09', '2026-07']);
});

test('resumenPeriodo suma los meses', () => {
  const p = C.resumenPeriodo([{entro: 100, salio: 150, ahorro: 0, resultado: -50}, {entro: 200.1, salio: 50.05, ahorro: 30, resultado: 150.05}]);
  assert.deepEqual(p, {entro: 300.1, salio: 200.05, ahorro: 30, resultado: 100.05});
});

const NET = {id: 'internet', nombre: 'Internet', monto: 30, categoria: 'internet', dia: 8};

test('fijosPendientes respeta día, hasta y anotados', () => {
  assert.deepEqual(C.fijosPendientes([NET], '2026-12', '2026-12-07', []), []);
  const r = C.fijosPendientes([NET], '2026-12', '2026-12-08', []);
  assert.equal(r.length, 1);
  assert.deepEqual(r[0], {id: 'fijo-internet-2026-12', monto: 30, tipo: 'gasto', categoria: 'internet', nota: 'Internet', fecha: '2026-12-08', mes: '2026-12', origen: 'fijo', fijo: 'internet'});
  assert.deepEqual(C.fijosPendientes([{...NET, hasta: '2026-11'}], '2026-12', '2026-12-20', []), []);
  assert.deepEqual(C.fijosPendientes([NET], '2026-12', '2026-12-20', ['internet']), []);
});

test('fijosPendientes del día 31 cae el último día', () => {
  const r = C.fijosPendientes([{...NET, dia: 31}], '2027-02', '2027-02-28', []);
  assert.equal(r[0].fecha, '2027-02-28');
});

test('fijosPendientes no anota un mes que no es el de hoy', () => {
  assert.deepEqual(C.fijosPendientes([NET], '2026-11', '2026-12-20', []), []);
});

test('estadoMes', () => {
  assert.equal(C.estadoMes('2026-12', '2026-12', null), 'en-curso');
  assert.equal(C.estadoMes('2026-11', '2026-12', {confirmado: true}), 'confirmado');
  assert.equal(C.estadoMes('2026-10', '2026-12', null), 'sin-confirmar');
  assert.equal(C.estadoMes('2026-10', '2026-12', {confirmado: false}), 'sin-confirmar');
});
