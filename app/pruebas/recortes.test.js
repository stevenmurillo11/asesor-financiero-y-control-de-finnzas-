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
  {id: 'tarjetas', nombre: 'Tarjetas sin detalle', limite: 100, clase: 'dia'},
  {id: 'internet', nombre: 'Internet y celular', limite: 50, clase: 'fijo'},
];
const fijos = [{id: 'f-carro', nombre: 'Cuota del carro', monto: 400, dia: 1, categoria: 'carro'}, {id: 'f-tv', nombre: 'Netflix', monto: 15.49, dia: 3, categoria: 'subs'}];
const cerrados = ['2026-11', '2026-10', '2026-09', '2026-08'];
const movs = [
  // Comida: 280 al mes contra un límite de 200.
  g('2026-08-10', 280, 'comida', 'RESTAURANTE A'), g('2026-09-10', 300, 'comida', 'RESTAURANTE A'), g('2026-10-10', 260, 'comida', 'RESTAURANTE B'), g('2026-11-10', 280, 'comida', 'RESTAURANTE C'),
  // Transporte: 100 al mes y en noviembre 220.
  g('2026-08-05', 100, 'transporte', 'GASOLINERA'), g('2026-09-05', 100, 'transporte', 'GASOLINERA'), g('2026-10-05', 100, 'transporte', 'GASOLINERA'), g('2026-11-05', 220, 'transporte', 'GASOLINERA'),
  // Una suscripción que llega del extracto, una vez al mes y con el mismo monto, los 4 meses.
  g('2026-08-12', 9.99, 'compras', 'STREAMPLUS 123'), g('2026-09-12', 9.99, 'compras', 'STREAMPLUS 123'), g('2026-10-12', 9.99, 'compras', 'STREAMPLUS 123'), g('2026-11-12', 9.99, 'compras', 'STREAMPLUS 123'),
  // Netflix del extracto: ya es un pago fijo, no se cuenta dos veces.
  ...['08', '09', '10', '11'].map(m => g(`2026-${m}-03`, 15.49, 'subs', 'NETFLIX COM 8844')),
  // El pago del carro del extracto: su categoría tiene un pago fijo, no es suscripción.
  ...['08', '09', '10', '11'].map(m => g(`2026-${m}-01`, 400, 'carro', 'ALLY AUTO PAYMENT')),
  // Compras sueltas, para que Compras no parezca dispararse.
  g('2026-08-22', 75, 'compras', 'VARIOS'), g('2026-09-22', 50, 'compras', 'VARIOS'),
  // Una con devolución: no cuenta.
  g('2026-09-20', 14.99, 'compras', 'GAMEPASS'), g('2026-10-20', 14.99, 'compras', 'GAMEPASS'), g('2026-11-20', 14.99, 'compras', 'GAMEPASS'), g('2026-11-21', -14.99, 'compras', 'GAMEPASS'),
  // En 3 de 4 meses: no se repite cada mes, no es una suscripción.
  g('2026-09-14', 4.99, 'compras', 'MUSICAPP'), g('2026-10-14', 4.99, 'compras', 'MUSICAPP'), g('2026-11-14', 4.99, 'compras', 'MUSICAPP'),
  // Internet (fijo): 40 al mes y en noviembre 70. Un fijo que sube sí se repite cada mes.
  ...['08', '09', '10'].map(m => g(`2026-${m}-06`, 40, 'internet', 'FIBRA HOGAR')), g('2026-11-06', 70, 'internet', 'FIBRA HOGAR'),
  // Dos veces en un mes: no es una suscripción. Montos muy distintos: tampoco.
  g('2026-10-15', 20, 'compras', 'TIENDA X'), g('2026-11-15', 20, 'compras', 'TIENDA X'), g('2026-11-25', 20, 'compras', 'TIENDA X'),
  g('2026-10-18', 30, 'compras', 'LIBRERIA'), g('2026-11-18', 45, 'compras', 'LIBRERIA'),
  // Gastos hormiga en diciembre: 5 domicilios pequeños. El mercado es grande: no es hormiga.
  ...[1, 3, 5, 7, 9].map(d => g(`2026-12-0${d}`, 25, 'comida', 'UBER EATS 7731')),
  ...[1, 3, 5, 7, 9].map(d => g(`2026-12-0${d}`, 90, 'mercado', 'SUPERMERCADO SOL')),
  // Pagos a tarjetas sin extracto: aunque pasen su límite, no son un gasto que recortar.
  ...['08', '09', '10'].map(m => g(`2026-${m}-02`, 100, 'tarjetas', 'PAGO TARJETA')), g('2026-11-02', 900, 'tarjetas', 'PAGO TARJETA'),
  {id: 'i1', tipo: 'ingreso', fecha: '2026-11-15', monto: 4000, categoria: 'ingreso', nota: 'NOMINA'},
];
const todo = () => R.sugerencias({movimientos: movs, categorias: cats, fijos, cerrados, hoy: '2026-12-11', ingresoBase: 4000});
const de = tipo => todo().items.filter(i => i.tipo === tipo);

test('limite: el total de los meses usados contra el límite de esos meses; al año, el exceso promedio por 12', () => {
  assert.deepEqual(de('limite'), [{tipo: 'limite', categoria: 'comida', nombre: 'Comida fuera', total: 1120, exceso: 320, meses: 4, conGasto: 4, anual: 960}]);
});

