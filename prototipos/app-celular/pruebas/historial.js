// Uso: node historial.js <ruta absoluta de index.html> <carpeta de capturas>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const simulado = require('./claude-simulado.js');
const semilla = JSON.parse(fs.readFileSync(path.join(__dirname, 'datos-historial.json'), 'utf8'));
const out = process.argv[3];
const hoy = new Date(), mesActual = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
let fallos = 0;
const ok = (cond, txt) => { console.log((cond ? 'ok   ' : 'FALLA') + ' ' + txt); if (!cond) fallos++; };
(async () => {
  const b = await chromium.launch();
  for (const [nombre, w, h, tema] of [['hist-celular', 390, 1500, 'light'], ['hist-oscuro', 390, 900, 'dark'], ['hist-compu', 1180, 1000, 'light']]) {
    const ctx = await b.newContext({viewport: {width: w, height: h}, colorScheme: tema});
    const url = await simulado.servir(ctx, process.argv[2]);
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.addInitScript(simulado, semilla);
    await p.goto(url); await p.waitForTimeout(500);
    await p.click('#tabHist'); await p.click('[data-periodo="todo"]'); await p.waitForTimeout(150);
    if (nombre === 'hist-celular') {
      ok((await p.textContent('#hLbl')).trim() === 'Te faltó', 'el total dice "Te faltó"');
      ok((await p.textContent('#hNum')).includes('$3,100'), 'el total es $3,100 (' + (await p.textContent('#hNum')) + ')');
      ok((await p.textContent('#hAhorro')).includes('$6,000'), 'muestra lo que fue al ahorro aparte');
      ok(await p.$$eval('#hGraf .mes', x => x.length) === 6, 'la gráfica tiene 6 meses');
      ok(await p.$$eval('#hLista [data-mes]', x => x.length) === 6, 'la lista tiene 6 meses');
      ok((await p.textContent('#hLista [data-mes="2026-10"]')).includes('sin confirmar'), 'octubre dice "sin confirmar"');
      ok((await p.textContent(`#hLista [data-mes="${mesActual}"]`)).includes('en curso'), 'el mes actual dice "en curso"');
      ok((await p.textContent('#hLista [data-mes="2026-11"]')).includes('ahorraste 10%'), 'noviembre dice "ahorraste 10%"');
      ok((await p.textContent('#hLista [data-mes="2026-10"]')).includes('te faltó'), 'octubre dice "te faltó"');
      await p.click('[data-periodo="6"]'); await p.waitForTimeout(100);
      ok(await p.$$eval('#hGraf .mes', x => x.length) === 6, 'con 6 meses también hay 6 barras');
      await p.click('#hLista [data-mes="2026-10"]'); await p.waitForTimeout(150);
      ok(await p.$eval('#detalle', d => d.open), 'tocar octubre abre su detalle');
      ok((await p.textContent('#dCats')).includes('Compras y gustos'), 'el detalle lista las categorías del mes');
      ok((await p.textContent('#detalle')).includes('Ese mes aún no tenías presupuesto'), 'sin límites guardados lo dice');
      ok(await p.isVisible('#dConfirmar'), 'ofrece "Ya anoté todo este mes"');
      await p.click('#dConfirmar'); await p.waitForTimeout(200);
      const s = await p.evaluate(() => window.__store());
      ok(s['meses/2026-10'].confirmado === true, 'confirmar guarda el mes como completo');
      ok(!(await p.textContent('#hLista [data-mes="2026-10"]')).includes('sin confirmar'), 'octubre ya no dice "sin confirmar"');
      await p.click('#dCerrar'); await p.waitForTimeout(100);
      await p.click('#hLista [data-mes="2026-11"]'); await p.waitForTimeout(150);
      ok((await p.textContent('#dCats')).includes('de $450'), 'noviembre compara con sus límites de ese mes');
      ok(!(await p.isVisible('#dConfirmar')), 'un mes confirmado no ofrece confirmar');
      await p.screenshot({path: `${out}/hist-detalle.png`});
      await p.click('#dCerrar'); await p.waitForTimeout(100);
      await p.click('#hLista [data-mes="2026-09"]'); await p.waitForTimeout(150);
      ok((await p.textContent('#dEstado')).includes('extractos'), 'un mes cargado de extractos lo dice');
      ok((await p.textContent('#dEstado')).includes('Faltan los días 24 al 30'), 'el detalle muestra la nota del mes');
      await p.click('#dCerrar'); await p.waitForTimeout(100);
      ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'sin desplazamiento horizontal a 390 px');
      await p.click('#tabMes'); await p.waitForTimeout(100);
      ok(await p.isVisible('#heroNum') && !(await p.isVisible('#vistaHist')), 'la pestaña "Este mes" vuelve a la vista del mes');
      await p.click('#tabHist'); await p.waitForTimeout(100);
    }
    await p.screenshot({path: `${out}/${nombre}.png`, fullPage: nombre === 'hist-celular'});
    ok(errs.length === 0, `${nombre}: sin errores` + (errs.length ? ': ' + errs.join(' | ') : ''));
    await ctx.close();
  }
  await b.close();
  console.log(fallos ? `FALLARON ${fallos}` : 'todo bien');
  process.exit(fallos ? 1 : 0);
})();
