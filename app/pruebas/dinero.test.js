const test = require('node:test');
const assert = require('node:assert/strict');
const Dinero = require('../logica/dinero.js');

test('infoMoneda conoce el peso colombiano', () => {
  assert.deepEqual(Dinero.infoMoneda('COP'), {moneda: 'COP', locale: 'es-CO', unidad: 1000, pais: 'CO'});
});

test('infoMoneda de una moneda desconocida usa unidad 1 y sin país', () => {
  const i = Dinero.infoMoneda('XYZ');
  assert.equal(i.unidad, 1);
  assert.equal(i.pais, null);
  assert.equal(i.locale, 'es');
});

test('formato en dólares lleva dos decimales', () => {
  assert.equal(Dinero.formato(1234.5, 'USD'), '$1,234.50');
});

test('formato en pesos colombianos va sin decimales', () => {
  const esperado = new Intl.NumberFormat('es-CO', {style: 'currency', currency: 'COP', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 0, maximumFractionDigits: 0}).format(1234567.5);
  const r = Dinero.formato(1234567.5, 'COP');
  assert.equal(r, esperado);
  assert.ok(!r.includes(',5'), r);
});

test('formato en pesos mexicanos va sin decimales', () => {
  const r = Dinero.formato(10, 'MXN');
  assert.ok(!/[.,]\d/.test(r), r);
});

test('formato con un código de moneda inválido no rompe la página', () => {
  const r = Dinero.formato(5, 'dólares');
  assert.ok(r.includes('5'), r);
});

// ---- Revisión final: leer lo que la persona escribe, con los separadores de su país ----
test('leer entiende el punto de miles en pesos colombianos y chilenos', () => {
  assert.equal(Dinero.leer('50.000', 'COP'), 50000);
  assert.equal(Dinero.leer('2.400.000', 'COP'), 2400000);
  assert.equal(Dinero.leer('$ 85.400', 'COP'), 85400);
  assert.equal(Dinero.leer('1.500', 'CLP'), 1500);
});

test('leer entiende la coma decimal donde se usa', () => {
  assert.equal(Dinero.leer('1.234,56', 'EUR'), 1234.56);
  assert.equal(Dinero.leer('12,5', 'EUR'), 12.5);
  assert.equal(Dinero.leer('12.5', 'EUR'), 12.5, 'un punto seguido de menos de 3 cifras es decimal');
});

test('leer en dólares sigue como antes', () => {
  assert.equal(Dinero.leer('12.50', 'USD'), 12.5);
  assert.equal(Dinero.leer('1,500', 'USD'), 1500);
  assert.equal(Dinero.leer('1,234.56', 'USD'), 1234.56);
  assert.equal(Dinero.leer('12,50', 'USD'), 12.5);
  assert.equal(Dinero.leer('1.500', 'USD'), 1.5);
});

test('leer deja igual un número y rechaza lo que no es monto', () => {
  assert.equal(Dinero.leer(45.5, 'COP'), 45.5);
  assert.ok(Number.isNaN(Dinero.leer('abc', 'USD')));
  assert.ok(Number.isNaN(Dinero.leer('', 'USD')));
});