test('limite: un gasto que no es de cada mes dice en cuántos meses hubo gasto y no se cuenta como mensual', () => {
  const ropa = {id: 'ropa', nombre: 'Ropa', limite: 100, clase: 'dia'};
  const ms = [g('2026-09-03', 450, 'ropa', 'TIENDA ROPA'), g('2026-11-20', 150, 'ropa', 'OTRA TIENDA')];
  const r = R.sugerencias({movimientos: ms, categorias: [ropa], fijos: [], cerrados, hoy: '2026-12-11', ingresoBase: 4000});
  assert.deepEqual(r.items, [{tipo: 'limite', categoria: 'ropa', nombre: 'Ropa', total: 600, exceso: 200, meses: 4, conGasto: 2, anual: 600}]);
});

test('usa hasta 6 meses cerrados, del más nuevo al más viejo', () => {
  const ocho = ['2026-11', '2026-10', '2026-09', '2026-08', '2026-07', '2026-06', '2026-05', '2026-04'];
  assert.deepEqual(R.sugerencias({movimientos: movs, categorias: cats, fijos, cerrados: ocho, hoy: '2026-12-11', ingresoBase: 4000}).meses, ocho.slice(0, 6));
});

test('sin detalle: los pagos a tarjetas sin extracto no salen como recorte; se dicen aparte', () => {
  const r = todo();
  assert.equal(r.items.some(i => i.categoria === 'tarjetas'), false);
  assert.deepEqual(r.sinDetalle, {total: 1200, meses: 4});
});

test('suscripciones: una vez al mes en todos los meses (o 5 de 6) con el mismo monto, más los fijos de Suscripciones, sin repetir', () => {
  assert.deepEqual(de('suscripciones'), [{tipo: 'suscripciones', n: 2, mensual: 25.48, anual: 305.76,
    lista: [{nombre: 'Netflix', monto: 15.49}, {nombre: 'Streamplus', monto: 9.99}]}]);
});

test('hormiga: 4 o más compras pequeñas de día a día en 30 días; la mitad de su ritmo anual', () => {
  assert.deepEqual(de('hormiga'), [{tipo: 'hormiga', clave: 'uber eats', nombre: 'Uber Eats', n: 5, total: 125, anual: 760.42}]);
});

test('disparo: un fijo cuyo último mes cerrado sube contra el promedio de los 3 anteriores', () => {
  assert.deepEqual(de('disparo'), [{tipo: 'disparo', categoria: 'internet', nombre: 'Internet y celular', antes: 40, ahora: 70, anual: 360}]);
});

test('disparo: un mes alto del día a día no se multiplica por 12 (no se repite cada mes)', () => {
  assert.equal(todo().items.some(i => i.categoria === 'transporte'), false);
});

test('sugerencias ordena por ahorro al año, suma las 3 primeras y dice qué meses usó', () => {
  const r = todo();
  assert.deepEqual(r.items.map(i => i.tipo), ['limite', 'hormiga', 'disparo', 'suscripciones']);
  assert.equal(r.total3, 2080.42);
  assert.deepEqual(r.meses, ['2026-11', '2026-10', '2026-09', '2026-08']);
  assert.equal(r.falta, null);
});

test('sugerencias sin meses cerrados no inventa nada y dice qué falta', () => {
  const r = R.sugerencias({movimientos: movs, categorias: cats, fijos, cerrados: [], hoy: '2026-12-11', ingresoBase: 4000});
  assert.deepEqual([r.items, r.meses, r.total3, r.sinDetalle], [[], [], 0, null]);
  assert.match(r.falta, /mes cerrado/);
});

test('hormiga sin ingreso usa el 1 % de los límites de día a día', () => {
  // Límites de día a día: 200 + 500 + 200 + 150 + 100 = 1150 → hasta 11,50 por compra.
  const chicos = [1, 2, 3, 4].map(d => g(`2026-12-0${d}`, 8, 'compras', 'CAFE LUNA'));
  const r = R.sugerencias({movimientos: [...movs, ...chicos], categorias: cats, fijos, cerrados, hoy: '2026-12-11', ingresoBase: null});
  assert.deepEqual(r.items.filter(i => i.tipo === 'hormiga').map(i => i.nombre), ['Cafe Luna']);
});

test('los apartados (gastos del año) no salen como «se pasa del límite» ni «se disparó»: se gastan de golpe', () => {
  const r = R.sugerencias({movimientos: movs, categorias: cats, fijos, cerrados, hoy: '2026-12-11', ingresoBase: 4000, apartados: ['comida', 'internet']});
  assert.deepEqual(r.items.map(i => i.tipo), ['hormiga', 'suscripciones']);
});

const Textos = require('../logica/textos.js');

test('con nombres en inglés: «Cards, no detail» y «Subscriptions» se reconocen igual que en español', () => {
  const ingl = cats.map(c => c.id === 'tarjetas' ? {...c, nombre: 'Cards, no detail'} : c.id === 'subs' ? {...c, nombre: 'Subscriptions'} : c);
  const r = R.sugerencias({movimientos: movs, categorias: ingl, fijos, cerrados, hoy: '2026-12-11', ingresoBase: 4000}), base = todo();
  assert.deepEqual(r.sinDetalle, base.sinDetalle);
  assert.equal(r.items.some(i => i.categoria === 'tarjetas'), false);
  assert.deepEqual(r.items.filter(i => i.tipo === 'suscripciones'), base.items.filter(i => i.tipo === 'suscripciones'));
});

test('en inglés: lo que falta para ver dónde recortar', () => {
  Textos.ponerIdioma('en');
  try {
    assert.equal(R.sugerencias({movimientos: [], categorias: cats, cerrados: []}).falta, 'You need at least one closed month with entries to see where to cut back.');
  } finally { Textos.ponerIdioma('es'); }
});
