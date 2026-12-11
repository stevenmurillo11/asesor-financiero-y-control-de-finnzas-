const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.Dinero = require('../logica/dinero.js');
globalThis.Calculos = require('../logica/calculos.js');
const M = require('../logica/migracion.js');

const vieja = {moneda: 'USD', categorias: [{id: 'mercado', nombre: 'Mercado', limite: 300}, {id: 'internet', nombre: 'Internet', limite: 50}],
  fijos: [{id: 'f-net', nombre: 'Internet', monto: 50, dia: 5, categoria: 'internet'}]};
const movs = [
  {id: 'g1', tipo: 'gasto', monto: 40, categoria: 'mercado', fecha: '2026-11-20', origen: 'extracto'},
  {id: 'g2', tipo: 'gasto', monto: 12, categoria: 'mercado', fecha: '2026-11-23', origen: 'extracto'},
  {id: 'g3', tipo: 'gasto', monto: 9, categoria: 'mercado', fecha: '2026-12-05', origen: 'manual'}];

test('configNueva marca como fijo la categoría de un pago fijo y el resto como día a día', () => {
  const c = M.configNueva(vieja, {movimientos: movs, hoy: '2026-12-11'});
  assert.equal(c.categorias.find(x => x.id === 'mercado').clase, 'dia');
  assert.equal(c.categorias.find(x => x.id === 'internet').clase, 'fijo');
});

test('configNueva empieza a contar días el día siguiente al último extracto', () => {
  assert.equal(M.configNueva(vieja, {movimientos: movs, hoy: '2026-12-11'}).inicio, '2026-11-24');
});

test('configNueva sin extractos empieza a contar hoy', () => {
  assert.equal(M.configNueva(vieja, {movimientos: [movs[2]], hoy: '2026-12-11'}).inicio, '2026-12-11');
});

test('configNueva llena país, insistencia y versión y conserva lo demás', () => {
  const c = M.configNueva(vieja, {movimientos: movs, hoy: '2026-12-11'});
  assert.equal(c.locale, 'es-US'); assert.equal(c.unidad, 1); assert.equal(c.pais, 'US');
  assert.equal(c.insistencia, 'normal'); assert.equal(c.version, 2);
  assert.deepEqual(c.ingresos, []); assert.deepEqual(c.fijos, vieja.fijos); assert.equal(c.moneda, 'USD');
  assert.equal(vieja.categorias[0].clase, undefined, 'no cambia la config vieja');
});

test('configNueva respeta una insistencia y unos ingresos que ya existían', () => {
  const c = M.configNueva({...vieja, insistencia: 'muy', ingresos: [{id: 's1'}]}, {movimientos: [], hoy: '2026-12-11'});
  assert.equal(c.insistencia, 'muy'); assert.deepEqual(c.ingresos, [{id: 's1'}]);
});

const viejos = {'config/presupuesto': vieja, 'gastos/g1': movs[0], 'gastos/g2': movs[1], 'meses/2026-11': {confirmado: false, limites: []}, 'otra/x': {a: 1}};

test('planCopia lleva cada documento a su ruta privada e ignora lo desconocido', () => {
  const {nuevos, ignorados} = M.planCopia(viejos, 'u1', '2026-12-11');
  assert.deepEqual(Object.keys(nuevos).sort(), ['data/users/u1/config', 'data/users/u1/lists/meses/2026-11', 'data/users/u1/lists/movimientos/g1', 'data/users/u1/lists/movimientos/g2']);
  assert.deepEqual(ignorados, ['otra/x']);
  assert.equal(nuevos['data/users/u1/config'].version, 2);
  assert.deepEqual(nuevos['data/users/u1/lists/movimientos/g1'], movs[0]);
});

test('verificar acepta una copia exacta', () => {
  const {nuevos} = M.planCopia(viejos, 'u1', '2026-12-11');
  assert.deepEqual(M.verificar(viejos, nuevos, 'u1'), {ok: true, faltan: [], distintos: []});
});

test('verificar detecta un movimiento que falta', () => {
  const {nuevos} = M.planCopia(viejos, 'u1', '2026-12-11');
  delete nuevos['data/users/u1/lists/movimientos/g1'];
  const r = M.verificar(viejos, nuevos, 'u1');
  assert.equal(r.ok, false); assert.deepEqual(r.faltan, ['gastos/g1']);
});

