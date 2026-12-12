const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.Calculos = require('../logica/calculos.js');
const R = require('../logica/ritmo.js');

const categorias = [{id: 'mercado', nombre: 'Mercado', limite: 300, clase: 'dia'}, {id: 'comida', nombre: 'Comida', limite: 150}, {id: 'internet', nombre: 'Internet', limite: 60, clase: 'fijo'}];
const g = (categoria, monto, fecha, extra = {}) => ({tipo: 'gasto', categoria, monto, fecha, ...extra});
const base = [
  g('mercado', 100, '2026-12-01'), g('comida', 50, '2026-12-05'), g('internet', 60, '2026-12-01', {origen: 'fijo'}),
  g('mercado', 30, '2026-12-11'), g('comida', 40, '2026-12-03', {apartado: 'viaje'}),
  {tipo: 'ingreso', monto: 1000, fecha: '2026-12-01'}, g('mercado', 20, '2026-11-30'), g('mercado', 500, '2026-13-01')];
const hoy = '2026-12-11';

test('puedesGastarHoy reparte el margen del día a día entre los días que quedan', () => {
  const r = R.puedesGastarHoy({categorias, movimientos: base, hoy});
  assert.equal(r.margenMes, 450); assert.equal(r.gastadoAntes, 150); assert.equal(r.gastadoHoy, 30);
  assert.equal(r.gastadoMes, 180); assert.equal(r.diasQuedan, 21); assert.equal(r.baseHoy, 14.29);
  assert.equal(r.hoyQueda, -15.71); assert.equal(r.quedaMes, 270); assert.equal(r.pasadoMes, false); assert.equal(r.desdeDia, null);
});

test('puedesGastarHoy no baja de cero cuando el mes ya se pasó', () => {
  const r = R.puedesGastarHoy({categorias, movimientos: [...base, g('mercado', 400, '2026-12-02')], hoy});
  assert.equal(r.pasadoMes, true); assert.equal(r.quedaMes, -130); assert.equal(r.baseHoy, 0);
});

test('puedesGastarHoy prorratea el margen si la persona empezó a mitad de mes', () => {
  const r = R.puedesGastarHoy({categorias, movimientos: [], hoy, inicio: '2026-12-11'});
  assert.equal(r.margenMes, 304.84); assert.equal(r.desdeDia, 11);
});

test('puedesGastarHoy no prorratea si empezó antes de este mes', () => {
  const r = R.puedesGastarHoy({categorias, movimientos: [], hoy, inicio: '2026-11-24'});
  assert.equal(r.margenMes, 450); assert.equal(r.desdeDia, null);
});

const conAvisos = [g('mercado', 250, '2026-12-02'), g('comida', 160, '2026-12-03')];

test('avisos ordena de mayor a menor y suma el día a día', () => {
  const a = R.avisos({categorias, movimientos: conAvisos, mes: '2026-12'});
  assert.deepEqual(a.map(x => [x.id, x.nivel]), [['comida', 'pasado'], ['_dia', 'alerta'], ['mercado', 'alerta']]);
  assert.equal(a[1].nombre, 'Día a día'); assert.equal(a[1].gastado, 410); assert.equal(a[1].limite, 450);
  assert.ok(!a.some(x => x.id === 'internet'));
});

test('avisos marca nota desde el 70%', () => {
  const a = R.avisos({categorias, movimientos: [g('comida', 105, '2026-12-03')], mes: '2026-12'});
  assert.deepEqual(a.map(x => [x.id, x.nivel]), [['comida', 'nota']]);
});

test('debeMostrarPantalla según la insistencia', () => {
  const f = (insistencia, hayPasado, vistoEl) => R.debeMostrarPantalla({insistencia, hayPasado, hoy, vistoEl});
  assert.equal(f('normal', true, hoy), false);
  assert.equal(f('normal', true, '2026-12-10'), true);
  assert.equal(f('muy', true, hoy), true);
  assert.equal(f('suave', true, '2026-12-10'), false);
  for (const i of ['suave', 'normal', 'muy']) assert.equal(f(i, false, '2026-12-10'), false);
});

