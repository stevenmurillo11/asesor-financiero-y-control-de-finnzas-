const { chromium } = require('playwright');
const fs = require('fs');
const seed = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const page_url = 'file://' + process.argv[3];
const out = process.argv[4];
const mock = (seed) => {
  const store = new Map(Object.entries(seed)); const subs = [];
  const snap = p => { const v = store.get(p); return {exists: v !== undefined, id: p.split('/').pop(), data: () => v}; };
  const notify = () => subs.forEach(f => f());
  const db = {
    doc: p => ({ get: async () => snap(p), set: async v => { store.set(p, JSON.parse(JSON.stringify(v))); notify(); }, delete: async () => { store.delete(p); notify(); },
      onSnapshot: (cb) => { const f = () => cb(snap(p)); subs.push(f); setTimeout(f, 20); return () => {}; } }),
    collection: c => ({ onSnapshot: (cb) => { const f = () => cb({docs: [...store.keys()].filter(k => k.startsWith(c + '/') && k.split('/').length === 2).map(snap)}); subs.push(f); setTimeout(f, 20); return () => {}; } })
  };
  const sample = async () => ({text: ''});
  sample.json = async (prompt) => { window.__prompt = prompt; return {movimientos: [{monto: 45, tipo: 'gasto', categoria: 'mercado', nota: 'súper', fecha: '2026-12-10'}, {monto: '12,50', tipo: 'gasto', categoria: 'gasolina', nota: 'gasolina', fecha: '2026-12-10'}, {monto: 2400, tipo: 'ingreso', categoria: 'x', nota: 'sueldo', fecha: '2026-12-09'}], dudas: ''}; };
  window.claude = { use: async n => n === 'db' ? db : n === 'sample' ? sample : null };
};
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [name, w, h, theme] of [['phone-light', 390, 1700, 'light'], ['phone-dark', 390, 900, 'dark'], ['desk', 1180, 1000, 'light']]) {
    const ctx = await b.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1, colorScheme: theme});
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(name + ' console: ' + m.text()); });
    await p.addInitScript(mock, seed);
    await p.goto(page_url);
    await p.waitForTimeout(400);
    if (name === 'phone-light') {
      await p.fill('#vozTxt', '45 en el súper, 12,50 de gasolina y ayer me pagaron 2400');
      await p.click('#entender'); await p.waitForTimeout(200);
    }
    await p.screenshot({path: `${out}/${name}.png`, fullPage: name !== 'phone-dark'});
    if (name === 'phone-light') {
      const rev = await p.$$eval('#revLista li', l => l.map(x => x.textContent));
      console.log('revision:', JSON.stringify(rev));
      await p.click('#guardarRev'); await p.waitForTimeout(200);
      console.log('msg:', await p.textContent('#vozMsg'));
      console.log('hero:', await p.textContent('#heroLbl'), await p.textContent('#heroNum'), '|', await p.textContent('#pace'));
      await p.fill('#monto', '20'); await p.click('.pill[data-cat="salidas"]'); await p.click('#rapido button[type=submit]'); await p.waitForTimeout(150);
      console.log('rapido:', await p.textContent('#rapMsg'));
      await p.click('#lista .x'); await p.waitForTimeout(150); await p.click('#confSi'); await p.waitForTimeout(150);
      console.log('toast:', await p.textContent('#toastTxt'));
      const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      console.log('scrollWidth 390 ->', sw);
      console.log('alert:', await p.textContent('#alert'));
    }
    await ctx.close();
  }
  await b.close();
  console.log('errores:', errs.length ? errs.join('\n') : 'ninguno');
})();
