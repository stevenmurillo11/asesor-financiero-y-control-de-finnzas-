// ui/idioma.js con una página de mentira: qué idioma muestra antes y después de llegar los datos.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const CODIGO = fs.readFileSync(path.join(__dirname, '..', 'ui', 'idioma.js'), 'utf-8');

// Carga idioma.js en una página nueva con el idioma del navegador y lo que haya guardado este navegador.
function pagina({navegador = 'es-ES', guardado = null} = {}) {
  delete require.cache[require.resolve('../logica/textos.js')];
  const Textos = require('../logica/textos.js');
  const almacen = new Map(guardado ? [['mi-mes-idioma', guardado]] : []);
  const ctx = {
    Textos, App: {}, E: {},
    navigator: {language: navegador},
    localStorage: {getItem: k => almacen.get(k) ?? null, setItem: (k, v) => almacen.set(k, v)},
    document: {querySelectorAll: () => [], documentElement: {}},
  };
  vm.runInNewContext(CODIGO, ctx);
  return {idioma: () => Textos.idioma(), conConfig: cfg => ctx.App.idioma.conConfig(cfg), almacen};
}

test('antes de los datos: lo guardado, si no el idioma del navegador, si no español', () => {
  assert.equal(pagina({navegador: 'en-US'}).idioma(), 'en');
  assert.equal(pagina({navegador: 'es-CO'}).idioma(), 'es');
  assert.equal(pagina({navegador: 'en-US', guardado: 'es'}).idioma(), 'es');
});

test('sin presupuesto todavía, no salta a otro idioma al llegar los datos', () => {
  const p = pagina({navegador: 'en-US'});
  assert.equal(p.conConfig(null), false);
  assert.equal(p.idioma(), 'en');
});

test('con presupuesto manda su configuración, y sin idioma es español', () => {
  const p = pagina({navegador: 'es-CO'});
  p.conConfig({idioma: 'en'});
  assert.equal(p.idioma(), 'en');
  assert.equal(p.almacen.get('mi-mes-idioma'), 'en');
  const q = pagina({navegador: 'en-US'});
  q.conConfig({moneda: 'USD'});
  assert.equal(q.idioma(), 'es');
});
