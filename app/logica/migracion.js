// Paso único de los datos viejos (config/, gastos/, meses/) al espacio privado de la persona. Sin escribir nada:
// arma la copia y la verifica; quien la usa decide cuándo escribir y cuándo borrar.
(function (root) {
  const dep = (nombre, archivo) => root[nombre] || (typeof require !== 'undefined' ? require(archivo) : null);
  const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
    : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
    : JSON.stringify(v);
  const diaSiguiente = f => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };

  function configNueva(vieja, {movimientos = [], hoy}) {
    const c = JSON.parse(JSON.stringify(vieja || {}));
    const conFijo = new Set((c.fijos || []).map(f => f.categoria));
    c.categorias = (c.categorias || []).map(k => ({...k, clase: k.clase || (conFijo.has(k.id) ? 'fijo' : 'dia')}));
    const i = dep('Dinero', './dinero.js').infoMoneda(c.moneda || 'USD');
    c.moneda = c.moneda || 'USD'; c.pais = c.pais || i.pais; c.locale = c.locale || i.locale; c.unidad = c.unidad || i.unidad;
    const ultimo = movimientos.filter(m => m.origen === 'extracto' && /^\d{4}-\d{2}-\d{2}$/.test(m.fecha || '')).map(m => m.fecha).sort().pop();
    c.inicio = c.inicio || (ultimo ? diaSiguiente(ultimo) : hoy);
    c.insistencia = c.insistencia || 'normal';
    c.ingresos = c.ingresos || [];
    c.version = 2;
    return c;
  }

  // El presupuesto que deja el asesor del chat en config/presupuesto, listo para guardarlo como configuración
  // privada: sin "origen", con su inicio si es una fecha y, si no, hoy; límites que no son número quedan en 0.
  function desdeAsesor(doc, hoy) {
    const {origen, ...c} = JSON.parse(JSON.stringify(doc || {}));
    if (!(typeof c.inicio === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.inicio))) c.inicio = hoy;
    c.categorias = (c.categorias || []).map(k => ({...k, limite: Number.isFinite(+k.limite) ? +k.limite : 0}));
    return configNueva(c, {movimientos: [], hoy});
  }

  const rutaNueva = (vieja, uid) => {
    const base = 'data/users/' + uid;
    if (vieja === 'config/presupuesto') return base + '/config';
    const m = /^(gastos|meses|dias)\/([^/]+)$/.exec(vieja);
    return m ? base + '/lists/' + (m[1] === 'gastos' ? 'movimientos' : m[1]) + '/' + m[2] : null;
  };

  function planCopia(viejos, uid, hoy) {
    const nuevos = {}, ignorados = [];
    const movs = Object.keys(viejos).filter(k => k.startsWith('gastos/')).map(k => viejos[k]);
    for (const [k, v] of Object.entries(viejos)) {
      const r = rutaNueva(k, uid);
      if (!r) { ignorados.push(k); continue; }
      nuevos[r] = k === 'config/presupuesto' ? configNueva(v, {movimientos: movs, hoy}) : JSON.parse(JSON.stringify(v));
    }
    return {nuevos, ignorados};
  }

  function conserva(n, v) {
    for (const k of Object.keys(v)) {
      if (k !== 'categorias') { if (canon(n[k]) !== canon(v[k])) return false; continue; }
      const vc = v.categorias || [], nc = Array.isArray(n.categorias) ? n.categorias : [];
      if (vc.length !== nc.length) return false;
      for (let i = 0; i < vc.length; i++) for (const ck of Object.keys(vc[i] || {})) if (canon(nc[i]?.[ck]) !== canon(vc[i][ck])) return false;
    }
    return true;
  }

  function verificar(viejos, nuevos, uid) {
    const C = dep('Calculos', './calculos.js');
    const faltan = [], distintos = [];
    // La configuración: todo lo que tenía sigue igual; solo se aceptan campos nuevos (y la clase de cada categoría).
    if ('config/presupuesto' in viejos) {
      const n = nuevos[rutaNueva('config/presupuesto', uid)], v = viejos['config/presupuesto'] || {};
      if (!n) faltan.push('config/presupuesto');
      else if (!conserva(n, v)) distintos.push('config/presupuesto');
    }
    for (const k of Object.keys(viejos).filter(k => /^(gastos|meses)\//.test(k)).sort()) {
      const r = rutaNueva(k, uid);
      if (!(r in nuevos)) faltan.push(k);
      else if (canon(nuevos[r]) !== canon(viejos[k])) distintos.push(k);
    }
    // Si cada documento cuadra, los totales por mes también deben cuadrar (atrapa documentos de más en la copia).
    if (faltan.length || distintos.length) return {ok: false, faltan, distintos};
    const de = (obj, pref) => Object.keys(obj).filter(k => k.startsWith(pref)).map(k => obj[k]);
    const antes = de(viejos, 'gastos/'), despues = de(nuevos, 'data/users/' + uid + '/lists/movimientos/');
    const meses = [...new Set(antes.concat(despues).map(C.mesDe).filter(Boolean))].sort();
    for (const mes of meses) if (canon(C.resumenMes(antes, mes)) !== canon(C.resumenMes(despues, mes))) distintos.push('resumen ' + mes);
    return {ok: !faltan.length && !distintos.length, faltan, distintos};
  }

  const api = {configNueva, planCopia, verificar, desdeAsesor};
  root.Migracion = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
