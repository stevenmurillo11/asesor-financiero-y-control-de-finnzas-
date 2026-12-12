// Desglose: descripciones limpias, juntar por comercio y filtrar los movimientos de un grupo, categoría o búsqueda.
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.Calculos = require('../logica/calculos.js');
const D = require('../logica/desglose.js');

test('limpiar pasa las mayúsculas del banco a tipo título y quita códigos del final', () => {
  assert.equal(D.limpiar('SUPERMERCADO LA CANASTA 0412'), 'Supermercado la Canasta');
  assert.equal(D.limpiar('UBER *TRIP'), 'Uber Trip');
  assert.equal(D.limpiar('RAPPI*RESTAURANTE'), 'Rappi Restaurante');
  assert.equal(D.limpiar('SPOTIFY P1A2B3'), 'Spotify');
  assert.equal(D.limpiar('RETIRO CAJERO 4421'), 'Retiro Cajero');
  assert.equal(D.limpiar('PAGO QR COMERCIO 88213'), 'Pago QR Comercio');
  assert.equal(D.limpiar('TRANSFERENCIA A MARIA'), 'Transferencia a Maria');
  assert.equal(D.limpiar('NÓMINA EMPRESA'), 'Nómina Empresa');
});

test('limpiar respeta cuotas, números cortos y lo escrito a mano', () => {
  assert.equal(D.limpiar('APPLE.COM/BILL CUOTA 4/12'), 'Apple.com Bill Cuota 4/12');
  assert.equal(D.limpiar('PIZZERIA NAPOLI 22'), 'Pizzeria Napoli 22');
  assert.equal(D.limpiar('Súper de la semana'), 'Súper de la semana');
  assert.equal(D.limpiar('almuerzo'), 'Almuerzo');
  assert.equal(D.limpiar('  café   con   Ana '), 'Café con Ana');
});

test('limpiar no deja vacío lo que es solo un código y aguanta lo raro', () => {
  assert.equal(D.limpiar('553201'), '553201');
  assert.equal(D.limpiar(''), '');
  assert.equal(D.limpiar(null), '');
  assert.equal(D.limpiar(undefined), '');
  assert.equal(D.limpiar(45), '45');
  assert.equal(D.limpiar('***'), '');
});

test('clave junta el mismo comercio aunque cambien códigos, tildes o mayúsculas', () => {
  assert.equal(D.clave('RETIRO CAJERO 4421'), D.clave('Retiro cajero 8812'));
  assert.equal(D.clave('SUPERMERCADO LA CANASTA 0412'), 'supermercado la canasta');
  assert.equal(D.clave('Café Luna'), D.clave('CAFE LUNA'));
  assert.notEqual(D.clave('UBER *TRIP'), D.clave('UBER *EATS PENDING'));
  assert.equal(D.clave(''), '');
});

const movs = [
  {id: 'a', tipo: 'gasto', categoria: 'mercado', monto: 40.5, nota: 'SUPERMERCADO LA CANASTA 0412', fecha: '2026-11-03', origen: 'extracto'},
  {id: 'b', tipo: 'gasto', categoria: 'mercado', monto: 59.5, nota: 'SUPERMERCADO LA CANASTA 0977', fecha: '2026-11-20', origen: 'extracto'},
  {id: 'c', tipo: 'gasto', categoria: 'mercado', monto: 12, nota: 'Tienda Don Pepe', fecha: '2026-11-21', origen: 'manual'},
  {id: 'd', tipo: 'gasto', categoria: 'transporte', monto: 8, nota: 'UBER *TRIP', fecha: '2026-11-04', origen: 'extracto'},
  {id: 'e', tipo: 'gasto', categoria: 'transporte', monto: 9, nota: 'UBER *TRIP', fecha: '2026-12-01', origen: 'extracto'},
  {id: 'f', tipo: 'ingreso', categoria: 'ingreso', monto: 2650, nota: 'NOMINA EMPRESA', fecha: '2026-11-15', origen: 'extracto'},
  {id: 'g', tipo: 'ahorro', categoria: 'ahorro', monto: 300, nota: 'TRASLADO A AHORROS', fecha: '2026-11-28', origen: 'extracto'},
  {id: 'h', tipo: 'gasto', monto: 5, nota: '', fecha: '2026-11-09', origen: 'manual'},
  {id: 'i', tipo: 'gasto', categoria: 'mercado', monto: 7, nota: 'pan', fecha: '2026-12-30', mes: '2026-11', origen: 'extracto'},
];

test('filtrar por meses y categorías deja solo gastos, y usa el mes del movimiento si lo trae', () => {
  assert.deepEqual(D.filtrar({movimientos: movs, meses: ['2026-11'], categorias: ['mercado']}).map(m => m.id), ['a', 'b', 'c', 'i']);
  assert.deepEqual(D.filtrar({movimientos: movs, meses: new Set(['2026-11', '2026-12']), categorias: ['transporte']}).map(m => m.id), ['d', 'e']);
  assert.deepEqual(D.filtrar({movimientos: movs, meses: ['2026-11'], categorias: ['otros']}).map(m => m.id), ['h'], 'sin categoría cuenta como otros');
});

test('filtrar por texto busca en la descripción, con o sin tildes, y puede incluir ingresos y ahorro', () => {
  const todos = ['gasto', 'ingreso', 'ahorro'];
  assert.deepEqual(D.filtrar({movimientos: movs, texto: 'uber', tipos: todos}).map(m => m.id), ['d', 'e']);
  assert.deepEqual(D.filtrar({movimientos: movs, texto: 'Nómina', tipos: todos}).map(m => m.id), ['f']);
  assert.deepEqual(D.filtrar({movimientos: movs, texto: '0977', tipos: todos}).map(m => m.id), ['b']);
  assert.deepEqual(D.filtrar({movimientos: movs, texto: 'nomina'}).map(m => m.id), [], 'por defecto solo gastos');
  assert.equal(D.filtrar({movimientos: movs, texto: '   ', tipos: todos}).length, movs.length, 'texto vacío no filtra');
});

test('porComercio junta, suma y ordena del mayor al menor', () => {
  const r = D.porComercio(D.filtrar({movimientos: movs, meses: ['2026-11'], categorias: ['mercado']}));
  assert.deepEqual(r.map(x => [x.nombre, x.n, x.total]), [['Supermercado la Canasta', 2, 100], ['Tienda Don Pepe', 1, 12], ['Pan', 1, 7]]);
  assert.equal(r[0].ultima, '2026-11-20');
  assert.deepEqual(r[0].movs.map(m => m.id), ['b', 'a'], 'cada comercio lista sus compras de la más nueva a la más vieja');
});

test('porComercio llama «Sin descripción» a lo que no la tiene', () => {
  const r = D.porComercio([movs[7]]);
  assert.equal(r[0].nombre, 'Sin descripción');
  assert.equal(r[0].total, 5);
});

test('porFecha ordena del más nuevo al más viejo y total suma en centavos', () => {
  assert.deepEqual(D.porFecha([movs[0], movs[4], movs[2]]).map(m => m.id), ['e', 'c', 'a']);
  assert.equal(D.total([{monto: 0.1}, {monto: 0.2}, {monto: '1'}]), 1.3);
});

test('en inglés, porComercio llama «No description» a lo que no la tiene', () => {
  const Textos = require('../logica/textos.js');
  Textos.ponerIdioma('en');
  try { assert.equal(D.porComercio([movs[7]])[0].nombre, 'No description'); } finally { Textos.ponerIdioma('es'); }
});
