// Cuentas del mes y del historial. Sin dependencias: lo usan la página y las pruebas de Node.
(function (root) {
  const centavos = n => Math.round(n * 100) / 100;
  const pad = n => String(n).padStart(2, '0');
  const MES_OK = /^\d{4}-(0[1-9]|1[0-2])$/;
  const esMes = m => MES_OK.test(m || '');

  // AAAA-MM-DD que existe en el calendario.
  function fechaValida(f) {
    if (typeof f !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
    const d = new Date(f + 'T12:00:00Z');
    return !isNaN(d) && d.toISOString().slice(0, 10) === f;
  }

  // n meses después (o antes, si n es negativo) de un AAAA-MM.
  function sumarMes(mes, n) {
    const [y, m] = mes.split('-').map(Number), t = y * 12 + (m - 1) + n;
    return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`;
  }

  // El mes al que cuenta un movimiento: el que trae, o el de su fecha. '' si ninguno es un mes posible.
  function mesDe(g) {
    if (esMes(g?.mes)) return g.mes;
    const m = String(g?.fecha || '').slice(0, 7);
    return esMes(m) ? m : '';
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

  // Meses con movimientos, los meses guardados hasta hoy y el actual, del más nuevo al más viejo.
  function listaMeses(gastos, mesActual, guardados = []) {
    const s = new Set(gastos.map(mesDe).filter(esMes));
    for (const m of guardados) if (esMes(m) && m <= mesActual) s.add(m);
    s.add(mesActual);
    return [...s].sort().reverse();
  }

  function resumenPeriodo(resumenes) {
    const t = {entro: 0, salio: 0, ahorro: 0, resultado: 0};
    for (const r of resumenes) for (const k in t) t[k] += r[k];
    for (const k in t) t[k] = centavos(t[k]);
    return t;
  }

  // Pagos fijos de un mes que todavía no se anotaron: en el mes de hoy, los que ya llegaron a su día;
  // en un mes ya pasado, todos los que tocaban.
  function fijosPendientes(fijos, mes, hoy, anotados) {
    const mesHoy = String(hoy).slice(0, 7);
    if (!esMes(mes) || mes > mesHoy) return [];
    const [y, m] = mes.split('-').map(Number);
    const ultimo = new Date(y, m, 0).getDate();
    if (mes < mesHoy) hoy = `${mes}-${pad(ultimo)}`;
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

  // Meses en los que hay que crear el mes o anotar pagos fijos: desde el último mes guardado
  // (así se completa el que quedó a medias y los que la página no vio) hasta hoy, sin los
  // confirmados y sin ir más de 12 meses atrás.
  function mesesPorMantener(mesesDocs, mesActual) {
    const guardados = Object.keys(mesesDocs || {}).filter(m => esMes(m) && m <= mesActual).sort();
    let desde = guardados.length ? guardados[guardados.length - 1] : mesActual;
    const tope = sumarMes(mesActual, -11);
    if (desde < tope) desde = tope;
    const out = [];
    for (let m = desde; m <= mesActual; m = sumarMes(m, 1)) if (!mesesDocs?.[m]?.confirmado) out.push(m);
    return out;
  }

  function estadoMes(mes, mesActual, mesDoc) {
    if (mes === mesActual) return 'en-curso';
    return mesDoc?.confirmado ? 'confirmado' : 'sin-confirmar';
  }

  // Lo que deja un mes normal cada sueldo configurado, según cada cuánto llega. Un sueldo cada 2 semanas trae 2 pagos en
  // un mes normal (dos meses al año traen 3: ese pago extra se reparte aparte) y uno semanal, 4.
  const VECES_AL_MES = {mensual: 1, quincenal: 2, 'cada-2-semanas': 2, semanal: 4};
  function ingresoMensual(ingresos) {
    return centavos((ingresos || []).reduce((s, x) => s + (+x?.monto || 0) * (VECES_AL_MES[x?.frecuencia] || 0), 0));
  }

  // ¿Cuadra el presupuesto? La suma de los límites contra lo que entra en un mes normal: los sueldos configurados o, si no hay,
  // el mes cerrado más bajo que tuvo ingresos (la regla del método para ingresos variables). queda es null si no se sabe cuánto entra.
  function cuadre({categorias, ingresos, resumenes}) {
    const limites = centavos((categorias || []).reduce((s, c) => s + (+c?.limite || 0), 0));
    let entra = ingresoMensual(ingresos), fuente = entra > 0 ? 'sueldos' : null;
    if (!fuente) {
      const con = (resumenes || []).filter(r => r?.entro > 0);
      if (con.length) { entra = centavos(Math.min(...con.map(r => r.entro))); fuente = 'historial'; }
    }
    return {limites, entra, fuente, queda: fuente ? centavos(entra - limites) : null};
  }

  const api = {centavos, ingresoMensual, cuadre, mesDe, fechaValida, resumenMes, listaMeses, resumenPeriodo, fijosPendientes, mesesPorMantener, estadoMes};
  root.Calculos = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
