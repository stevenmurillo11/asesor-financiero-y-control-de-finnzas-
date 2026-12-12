// Los 5 grupos: cada categoría cae en uno (adivinado por su nombre o elegido en Más) y se suman.
const test = require('node:test');
const assert = require('node:assert/strict');
const Grupos = require('../logica/grupos.js');

// Las categorías de verdad de Steven y el grupo que deben tener.
const REALES = [
  ['mercado', 'Mercado', 'comida'],
  ['comida', 'Comida fuera y domicilios', 'comida'],
  ['transporte', 'Transporte', 'transporte'],
  ['carro', 'Préstamo del carro', 'transporte'],
  ['compras', 'Ropa y compras', 'gustos'],
  ['salidas', 'Salidas y entretenimiento', 'gustos'],
  ['suscripciones', 'Suscripciones', 'gustos'],
  ['cuotas', 'Cuotas Apple Store', 'gustos'],
  ['cuidado', 'Cuidado personal, mascotas y salud', 'casa'],
  ['compartidos', 'Gastos compartidos con Maria', 'casa'],
  ['internet', 'Internet y celular', 'casa'],
  ['colegio', 'Colegio del hermano', 'casa'],
  ['efectivo', 'Efectivo', 'otros'],
  ['otros', 'Otros sin identificar', 'otros'],
  ['tarjetas', 'Tarjetas sin detalle', 'otros'],
  ['anual', 'Gastos del año', 'otros'],
];

test('los grupos van en orden fijo y con sus colores', () => {
  assert.deepEqual(Grupos.LISTA.map(g => g.id), ['transporte', 'comida', 'casa', 'gustos', 'otros']);
  assert.deepEqual(Grupos.LISTA.map(g => g.nombre), ['Carro y transporte', 'Comida', 'Casa y familia', 'Gustos', 'Gastos del año y otros']);
  assert.deepEqual(Grupos.LISTA.map(g => g.color), ['#c282d0', '#8cac4b', '#ba6826', '#9e8fe9', '#0fb89a']);
});

test('cada categoría real cae en su grupo', () => {
  for (const [id, nombre, grupo] of REALES) assert.equal(Grupos.adivinar({id, nombre}), grupo, nombre);
});

test('adivina con acentos y mayúsculas', () => {
  assert.equal(Grupos.adivinar({id: 'x1', nombre: 'Préstamo del CARRO'}), 'transporte');
  assert.equal(Grupos.adivinar({id: 'x2', nombre: 'Educación'}), 'casa');
  assert.equal(Grupos.adivinar({id: 'x3', nombre: 'GASOLINA'}), 'transporte');
});

test('la comida gana si el nombre tiene palabras de dos grupos', () => {
  assert.equal(Grupos.adivinar({id: 'x', nombre: 'Compras del mercado'}), 'comida');
  assert.equal(Grupos.adivinar({id: 'x', nombre: 'Seguro del carro'}), 'transporte');
});

test('sin nombre ni pistas queda en otros', () => {
  assert.equal(Grupos.adivinar({id: 'nueva', nombre: ''}), 'otros');
  assert.equal(Grupos.adivinar({}), 'otros');
  assert.equal(Grupos.adivinar(null), 'otros');
});

test('el grupo elegido manda; uno que no existe se ignora', () => {
  assert.equal(Grupos.de({id: 'anual', nombre: 'Gastos del año', grupo: 'gustos'}), 'gustos');
  assert.equal(Grupos.de({id: 'mercado', nombre: 'Mercado', grupo: 'inventado'}), 'comida');
});

test('resumir suma por grupo, en orden fijo, y dice qué categorías tiene', () => {
  const cats = REALES.map(([id, nombre]) => ({id, nombre}));
  const r = Grupos.resumir(cats, {mercado: 100, comida: 50, carro: 943.02, anual: 6.98});
  assert.deepEqual(r.filas.map(f => f.id), ['transporte', 'comida', 'casa', 'gustos', 'otros']);
  const f = Object.fromEntries(r.filas.map(x => [x.id, x]));
  assert.equal(f.comida.monto, 150);
  assert.equal(f.transporte.monto, 943.02);
  assert.equal(f.casa.monto, 0);
  assert.equal(r.total, 1100);
  assert.equal(f.comida.parte, 150 / 1100);
  assert.deepEqual(f.comida.cats, ['Mercado', 'Comida fuera y domicilios']);
  assert.deepEqual(f.transporte.cats, ['Transporte', 'Préstamo del carro']);
});

