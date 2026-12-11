// Claude simulado para las pruebas: base de datos en localStorage (sobrevive a recargas) y "sample" fijo.
// Se pasa a page.addInitScript(simulado, semilla).
// Las claves de la semilla que empiezan con "__" son opciones de la prueba, no datos:
// __sinUsuario: la página no recibe usuario (como alguien que abre un enlace público sin cuenta).
// __retrasoMovimientos: milisegundos que tarda en llegar la lista de movimientos.
// __retrasoEscrituras: milisegundos que tarda cada lectura o escritura de un documento (mala señal).
// __ajena: hay usuario, pero no es la dueña y no puede escribir (alguien con un enlace de la app de otra persona).
module.exports = function simulado(semilla) {
  const KEY = '__store';
  const opciones = Object.fromEntries(Object.entries(semilla).filter(([k]) => k.startsWith('__')));
  const datos = Object.fromEntries(Object.entries(semilla).filter(([k]) => !k.startsWith('__')));
  const guardado = localStorage.getItem(KEY);
  const store = new Map(Object.entries(guardado ? JSON.parse(guardado) : datos));
  const save = () => localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(store)));
  save();
  const clone = v => JSON.parse(JSON.stringify(v));
  const subs = [];
  const snap = p => { const v = store.get(p); return {exists: v !== undefined, id: p.split('/').pop(), data: () => v, metadata: {fromCache: false}}; };
  const notify = () => setTimeout(() => subs.forEach(f => f()), 0);
  const espera = () => new Promise(r => setTimeout(r, +opciones.__retrasoEscrituras || 0));
  const db = {
    doc: p => ({
      get: async () => { await espera(); return snap(p); },
      set: async v => { await espera(); store.set(p, clone(v)); save(); notify(); },
      update: async v => { await espera(); if (!store.has(p)) throw Object.assign(new Error('no existe'), {code: 'not_found'}); store.set(p, {...store.get(p), ...clone(v)}); save(); notify(); },
      delete: async () => { await espera(); store.delete(p); save(); notify(); },
      onSnapshot: cb => { const f = () => cb(snap(p)); subs.push(f); setTimeout(f, 20); return () => {}; }
    }),
    collection: c => ({ onSnapshot: cb => {
      const n = c.split('/').length + 1;
      const f = () => cb({docs: [...store.keys()].filter(k => k.startsWith(c + '/') && k.split('/').length === n).map(snap), metadata: {fromCache: false}});
      // __retrasoMovimientos: los movimientos llegan tarde (como con mala señal); hasta entonces nada los avisa.
      const retraso = c.endsWith('/lists/movimientos') ? +opciones.__retrasoMovimientos || 0 : 0;
      if (retraso) { setTimeout(() => { subs.push(f); f(); }, retraso); return () => {}; }
      subs.push(f); setTimeout(f, 20); return () => {};
    } })
  };
  window.__store = () => Object.fromEntries(store);
  const sample = async () => ({text: ''});
  sample.json = async () => window.__respuesta || ({movimientos: [{monto: 45, tipo: 'gasto', categoria: 'mercado', nota: 'súper', fecha: '2026-12-10'}, {monto: 200, tipo: 'ahorro', categoria: 'ahorro', nota: 'a mi ahorro', fecha: '2026-12-10'}], dudas: ''});
  const user = opciones.__sinUsuario ? null : opciones.__ajena ? {id: async () => 'u_otra', isOwner: async () => false, can: async () => false}
    : {id: async () => 'u_prueba', isOwner: async () => true, can: async () => true};
  window.claude = {use: async n => n === 'db' ? db : n === 'sample' ? sample : n === 'user' ? user : null};
};

// Ruta privada de una clave con la forma vieja: config/presupuesto, gastos/<id>, meses/<mes> o dias/<mes>.
function ruta(k, uid = 'u_prueba') {
  const base = 'data/users/' + uid;
  if (k === 'config/presupuesto') return base + '/config';
  const m = /^(gastos|meses|dias)\/(.+)$/.exec(k);
  return m ? base + '/lists/' + (m[1] === 'gastos' ? 'movimientos' : m[1]) + '/' + m[2] : k;
}
module.exports.ruta = ruta;
// Semilla con las claves en el espacio privado de la persona de prueba (las opciones "__" se dejan igual).
module.exports.privada = (semilla, uid = 'u_prueba') => Object.fromEntries(Object.entries(semilla).map(([k, v]) => [k.startsWith('__') ? k : ruta(k, uid), v]));

// Sirve la carpeta de la página en http://app.prueba/ (localStorage estable entre recargas, a diferencia de file://).
module.exports.servir = async function servir(ctx, rutaIndex) {
  const path = require('path');
  const carpeta = path.dirname(rutaIndex);
  await ctx.route('http://app.prueba/**', r => r.fulfill({path: path.join(carpeta, decodeURIComponent(new URL(r.request().url()).pathname))}));
  return 'http://app.prueba/' + path.basename(rutaIndex);
};

// Para pruebas que no son de avisos: la pantalla roja de hoy ya se vio (si no, tapa la página).
module.exports.avisoVisto = function avisoVisto() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  try { localStorage.setItem('avisoVisto', `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`); } catch (e) {}
};
