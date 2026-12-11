// Uso: node avisos.js <ruta absoluta de index.html> [carpeta de capturas]
// Avisos según la insistencia, con Comida en 180 de 150 (se pasó $30, más que la tolerancia de $25) y la fecha fija
// en el 11 de diciembre de 2026. Al final, Comida en 160 (se pasó $10): sin rojo.
const { chromium } = require('playwright');
const path = require('path');
const simulado = require('./claude-simulado.js');
const index = path.resolve(process.argv[2]);
const out = process.argv[3];

const semilla = (insistencia, comida = 180) => simulado.privada({
  'config/presupuesto': {version: 2, moneda: 'USD', pais: 'US', locale: 'es-US', unidad: 1, inicio: '2026-12-01', insistencia,
    categorias: [{id: 'mercado', nombre: 'Mercado', limite: 300, clase: 'dia'}, {id: 'comida', nombre: 'Comida', limite: 150, clase: 'dia'}, {id: 'internet', nombre: 'Internet', limite: 60, clase: 'fijo'}],
    fijos: [], ingresos: []},
  'gastos/a': {id: 'a', tipo: 'gasto', categoria: 'comida', monto: comida, fecha: '2026-12-05', origen: 'manual'},
  'gastos/b': {id: 'b', tipo: 'gasto', categoria: 'mercado', monto: 20, fecha: '2026-12-06', origen: 'manual'}
});

let fallos = 0;
const ok = (cond, txt) => { console.log((cond ? 'ok   ' : 'FALLA') + ' ' + txt); if (!cond) fallos++; };
(async () => {
  const b = await chromium.launch();
  const errs = [];
  async function abrir(datos, nombre){
    const ctx = await b.newContext({viewport: {width: 390, height: 900}});
    const url = await simulado.servir(ctx, index);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(nombre + ': ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(nombre + ': ' + m.text()); });
    await p.clock.setFixedTime(new Date('2026-12-11T15:00:00'));
    await p.addInitScript(simulado, datos);
    await p.goto(url);
    return {p, ctx, url};
  }
  const abierta = p => p.$eval('#pantalla', d => d.open);

  // Normal: una vez al día.
  let {p, ctx} = await abrir(semilla('normal'), 'normal'); await p.waitForTimeout(500);
  ok(await abierta(p), 'normal: la pantalla completa se abre al cargar');
  ok((await p.textContent('#pantallaTit')).includes('Te pasaste $30.00 en Comida'), 'dice cuánto y en qué: ' + await p.textContent('#pantallaTit'));
  ok((await p.textContent('#pantallaTxt')).length > 20, 'trae una acción concreta: ' + await p.textContent('#pantallaTxt'));
  if (out) await p.screenshot({path: `${out}/aviso-pantalla.png`});
  await p.click('#pantallaOk'); await p.waitForTimeout(100);
  ok(!(await abierta(p)), '"Entendido" la cierra');
  await p.reload(); await p.waitForTimeout(500);
  ok(!(await abierta(p)), 'normal: ese mismo día no se vuelve a abrir');
  ok(await p.isVisible('#franja') && (await p.textContent('#franja')).includes('Te pasaste en Comida por $30.00'), 'la franja sigue en Hoy: ' + await p.textContent('#franja'));
  ok(await p.$eval('#franja', el => el.classList.contains('pasado')), 'la franja es roja');
  await p.click('#navHist'); await p.waitForTimeout(100);
  ok(!(await p.isVisible('#franja')), 'normal: la franja no sale en Historial');
  await ctx.close();

  // Muy insistente: cada vez, en todas las pestañas y al elegir la categoría.
  ({p, ctx} = await abrir(semilla('muy'), 'muy')); await p.waitForTimeout(500);
  await p.click('#pantallaOk'); await p.reload(); await p.waitForTimeout(500);
  ok(await abierta(p), 'muy: al recargar se abre de nuevo');
  await p.click('#pantallaOk'); await p.waitForTimeout(100);
  await p.click('#navHist'); await p.waitForTimeout(100);
  ok(await p.isVisible('#franja'), 'muy: la franja sale también en Historial');
  await p.click('#navHoy'); await p.waitForTimeout(100);
  await p.click('#btnAgregar'); await p.click('[data-agregar="gasto"]'); await p.click('.pill[data-cat="comida"]'); await p.waitForTimeout(100);
  ok((await p.textContent('#pasadoAviso')).includes('Ya vas $30.00 por encima en Comida'), 'muy: al elegir Comida lo recuerda: ' + await p.textContent('#pasadoAviso'));
  await p.click('.pill[data-cat="mercado"]'); await p.waitForTimeout(100);
  ok(!(await p.isVisible('#pasadoAviso')), 'en una categoría con margen no dice nada');
  await ctx.close();

  // Suave: solo la franja.
  ({p, ctx} = await abrir(semilla('suave'), 'suave')); await p.waitForTimeout(500);
  ok(!(await abierta(p)), 'suave: no se abre la pantalla completa');
  ok(await p.isVisible('#franja'), 'suave: la franja sí está');
  await p.click('#btnAgregar'); await p.click('[data-agregar="gasto"]'); await p.click('.pill[data-cat="comida"]'); await p.waitForTimeout(100);
  ok(!(await p.isVisible('#pasadoAviso')), 'suave: al elegir Comida no insiste');
  await ctx.close();

  // Datos lentos: no se avisa nada antes de tener los movimientos.
  ({p, ctx} = await abrir({...semilla('normal'), __retrasoMovimientos: 1500}, 'lento')); await p.waitForTimeout(600);
  ok(!(await abierta(p)) && !(await p.isVisible('#franja')), 'sin movimientos todavía: ni pantalla ni franja');
  await p.waitForTimeout(1500);
  ok(await abierta(p), 'cuando llegan los movimientos, avisa');
  await ctx.close();

  // Pasado por menos que la tolerancia ($10 de $25): ni pantalla ni rojo, aunque sea "Muy insistente".
  ({p, ctx} = await abrir(semilla('muy', 160), 'tolerancia')); await p.waitForTimeout(500);
  ok(!(await abierta(p)), 'tolerancia: $10 de más no abre la pantalla roja');
  ok(await p.isVisible('#franja') && !(await p.$eval('#franja', el => el.classList.contains('pasado'))), 'tolerancia: la franja no es roja');
  ok((await p.textContent('#franja')).includes('Vas en el 107% de Comida'), 'tolerancia: la franja dice el porcentaje: ' + await p.textContent('#franja'));
  ok(await p.$eval('#gruposHoy', el => [...el.querySelectorAll('.catb')].find(c => c.textContent.includes('Comida')).classList.contains('warn')), 'tolerancia: la barra de Comida es ámbar');
  ok(!(await p.$eval('#hoyNum', el => el.classList.contains('over'))), 'tolerancia: el número grande no es rojo');
  await p.click('#btnAgregar'); await p.click('[data-agregar="gasto"]'); await p.click('.pill[data-cat="comida"]'); await p.waitForTimeout(100);
  ok(!(await p.isVisible('#pasadoAviso')), 'tolerancia: al elegir Comida no insiste');
  await ctx.close();

  ok(errs.length === 0, 'sin errores en la página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fallos ? `FALLARON ${fallos}` : 'todo bien');
  process.exit(fallos ? 1 : 0);
})();
