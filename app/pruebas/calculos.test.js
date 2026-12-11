const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../logica/calculos.js');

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

test('fijosPendientes de un mes ya pasado anota todos los que tocaban', () => {
  const r = C.fijosPendientes([NET, {...NET, id: 'tarde', nombre: 'Tarde', dia: 31}], '2026-11', '2026-12-02', []);
  assert.deepEqual(r.map(f => [f.id, f.fecha, f.mes]), [['fijo-internet-2026-11', '2026-11-08', '2026-11'], ['fijo-tarde-2026-11', '2026-11-30', '2026-11']]);
  assert.deepEqual(C.fijosPendientes([NET], '2026-11', '2026-12-02', ['internet']), []);
  assert.deepEqual(C.fijosPendientes([{...NET, hasta: '2026-10'}], '2026-11', '2026-12-02', []), []);
});

test('fijosPendientes no anota un mes que todavía no llega', () => {
  assert.deepEqual(C.fijosPendientes([NET], '2027-01', '2026-12-20', []), []);
});

test('mesesPorMantener va desde el último mes guardado hasta hoy, sin los confirmados', () => {
  assert.deepEqual(C.mesesPorMantener({}, '2026-12'), ['2026-12']);
  assert.deepEqual(C.mesesPorMantener({'2026-11': {confirmado: true}}, '2026-12'), ['2026-12']);
  assert.deepEqual(C.mesesPorMantener({'2026-12': {confirmado: false}}, '2026-12'), ['2026-12']);
  assert.deepEqual(C.mesesPorMantener({'2026-12': {}}, '2027-01'), ['2026-12', '2027-01']);
  assert.deepEqual(C.mesesPorMantener({'2026-10': {}, '2026-12': {confirmado: false}}, '2027-02'), ['2026-12', '2027-01', '2027-02']);
});

test('mesesPorMantener no va más de 12 meses atrás ni mira meses raros o futuros', () => {
  const r = C.mesesPorMantener({'2024-01': {}}, '2026-12');
  assert.equal(r.length, 12);
  assert.deepEqual([r[0], r[11]], ['2026-01', '2026-12']);
  assert.deepEqual(C.mesesPorMantener({'2027-05': {}, '2026-13': {}}, '2026-12'), ['2026-12']);
});

test('mesDe y listaMeses ignoran meses imposibles', () => {
  assert.equal(C.mesDe({fecha: '2026-13-01'}), '');
  assert.equal(C.mesDe({mes: '2026-00', fecha: '2026-12-03'}), '2026-12');
  const g = [{fecha: '2026-13-01', monto: 1}, {mes: '2026-00', fecha: 'x', monto: 1}, {fecha: '2026-09-03', monto: 1}];
  assert.deepEqual(C.listaMeses(g, '2026-12'), ['2026-12', '2026-09']);
});

test('listaMeses incluye los meses guardados aunque no tengan movimientos', () => {
  assert.deepEqual(C.listaMeses([{fecha: '2026-09-03', monto: 1}], '2026-12', ['2026-11', '2026-13', '2027-03']), ['2026-12', '2026-11', '2026-09']);
});

test('fechaValida', () => {
  assert.equal(C.fechaValida('2026-12-10'), true);
  assert.equal(C.fechaValida('2028-02-29'), true);
  for (const f of ['2026-13-01', '2026-02-30', '2026-12-1', '', null, '2026-12-10T00:00']) assert.equal(C.fechaValida(f), false, String(f));
});

test('estadoMes', () => {
  assert.equal(C.estadoMes('2026-12', '2026-12', null), 'en-curso');
  assert.equal(C.estadoMes('2026-11', '2026-12', {confirmado: true}), 'confirmado');
  assert.equal(C.estadoMes('2026-10', '2026-12', null), 'sin-confirmar');
  assert.equal(C.estadoMes('2026-10', '2026-12', {confirmado: false}), 'sin-confirmar');
});

test('ingresoMensual lleva cada sueldo a lo que deja un mes normal: cada 2 semanas son 2 pagos y semanal son 4', () => {
  assert.equal(C.ingresoMensual([{monto: 1000, frecuencia: 'mensual'}, {monto: 500, frecuencia: 'quincenal'}]), 2000);
  assert.equal(C.ingresoMensual([{monto: 1200, frecuencia: 'cada-2-semanas'}]), 2400);
  assert.equal(C.ingresoMensual([{monto: 100, frecuencia: 'semanal'}]), 400);
  assert.equal(C.ingresoMensual([]), 0);
  assert.equal(C.ingresoMensual(undefined), 0);
});

test('cuadre compara los límites con lo que entra en un mes normal: los sueldos o, si no hay, el mes cerrado más bajo', () => {
  const categorias = [{id: 'a', limite: 1000}, {id: 'b', limite: '500'}, {id: 'c'}];
  assert.deepEqual(C.cuadre({categorias, ingresos: [{monto: 1000, frecuencia: 'quincenal'}], resumenes: []}), {limites: 1500, entra: 2000, fuente: 'sueldos', queda: 500});
  assert.deepEqual(C.cuadre({categorias, ingresos: [], resumenes: [{entro: 1000}, {entro: 1400}, {entro: 0}]}), {limites: 1500, entra: 1000, fuente: 'historial', queda: -500});
  assert.deepEqual(C.cuadre({categorias, ingresos: [], resumenes: []}), {limites: 1500, entra: 0, fuente: null, queda: null});
});
