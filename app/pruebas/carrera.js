// Uso: node carrera.js <ruta absoluta de index.html> [carpeta de capturas]
// Con mala señal (cada lectura y escritura tarda), marcar dos días seguidos no debe perder el primero.
const { chromium } = require('playwright');
const path = require('path');
const simulado = require('./claude-simulado.js');
const index = path.resolve(process.argv[2]);
const U = 'data/users/u_prueba/';
const semilla = {
  __retrasoEscrituras: 200,
  'config/presupuesto': {version: 2, moneda: 'USD', pais: 'US', locale: 'es-US', unidad: 1, inicio: '2026-12-01', insistencia: 'normal',
    categorias: [{id: 'mercado', nombre: 'Mercado', limite: 300, clase: 'dia'}], fijos: [], ingresos: []}
};
let fallos = 0;
const ok = (cond, txt) => { console.log((cond ? 'ok   ' : 'FALLA') + ' ' + txt); if (!cond) fallos++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport: {width: 390, height: 900}});
  const url = await simulado.servir(ctx, index);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-11T15:00:00'));
  await p.addInitScript(simulado, simulado.privada(semilla));
  await p.addInitScript(simulado.avisoVisto);
  await p.goto(url); await p.waitForTimeout(600);
  await p.click('#pendAbrir');
  await p.click('#diasDlg [data-dia="2026-12-04"] [data-accion="nada"]');
  await p.waitForTimeout(100);
  await p.click('#diasDlg [data-dia="2026-12-06"] [data-accion="nada"]');
  await p.waitForTimeout(1500);
  const doc = (await p.evaluate(() => window.__store()))[U + 'lists/dias/2026-12'] || {};
  ok(doc['2026-12-04'] === 'listo', 'el 4 de diciembre sigue marcado');
  ok(doc['2026-12-06'] === 'listo', 'el 6 de diciembre quedó marcado');
  ok(!errs.length, 'sin errores: ' + (errs.join(' | ') || 'ninguno'));
  await b.close();
  console.log(fallos ? `${fallos} FALLAS` : 'todo bien');
  process.exit(fallos ? 1 : 0);
})();
