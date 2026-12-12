// El plan de la pestaña Ayuda: cuánto deja un mes normal, en qué etapa del ahorro está la persona, cómo repartir
// lo que queda y los sueldos extra. Son las reglas de skills/presupuesto/references/metodo.md e inversion.md.
// Sin dependencias fuera de Calculos, Calendario, Grupos y Textos: lo usan la página y las pruebas de Node.
(function (root) {
  const dep = (nombre, archivo) => root[nombre] || (typeof require !== 'undefined' ? require(archivo) : null);
  const C = () => dep('Calculos', './calculos.js');
  const aCent = n => Math.round((+n || 0) * 100);
  const deCent = c => c / 100;
  const centavos = n => deCent(aCent(n));
  const sinTildes = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const fechaMas = (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  // Un mes normal: sin el tercer pago que traen dos meses al año los sueldos cada 2 semanas.
  const PAGOS_NORMALES = {mensual: 1, quincenal: 2, 'cada-2-semanas': 2, semanal: 4};
  const ingresoNormal = ingresos => C().ingresoMensual(ingresos);

  // Con qué ingreso se arma el plan. Con sueldos, el mes normal; sin sueldos, el mes cerrado más bajo (la regla del
  // método para ingresos variables). Al lado, el promedio real de los meses cerrados que tuvieron ingresos.
  function baseIngreso({ingresos, resumenes}) {
    const con = (resumenes || []).slice(0, 6).filter(r => r?.entro > 0);
    const promedio = con.length ? centavos(con.reduce((s, r) => s + r.entro, 0) / con.length) : null;
    const meses = con.map(r => r.mes);
    const sueldos = ingresoNormal(ingresos);
    if (sueldos > 0) return {normal: sueldos, fuente: 'sueldos', mesBajo: null, promedio, meses};
    if (!con.length) return {normal: null, fuente: null, mesBajo: null, promedio: null, meses: []};
    const bajo = con.reduce((a, r) => (r.entro < a.entro ? r : a));
    return {normal: bajo.entro, fuente: 'mes-bajo', mesBajo: bajo.mes, promedio, meses};
  }

  // Lo que de verdad quedó (entró − salió) en los 3 meses cerrados más nuevos con movimientos.
  function quedoReal(resumenes) {
    const rs = (resumenes || []).filter(r => r?.n > 0).slice(0, 3);
    if (!rs.length) return null;
    const res = rs.reduce((s, r) => s + (+r.resultado || 0), 0), entro = rs.reduce((s, r) => s + (+r.entro || 0), 0);
    return {promedio: centavos(res / rs.length), tasa: entro > 0 ? Math.round(res / entro * 10000) / 10000 : null, meses: rs.map(r => r.mes)};
  }

  // Necesidad, gusto o apartado (gastos del año). El bloque que mandó el asesor manda; si no hay, se aproxima.
  const BLOQUES = new Set(['necesidad', 'gusto', 'apartado']);
  function bloqueDe(cat) {
    if (BLOQUES.has(cat?.bloque)) return cat.bloque;
    if (dep('Grupos', './grupos.js').de(cat) === 'gustos') return 'gusto';
    if (/\b(ano|anos|anual|anuales|unico|unicos|year|years|yearly|annual|annually)\b|\bone[- ]time\b/.test(sinTildes(cat?.nombre))) return 'apartado';
    return 'necesidad';
  }
  function necesidades(categorias) {
    const porBloque = {necesidad: 0, gusto: 0, apartado: 0};
    let aprox = false;
    for (const c of categorias || []) {
      if (!BLOQUES.has(c?.bloque)) aprox = true;
      porBloque[bloqueDe(c)] += aCent(c?.limite);
    }
    for (const k in porBloque) porBloque[k] = deCent(porBloque[k]);
    return {total: porBloque.necesidad, aprox, porBloque};
  }

  // ¿Es una deuda cara? true, false o null si falta la tasa para saberlo.
  function esCara(d) {
    if (!(+d?.saldo > 0)) return false;
    if (d.tipo === 'tarjeta') return d.pagaTotal !== true;
    if (d.tipo === 'consumo' || d.tipo === 'informal') return true;
    if (d.tasa == null || d.tasa === '' || !Number.isFinite(+d.tasa)) return null;
    return +d.tasa >= 15;
  }

  // El ahorro que contestó más lo que mandó a su ahorro después de esa fecha.
  function ahorroActual(plan, movimientos) {
    if (plan?.ahorro == null || !Number.isFinite(+plan.ahorro)) return null;
    let c = aCent(plan.ahorro);
    for (const m of movimientos || []) if (m?.tipo === 'ahorro' && (!plan.ahorroFecha || String(m.fecha || '') > plan.ahorroFecha)) c += aCent(m.monto);
    return deCent(c);
  }

  // La etapa del método (sección 3): 1 mini fondo, 2 deudas caras, 3 fondo completo, 4 invertir.
  function etapa({ahorro, N, deudas, ingresoFijo, dependientes, otroIngreso}) {
    const lista = (deudas || []).filter(d => +d?.saldo > 0);
    const caras = lista.filter(d => esCara(d) === true), sinTasa = lista.filter(d => esCara(d) === null);
    const objetivoMeses = !ingresoFijo || dependientes === true || otroIngreso !== true ? 6 : 3;
    const n = aCent(N), objetivo = deCent(n * objetivoMeses);
    const out = {paso: null, provisional: sinTasa.length > 0, objetivoMeses, objetivo, falta: 0, deudaCara: null, sinTasa};
    if (ahorro == null || !Number.isFinite(+ahorro)) return out;
    const a = aCent(ahorro);
    if (a < n) return {...out, paso: 1, provisional: false, falta: deCent(n - a)};
    if (caras.length) {
      const deudaCara = [...caras].sort((x, y) => (+y.tasa || -1) - (+x.tasa || -1) || (+x.saldo - +y.saldo))[0];
      return {...out, paso: 2, falta: deCent(caras.reduce((s, d) => s + aCent(d.saldo), 0)), deudaCara};
    }
    if (a < n * objetivoMeses) return {...out, paso: 3, falta: deCent(n * objetivoMeses - a)};
    return {...out, paso: 4};
  }

  // Cómo se parte lo que va a invertir: fondos indexados de acciones y renta fija (inversion.md).
  const ACCIONES = {conservador: 0.35, moderado: 0.6, arriesgado: 0.85};
  function mezcla(perfil, fondoCompleto) {
    const porDefecto = !ACCIONES[perfil];
    let p = porDefecto ? 'moderado' : perfil, ajustado = false;
    if (p === 'arriesgado' && !fondoCompleto) { p = 'moderado'; ajustado = true; }
    return {perfil: p, acciones: ACCIONES[p], ajustado, porDefecto};
  }

  // Cuánto va a cada lado este mes, en centavos enteros para que las partes sumen exacto.
  function reparto({paso, S, perfil}) {
    if (![1, 2, 3, 4].includes(paso)) return null;
    const s = Math.max(0, aCent(S));
    let fondo = 0, deuda = 0, invertir = 0;
    if (paso === 1) fondo = s;
    else if (paso === 2) deuda = s;
    else if (paso === 3) { fondo = Math.round(s * 0.7); invertir = s - fondo; }
    else invertir = s;
    const mz = mezcla(perfil, paso === 4), acciones = Math.round(invertir * mz.acciones);
    return {fondo: deCent(fondo), deuda: deCent(deuda), invertir: deCent(invertir), acciones: deCent(acciones), rentaFija: deCent(invertir - acciones), mezcla: mz};
  }

  // Los sueldos extra (tercer pago del mes) que vienen: 50 % a la etapa, 20 % a gastos del año o metas, 30 % libre.
  function sueldosExtra({ingresos, hoy, dias = 365}) {
    const K = dep('Calendario', './calendario.js'), hasta = fechaMas(hoy, dias), out = [];
    for (const ing of ingresos || []) {
      if (ing?.frecuencia !== 'cada-2-semanas') continue;
      for (const fecha of K.fechasSueldo(ing, hoy, hasta)) {
        if (!K.esPagoExtra(ing, fecha)) continue;
        const m = aCent(ing.monto), etapaC = Math.round(m * 0.5), anual = Math.round(m * 0.2);
        out.push({fecha, nombre: ing.nombre || dep('Textos', './textos.js').t('mas.sueldo.nombre.v'), monto: deCent(m), etapa: deCent(etapaC), anual: deCent(anual), libre: deCent(m - etapaC - anual)});
      }
    }
    return out.sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  // Meses para juntar lo que falta con el aporte del mes (sin intereses); null si no hay aporte.
  const tiempo = (falta, aporte) => (+falta <= 0 ? 0 : +aporte > 0 ? Math.ceil(+falta / +aporte) : null);

  // Lo que suman aportes iguales al final de cada año, a una tasa anual supuesta.
  const proyeccion = (anual, anos = 10, tasa = 0.05) => Math.round(+anual * ((Math.pow(1 + tasa, anos) - 1) / tasa));

  // Pagos fijos que parecen préstamos, para preguntar si lo son. No repite los que ya están en las deudas.
  const PRESTAMO = /prestamo|credito|cuota|tarjeta|hipoteca|financ|loan|deuda|carro|auto|moto|vehic/;
  const NO_PRESTAMO = /seguro|gasolina|combustible|parque|peaje|lavado|mantenimiento/;
  function tipoSugerido(t) {
    if (/tarjeta/.test(t)) return 'tarjeta';
    if (/hipoteca|vivienda/.test(t)) return 'vivienda';
    if (/carro|auto|moto|vehic/.test(t)) return 'vehiculo';
    if (/estudi|universidad/.test(t)) return 'estudio';
    return 'otra';
  }
  function deudasSugeridas({fijos, categorias, deudas}) {
    const ya = new Set((deudas || []).map(d => d?.fijo).filter(Boolean));
    const catNombre = id => (categorias || []).find(c => c.id === id)?.nombre || '';
    const out = [];
    for (const f of fijos || []) {
      if (!f || ya.has(f.id)) continue;
      const propio = sinTildes(f.nombre), todo = propio + ' ' + sinTildes(catNombre(f.categoria));
      if (NO_PRESTAMO.test(propio) || !PRESTAMO.test(todo)) continue;
      out.push({fijo: f.id, nombre: f.nombre, cuota: +f.monto || 0, tipo: tipoSugerido(PRESTAMO.test(propio) ? propio : todo)});
    }
    return out;
  }

  // Deudas con saldo cuyo dato tiene más de 30 días (o no tiene fecha): las deudas no bajan solas.
  const saldosViejos = (deudas, hoy) => (deudas || []).filter(d => +d?.saldo > 0 && !(d.fecha && d.fecha >= fechaMas(hoy, -30)));

  // Los meses sin el de inicio cuando la persona empezó a mitad de ese mes y no hay movimientos de antes de su inicio
  // (de un extracto): ese mes está incompleto y no sirve de mes normal ni de comparación.
  function mesesCompletos({meses, inicio, movimientos}) {
    if (typeof inicio !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(inicio) || +inicio.slice(8, 10) <= 1) return meses || [];
    const mes = inicio.slice(0, 7);
    const deAntes = (movimientos || []).some(m => typeof m?.fecha === 'string' && m.fecha.slice(0, 7) === mes && m.fecha < inicio);
    return deAntes ? (meses || []) : (meses || []).filter(x => x !== mes);
  }

  const api = {PAGOS_NORMALES, ingresoNormal, baseIngreso, quedoReal, bloqueDe, necesidades, esCara, ahorroActual, etapa, mezcla, reparto,
    sueldosExtra, tiempo, proyeccion, deudasSugeridas, saldosViejos, mesesCompletos};
  root.Plan = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