const fmt = n => '$' + n.toFixed(2);

test('consejo cuando todavía queda margen', () => {
  const ritmo = R.puedesGastarHoy({categorias, movimientos: base, hoy});
  assert.equal(R.consejo({ritmo, avisos: [], categorias, fmt}), 'Para no pasarte del total, gasta máximo $12.86 por día. Donde más margen te queda: Mercado.');
});

test('consejo cuando el mes ya se pasó', () => {
  const movs = [...base, g('mercado', 400, '2026-12-02')];
  const ritmo = R.puedesGastarHoy({categorias, movimientos: movs, hoy});
  assert.equal(R.consejo({ritmo, avisos: [], categorias, fmt}), 'Ya no queda margen este mes: cada gasto que no sea necesario aumenta los $130.00 de más.');
});

// ---- Revisión final ----
test('una clase desconocida (con tilde o mayúscula) cuenta como día a día, no deja el margen en cero', () => {
  const cats = [{id: 'mercado', nombre: 'Mercado', limite: 300, clase: 'día'}, {id: 'comida', nombre: 'Comida', limite: 150, clase: 'Dia'}];
  const r = R.puedesGastarHoy({categorias: cats, movimientos: [], hoy: '2026-12-11', inicio: '2026-12-01'});
  assert.equal(r.margenMes, 450);
  assert.ok(R.avisos({categorias: cats, movimientos: [g('mercado', 400, '2026-12-02')], mes: '2026-12'}).some(a => a.id === '_dia'));
});

test('un fijo justo en su límite no da aviso; solo si se pasa', () => {
  const cats = [{id: 'mercado', nombre: 'Mercado', limite: 300, clase: 'dia'}, {id: 'internet', nombre: 'Internet', limite: 60, clase: 'fijo'}];
  const justo = R.avisos({categorias: cats, movimientos: [g('internet', 60, '2026-12-01'), g('mercado', 255, '2026-12-02')], mes: '2026-12'});
  assert.equal(justo.find(a => a.id === 'internet'), undefined);
  assert.equal(justo[0].id, 'mercado', 'el aviso real (Mercado 85%) queda primero');
  const pasado = R.avisos({categorias: cats, movimientos: [g('internet', 65, '2026-12-01')], mes: '2026-12'});
  assert.equal(pasado.find(a => a.id === 'internet').nivel, 'pasado');
});

test('el primer mes, el aviso del día a día usa el mismo margen prorrateado que "Puedes gastar hoy"', () => {
  const cats = [{id: 'mercado', nombre: 'Mercado', limite: 1420, clase: 'dia'}];
  const movs = [g('mercado', 980, '2026-12-20')];
  const r = R.puedesGastarHoy({categorias: cats, movimientos: movs, hoy: '2026-12-21', inicio: '2026-12-11'});
  assert.equal(r.pasadoMes, true);
  const dia = R.avisos({categorias: cats, movimientos: movs, mes: '2026-12', inicio: '2026-12-11'}).find(a => a.id === '_dia');
  assert.equal(dia.nivel, 'pasado');
  assert.equal(dia.limite, r.margenMes);
});

test('no prorratea si ya hay gastos del día a día del mes anteriores al inicio (vienen de extractos)', () => {
  const cats = [{id: 'mercado', nombre: 'Mercado', limite: 310, clase: 'dia'}];
  const movs = [g('mercado', 200, '2026-12-02', {origen: 'extracto'})];
  const r = R.puedesGastarHoy({categorias: cats, movimientos: movs, hoy: '2026-12-10', inicio: '2026-12-05'});
  assert.equal(r.margenMes, 310);
  assert.equal(r.desdeDia, null);
  assert.equal(r.quedaMes, 110);
  const dia = R.avisos({categorias: cats, movimientos: movs, mes: '2026-12', inicio: '2026-12-05'}).find(a => a.id === '_dia');
  assert.equal(dia, undefined, '200 de 310 es 65%: sin aviso');
});

