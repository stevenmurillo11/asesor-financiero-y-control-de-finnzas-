// Dónde recortar: lo que se pasa del límite, las suscripciones, los gastos hormiga y lo que se disparó, cada uno con
// cuánto ahorraría al año. Las reglas son las del diseño original (8.9 y 8.10). Sin dependencias fuera de Calculos
// y Desglose: lo usan la página y las pruebas de Node.
(function (root) {
  const dep = (nombre, archivo) => root[nombre] || (typeof require !== 'undefined' ? require(archivo) : null);
  const C = () => dep('Calculos', './calculos.js'), D = () => dep('Desglose', './desglose.js');
  const centavos = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const sinTildes = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const fechaMas = (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const esGasto = m => m && m.tipo !== 'ingreso' && m.tipo !== 'ahorro';
  const mediana = xs => { const s = [...xs].sort((a, b) => a - b), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
  const esSuscripciones = c => sinTildes((c?.id || '') + ' ' + (c?.nombre || '')).includes('suscrip');

  // Categorías cuyo promedio de los meses usados pasa su límite (solo límites mayores que 0).
  function sobreLimite(categorias, resumenes) {
    const out = [];
    for (const c of categorias || []) {
      const lim = +c?.limite || 0;
      if (lim <= 0) continue;
      const prom = resumenes.reduce((s, r) => s + (+r.porCategoria[c.id] || 0), 0) / resumenes.length;
      const exceso = centavos(prom - lim);
      if (exceso > 0 && exceso >= lim * 0.01) out.push({tipo: 'limite', categoria: c.id, nombre: c.nombre || c.id, mensual: exceso, anual: centavos(exceso * 12)});
    }
    return out;
  }

  // La misma clave en al menos 2 de los meses usados, una vez por mes, con montos a ±10 % de su mediana. No cuentan
  // los pagos fijos ni las categorías que tienen uno (un préstamo o el colegio no son suscripciones), salvo la de
  // suscripciones, cuyos fijos se suman. Una clave con devoluciones o ingresos no cuenta.
  function suscripciones({movimientos, categorias, fijos, meses, hoy}) {
    const subs = new Set((categorias || []).filter(esSuscripciones).map(c => c.id));
    const conFijo = new Set((fijos || []).map(f => f.categoria).filter(id => !subs.has(id)));
    const ms = new Set(meses), porClave = new Map(), sucias = new Set();
    for (const m of movimientos || []) {
      if (!m || !ms.has(C().mesDe(m))) continue;
      const k = D().clave(m.nota);
      if (!k) continue;
      if (m.tipo === 'ingreso' || +m.monto <= 0) { sucias.add(k); continue; }
      if (!esGasto(m) || m.fijo || conFijo.has(m.categoria)) continue;
      if (!porClave.has(k)) porClave.set(k, []);
      porClave.get(k).push(m);
    }
    const lista = [], claves = [];
    for (const [k, xs] of porClave) {
      if (sucias.has(k)) continue;
      const porMes = new Map();
      for (const m of xs) porMes.set(C().mesDe(m), (porMes.get(C().mesDe(m)) || 0) + 1);
      if (porMes.size < 2 || [...porMes.values()].some(v => v > 1)) continue;
      const montos = xs.map(m => +m.monto), med = mediana(montos);
      if (montos.some(v => Math.abs(v - med) > med * 0.1)) continue;
      const ultimo = D().porFecha(xs)[0];
      lista.push({nombre: D().limpiar(ultimo.nota) || k, monto: centavos(+ultimo.monto)});
      claves.push(k);
    }
    const mesHoy = String(hoy || '').slice(0, 7);
    for (const f of fijos || []) {
      if (!f || !subs.has(f.categoria) || (f.hasta && mesHoy > f.hasta)) continue;
      const kf = D().clave(f.nombre), i = kf ? claves.findIndex(k => k.startsWith(kf) || kf.startsWith(k)) : -1;
      const item = {nombre: f.nombre, monto: centavos(+f.monto || 0)};
      if (i >= 0) { lista[i] = item; claves[i] = kf; } else { lista.push(item); claves.push(kf); }
    }
    if (!lista.length) return [];
    lista.sort((a, b) => b.monto - a.monto || a.nombre.localeCompare(b.nombre));
    const mensual = centavos(lista.reduce((s, x) => s + x.monto, 0));
    return [{tipo: 'suscripciones', n: lista.length, mensual, anual: centavos(mensual * 12), lista}];
  }

  // Compras pequeñas de día a día (hasta el 1 % del ingreso base o, sin ingreso, de los límites de día a día),
  // 4 o más del mismo comercio en los últimos 30 días. El ahorro es bajarlas a la mitad.
  function hormiga({movimientos, categorias, hoy, ingresoBase}) {
    const dia = (categorias || []).filter(c => c?.clase !== 'fijo');
    const base = +ingresoBase > 0 ? +ingresoBase : dia.reduce((s, c) => s + (+c.limite || 0), 0);
    if (!(base > 0) || !hoy) return [];
    const tope = base * 0.01, desde = fechaMas(hoy, -30), ids = new Set(dia.map(c => c.id)), porClave = new Map();
    for (const m of movimientos || []) {
      if (!esGasto(m) || m.fijo || !ids.has(m.categoria) || !(+m.monto > 0) || +m.monto > tope) continue;
      const f = String(m.fecha || '');
      if (f <= desde || f > hoy) continue;
      const k = D().clave(m.nota);
      if (!k) continue;
      if (!porClave.has(k)) porClave.set(k, []);
      porClave.get(k).push(m);
    }
    const out = [];
    for (const [k, xs] of porClave) {
      if (xs.length < 4) continue;
      const total = centavos(xs.reduce((s, m) => s + +m.monto, 0));
      out.push({tipo: 'hormiga', clave: k, nombre: D().limpiar(D().porFecha(xs)[0].nota) || k, n: xs.length, total, anual: centavos(total * 365 / 30 / 2)});
    }
    return out;
  }

  // El último mes cerrado contra el promedio de los hasta 3 anteriores: más de 1,5 veces y una diferencia de al menos
  // el 10 % del límite (mayor que 0).
  function disparos(categorias, resumenes) {
    if (resumenes.length < 2) return [];
    const [ultimo, ...previos] = resumenes, out = [];
    for (const c of categorias || []) {
      const lim = +c?.limite || 0;
      if (lim <= 0) continue;
      const ahora = centavos(+ultimo.porCategoria[c.id] || 0);
      const antes = centavos(previos.reduce((s, r) => s + (+r.porCategoria[c.id] || 0), 0) / previos.length);
      if (ahora > antes * 1.5 && ahora - antes >= lim * 0.1) out.push({tipo: 'disparo', categoria: c.id, nombre: c.nombre || c.id, antes, ahora, anual: centavos((ahora - antes) * 12)});
    }
    return out;
  }

  // apartados: ids de las categorías de gastos del año. Se gastan de golpe, así que no dicen «se pasa» ni «se disparó».
  function sugerencias({movimientos, categorias, fijos, cerrados, hoy, ingresoBase, apartados = []}) {
    const meses = (cerrados || []).slice(0, 3);
    if (!meses.length) return {items: [], meses: [], total3: 0, falta: 'Hace falta al menos un mes cerrado con movimientos para ver dónde recortar.'};
    const res = (cerrados || []).slice(0, 4).map(m => C().resumenMes(movimientos || [], m));
    const aparte = new Set(apartados), conLimite = (categorias || []).filter(c => !aparte.has(c?.id));
    const items = [...sobreLimite(conLimite, res.slice(0, 3)), ...suscripciones({movimientos, categorias, fijos, meses, hoy}),
      ...hormiga({movimientos, categorias, hoy, ingresoBase})];
    // Una categoría que se pasa del límite y además se disparó sale una sola vez: la de más ahorro.
    for (const d of disparos(conLimite, res)) {
      const i = items.findIndex(x => x.tipo === 'limite' && x.categoria === d.categoria);
      if (i < 0) items.push(d); else if (d.anual > items[i].anual) items[i] = d;
    }
    items.sort((a, b) => b.anual - a.anual);
    const top = items.slice(0, 5);
    return {items: top, meses, total3: centavos(top.slice(0, 3).reduce((s, x) => s + x.anual, 0)), falta: null};
  }

  const api = {sugerencias};
  root.Recortes = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
