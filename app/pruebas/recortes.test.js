// Dónde recortar: categorías que se pasan del límite, suscripciones, gastos hormiga y categorías que se dispararon.
// Datos ficticios.
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.Calculos = require('../logica/calculos.js');
globalThis.Desglose = require('../logica/desglose.js');
const R = require('../logica/recortes.js');

let n = 0;
const g = (fecha, monto, categoria, nota, extra = {}) => ({id: 'm' + ++n, tipo: 'gasto', fecha, monto, categoria, nota, ...extra});
const cats = [
  {id: 'comida', nombre: 'Comida fuera', limite: 200, clase: 'dia'},
  {id: 'mercado', nombre: 'Mercado', limite: 500, clase: 'dia'},
  {id: 'transporte', nombre: 'Transporte', limite: 200, clase: 'dia'},
  {id: 'compras', nombre: 'Compras', limite: 150, clase: 'dia'},
  {id: 'carro', nombre: 'Préstamo del carro', limite: 400, clase: 'fijo'},
  {id: 'subs', nombre: 'Suscripciones', limite: 40, clase: 'fijo'},
  {id: 'tarjetas', nombre: 'Tarjetas sin detalle', limite: 0, clase: 'dia'},
];
const fijos = [{id: 'f-carro', nombre: 'Cuota del carro', monto: 400, dia: 1, categoria: 'carro'}, {id: 'f-tv', nombre: 'Netflix', monto: 15.49, dia: 3, categoria: 'subs'}];
const cerrados = ['2026-11', '2026-10', '2026-09', '2026-08'];
const movs = [
  // Comida: 280 al mes contra un límite de 200.
  g('2026-08-10', 280, 'comida', 'RESTAURANTE A'), g('2026-09-10', 300, 'comida', 'RESTAURANTE A'), g('2026-10-10', 260, 'comida', 'RESTAURANTE B'), g('2026-11-10', 280, 'comida', 'RESTAURANTE C'),
  // Transporte: 100 al mes y en noviembre 220.
  g('2026-08-05', 100, 'transporte', 'GASOLINERA'), g('2026-09-05', 100, 'transporte', 'GASOLINERA'), g('2026-10-05', 100, 'transporte', 'GASOLINERA'), g('2026-11-05', 220, 'transporte', 'GASOLINERA'),
  // Una suscripción que llega del extracto, una vez al mes y con el mismo monto.
  g('2026-09-12', 9.99, 'compras', 'STREAMPLUS 123'), g('2026-10-12', 9.99, 'compras', 'STREAMPLUS 123'), g('2026-11-12', 9.99, 'compras', 'STREAMPLUS 123'),
  // Netflix del extracto: ya es un pago fijo, no se cuenta dos veces.
  ...['08', '09', '10', '11'].map(m => g(`2026-${m}-03`, 15.49, 'subs', 'NETFLIX COM 8844')),
  // El pago del carro del extracto: su categoría tiene un pago fijo, no es suscripción.
  ...['08', '09', '10', '11'].map(m => g(`2026-${m}-01`, 400, 'carro', 'ALLY AUTO PAYMENT')),
  // Compras sueltas, para que Compras no parezca dispararse.
  g('2026-08-22', 75, 'compras', 'VARIOS'), g('2026-09-22', 50, 'compras', 'VARIOS'),
  // Una con devolución: no cuenta.
  g('2026-09-20', 14.99, 'compras', 'GAMEPASS'), g('2026-10-20', 14.99, 'compras', 'GAMEPASS'), g('2026-11-20', 14.99, 'compras', 'GAMEPASS'), g('2026-11-21', -14.99, 'compras', 'GAMEPASS'),
  // Dos veces en un mes: no es una suscripción. Montos muy distintos: tampoco.
  g('2026-10-15', 20, 'compras', 'TIENDA X'), g('2026-11-15', 20, 'compras', 'TIENDA X'), g('2026-11-25', 20, 'compras', 'TIENDA X'),
  g('2026-10-18', 30, 'compras', 'LIBRERIA'), g('2026-11-18', 45, 'compras', 'LIBRERIA'),
  // Gastos hormiga en diciembre: 5 domicilios pequeños. El mercado es grande: no es hormiga.
  ...[1, 3, 5, 7, 9].map(d => g(`2026-12-0${d}`, 25, 'comida', 'UBER EATS 7731')),
  ...[1, 3, 5, 7, 9].map(d => g(`2026-12-0${d}`, 90, 'mercado', 'SUPERMERCADO SOL')),
  // Sin límite: nunca «se pasa» ni «se disparó».
  ...['08', '09', '10'].map(m => g(`2026-${m}-02`, 100, 'tarjetas', 'PAGO TARJETA')), g('2026-11-02', 900, 'tarjetas', 'PAGO TARJETA'),
  {id: 'i1', tipo: 'ingreso', fecha: '2026-11-15', monto: 4000, categoria: 'ingreso', nota: 'NOMINA'},
];
const todo = () => R.sugerencias({movimientos: movs, categorias: cats, fijos, cerrados, hoy: '2026-12-11', ingresoBase: 4000});
const de = tipo => todo().items.filter(i => i.tipo === tipo);

