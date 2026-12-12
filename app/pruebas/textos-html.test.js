// Que no quede texto sin traducir en index.html: todo texto visible y cada placeholder, aria-label o title con
// letras está marcado con su clave, y cada clave existe en español y en inglés.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../logica/textos.js');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf-8');
const cuerpo = html.slice(html.indexOf('<body'));
const VACIAS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr', 'use', 'path', 'rect', 'circle']);
// Lo que se escribe igual en los dos idiomas: el nombre de cada idioma en su propio idioma.
const EXCEPCIONES = new Set(['Español', 'English']);
const LETRAS = /[A-Za-zÁÉÍÓÚáéíóúÑñ]/;

// Un lector simple: etiquetas y texto, con la pila de elementos abiertos. Sin entrar en script, style ni svg.
function recorrer() {
  const textos = [], atributos = [], claves = [];
  const pila = [];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>|([^<]+)/g;
  let m, saltar = null;
  while ((m = re.exec(cuerpo))) {
    const [todo, cierra, etiqueta, attrs = '', solo, texto] = m;
    if (todo.startsWith('<!--')) continue;
    if (saltar) { if (cierra && etiqueta.toLowerCase() === saltar) saltar = null; continue; }
    if (texto !== undefined) {
      const t = texto.trim();
      if (t && LETRAS.test(t) && !EXCEPCIONES.has(t) && !pila.some(e => e.t)) textos.push(t);
      continue;
    }
    const tag = etiqueta.toLowerCase();
    if (cierra) { while (pila.length && pila.pop().tag !== tag); continue; }
    const attr = n => (attrs.match(new RegExp('\\s' + n + '="([^"]*)"')) || [])[1];
    const t = attr('data-t') || attr('data-t-js');
    for (const k of ['data-t', 'data-t-js', 'data-t-placeholder', 'data-t-aria', 'data-t-title', 'data-t-value']) if (attr(k)) claves.push(attr(k));
    for (const [a, marca] of [['placeholder', 'data-t-placeholder'], ['aria-label', 'data-t-aria'], ['title', 'data-t-title']]) {
      const v = attr(a);
      if (v && LETRAS.test(v) && !attr(marca)) atributos.push(`${tag} ${a}="${v}"`);
    }
    const v = attr('value');
    if (tag === 'input' && v && LETRAS.test(v) && !/type="(radio|hidden)"/.test(attrs) && !attr('data-t-value')) atributos.push(`input value="${v}"`);
    if (['script', 'style', 'svg'].includes(tag) && !solo) { saltar = tag; continue; }
    if (!solo && !VACIAS.has(tag)) pila.push({tag, t: !!t});
  }
  return {textos, atributos, claves};
}

const r = recorrer();

test('todo texto visible de index.html está marcado con su clave', () => {
  assert.deepEqual(r.textos, []);
});

test('cada placeholder, aria-label, title y valor con letras está marcado', () => {
  assert.deepEqual(r.atributos, []);
});

test('cada clave del HTML existe en español y en inglés', () => {
  assert.ok(r.claves.length > 100, 'se leyeron las claves');
  const faltan = [...new Set(r.claves)].filter(k => !(k in T.TEXTOS.es) || !(k in T.TEXTOS.en));
  assert.deepEqual(faltan, []);
});
