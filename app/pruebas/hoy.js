// Uso: node hoy.js <ruta absoluta de index.html> [carpeta de capturas]
// Pantalla Hoy con datos ficticios y la fecha fija en el 11 de diciembre de 2026.
const { chromium } = require('playwright');
const path = require('path');
const simulado = require('./claude-simulado.js');
const index = path.resolve(process.argv[2]);
const out = process.argv[3];
const U = 'data/users/u_prueba/';

const g = (id, categoria, monto, fecha, extra = {}) => [`gastos/${id}`, {id, tipo: 'gasto', categoria, monto, fecha, origen: 'manual', ...extra}];
const semilla = Object.fromEntries([
  ['config/presupuesto', {version: 2, moneda: 'USD', pais: 'US', locale: 'es-US', unidad: 1, inicio: '2026-12-01', insistencia: 'normal',
    categorias: [{id: 'mercado', nombre: 'Mercado', limite: 300, clase: 'dia'}, {id: 'comida', nombre: 'Comida', limite: 150}, {id: 'internet', nombre: 'Internet', limite: 60, clase: 'fijo'}],
    fijos: [{id: 'internet', nombre: 'Internet', monto: 60, dia: 15, categoria: 'internet'}],
    ingresos: [{id: 's1', nombre: 'Sueldo', monto: 1500, frecuencia: 'cada-2-semanas', ancla: '2026-11-20'}]}],
  g('a', 'mercado', 100, '2026-12-01'), g('b', 'comida', 50, '2026-12-05'), g('c', 'internet', 60, '2026-12-01', {origen: 'fijo'}),
  g('d', 'mercado', 30, '2026-12-11'), g('e', 'comida', 40, '2026-12-03', {apartado: 'viaje'}),
  ['gastos/f', {id: 'f', tipo: 'ingreso', categoria: 'ingreso', monto: 1000, fecha: '2026-12-01', origen: 'manual'}],
  g('h', 'mercado', 20, '2026-11-30'), g('i', 'mercado', 500, '2026-13-01'),
  ['dias/2026-12', {'2026-12-02': 'listo', '2026-12-03': 'listo'}]
]);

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
  await p.addInitScript(simulado, simulado.privada(semilla));
  await p.goto(url); await p.waitForTimeout(500);
  const txt = async s => (await p.textContent(s)) || '';

  ok(await p.getAttribute('#navHoy', 'aria-current') === 'page' && await p.isVisible('#vistaHoy'), 'arranca en Hoy');
  ok((await txt('#hoyLbl')).includes('Puedes gastar hoy'), 'dice "Puedes gastar hoy"');
  ok((await txt('#hoyNum')) === '$0.00', 'hoy ya no queda margen: ' + await txt('#hoyNum'));
  ok((await txt('#hoySub')).includes('Hoy vas $15.71 por encima del ritmo'), 'dice cuánto va por encima: ' + await txt('#hoySub'));
  ok((await txt('#hoySub')).includes('Del día a día te quedan $270.00 para 21 días'), 'dice lo que queda del mes');
  ok((await txt('#pendTxt')).includes('Te faltan 6 días por anotar: 4 dic y 6 al 10 dic'), 'días pendientes: ' + await txt('#pendTxt'));
  ok((await txt('#sueldoTxt')).includes('¿Te llegó tu sueldo de $1,500.00?'), 'pregunta por el sueldo: ' + await txt('#sueldoTxt'));
  const prox = await p.$$eval('#proximos li', l => l.map(x => x.textContent));
  ok(prox.some(t => t.includes('15 dic') && t.includes('Internet')) && prox.some(t => t.includes('18 dic') && t.includes('Sueldo')), 'próximos 14 días: ' + JSON.stringify(prox));
  if (out) await p.screenshot({path: `${out}/hoy.png`, fullPage: true});

  await p.click('#sueldoSi'); await p.waitForTimeout(300);
  let s = await p.evaluate(() => window.__store());
  const sueldo = Object.entries(s).filter(([k, v]) => k.startsWith('data/users/u_prueba/lists/movimientos/') && v.sueldo === 's1');
  ok(sueldo.length === 1 && sueldo[0][1].sueldoFecha === '2026-12-04' && sueldo[0][1].tipo === 'ingreso' && sueldo[0][1].monto === 1500, 'Sí guarda el sueldo del 4 dic');
  ok(!(await p.isVisible('#sueldoCard')), 'la tarjeta del sueldo se va');

  await p.click('#pendAbrir'); await p.waitForTimeout(150);
  ok(await p.$eval('#diasDlg', d => d.open), 'se abre la lista de días pendientes');
  ok(await p.$$eval('#diasDlg [data-dia]', l => l.length) === 6, 'una fila por día pendiente');
  await p.click('#diasDlg [data-dia="2026-12-04"] [data-accion="nada"]'); await p.waitForTimeout(300);
  s = await p.evaluate(() => window.__store());
  ok(s[U + 'lists/dias/2026-12']?.['2026-12-04'] === 'listo' && s[U + 'lists/dias/2026-12']?.['2026-12-02'] === 'listo', '"No gasté nada" marca el día como listo y deja los otros');
  ok((await txt('#pendTxt')).includes('Te faltan 5 días'), 'quedan 5 días: ' + await txt('#pendTxt'));
  await p.click('#diasDlg [data-sel="2026-12-06"]'); await p.click('#diasDlg [data-sel="2026-12-07"]');
  await p.click('#diasOlvido'); await p.waitForTimeout(300);
  s = await p.evaluate(() => window.__store());
  ok(s[U + 'lists/dias/2026-12']?.['2026-12-06'] === 'sin-recuerdo' && s[U + 'lists/dias/2026-12']?.['2026-12-07'] === 'sin-recuerdo', 'varios días a la vez: "No me acuerdo"');
  ok((await txt('#pendTxt')).includes('Te faltan 5 días') && (await txt('#pendTxt')).includes('2 sin recordar'), 'los que no recuerda siguen contando aparte: ' + await txt('#pendTxt'));
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);

  await p.click('#verCal'); await p.waitForTimeout(150);
  ok(await p.$eval('#calDlg', d => d.open), 'se abre el calendario');
  ok(await p.$$eval('#calGrid [data-dia]', l => l.length) === 31, 'el calendario tiene 31 días');
  ok(await p.$eval('#calGrid > :first-child', el => el.classList.contains('vacio')), 'la primera fila empieza con una celda vacía (diciembre empieza en martes)');
  await p.click('#calGrid [data-dia="15"]'); await p.waitForTimeout(100);
  ok((await txt('#calDia')).includes('Internet'), 'al tocar el 15 sale Internet');
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);

  await p.click('#navHist'); await p.waitForTimeout(100);
  ok(await p.isVisible('#vistaHist') && !(await p.isVisible('#vistaHoy')) && await p.getAttribute('#navHist', 'aria-current') === 'page', 'la barra lleva a Historial');
  await p.click('#navPlan'); await p.waitForTimeout(100);
  ok((await txt('#vistaPlan')).includes('Llega en la próxima entrega'), 'Plan dice que llega después');
  await p.click('#navHoy'); await p.waitForTimeout(100);
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= 390, 'no se sale de lo ancho del celular (' + sw + ')');
  // El asesor dejó el presupuesto en config/presupuesto (compartido) y aún no hay configuración privada.
  const asesor = {moneda: 'USD', origen: 'asesor', inicio: '2026-12-11', insistencia: 'normal', fijos: [], ingresos: [],
    categorias: [{id: 'mercado', nombre: 'Mercado', limite: 450, clase: 'dia'}, {id: 'arriendo', nombre: 'Arriendo', limite: 900, clase: 'fijo'}]};
  const ctx2 = await b.newContext({viewport: {width: 390, height: 900}});
  const url2 = await simulado.servir(ctx2, index);
  const p2 = await ctx2.newPage();
  p2.on('pageerror', e => errs.push('asesor: ' + e.message));
  await p2.clock.setFixedTime(new Date('2026-12-11T15:00:00'));
  await p2.addInitScript(simulado, {'config/presupuesto': asesor});
  await p2.goto(url2); await p2.waitForTimeout(600);
  ok(await p2.isVisible('#asesorCard') && !(await p2.isVisible('#vacio')), 'asesor: ofrece su presupuesto en lugar del de ejemplo');
  ok((await p2.textContent('#asesorCard')).includes('Arriendo'), 'asesor: muestra sus categorías');
  if (out) await p2.screenshot({path: `${out}/hoy-asesor.png`});
  await p2.click('#asesorEmpezar'); await p2.waitForTimeout(600);
  let s2 = await p2.evaluate(() => window.__store());
  ok(s2[U + 'config']?.version === 2 && s2[U + 'config'].categorias.length === 2 && !('origen' in s2[U + 'config']), 'asesor: Empezar lo guarda en su espacio privado');
  ok(!('config/presupuesto' in s2), 'asesor: y borra el compartido');
  ok((await p2.textContent('#hoyLbl')).includes('Puedes gastar hoy') && !(await p2.isVisible('#asesorCard')), 'asesor: queda en Hoy con su presupuesto');
  await ctx2.close();
  // Si ya hay configuración privada, el compartido no se ofrece.
  const ctx3 = await b.newContext({viewport: {width: 390, height: 900}});
  const url3 = await simulado.servir(ctx3, index);
  const p3 = await ctx3.newPage();
  await p3.clock.setFixedTime(new Date('2026-12-11T15:00:00'));
  await p3.addInitScript(simulado, {...simulado.privada(semilla), 'config/presupuesto': asesor});
  await p3.goto(url3); await p3.waitForTimeout(600);
  ok(!(await p3.isVisible('#asesorCard')), 'asesor: con configuración propia no se ofrece');
  await ctx3.close();

  ok(errs.length === 0, 'sin errores en la página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fallos ? `FALLARON ${fallos}` : 'todo bien');
  process.exit(fallos ? 1 : 0);
})();
