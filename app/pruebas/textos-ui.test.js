// Que el código de las pantallas no escriba texto en español directo: todo pasa por textos.js, y cada clave que
// usan las pantallas y la lógica existe en los dos idiomas.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../logica/textos.js');

const dir = sub => path.join(__dirname, '..', sub);
const archivos = sub => fs.readdirSync(dir(sub)).filter(f => f.endsWith('.js')).map(f => [sub + '/' + f, fs.readFileSync(path.join(dir(sub), f), 'utf-8')]);
const sinComentarios = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}(),])\/\/.*$/gm, '$1');

test('las pantallas no tienen texto en español fuera de textos.js', () => {
  const malos = [];
  for (const [f, s] of archivos('ui')) {
    sinComentarios(s).split('\n').forEach((l, i) => { if (/[áéíóúñÁÉÍÓÚÑ¿¡«»]/.test(l)) malos.push(`${f}:${i + 1}: ${l.trim().slice(0, 90)}`); });
  }
  assert.deepEqual(malos, []);
});

test('cada clave que usan las pantallas y la lógica existe en español y en inglés', () => {
  const faltan = [];
  for (const [f, s] of [...archivos('ui'), ...archivos('logica').filter(([f]) => !f.endsWith('textos.js'))]) {
    for (const m of s.matchAll(/\b(?:t|th|tx|hx|Textos\.t|Textos\.th)\(\s*'([\w.-]+)'\s*[,)]/g)) {
      if (!(m[1] in T.TEXTOS.es) || !(m[1] in T.TEXTOS.en)) faltan.push(`${f}: ${m[1]}`);
    }
  }
  assert.deepEqual([...new Set(faltan)], []);
});
