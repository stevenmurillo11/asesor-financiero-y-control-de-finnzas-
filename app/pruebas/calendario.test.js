const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../logica/calendario.js');

const quincena = {id: 's1', nombre: 'Sueldo', monto: 1500, frecuencia: 'cada-2-semanas', ancla: '2026-11-20'};

test('fechasSueldo cada 2 semanas cruza el año', () => {
  assert.deepEqual(K.fechasSueldo({frecuencia: 'cada-2-semanas', ancla: '2026-12-04'}, '2026-12-01', '2027-01-31'),
    ['2026-12-04', '2026-12-18', '2027-01-01', '2027-01-15', '2027-01-29']);
});

test('fechasSueldo quincenal topa el día 30 en febrero', () => {
  assert.deepEqual(K.fechasSueldo({frecuencia: 'quincenal', dias: [15, 30], ancla: '2026-01-15'}, '2027-02-01', '2027-02-28'), ['2027-02-15', '2027-02-28']);
});

test('fechasSueldo mensual el 31 cae el último día de febrero', () => {
  assert.deepEqual(K.fechasSueldo({frecuencia: 'mensual', ancla: '2026-01-31'}, '2027-02-01', '2027-03-31'), ['2027-02-28', '2027-03-31']);
});

test('fechasSueldo semanal', () => {
  assert.deepEqual(K.fechasSueldo({frecuencia: 'semanal', ancla: '2026-12-04'}, '2026-12-10', '2026-12-25'), ['2026-12-11', '2026-12-18', '2026-12-25']);
});

test('esPagoExtra es el tercer pago del mes cada 2 semanas', () => {
  const s = {frecuencia: 'cada-2-semanas', ancla: '2027-01-01'};
  assert.equal(K.esPagoExtra(s, '2027-01-29'), true);
  assert.equal(K.esPagoExtra(s, '2027-01-15'), false);
  assert.equal(K.esPagoExtra({frecuencia: 'semanal', ancla: '2027-01-01'}, '2027-01-29'), false);
});

test('sueldosPorConfirmar deja fuera el que ya se anotó', () => {
  const r = K.sueldosPorConfirmar({ingresos: [quincena], hoy: '2026-12-11', inicio: '2026-11-01',
    movimientos: [{tipo: 'ingreso', monto: 1500, sueldo: 's1', sueldoFecha: '2026-11-20', fecha: '2026-11-20'}]});
  assert.equal(r.length, 1);
  assert.deepEqual({fecha: r[0].fecha, monto: r[0].monto, extra: r[0].extra}, {fecha: '2026-12-04', monto: 1500, extra: false});
  assert.equal(r[0].ingreso.id, 's1');
});

test('sueldosPorConfirmar no mira más de 31 días atrás', () => {
  const r = K.sueldosPorConfirmar({ingresos: [{...quincena, ancla: '2026-09-04'}], hoy: '2026-12-11', inicio: '2026-01-01', movimientos: []});
  assert.deepEqual(r.map(x => x.fecha), ['2026-11-13', '2026-11-27', '2026-12-11']);
});

test('proximos junta fijos y sueldos de los próximos 14 días', () => {
  const cfg = {fijos: [{id: 'internet', nombre: 'Internet', monto: 60, dia: 31}, {id: 'luz', nombre: 'Luz', monto: 40, dia: 2}], ingresos: [quincena]};
  const r = K.proximos({cfg, hoy: '2026-12-25'});
  assert.deepEqual(r.map(x => x.fecha), ['2026-12-31', '2027-01-01', '2027-01-02']);
  assert.deepEqual(r.map(x => x.tipo), ['fijo', 'sueldo', 'fijo']);
  assert.equal(r[1].monto, 1500);
});

test('proximos pone el sueldo antes que un fijo el mismo día', () => {
  const cfg = {fijos: [{id: 'net', nombre: 'Internet', monto: 60, dia: 1}], ingresos: [quincena]};
  assert.deepEqual(K.proximos({cfg, hoy: '2026-12-28'}).map(x => x.tipo + ' ' + x.fecha), ['sueldo 2027-01-01', 'fijo 2027-01-01']);
});