test('con varios meses da el promedio al mes, en centavos', () => {
  const r = Grupos.resumir([{id: 'mercado', nombre: 'Mercado'}], {mercado: 100}, 3);
  assert.equal(r.filas[1].monto, 33.33);
  assert.equal(r.total, 33.33);
});

test('un gasto en una categoría que ya no está se adivina por su id', () => {
  const r = Grupos.resumir([], {gasolina: 40, otros: 10});
  assert.equal(r.filas[0].monto, 40);
  assert.equal(r.filas[4].monto, 10);
  assert.deepEqual(r.filas[0].cats, []);
});

test('un reembolso resta en su grupo pero no en el porcentaje de los demás', () => {
  const cats = [{id: 'mercado', nombre: 'Mercado'}, {id: 'anual', nombre: 'Gastos del año'}];
  const r = Grupos.resumir(cats, {mercado: 80, anual: -20});
  assert.equal(r.filas[4].monto, -20);
  assert.equal(r.filas[4].parte, 0);
  assert.equal(r.filas[1].parte, 1);
  assert.equal(r.total, 80);
});

test('sin gastos no hay NaN', () => {
  const r = Grupos.resumir([{id: 'mercado', nombre: 'Mercado'}], {}, 0);
  assert.equal(r.total, 0);
  for (const f of r.filas) { assert.equal(f.monto, 0); assert.equal(f.parte, 0); }
});

test('juntar suma varios meses', () => {
  assert.deepEqual(Grupos.juntar([{a: 1.1, b: 2}, {a: 2.2}, {}]), {a: 3.3, b: 2});
});

test('resumir trae el detalle por categoría de cada grupo, de la que más gastó a la que menos', () => {
  const cats = [{id: 'mercado', nombre: 'Mercado'}, {id: 'comida', nombre: 'Comida fuera'}, {id: 'carro', nombre: 'Préstamo del carro'}];
  const r = Grupos.resumir(cats, {mercado: 100, comida: 250, viejo: 9}, 2);
  const comida = r.filas.find(f => f.id === 'comida');
  assert.deepEqual(comida.detalle, [{id: 'comida', nombre: 'Comida fuera', monto: 125}, {id: 'mercado', nombre: 'Mercado', monto: 50}]);
  assert.deepEqual(r.filas.find(f => f.id === 'transporte').detalle, [{id: 'carro', nombre: 'Préstamo del carro', monto: 0}], 'las categorías sin gasto también están');
  assert.deepEqual(r.filas.find(f => f.id === 'otros').detalle, [{id: 'viejo', nombre: 'viejo', monto: 4.5}], 'una categoría que ya no está queda con su id');
});

const Textos = require('../logica/textos.js');

test('los nombres de los grupos salen en el idioma de la app', () => {
  assert.equal(Grupos.nombre('otros'), 'Gastos del año y otros');
  Textos.ponerIdioma('en');
  try {
    assert.equal(Grupos.nombre('otros'), 'Yearly & other');
    assert.equal(Grupos.nombre('transporte'), 'Car & transportation');
    assert.deepEqual(Grupos.resumir([{id: 'a', nombre: 'Groceries'}], {a: 10}).filas.map(f => f.nombre),
      ['Car & transportation', 'Food', 'Home & family', 'Wants', 'Yearly & other']);
  } finally { Textos.ponerIdioma('es'); }
});

test('adivina el grupo con nombres en inglés', () => {
  const casos = [
    ['Groceries', 'comida'], ['Restaurants & takeout', 'comida'], ['Food', 'comida'],
    ['Transportation', 'transporte'], ['Car loan', 'transporte'], ['Fuel', 'transporte'],
    ['Rent', 'casa'], ['School tuition', 'casa'], ['Utilities', 'casa'], ['Pharmacy & health', 'casa'], ['Shared household', 'casa'],
    ['Video games', 'gustos'], ['Clothing', 'gustos'], ['Movies & fun', 'gustos'], ['Subscriptions', 'gustos'], ['Phone installments', 'casa'],
    ['Cash', 'otros'], ['Cards, no detail', 'otros'], ['Yearly expenses', 'otros'], ['Other', 'otros'],
  ];
  for (const [nombre, grupo] of casos) assert.equal(Grupos.adivinar({nombre}), grupo, nombre);
});
