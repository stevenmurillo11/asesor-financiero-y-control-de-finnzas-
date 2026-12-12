// Desglose de los gastos: descripciones del banco legibles, movimientos de un grupo, categoría o búsqueda,
// y juntarlos por comercio. Sin dependencias fuera de Calculos: lo usan la página y las pruebas de Node.
(function (root) {
  const C = () => root.Calculos || (typeof require !== 'undefined' ? require('./calculos.js') : null);
  const t = k => (root.Textos || require('./textos.js')).t(k);
  const centavos = n => Math.round(n * 100) / 100;
  const MENORES = new Set(['a', 'al', 'con', 'de', 'del', 'e', 'el', 'en', 'la', 'las', 'lo', 'los', 'o', 'para', 'por', 'u', 'y']);
  const sinTildes = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  // Un código del banco al final: 3 o más cifras, o letras y cifras mezcladas de 5 o más caracteres.
  const esCodigo = t => /^\d{3,}$/.test(t) || (t.length >= 5 && /^[a-z0-9]+$/i.test(t) && /\d/.test(t) && /[a-z]/i.test(t));

  function tipoTitulo(palabra, i) {
    const w = palabra.toLowerCase();
    if (/^[^aeiouáéíóú\d]{2,3}$/i.test(w) && /^\p{L}+$/u.test(w)) return w.toUpperCase();   // siglas sin vocales: QR
    if (i > 0 && MENORES.has(w)) return w;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }

  // Cómo se muestra una descripción. El texto guardado no cambia.
  function limpiar(nota) {
    let s = String(nota ?? '').replace(/[*_]+/g, ' ').replace(/(\p{L})\/(\p{L})/gu, '$1 $2').replace(/\s+/g, ' ').trim();
    if (!/[\p{L}\d]/u.test(s)) return '';
    let t = s.split(' ');
    while (t.length > 1 && esCodigo(t[t.length - 1])) t.pop();
    const letras = t.join('').match(/\p{L}/gu) || [];
    const mayus = letras.filter(c => c === c.toUpperCase() && c !== c.toLowerCase()).length;
    if (letras.length >= 3 && mayus / letras.length > .6) return t.map(tipoTitulo).join(' ');
    s = t.join(' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  const normal = s => sinTildes(String(s ?? '').toLowerCase()).replace(/[^a-z0-9]+/g, ' ').trim();

  // Clave para juntar compras del mismo comercio: sin cifras, tildes ni mayúsculas.
  function clave(nota) {
    return normal(limpiar(nota)).replace(/\d+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  const tipoDe = m => m.tipo === 'ingreso' || m.tipo === 'ahorro' ? m.tipo : 'gasto';

  // Los movimientos que piden: de ciertos meses, categorías y tipos, y que contengan un texto.
  function filtrar({movimientos = [], meses = null, categorias = null, texto = '', tipos = ['gasto']} = {}) {
    const ms = meses ? new Set(meses) : null, cs = categorias ? new Set(categorias) : null, ts = new Set(tipos);
    const q = normal(texto);
    return movimientos.filter(m => {
      if (!m || !ts.has(tipoDe(m))) return false;
      if (ms && !ms.has(C().mesDe(m))) return false;
      if (cs && !cs.has(m.categoria || 'otros')) return false;
      if (q && !(normal(m.nota) + ' ' + normal(limpiar(m.nota))).includes(q)) return false;
      return true;
    });
  }

  const total = lista => centavos(lista.reduce((s, m) => s + (+m.monto || 0), 0));
  const porFecha = lista => [...lista].sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')) || String(b.creado || '').localeCompare(String(a.creado || '')));

  // Junta por comercio: nombre, cuántas veces, total y la fecha más nueva; del mayor total al menor.
  function porComercio(lista) {
    const grupos = new Map();
    for (const m of porFecha(lista)) {
      const k = clave(m.nota);
      if (!grupos.has(k)) grupos.set(k, {clave: k, nombre: limpiar(m.nota) || t('desglose.sinDescripcion'), movs: []});
      grupos.get(k).movs.push(m);
    }
    return [...grupos.values()].map(g => ({...g, n: g.movs.length, total: total(g.movs), ultima: g.movs[0].fecha || ''}))
      .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre));
  }

  const api = {limpiar, clave, filtrar, porComercio, porFecha, total};
  root.Desglose = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
