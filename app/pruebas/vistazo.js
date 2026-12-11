const { chromium } = require('playwright');
const fs = require('fs');
const seed = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = process.argv[4];
const simulado = require('./claude-simulado.js');
const respuesta = {movimientos: [{monto: 45, tipo: 'gasto', categoria: 'mercado', nota: 'súper', fecha: '2026-12-10'}, {monto: '12,50', tipo: 'gasto', categoria: 'gasolina', nota: 'gasolina', fecha: '2026-12-10'}, {monto: 2400, tipo: 'ingreso', categoria: 'x', nota: 'sueldo', fecha: '2026-12-09'}], dudas: ''};
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [name, w, h, theme] of [['phone-light', 390, 1700, 'light'], ['phone-dark', 390, 900, 'dark'], ['desk', 1180, 1000, 'light']]) {
    const ctx = await b.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1, colorScheme: theme});
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(name + ' console: ' + m.text()); });
    const url = await simulado.servir(ctx, process.argv[3]);
    await p.addInitScript(simulado, simulado.privada(seed));
    await p.addInitScript(simulado.avisoVisto);
    await p.addInitScript(r => { window.__respuesta = r; }, respuesta);
    await p.goto(url);
    await p.waitForTimeout(400);
    if (name === 'phone-light') {
      await p.click('#btnAgregar'); await p.click('[data-agregar="dictar"]');
      await p.fill('#vozTxt', '45 en el súper, 12,50 de gasolina y ayer me pagaron 2400');
      await p.click('#entender'); await p.waitForTimeout(200);
    }
    await p.screenshot({path: `${out}/${name}.png`, fullPage: name !== 'phone-dark'});
    if (name === 'phone-light') {
      const rev = await p.$$eval('#revLista li', l => l.map(x => x.textContent));
      console.log('revision:', JSON.stringify(rev));
      await p.click('#guardarRev'); await p.waitForTimeout(200);
      console.log('msg:', await p.textContent('#toastTxt'));
      console.log('hero:', await p.textContent('#hoyLbl'), await p.textContent('#hoyNum'), '|', await p.textContent('#hoySub'));
      await p.click('#btnAgregar'); await p.click('[data-agregar="gasto"]'); await p.fill('#monto', '20'); await p.click('.pill[data-cat="salidas"]'); await p.click('#rapido button[type=submit]'); await p.waitForTimeout(150);
      console.log('rapido:', await p.textContent('#toastTxt'));
      await p.click('#lista [data-mov]'); await p.waitForTimeout(150); await p.click('#editBorrar'); await p.waitForTimeout(150); await p.click('#confSi'); await p.waitForTimeout(150);
      console.log('toast:', await p.textContent('#toastTxt'));
      const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      console.log('scrollWidth 390 ->', sw);
      console.log('franja:', await p.textContent('#franja'));
    }
    await ctx.close();
  }
  await b.close();
  console.log('errores:', errs.length ? errs.join('\n') : 'ninguno');
})();
