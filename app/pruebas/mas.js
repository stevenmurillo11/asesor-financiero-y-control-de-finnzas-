// Uso: node mas.js <ruta absoluta de index.html> [carpeta de capturas]
// Ajustes en Más, con datos ficticios y la fecha fija en el 11 de diciembre de 2026.
const { chromium } = require('playwright');
const path = require('path');
const simulado = require('./claude-simulado.js');
const index = path.resolve(process.argv[2]);
const out = process.argv[3];
const U = 'data/users/u_prueba/';
const limitesViejos = [{id: 'mercado', nombre: 'Mercado', limite: 300}, {id: 'comida', nombre: 'Comida', limite: 150}, {id: 'internet', nombre: 'Internet', limite: 60}];
const g = (id, categoria, monto, fecha, extra = {}) => [`gastos/${id}`, {id, tipo: 'gasto', categoria, monto, fecha, origen: 'manual', ...extra}];
const semilla = simulado.privada(Object.fromEntries([
  ['config/presupuesto', {version: 2, moneda: 'USD', pais: 'US', locale: 'es-US', unidad: 1, inicio: '2026-12-01', insistencia: 'normal',
    categorias: [{id: 'mercado', nombre: 'Mercado', limite: 300, clase: 'dia'}, {id: 'comida', nombre: 'Comida', limite: 150}, {id: 'internet', nombre: 'Internet', limite: 60, clase: 'fijo'}],
    fijos: [{id: 'internet', nombre: 'Internet', monto: 60, dia: 15, categoria: 'internet'}], ingresos: []}],
  g('a', 'mercado', 100, '2026-12-01'), g('b', 'comida', 50, '2026-12-05'), g('c', 'internet', 60, '2026-12-01', {origen: 'fijo'}),
  g('d', 'mercado', 30, '2026-12-11'), g('e', 'comida', 40, '2026-12-03', {apartado: 'viaje'}),
  ['meses/2026-12', {confirmado: false, fijosAnotados: [], limites: limitesViejos}],
  ['meses/2026-11', {confirmado: false, fijosAnotados: [], limites: limitesViejos}]
]));

let fallos = 0;
const ok = (cond, txt) => { console.log((cond ? 'ok   ' : 'FALLA') + ' ' + txt); if (!cond) fallos++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport: {width: 390, height: 900}});
  const url = await simulado.servir(ctx, index);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.clock.setFixedTime(new Date('2026-12-11T15:00:00'));
  await p.addInitScript(simulado, semilla);
  await p.goto(url); await p.waitForTimeout(500);
  const store = () => p.evaluate(() => window.__store());
  const cfg = async () => (await store())[U + 'config'];

  await p.click('#navMas'); await p.waitForTimeout(100);
  ok(await p.isVisible('#masPresupuesto') && await p.isVisible('#masFijos') && await p.isVisible('#masSueldos') && await p.isVisible('#masInsistencia') && await p.isVisible('#masPrivacidad'), 'Más tiene sus cinco secciones');
  ok(await p.isVisible('#eDb'), 'el estado de la conexión vive en Más');

  await p.fill('#masPresupuesto [data-cat="mercado"] [data-k="limite"]', '350'); await p.press('#masPresupuesto [data-cat="mercado"] [data-k="limite"]', 'Tab'); await p.waitForTimeout(300);
  let s = await store();
  ok(s[U + 'config'].categorias.find(c => c.id === 'mercado').limite === 350, 'el límite nuevo queda en la configuración');
  ok(s[U + 'lists/meses/2026-12'].limites.find(c => c.id === 'mercado').limite === 350, 'y en el mes en curso');
  ok(s[U + 'lists/meses/2026-11'].limites.find(c => c.id === 'mercado').limite === 300, 'el mes pasado no cambia');
  ok((await p.textContent('#hoySub')).includes('te quedan $320.00'), 'Hoy usa el límite nuevo: ' + await p.textContent('#hoySub'));

  await p.selectOption('#masPresupuesto [data-cat="comida"] [data-k="clase"]', 'fijo'); await p.waitForTimeout(300);
  ok((await cfg()).categorias.find(c => c.id === 'comida').clase === 'fijo', 'Comida pasa a fijo');
  ok((await p.textContent('#hoySub')).includes('te quedan $220.00'), 'Hoy deja de contar Comida en el día a día: ' + await p.textContent('#hoySub'));

  await p.click('#catNueva'); await p.waitForTimeout(300);
  ok((await cfg()).categorias.length === 4, 'se puede agregar una categoría');
  await p.click('#masPresupuesto [data-cat="internet"] [data-quitar-cat]'); await p.waitForTimeout(100);
  ok(await p.$eval('#conf', d => d.open), 'quitar una categoría pide confirmación');
  await p.click('#confSi'); await p.waitForTimeout(300);
  s = await store();
  ok(!s[U + 'config'].categorias.some(c => c.id === 'internet') && !!s[U + 'lists/movimientos/c'], 'la quita sin borrar sus movimientos');

  await p.fill('#fijoNombre', 'Gimnasio'); await p.fill('#fijoMonto', '40'); await p.fill('#fijoDia', '5'); await p.selectOption('#fijoCat', 'mercado');
  await p.click('#fijoNuevo button[type=submit]'); await p.waitForTimeout(300);
  const gym = (await cfg()).fijos.find(f => f.nombre === 'Gimnasio');
  ok(gym && gym.monto === 40 && gym.dia === 5 && gym.categoria === 'mercado' && gym.id, 'agrega un pago fijo');

  await p.fill('#sMonto', '1500'); await p.selectOption('#sFrecuencia', 'quincenal'); await p.fill('#sAncla', '2026-12-15');
  await p.fill('#sDia1', '15'); await p.fill('#sDia2', '30');
  await p.click('#sueldoNuevo button[type=submit]'); await p.waitForTimeout(300);
  const ing = (await cfg()).ingresos;
  ok(ing.length === 1 && typeof ing[0].id === 'string', 'agrega un sueldo');
  const {id, ...resto} = ing[0] || {};
  ok(JSON.stringify(resto) === JSON.stringify({nombre: 'Sueldo', monto: 1500, frecuencia: 'quincenal', ancla: '2026-12-15', dias: [15, 30]}), 'el sueldo quincenal guarda lo justo: ' + JSON.stringify(resto));

  await p.check('#masInsistencia input[value="muy"]'); await p.waitForTimeout(300);
  ok((await cfg()).insistencia === 'muy', 'elige "Muy insistente"');
  ok((await p.textContent('#masPrivacidad')).includes('Solo tú'), 'la privacidad dice quién ve los datos');
  if (out) await p.screenshot({path: `${out}/mas.png`, fullPage: true});
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= 390, 'no se sale de lo ancho del celular (' + sw + ')');
  ok(errs.length === 0, 'sin errores en la página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fallos ? `FALLARON ${fallos}` : 'todo bien');
  process.exit(fallos ? 1 : 0);
})();
