// Claude simulado para las pruebas: base de datos en localStorage (sobrevive a recargas) y "sample" fijo.
// Se pasa a page.addInitScript(simulado, semilla).
module.exports = function simulado(semilla) {
  const KEY = '__store';
  const guardado = localStorage.getItem(KEY);
  const store = new Map(Object.entries(guardado ? JSON.parse(guardado) : semilla));
  const save = () => localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(store)));
  save();
  const clone = v => JSON.parse(JSON.stringify(v));
  const subs = [];
  const snap = p => { const v = store.get(p); return {exists: v !== undefined, id: p.split('/').pop(), data: () => v, metadata: {fromCache: false}}; };
  const notify = () => setTimeout(() => subs.forEach(f => f()), 0);
  const db = {
    doc: p => ({
      get: async () => snap(p),
      set: async v => { store.set(p, clone(v)); save(); notify(); },
      update: async v => { if (!store.has(p)) throw Object.assign(new Error('no existe'), {code: 'not_found'}); store.set(p, {...store.get(p), ...clone(v)}); save(); notify(); },
      delete: async () => { store.delete(p); save(); notify(); },
      onSnapshot: cb => { const f = () => cb(snap(p)); subs.push(f); setTimeout(f, 20); return () => {}; }
    }),
    collection: c => ({ onSnapshot: cb => {
      const f = () => cb({docs: [...store.keys()].filter(k => k.startsWith(c + '/') && k.split('/').length === 2).map(snap), metadata: {fromCache: false}});
      subs.push(f); setTimeout(f, 20); return () => {};
    } })
  };
  window.__store = () => Object.fromEntries(store);
  const sample = async () => ({text: ''});
  sample.json = async () => window.__respuesta || ({movimientos: [{monto: 45, tipo: 'gasto', categoria: 'mercado', nota: 'súper', fecha: '2026-12-10'}, {monto: 200, tipo: 'ahorro', categoria: 'ahorro', nota: 'a mi ahorro', fecha: '2026-12-10'}], dudas: ''});
  window.claude = {use: async n => n === 'db' ? db : n === 'sample' ? sample : null};
};

// Sirve la carpeta de la página en http://app.prueba/ (localStorage estable entre recargas, a diferencia de file://).
module.exports.servir = async function servir(ctx, rutaIndex) {
  const path = require('path');
  const carpeta = path.dirname(rutaIndex);
  await ctx.route('http://app.prueba/**', r => r.fulfill({path: path.join(carpeta, decodeURIComponent(new URL(r.request().url()).pathname))}));
  return 'http://app.prueba/' + path.basename(rutaIndex);
};
