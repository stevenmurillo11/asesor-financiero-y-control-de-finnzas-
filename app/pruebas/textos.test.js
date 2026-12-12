// Los textos de la app en español e inglés: mismas claves, mismos huecos, plurales, escape y cómo se elige el idioma.
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../logica/textos.js');

const huecos = v => typeof v === 'string' ? [...new Set(v.match(/\{\w+\}/g) || [])].sort() : 'fn' + v.length;
const conIdioma = (l, f) => { T.ponerIdioma(l); try { return f(); } finally { T.ponerIdioma('es'); } };

test('español e inglés tienen las mismas claves', () => {
  const es = Object.keys(T.TEXTOS.es).sort(), en = Object.keys(T.TEXTOS.en).sort();
  assert.deepEqual(en.filter(k => !es.includes(k)), [], 'claves solo en inglés');
  assert.deepEqual(es.filter(k => !en.includes(k)), [], 'claves solo en español');
});

test('cada clave usa los mismos huecos en los dos idiomas', () => {
  for (const k of Object.keys(T.TEXTOS.es)) {
    assert.equal(typeof T.TEXTOS.en[k], typeof T.TEXTOS.es[k], k);
    assert.deepEqual(huecos(T.TEXTOS.en[k]), huecos(T.TEXTOS.es[k]), k);
  }
});

test('el idioma por defecto es español y solo «en» cambia a inglés', () => {
  assert.equal(T.idioma(), 'es');
  assert.equal(T.ponerIdioma('fr'), 'es');
  assert.equal(conIdioma('en', () => T.idioma()), 'en');
  assert.equal(T.idioma(), 'es');
});

test('t llena los huecos y una clave que falta en inglés cae al español', () => {
  assert.equal(T.t('comun.meses', {n: 3}), '3 meses');
  T.TEXTOS.es['prueba.solo-es'] = 'Hola {x}';
  try {
    assert.equal(conIdioma('en', () => T.t('prueba.solo-es', {x: 'Ana'})), 'Hola Ana');
  } finally { delete T.TEXTOS.es['prueba.solo-es']; }
  assert.equal(T.t('no.existe'), 'no.existe');
});

test('los plurales: 1 mes y 3 meses, 1 month y 3 months', () => {
  assert.equal(T.t('comun.meses', {n: 1}), '1 mes');
  assert.equal(T.t('comun.meses', {n: 3}), '3 meses');
  assert.equal(conIdioma('en', () => T.t('comun.meses', {n: 1})), '1 month');
  assert.equal(conIdioma('en', () => T.t('comun.meses', {n: 3})), '3 months');
  assert.equal(conIdioma('en', () => T.t('comun.meses', {n: 0})), '0 months');
});

test('th escapa los datos, pero no lo que viene como {html}', () => {
  T.TEXTOS.es['prueba.html'] = '<b>{x}</b> y {y}';
  try {
    assert.equal(T.th('prueba.html', {x: 'a<b>c', y: {html: '<i>ok</i>'}}), '<b>a&lt;b&gt;c</b> y <i>ok</i>');
    assert.equal(T.t('prueba.html', {x: 'a<b>c', y: 'z'}), '<b>a<b>c</b> y z');
  } finally { delete T.TEXTOS.es['prueba.html']; }
});

test('elegir: manda la configuración, luego lo guardado, luego el navegador', () => {
  assert.equal(T.elegir({config: 'en'}), 'en');
  assert.equal(T.elegir({config: 'es', guardado: 'en', navegador: 'en-US'}), 'es');
  assert.equal(T.elegir({guardado: 'en', navegador: 'es-CO'}), 'en');
  assert.equal(T.elegir({config: 'xx', guardado: 'yy', navegador: 'en-GB'}), 'en');
  assert.equal(T.elegir({navegador: 'es-US'}), 'es');
  assert.equal(T.elegir({}), 'es');
  assert.equal(T.elegir(), 'es');
});

test('meses y días en cada idioma', () => {
  assert.equal(T.mes(11), 'diciembre');
  assert.equal(T.mes(0, true), 'ene');
  assert.equal(T.dia(3), 'miércoles');
  assert.equal(conIdioma('en', () => T.mes(11)), 'December');
  assert.equal(conIdioma('en', () => T.mes(8, true)), 'Sep');
  assert.equal(conIdioma('en', () => T.dia(0)), 'Sunday');
});
