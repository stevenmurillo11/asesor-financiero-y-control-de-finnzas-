// Uso: node agregar.js <ruta absoluta de index.html> [carpeta de capturas]
// Hoja "+" y Mi día, con datos ficticios y la fecha fija en el 11 de diciembre de 2026.
const { chromium } = require('playwright');
const path = require('path');
const simulado = require('./claude-simulado.js');
const index = path.resolve(process.argv[2]);
const out = process.argv[3];
const U = 'data/users/u_prueba/';
const semilla = simulado.privada({
  'config/presupuesto': {version: 2, moneda: 'USD', pais: 'US', locale: 'es-US', unidad: 1, inicio: '2026-12-01', insistencia: 'normal',
    categorias: [{id: 'mercado', nombre: 'Mercado', limite: 300, clase: 'dia'}, {id: 'comida', nombre: 'Comida', limite: 150, clase: 'dia'}],
    fijos: [], ingresos: []},
  'gastos/a': {id: 'a', tipo: 'gasto', categoria: 'mercado', monto: 5, fecha: '2026-12-11', origen: 'manual', nota: 'pan'}
});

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
  const movs = async () => Object.entries(await p.evaluate(() => window.__store())).filter(([k]) => k.startsWith(U + 'lists/movimientos/')).map(([, v]) => v);
  const abierto = id => p.$eval(id, d => d.open);

  await p.click('#btnAgregar'); await p.waitForTimeout(100);
  ok(await abierto('#agregarDlg'), '"+" abre la hoja');
  ok(await p.$$eval('#agregarDlg [data-agregar]', l => l.length) === 4, 'la hoja tiene 4 opciones');
  if (out) await p.screenshot({path: `${out}/agregar-menu.png`});

  const antes = await p.textContent('#hoyNum');
  await p.click('[data-agregar="gasto"]'); await p.waitForTimeout(100);
  await p.fill('#monto', '12,50'); await p.click('.pill[data-cat="mercado"]');
  if (out) await p.screenshot({path: `${out}/agregar-gasto.png`});
  await p.click('#rapido button[type=submit]'); await p.waitForTimeout(300);
  let m = (await movs()).find(x => x.monto === 12.5);
  ok(m && m.fecha === '2026-12-11' && m.origen === 'manual' && m.tipo === 'gasto' && m.categoria === 'mercado', 'guarda el gasto de 12,50 en Mercado con fecha de hoy');
  ok(!(await abierto('#agregarDlg')), 'al guardar se cierra la hoja');
  ok((await p.textContent('#toastTxt')).includes('$12.50'), 'avisa lo que guardó: ' + await p.textContent('#toastTxt'));
  const despues = await p.textContent('#hoyNum');
  ok(despues !== antes, `"Puedes gastar hoy" baja (${antes} → ${despues})`);

  await p.click('#btnAgregar'); await p.click('[data-agregar="ingreso"]'); await p.waitForTimeout(100);
  ok(!(await p.isVisible('#pills')), 'el ingreso no pide categoría');
  await p.fill('#monto', '300'); await p.click('#rapido button[type=submit]'); await p.waitForTimeout(300);
  m = (await movs()).find(x => x.monto === 300);
  ok(m && m.tipo === 'ingreso' && m.categoria === 'ingreso', 'guarda el ingreso de 300');

  await p.click('#btnAgregar'); await p.click('[data-agregar="dictar"]'); await p.waitForTimeout(100);
  await p.fill('#vozTxt', '45 en el súper y 200 a mi ahorro'); await p.click('#entender'); await p.waitForTimeout(300);
  await p.click('#guardarRev'); await p.waitForTimeout(300);
  const voz = (await movs()).filter(x => x.origen === 'voz');
  ok(voz.length === 2 && voz.some(x => x.tipo === 'ahorro'), 'el dictado guarda dos movimientos, uno al ahorro');
  ok(!(await abierto('#agregarDlg')), 'después del dictado se cierra la hoja');

  await p.click('#btnAgregar'); await p.click('[data-agregar="midia"]'); await p.waitForTimeout(150);
  ok(await abierto('#miDiaDlg') && !(await abierto('#agregarDlg')), 'Mi día abre su propia hoja');
  ok((await p.textContent('#miDiaLista')).includes('pan'), 'Mi día muestra lo anotado hoy');
  await p.click('#diaFalta'); await p.waitForTimeout(150);
  ok(await abierto('#agregarDlg') && await p.isVisible('#monto') && !(await abierto('#miDiaDlg')), '"Agregar lo que falta" abre el formulario de gasto');
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  await p.click('#btnMiDia'); await p.waitForTimeout(150);
  ok(await abierto('#miDiaDlg'), 'el botón de Hoy también abre Mi día');
  await p.click('#diaNada'); await p.waitForTimeout(300);
  const s = await p.evaluate(() => window.__store());
  ok(s[U + 'lists/dias/2026-12']?.['2026-12-11'] === 'listo', '"Hoy no gasté nada" deja hoy como listo');
  ok(!(await abierto('#miDiaDlg')), 'y cierra Mi día');

  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= 390, 'no se sale de lo ancho del celular (' + sw + ')');
  ok(errs.length === 0, 'sin errores en la página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fallos ? `FALLARON ${fallos}` : 'todo bien');
  process.exit(fallos ? 1 : 0);
})();