test('un sueldo sin nombre se llama como en el idioma de la app', () => {
  const T = require('../logica/textos.js');
  const sinNombre = {...quincena, nombre: ''};
  const nombre = () => K.proximos({cfg: {ingresos: [sinNombre]}, hoy: '2026-12-28'})[0].nombre;
  assert.equal(nombre(), 'Sueldo');
  T.ponerIdioma('en');
  try { assert.equal(nombre(), 'Paycheck'); } finally { T.ponerIdioma('es'); }
});

test('semanas de diciembre empiezan en martes y terminan en jueves', () => {
  const s = K.semanas('2026-12');
  assert.deepEqual(s[0], [null, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(s[s.length - 1], [28, 29, 30, 31, null, null, null]);
});

const quince = {id: 'q1', nombre: 'Sueldo', monto: 2650, frecuencia: 'quincenal', dias: [15, 30]};
test('sueldosPorConfirmar da por recibido un ingreso parecido anotado a mano o del extracto', () => {
  const pend = movimientos => K.sueldosPorConfirmar({ingresos: [quince], hoy: '2026-12-02', inicio: '2026-11-01', movimientos}).map(x => x.fecha);
  assert.deepEqual(pend([]), ['2026-11-15', '2026-11-30']);
  assert.deepEqual(pend([{tipo: 'ingreso', monto: 2650, fecha: '2026-11-15', origen: 'manual'}]), ['2026-11-30']);
  assert.deepEqual(pend([{tipo: 'ingreso', monto: 2600, fecha: '2026-11-13', origen: 'extracto'}, {tipo: 'ingreso', monto: 2700, fecha: '2026-12-02', origen: 'voz'}]), []);
});

test('sueldosPorConfirmar no confunde el sueldo con otro ingreso o con uno lejano', () => {
  const pend = movimientos => K.sueldosPorConfirmar({ingresos: [quince], hoy: '2026-12-02', inicio: '2026-11-01', movimientos}).map(x => x.fecha);
  assert.deepEqual(pend([{tipo: 'ingreso', monto: 100, fecha: '2026-11-15'}]), ['2026-11-15', '2026-11-30'], 'monto muy distinto');
  assert.deepEqual(pend([{tipo: 'ingreso', monto: 2650, fecha: '2026-11-05'}]), ['2026-11-15', '2026-11-30'], 'diez días antes');
  assert.deepEqual(pend([{tipo: 'gasto', monto: 2650, fecha: '2026-11-15'}]), ['2026-11-15', '2026-11-30'], 'un gasto no es sueldo');
});

test('sueldosPorConfirmar: un ingreso confirma una sola fecha', () => {
  const semanal = {id: 'w1', nombre: 'Pago', monto: 500, frecuencia: 'semanal', ancla: '2026-11-06'};
  const r = K.sueldosPorConfirmar({ingresos: [semanal], hoy: '2026-11-17', inicio: '2026-11-01', movimientos: [{tipo: 'ingreso', monto: 500, fecha: '2026-11-10'}]});
  assert.deepEqual(r.map(x => x.fecha), ['2026-11-13']);
});

test('ingresoRepetido encuentra el sueldo ya anotado con un monto parecido y cerca de la fecha', () => {
  const ya = {id: 'a', tipo: 'ingreso', monto: 2639.53, fecha: '2026-12-11', nota: 'Sueldo', origen: 'sueldo'};
  const movs = [{id: 'g', tipo: 'gasto', monto: 2639, fecha: '2026-12-11'}, ya];
  assert.equal(K.ingresoRepetido({movimientos: movs, monto: 2639, fecha: '2026-12-11'}), ya);
  assert.equal(K.ingresoRepetido({movimientos: movs, monto: 2639, fecha: '2026-12-14'}), ya, '3 días después también');
  assert.equal(K.ingresoRepetido({movimientos: movs, monto: 2639, fecha: '2026-12-16'}), null, '5 días es otro pago');
  assert.equal(K.ingresoRepetido({movimientos: movs, monto: 500, fecha: '2026-12-11'}), null, 'otro monto es otro ingreso');
  assert.equal(K.ingresoRepetido({movimientos: [], monto: 2639, fecha: '2026-12-11'}), null);
  assert.equal(K.ingresoRepetido({movimientos: movs, monto: 2639, fecha: 'mal'}), null);
});
