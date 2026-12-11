// Días por anotar, racha de días anotados y cómo escribir una lista de fechas. Sin dependencias fuera de Calculos.
(function (root) {
  const C = () => root.Calculos || (typeof require !== 'undefined' ? require('./calculos.js') : null);
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const mover = (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  const esPropio = m => !m.ejemplo && (!m.origen || ['manual', 'voz', 'foto'].includes(m.origen));

  // Un día está listo si la persona lo cerró o anotó algo propio con esa fecha.
  function listos(diasDocs, movimientos) {
    const set = new Set();
    for (const doc of Object.values(diasDocs || {})) for (const [f, e] of Object.entries(doc || {})) if (e === 'listo') set.add(f);
    for (const m of movimientos || []) if (esPropio(m) && C().fechaValida(m.fecha)) set.add(m.fecha);
    return set;
  }

  // Un mes confirmado (lo cerró la persona o se cargó de sus extractos) ya está completo.
  const confirmados = mesesDocs => new Set(Object.entries(mesesDocs || {}).filter(([, d]) => d?.confirmado).map(([m]) => m));

  function diasPendientes({inicio, hoy, diasDocs, movimientos, mesesDocs}) {
    const fechas = [], sinRecuerdo = [];
    if (!C().fechaValida(inicio) || inicio >= hoy) return {fechas, sinRecuerdo};
    const ok = listos(diasDocs, movimientos), conf = confirmados(mesesDocs);
    for (let f = inicio; f < hoy; f = mover(f, 1)) {
      if (ok.has(f) || conf.has(f.slice(0, 7))) continue;
      fechas.push(f);
      if ((diasDocs?.[f.slice(0, 7)] || {})[f] === 'sin-recuerdo') sinRecuerdo.push(f);
    }
    return {fechas, sinRecuerdo};
  }

  function racha({inicio, hoy, diasDocs, movimientos, mesesDocs}) {
    if (!C().fechaValida(inicio)) return 0;
    const ok = listos(diasDocs, movimientos), conf = confirmados(mesesDocs), listo = f => ok.has(f) || conf.has(f.slice(0, 7));
    let n = listo(hoy) && hoy >= inicio ? 1 : 0;
    for (let f = mover(hoy, -1); f >= inicio && listo(f); f = mover(f, -1)) n++;
    return n;
  }

  function rangos(fechas) {
    const fs = [...new Set(fechas || [])].sort(), tramos = [];
    for (const f of fs) {
      const t = tramos[tramos.length - 1];
      if (t && mover(t[1], 1) === f) t[1] = f; else tramos.push([f, f]);
    }
    const dia = f => +f.slice(8, 10), mes = f => MES[+f.slice(5, 7) - 1];
    const txt = tramos.map(([a, b]) => a === b ? `${dia(a)} ${mes(a)}` : a.slice(0, 7) === b.slice(0, 7) ? `${dia(a)} al ${dia(b)} ${mes(b)}` : `${dia(a)} ${mes(a)} al ${dia(b)} ${mes(b)}`);
    return txt.length < 2 ? txt.join('') : txt.slice(0, -1).join(', ') + ' y ' + txt[txt.length - 1];
  }

  const api = {esPropio, diasPendientes, racha, rangos};
  root.Dias = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