test('verificar detecta un monto distinto', () => {
  const {nuevos} = M.planCopia(viejos, 'u1', '2026-12-11');
  nuevos['data/users/u1/lists/movimientos/g1'] = {...movs[0], monto: 41};
  const r = M.verificar(viejos, nuevos, 'u1');
  assert.equal(r.ok, false); assert.deepEqual(r.distintos, ['gastos/g1']);
});

test('verificar detecta un movimiento de más en la copia', () => {
  const {nuevos} = M.planCopia(viejos, 'u1', '2026-12-11');
  nuevos['data/users/u1/lists/movimientos/g9'] = {id: 'g9', tipo: 'gasto', monto: 5, fecha: '2026-11-21'};
  const r = M.verificar(viejos, nuevos, 'u1');
  assert.equal(r.ok, false); assert.deepEqual(r.distintos, ['resumen 2026-11']);
});

// ---- Revisión final: la configuración también se verifica ----
test('verificar no da ok si falta la configuración en la copia', () => {
  const viejos = {'config/presupuesto': vieja, ...Object.fromEntries(movs.map(m => ['gastos/' + m.id, m]))};
  const {nuevos} = M.planCopia(viejos, 'u1', '2026-12-10');
  delete nuevos['data/users/u1/config'];
  const v = M.verificar(viejos, nuevos, 'u1');
  assert.equal(v.ok, false);
  assert.deepEqual(v.faltan, ['config/presupuesto']);
});

test('verificar no da ok si la configuración copiada cambió un límite o perdió un fijo', () => {
  const viejos = {'config/presupuesto': vieja};
  const a = M.planCopia(viejos, 'u1', '2026-12-10').nuevos;
  a['data/users/u1/config'].categorias[0].limite = 1;
  assert.deepEqual(M.verificar(viejos, a, 'u1'), {ok: false, faltan: [], distintos: ['config/presupuesto']});
  const b = M.planCopia(viejos, 'u1', '2026-12-10').nuevos;
  b['data/users/u1/config'].fijos = [];
  assert.equal(M.verificar(viejos, b, 'u1').ok, false);
});

test('verificar acepta los campos que la copia agrega a la configuración', () => {
  const viejos = {'config/presupuesto': vieja};
  const {nuevos} = M.planCopia(viejos, 'u1', '2026-12-10');
  Object.assign(nuevos['data/users/u1/config'], {insistencia: 'muy', ingresos: [{id: 's', monto: 1}]});
  assert.deepEqual(M.verificar(viejos, nuevos, 'u1'), {ok: true, faltan: [], distintos: []});
});

// ---- Presupuesto que deja el asesor ----
test('desdeAsesor normaliza el presupuesto del asesor para guardarlo como configuración', () => {
  const doc = {moneda: 'COP', origen: 'asesor', insistencia: 'normal', fijos: [], ingresos: [],
    categorias: [{id: 'mercado', nombre: 'Mercado', limite: 450000, clase: 'dia'}, {id: 'arriendo', nombre: 'Arriendo', limite: '900000'}]};
  const c = M.desdeAsesor(doc, '2026-12-10');
  assert.equal(c.version, 2);
  assert.equal(c.unidad, 1000);
  assert.equal(c.inicio, '2026-12-10');
  assert.equal('origen' in c, false);
  assert.deepEqual(c.categorias[1], {id: 'arriendo', nombre: 'Arriendo', limite: 900000, clase: 'dia'});
  assert.equal(doc.origen, 'asesor', 'no cambia el documento original');
});

test('desdeAsesor respeta un inicio válido y deja en 0 un límite que no es número', () => {
  const c = M.desdeAsesor({moneda: 'USD', inicio: '2026-12-05', categorias: [{id: 'x', nombre: 'X', limite: 'mucho'}]}, '2026-12-10');
  assert.equal(c.inicio, '2026-12-05');
  assert.equal(c.categorias[0].limite, 0);
  assert.equal(M.desdeAsesor({moneda: 'USD', inicio: 'ayer', categorias: []}, '2026-12-10').inicio, '2026-12-10');
});
