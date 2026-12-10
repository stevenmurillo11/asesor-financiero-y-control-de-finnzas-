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
