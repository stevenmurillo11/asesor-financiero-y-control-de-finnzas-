// "Puedes gastar hoy", avisos por categoría y el consejo del día. Sin dependencias fuera de Calculos.
(function (root) {
  const C = () => root.Calculos || (typeof require !== 'undefined' ? require('./calculos.js') : null);
  const diasDelMes = mes => new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5, 7), 0)).getUTCDate();
  // Todo lo que no está marcado como fijo cuenta como día a día (también una clase mal escrita).
  const esDia = c => c.clase !== 'fijo';

  // Gastos del mes que cuentan contra los límites: con fecha válida y no pagados con un apartado.
  const gastosDelMes = (movimientos, mes) => (movimientos || []).filter(m =>
    m.tipo === 'gasto' && !m.apartado && C().fechaValida(m.fecha) && C().mesDe(m) === mes);

  // Margen del día a día del mes. Quien empieza a mitad de mes (sin gastos del día a día anotados antes
  // de su inicio) tiene el margen de los días que le quedan; si ya hay gastos de antes (de extractos), el mes cuenta entero.
  function margen({categorias, movimientos, mes, inicio}) {
    const {centavos} = C(), dm = diasDelMes(mes);
    const delDia = new Set(categorias.filter(esDia).map(c => c.id));
    const suma = categorias.filter(esDia).reduce((s, c) => s + (+c.limite || 0), 0);
    let margenMes = centavos(suma), desdeDia = null;
    const aMitad = typeof inicio === 'string' && C().fechaValida(inicio) && inicio.slice(0, 7) === mes && +inicio.slice(8, 10) > 1;
    if (aMitad && !gastosDelMes(movimientos, mes).some(m => delDia.has(m.categoria) && m.fecha < inicio)) {
      desdeDia = +inicio.slice(8, 10);
      margenMes = centavos(suma * (dm - desdeDia + 1) / dm);
    }
    return {margenMes, desdeDia, delDia};
  }

  function puedesGastarHoy({categorias = [], movimientos = [], hoy, inicio}) {
    const {centavos} = C(), mes = hoy.slice(0, 7), dm = diasDelMes(mes), dia = +hoy.slice(8, 10);
    const {margenMes, desdeDia, delDia} = margen({categorias, movimientos, mes, inicio});
    let gastadoMes = 0, gastadoHoy = 0;
    const porCategoria = {};
    for (const m of gastosDelMes(movimientos, mes)) {
      if (!delDia.has(m.categoria)) continue;
      const v = +m.monto || 0;
      gastadoMes += v; if (m.fecha === hoy) gastadoHoy += v;
      porCategoria[m.categoria] = centavos((porCategoria[m.categoria] || 0) + v);
    }
    gastadoMes = centavos(gastadoMes); gastadoHoy = centavos(gastadoHoy);
    const gastadoAntes = centavos(gastadoMes - gastadoHoy), diasQuedan = dm - dia + 1;
    const baseHoy = Math.max(0, centavos((margenMes - gastadoAntes) / diasQuedan));
    const quedaMes = centavos(margenMes - gastadoMes);
    return {margenMes, gastadoMes, gastadoAntes, gastadoHoy, diasQuedan, baseHoy, hoyQueda: centavos(baseHoy - gastadoHoy),
      quedaMes, pasadoMes: quedaMes < 0, desdeDia, porCategoria};
  }

  // Cuánto puede pasarse sin que salga el rojo: config.toleranciaAviso, o 25 veces la unidad de la moneda
  // (25 dólares, 250 pesos mexicanos, 25.000 pesos colombianos). Pasarse por centavos no es una emergencia.
  const D = () => root.Dinero || (typeof require !== 'undefined' ? require('./dinero.js') : null);
  function tolerancia(cfg) {
    const t = cfg?.toleranciaAviso;
    if (typeof t === 'number' && t >= 0) return t;
    return 25 * (D().infoMoneda(cfg?.moneda || 'USD').unidad || 1);
  }

  // Rojo solo si el exceso pasa la tolerancia. Pasado por menos: el día a día queda en alerta; un fijo (que suele
  // quedar justo en su límite) no avisa.
  const nivel = (pct, fijo, exceso, tol) => exceso > tol ? 'pasado' : pct > 100 ? (fijo ? null : 'alerta')
    : fijo ? null : pct >= 80 ? 'alerta' : pct >= 70 ? 'nota' : null;

  // Color de la barra de una categoría con la misma regla: 'over' (rojo), 'warn' (ámbar) o ''.
  function nivelBarra(gastado, limite, tol = 0) {
    if (!(+limite > 0)) return '';
    if (gastado - limite > tol) return 'over';
    return Math.max(0, gastado) / limite * 100 >= 80 ? 'warn' : '';
  }

  function avisos({categorias = [], movimientos = [], mes, inicio, tolerancia: tol = 0}) {
    const {centavos} = C(), gastado = {};
    for (const m of gastosDelMes(movimientos, mes)) gastado[m.categoria] = (gastado[m.categoria] || 0) + (+m.monto || 0);
    const filas = categorias.filter(c => +c.limite > 0).map(c => ({id: c.id, nombre: c.nombre, gastado: centavos(gastado[c.id] || 0), limite: +c.limite, fijo: !esDia(c)}));
    const dia = categorias.filter(esDia);
    const limDia = margen({categorias, movimientos, mes, inicio}).margenMes;
    if (limDia > 0) filas.push({id: '_dia', nombre: 'Día a día', gastado: centavos(dia.reduce((s, c) => s + (gastado[c.id] || 0), 0)), limite: limDia, fijo: false});
    return filas.map(f => ({...f, pct: f.gastado / f.limite * 100})).map(({fijo, ...f}) => ({...f, nivel: nivel(f.pct, fijo, f.gastado - f.limite, tol)}))
      .filter(f => f.nivel).sort((a, b) => b.pct - a.pct);
  }

  function debeMostrarPantalla({insistencia, hayPasado, hoy, vistoEl}) {
    if (!hayPasado || insistencia === 'suave') return false;
    return insistencia === 'muy' ? true : vistoEl !== hoy;
  }

  function consejo({ritmo, categorias = [], fmt}) {
    if (ritmo.pasadoMes) return `Ya no queda margen este mes: cada gasto que no sea necesario aumenta los ${fmt(-ritmo.quedaMes)} de más.`;
    const holgura = c => (+c.limite || 0) - ((ritmo.porCategoria || {})[c.id] || 0);
    const mejor = categorias.filter(esDia).sort((a, b) => holgura(b) - holgura(a))[0];
    return `Para no pasarte del total, gasta máximo ${fmt(ritmo.quedaMes / ritmo.diasQuedan)} por día.` + (mejor ? ` Donde más margen te queda: ${mejor.nombre}.` : '');
  }

  const api = {puedesGastarHoy, avisos, debeMostrarPantalla, consejo, tolerancia, nivelBarra};
  root.Ritmo = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