test('limite: el promedio de los meses usados contra el límite, por 12 al año', () => {
  assert.deepEqual(de('limite'), [{tipo: 'limite', categoria: 'comida', nombre: 'Comida fuera', mensual: 80, anual: 960}]);
});

test('suscripciones: una vez al mes en 2 de 3 meses con el mismo monto, más los fijos de Suscripciones, sin repetir', () => {
  assert.deepEqual(de('suscripciones'), [{tipo: 'suscripciones', n: 2, mensual: 25.48, anual: 305.76,
    lista: [{nombre: 'Netflix', monto: 15.49}, {nombre: 'Streamplus', monto: 9.99}]}]);
});

test('hormiga: 4 o más compras pequeñas de día a día en 30 días; la mitad de su ritmo anual', () => {
  assert.deepEqual(de('hormiga'), [{tipo: 'hormiga', clave: 'uber eats', nombre: 'Uber Eats', n: 5, total: 125, anual: 760.42}]);
});

test('disparo: el último mes cerrado contra el promedio de los 3 anteriores, solo con límite', () => {
  assert.deepEqual(de('disparo'), [{tipo: 'disparo', categoria: 'transporte', nombre: 'Transporte', antes: 100, ahora: 220, anual: 1440}]);
});

test('sugerencias ordena por ahorro al año, suma las 3 primeras y dice qué meses usó', () => {
  const r = todo();
  assert.deepEqual(r.items.map(i => i.tipo), ['disparo', 'limite', 'hormiga', 'suscripciones']);
  assert.equal(r.total3, 3160.42);
  assert.deepEqual(r.meses, ['2026-11', '2026-10', '2026-09']);
  assert.equal(r.falta, null);
});

test('sugerencias sin meses cerrados no inventa nada y dice qué falta', () => {
  const r = R.sugerencias({movimientos: movs, categorias: cats, fijos, cerrados: [], hoy: '2026-12-11', ingresoBase: 4000});
  assert.deepEqual([r.items, r.meses, r.total3], [[], [], 0]);
  assert.match(r.falta, /mes cerrado/);
});

test('hormiga sin ingreso usa el 1 % de los límites de día a día', () => {
  // Límites de día a día: 200 + 500 + 200 + 150 + 0 = 1050 → hasta 10,50 por compra.
  const chicos = [1, 2, 3, 4].map(d => g(`2026-12-0${d}`, 8, 'compras', 'CAFE LUNA'));
  const r = R.sugerencias({movimientos: [...movs, ...chicos], categorias: cats, fijos, cerrados, hoy: '2026-12-11', ingresoBase: null});
  assert.deepEqual(r.items.filter(i => i.tipo === 'hormiga').map(i => i.nombre), ['Cafe Luna']);
});

test('los apartados (gastos del año) no salen como «se pasa del límite» ni «se disparó»: se gastan de golpe', () => {
  const r = R.sugerencias({movimientos: movs, categorias: cats, fijos, cerrados, hoy: '2026-12-11', ingresoBase: 4000, apartados: ['comida', 'transporte']});
  assert.deepEqual(r.items.map(i => i.tipo), ['hormiga', 'suscripciones']);
});