// ---- Tolerancia del aviso rojo ----
globalThis.Dinero = require('../logica/dinero.js');

test('tolerancia usa 25 por la unidad de la moneda', () => {
  assert.equal(R.tolerancia({moneda: 'USD'}), 25);
  assert.equal(R.tolerancia({moneda: 'COP'}), 25000);
  assert.equal(R.tolerancia({moneda: 'MXN'}), 250);
  assert.equal(R.tolerancia({}), 25);
  assert.equal(R.tolerancia({moneda: 'XYZ'}), 25);
  assert.equal(R.tolerancia(null), 25);
});

test('tolerancia respeta toleranciaAviso cuando es un número válido', () => {
  assert.equal(R.tolerancia({moneda: 'USD', toleranciaAviso: 0}), 0);
  assert.equal(R.tolerancia({moneda: 'USD', toleranciaAviso: 10}), 10);
  for (const t of ['10', -5, null]) assert.equal(R.tolerancia({moneda: 'USD', toleranciaAviso: t}), 25);
});

test('un fijo pasado por centavos no avisa', () => {
  const cats = [{id: 'carro', nombre: 'Préstamo del carro', limite: 943, clase: 'fijo'}];
  const a = R.avisos({categorias: cats, movimientos: [g('carro', 943.02, '2026-12-01')], mes: '2026-12', tolerancia: 25});
  assert.equal(a.find(x => x.id === 'carro'), undefined);
});

test('uno del día a día pasado por la tolerancia o menos queda en alerta; más, en pasado', () => {
  const cats = [{id: 'comida', nombre: 'Comida', limite: 150, clase: 'dia'}];
  const nivelCon = monto => R.avisos({categorias: cats, movimientos: [g('comida', monto, '2026-12-03')], mes: '2026-12', tolerancia: 25}).find(x => x.id === 'comida').nivel;
  assert.equal(nivelCon(170), 'alerta');
  assert.equal(nivelCon(175), 'alerta');
  assert.equal(nivelCon(175.01), 'pasado');
});

test('nivelBarra sigue la misma regla', () => {
  assert.equal(R.nivelBarra(160, 150, 25), 'warn');
  assert.equal(R.nivelBarra(176, 150, 25), 'over');
  assert.equal(R.nivelBarra(120, 150, 25), 'warn');
  assert.equal(R.nivelBarra(100, 150, 25), '');
  assert.equal(R.nivelBarra(5, 0, 25), '');
});

const Textos = require('../logica/textos.js');
const enIngles = f => { Textos.ponerIdioma('en'); try { return f(); } finally { Textos.ponerIdioma('es'); } };

test('en inglés: el consejo del día y la fila del día a día', () => {
  const ritmo = R.puedesGastarHoy({categorias, movimientos: base, hoy});
  assert.equal(enIngles(() => R.consejo({ritmo, avisos: [], categorias, fmt})), 'To stay within your total, spend at most $12.86 a day. Most room left: Mercado.');
  const pasado = R.puedesGastarHoy({categorias, movimientos: [...base, g('mercado', 400, '2026-12-02')], hoy});
  assert.equal(enIngles(() => R.consejo({ritmo: pasado, avisos: [], categorias, fmt})), "No room left this month: every non-essential expense adds to the $130.00 you're over.");
  const cats = [{id: 'mercado', nombre: 'Groceries', limite: 300, clase: 'dia'}, {id: 'comida', nombre: 'Food', limite: 150, clase: 'dia'}];
  const a = enIngles(() => R.avisos({categorias: cats, movimientos: [g('mercado', 400, '2026-12-02')], mes: '2026-12'}));
  assert.equal(a.find(x => x.id === '_dia').nombre, 'Day to day');
});
