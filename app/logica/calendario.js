// Fechas de sueldo, lo que viene en los próximos días y la cuadrícula del calendario. Solo usa Textos, para el
// nombre de un sueldo que no tiene nombre.
// Las fechas se manejan en UTC a mediodía para no correr días por la zona horaria.
(function (root) {
  const sueldo = () => (root.Textos || require('./textos.js')).t('mas.sueldo.nombre.v');
  const D = f => new Date(f + 'T12:00:00Z');
  const S = d => d.toISOString().slice(0, 10);
  const mover = (f, n) => { const d = D(f); d.setUTCDate(d.getUTCDate() + n); return S(d); };
  const entre = (a, b) => Math.round((D(b) - D(a)) / 864e5);
  const pad = n => String(n).padStart(2, '0');
  const diasDelMes = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m de 1 a 12
  const fechaValida = f => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f) && !isNaN(D(f)) && S(D(f)) === f;

  // Fechas del día `dia` de cada mes entre desde y hasta (si el mes es más corto, su último día).
  function porDiaDelMes(diasMes, desde, hasta) {
    const out = [];
    let y = +desde.slice(0, 4), m = +desde.slice(5, 7);
    while (`${y}-${pad(m)}` <= hasta.slice(0, 7)) {
      for (const d of diasMes) {
        const f = `${y}-${pad(m)}-${pad(Math.min(d, diasDelMes(y, m)))}`;
        if (f >= desde && f <= hasta) out.push(f);
      }
      if (++m > 12) { m = 1; y++; }
    }
    return [...new Set(out)].sort();
  }

  function fechasSueldo(ingreso, desde, hasta) {
    if (!ingreso || !fechaValida(desde) || !fechaValida(hasta) || desde > hasta) return [];
    const ancla = fechaValida(ingreso.ancla) ? ingreso.ancla : null;
    const f = ingreso.frecuencia;
    if (f === 'mensual') return ancla ? porDiaDelMes([+ancla.slice(8, 10)], desde, hasta) : [];
    if (f === 'quincenal') return porDiaDelMes((ingreso.dias || []).map(Number).filter(d => d >= 1 && d <= 31), desde, hasta);
    const paso = f === 'cada-2-semanas' ? 14 : f === 'semanal' ? 7 : 0;
    if (!paso || !ancla) return [];
    const out = [];
    for (let x = mover(ancla, Math.ceil(entre(ancla, desde) / paso) * paso); x <= hasta; x = mover(x, paso)) out.push(x);
    return out;
  }

  function esPagoExtra(ingreso, fecha) {
    if (ingreso?.frecuencia !== 'cada-2-semanas') return false;
    const delMes = fechasSueldo(ingreso, fecha.slice(0, 8) + '01', fecha);
    return delMes.length >= 3 && delMes[2] === fecha;
  }

  const parecido = (m, esperado) => m > 0 && (!(esperado > 0) || Math.abs(m - esperado) <= esperado * .2);

  function sueldosPorConfirmar({ingresos = [], hoy, inicio, movimientos = []}) {
    const out = [];
    for (const ing of ingresos) {
      const desde = [inicio, mover(hoy, -31), ing.ancla].filter(fechaValida).sort().pop() || hoy;
      const hechos = new Set(movimientos.filter(m => m.tipo === 'ingreso' && m.sueldo === ing.id).map(m => m.sueldoFecha));
      // Un ingreso anotado de otra forma (a mano, por voz, del extracto) cuenta si es de un monto parecido y cerca de la
      // fecha. Cada ingreso confirma una sola fecha, para que un pago semanal no se dé por recibido dos veces.
      const sueltos = movimientos.filter(m => m?.tipo === 'ingreso' && !m.sueldo && fechaValida(m.fecha) && parecido(+m.monto, +ing.monto));
      const usados = new Set();
      for (const fecha of fechasSueldo(ing, desde, hoy)) {
        if (hechos.has(fecha)) continue;
        const m = sueltos.find(x => !usados.has(x) && Math.abs(entre(fecha, x.fecha)) <= 4);
        if (m) { usados.add(m); continue; }
        out.push({ingreso: ing, fecha, monto: +ing.monto || 0, extra: esPagoExtra(ing, fecha)});
      }
    }
    return out.sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  // ¿Ya está anotado este ingreso? Uno de monto parecido (±20 %) a 4 días o menos. Sirve para no anotar el sueldo dos veces.
  function ingresoRepetido({movimientos = [], monto, fecha}) {
    if (!fechaValida(fecha) || !(+monto > 0)) return null;
    return movimientos.find(m => m?.tipo === 'ingreso' && fechaValida(m.fecha) && parecido(+monto, +m.monto) && Math.abs(entre(fecha, m.fecha)) <= 4) || null;
  }

  function proximos({cfg, hoy, dias = 14}) {
    const hasta = mover(hoy, dias - 1), out = [];
    for (const fj of cfg?.fijos || [])
      for (const fecha of porDiaDelMes([+fj.dia || 1], hoy, hasta)) out.push({fecha, tipo: 'fijo', nombre: fj.nombre, monto: +fj.monto || 0});
    for (const ing of cfg?.ingresos || [])
      for (const fecha of fechasSueldo(ing, hoy, hasta)) out.push({fecha, tipo: 'sueldo', nombre: ing.nombre || sueldo(), monto: +ing.monto || 0});
    const orden = {sueldo: 0, fijo: 1};
    return out.sort((a, b) => a.fecha.localeCompare(b.fecha) || orden[a.tipo] - orden[b.tipo]);
  }

  function semanas(mes) {
    const y = +mes.slice(0, 4), m = +mes.slice(5, 7), n = diasDelMes(y, m);
    const primero = (new Date(Date.UTC(y, m - 1, 1, 12)).getUTCDay() + 6) % 7; // lunes = 0
    const celdas = Array(primero).fill(null).concat(Array.from({length: n}, (_, i) => i + 1));
    while (celdas.length % 7) celdas.push(null);
    const out = [];
    for (let i = 0; i < celdas.length; i += 7) out.push(celdas.slice(i, i + 7));
    return out;
  }

  const api = {fechasSueldo, esPagoExtra, sueldosPorConfirmar, ingresoRepetido, proximos, semanas};
  root.Calendario = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
