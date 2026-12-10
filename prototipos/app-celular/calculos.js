// Cuentas del mes y del historial. Sin dependencias: lo usan la página y las pruebas de Node.
(function (root) {
  const centavos = n => Math.round(n * 100) / 100;
  const pad = n => String(n).padStart(2, '0');

  // El mes al que cuenta un movimiento: el que trae, o el de su fecha.
  function mesDe(g) {
    return /^\d{4}-\d{2}$/.test(g?.mes || '') ? g.mes : String(g?.fecha || '').slice(0, 7);
  }

  // Lo que entró, salió y fue al ahorro en un mes. Un tipo desconocido cuenta como gasto.
  function resumenMes(gastos, mes) {
    let entro = 0, salio = 0, ahorro = 0, n = 0;
    const porCategoria = {};
    for (const g of gastos) {
      if (mesDe(g) !== mes) continue;
      const m = +g.monto || 0;
      n++;
      if (g.tipo === 'ingreso') entro += m;
      else if (g.tipo === 'ahorro') ahorro += m;
      else {
        salio += m;
        const c = g.categoria || 'otros';
        porCategoria[c] = centavos((porCategoria[c] || 0) + m);
      }
    }
    entro = centavos(entro); salio = centavos(salio); ahorro = centavos(ahorro);
    const resultado = centavos(entro - salio);
    return {mes, entro, salio, ahorro, resultado, tasa: entro > 0 ? resultado / entro : null, porCategoria, n};
  }

  // Meses con movimientos más el actual, del más nuevo al más viejo.
  function listaMeses(gastos, mesActual) {
    const s = new Set(gastos.map(mesDe).filter(m => /^\d{4}-\d{2}$/.test(m)));
    s.add(mesActual);
    return [...s].sort().reverse();
  }

  function resumenPeriodo(resumenes) {
    const t = {entro: 0, salio: 0, ahorro: 0, resultado: 0};
    for (const r of resumenes) for (const k in t) t[k] += r[k];
    for (const k in t) t[k] = centavos(t[k]);
    return t;
  }

  // Pagos fijos del mes de hoy cuyo día ya llegó y que todavía no se anotaron.
  function fijosPendientes(fijos, mes, hoy, anotados) {
    if (String(hoy).slice(0, 7) !== mes) return [];
    const [y, m] = mes.split('-').map(Number);
    const ultimo = new Date(y, m, 0).getDate();
    const ya = new Set(anotados || []);
    const out = [];
    for (const f of fijos || []) {
      if (!f || ya.has(f.id) || (f.hasta && mes > f.hasta)) continue;
      const dia = Math.min(Math.max(1, +f.dia || 1), ultimo);
      const fecha = `${mes}-${pad(dia)}`;
      if (hoy < fecha) continue;
      out.push({id: `fijo-${f.id}-${mes}`, monto: +f.monto || 0, tipo: 'gasto', categoria: f.categoria, nota: f.nombre, fecha, mes, origen: 'fijo', fijo: f.id});
    }
    return out;
  }

  function estadoMes(mes, mesActual, mesDoc) {
    if (mes === mesActual) return 'en-curso';
    return mesDoc?.confirmado ? 'confirmado' : 'sin-confirmar';
  }

  const api = {mesDe, resumenMes, listaMeses, resumenPeriodo, fijosPendientes, estadoMes};
  root.Calculos = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
