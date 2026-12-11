// Pestaña Ayuda: cuánto deja un mes normal, a dónde va el ahorro, dónde recortar y las preguntas para afinar los
// consejos. Las cuentas están en logica/plan.js y logica/recortes.js; aquí se pintan y las respuestas se guardan en
// config.plan. Si el asesor del chat dejó datos en config/plan, se ofrecen para usarlos.
(() => {
  const PASOS = {1: 'juntar un mini fondo', 2: 'pagar tus deudas caras', 3: 'completar tu fondo de emergencia', 4: 'invertir cada mes'};
  const DESTINO = {1: 'a tu fondo', 2: 'a tu deuda cara', 3: 'a tu fondo', 4: 'a invertir'};
  const TIPOS = {tarjeta: 'tarjeta', consumo: 'crédito de consumo', vehiculo: 'carro o moto', estudio: 'estudio', vivienda: 'vivienda', informal: 'informal', otra: 'otra'};
  const BLOQUES = new Set(['necesidad', 'gusto', 'apartado']);
  const CAMPOS = ['ahorro', 'ahorroFecha', 'deudas', 'otroIngreso', 'dependientes', 'perfil'];
  const b = s => `<b>${esc(s)}</b>`;
  const m = n => esc(money(n));
  const pct = x => Math.round(x * 100) + ' %';
  const mesNombre = mes => MESES[+mes.slice(5) - 1];
  const yLista = xs => xs.length > 1 ? xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1] : xs[0] || '';
  const meses = ms => yLista(ms.map(mesNombre));
  // Los meses de Dónde recortar (del más nuevo al más viejo): «de julio a noviembre» con 3 o más.
  const periodo = ms => ms.length >= 3 ? `de ${mesNombre(ms[ms.length - 1])} a ${mesNombre(ms[0])}` : 'en ' + meses(ms);
  const plan = () => E.cfg?.plan || {};
  const slug = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).join('-');
  let firma = '', pendiente = false, ultimo = null, asesorDoc = null, buscado = false, susAbiertas = false;

  // Todas las cuentas de la pestaña, con los meses cerrados que tienen movimientos (del más nuevo al más viejo).
  function cuentas(){
    const cfg = E.cfg, actual = mesHoy(), hoy = hoyStr();
    const cerrados = Plan.mesesCompletos({meses: C.listaMeses(E.movs, actual, Object.keys(E.meses)).filter(x => x < actual), inicio: cfg.inicio, movimientos: E.movs});
    const resumenes = cerrados.map(x => C.resumenMes(E.movs, x)).filter(r => r.n > 0);
    const base = Plan.baseIngreso({ingresos: cfg.ingresos, resumenes: resumenes.slice(0, 6)});
    const limites = C.centavos((cfg.categorias || []).reduce((s, c) => s + (+c.limite || 0), 0));
    const S = base.normal != null ? C.centavos(base.normal - limites) : null;
    const N = Plan.necesidades(cfg.categorias), p = plan(), ahorro = Plan.ahorroActual(p, E.movs);
    const et = Plan.etapa({ahorro, N: N.total, deudas: p.deudas, ingresoFijo: base.fuente === 'sueldos', dependientes: p.dependientes, otroIngreso: p.otroIngreso});
    return {hoy, base, limites, S, N, p, ahorro, et, quedo: Plan.quedoReal(resumenes),
      rep: S != null ? Plan.reparto({paso: et.paso, S, perfil: p.perfil}) : null,
      extras: Plan.sueldosExtra({ingresos: cfg.ingresos, hoy}),
      rec: Recortes.sugerencias({movimientos: E.movs, categorias: cfg.categorias, fijos: cfg.fijos, cerrados: resumenes.map(r => r.mes), hoy, ingresoBase: base.normal,
        apartados: (cfg.categorias || []).filter(c => Plan.bloqueDe(c) === 'apartado').map(c => c.id)})};
  }

  function pintarMes({base, limites, S, quedo}){
    const el = $('ayMesTxt');
    if (base.normal == null){
      el.innerHTML = '<p>Para saber cuánto te deja un mes normal, agrega tu sueldo en Más o anota los ingresos de un mes completo.</p><div class="btns"><button class="ghost" type="button" data-ir="mas">Ir a Más</button></div>';
      return;
    }
    let h = `<dl class="ay-cuenta"><div><dt>Entra en un mes normal</dt><dd>${m(base.normal)}</dd></div><div><dt>Tu presupuesto usa</dt><dd>${m(limites)}</dd></div>`
      + (S >= 0 ? `<div class="total"><dt>Te deja para ahorrar${base.normal > 0 ? ` <small>${pct(S / base.normal)} de lo que entra</small>` : ''}</dt><dd>${m(S)}</dd></div></dl>`
        : `<div class="total falta"><dt>Te falta</dt><dd>${m(-S)}</dd></div></dl><p class="ay-falta">Tu presupuesto usa ${b(money(-S))} más de lo que entra en un mes normal.</p>`);
    if (base.fuente === 'mes-bajo') h += `<p class="hint">Sin sueldos en Más, uso tu mes más bajo: ${esc(mesNombre(base.mesBajo))}${base.meses.length === 1 ? ', el único mes cerrado que tengo' : ''}. Así no cuentas con plata que a veces no llega.</p>`;
    if (quedo) h += `<p>De verdad te quedó ${b(money(quedo.promedio))} al mes${quedo.tasa != null ? ` (${pct(quedo.tasa)} de lo que entró)` : ''} en ${esc(meses(quedo.meses))}. Si a un mes le faltan días por anotar, esta cifra sale más alta.</p>`;
    if (base.promedio != null && base.meses.length > 1){
      h += `<p class="hint">En promedio te entró ${b(money(base.promedio))} al mes en ${esc(meses(base.meses))}.`;
      if (base.fuente === 'sueldos' && base.promedio > base.normal + 0.5) h += ' La diferencia son sueldos extra y otros ingresos: por eso el plan usa el mes normal y los extra se reparten aparte.';
      h += '</p>';
    }
    el.innerHTML = h;
  }

  function pintarAhorro({base, S, N, ahorro, et, rep, extras}){
    const el = $('ayAhorroTxt');
    $('ayUS').hidden = E.cfg.pais !== 'US';
    if (et.paso == null){
      el.innerHTML = '<p>El orden que funciona, paso a paso:</p><ol class="ay-orden"><li>Un mini fondo: un mes de tus gastos necesarios.</li>'
        + '<li>Pagar las deudas caras, como tarjetas que no pagas completas.</li><li>Completar tu fondo de emergencia: de 3 a 6 meses.</li><li>Invertir cada mes en fondos indexados.</li></ol>'
        + '<p>Para decirte en qué paso vas y cuánto poner en cada lado, dime cuánto tienes ahorrado.</p><div class="btns"><button class="ghost" type="button" data-foco="ayAhorroIn">Contestar</button></div>';
      return;
    }
    let h = `<p class="ay-paso">Paso ${et.paso} de 4: ${esc(PASOS[et.paso])}</p>`;
    if (et.paso === 1 || et.paso === 3){
      const meta = et.paso === 1 ? N.total : et.objetivo, parte = meta > 0 ? Math.min(1, ahorro / meta) : 1;
      h += `<div class="bar ay-bar"><i style="width:${(parte * 100).toFixed(1)}%"></i></div>`
        + `<p class="ay-meta">${b(money(ahorro))} de ${b(money(meta))}: ${et.paso === 1 ? 'un mes' : et.objetivoMeses + ' meses'} de gastos necesarios.</p>`;
      h += `<p class="hint">Tus gastos necesarios son ${N.aprox ? 'unos ' : ''}${b(money(N.total))} al mes.${N.aprox ? ' Es aproximado: cuento como necesidad lo que no está en Gustos ni es un gasto del año. Lo cambias con el grupo de cada categoría en Más.' : ''}</p>`;
      if (et.paso === 3 && E.cfg.plan?.otroIngreso == null && et.objetivoMeses === 6 && base.fuente === 'sueldos' && E.cfg.plan?.dependientes !== true)
        h += '<p class="hint">Si alguien más en tu hogar tiene ingresos, bastan 3 meses: contéstalo abajo.</p>';
    }
    if (et.paso === 2) h += `<p>Tus deudas caras suman ${b(money(et.falta))}. Va primero ${b(et.deudaCara.nombre)}${et.deudaCara.tasa != null ? `, la de tasa más alta (${esc(et.deudaCara.tasa)} % al año)` : ''}.</p>`;
    if (et.paso === 4) h += `<p>Tu fondo de emergencia está completo: ${b(money(ahorro))}.</p>`;
    if (S == null) h += '<p>Cuando sepa cuánto te entra en un mes normal, te digo cuánto va a cada lado.</p>';
    else if (S <= 0) h += '<p class="ay-falta">Hoy tu presupuesto no deja nada para ahorrar en un mes normal. Empieza por «Dónde recortar».</p>';
    else {
      const mz = rep.mezcla;
      const inv = `<b>${m(rep.acciones)} al mes en fondos indexados</b> de acciones y ${b(money(rep.rentaFija))} en renta fija (perfil ${esc(mz.perfil)})`;
      if (et.paso === 1) h += `<p class="ay-mes">Este mes: ${b(money(rep.fondo))} a tu fondo.</p>`;
      if (et.paso === 2) h += `<p class="ay-mes">Este mes: ${b(money(rep.deuda))} como abono extra a ${b(et.deudaCara.nombre)}, además de su cuota.</p>`;
      if (et.paso === 3) h += `<p class="ay-mes">Este mes: ${b(money(rep.fondo))} a tu fondo y ${b(money(rep.invertir))} a invertir: ${inv}.</p>`;
      if (et.paso === 4) h += `<p class="ay-mes">Este mes: ${inv}.</p>`;
      if (rep.invertir > 0 && mz.porDefecto) h += '<p class="hint">Uso el perfil moderado porque falta tu respuesta a la pregunta de la caída del 20 %, abajo.</p>';
      if (rep.invertir > 0 && mz.ajustado) h += '<p class="hint">Tu perfil es arriesgado, pero mientras completas el fondo cuenta como moderado.</p>';
      const cuotas = et.paso === 2 ? (plan().deudas || []).filter(d => Plan.esCara(d) === true).reduce((s, d) => s + (+d.cuota || 0), 0) : 0;
      const t = Plan.tiempo(et.falta, et.paso === 2 ? rep.deuda + cuotas : rep.fondo);
      if (et.paso !== 4 && t) h += `<p>${et.paso === 2 ? 'Sin deudas caras' : et.paso === 1 ? 'Mini fondo listo' : 'Fondo completo'} en ${t === 1 ? b('un mes') : 'unos ' + b(t + ' meses')}. Es aproximado: no cuenta intereses.</p>`;
    }
    if (et.provisional) h += `<p class="hint">Falta la tasa de ${esc(yLista(et.sinTasa.map(d => d.nombre)))}: si es del 15 % al año o más, pagarla va antes que el fondo completo. Agrégala abajo.</p>`;
    if (extras.length){
      const dest = DESTINO[et.paso] || 'a tu ahorro';
      h += '<p class="ay-sub2">Cuando te llegue un sueldo extra</p><ul class="ay-extras">' + extras.map(x =>
        `<li><b>${esc(mesLargo(x.fecha.slice(0, 7)))}</b>: ${m(x.monto)} → ${m(x.etapa)} ${dest} · ${m(x.anual)} a gastos del año o metas · ${m(x.libre)} libre</li>`).join('') + '</ul>';
    }
    el.innerHTML = h;
  }

  function pintarRecortes({rec}){
    const txt = $('ayRecortesTxt'), ul = $('ayRecortesLista'), pie = $('ayRecortesPie'), sd = $('ayRecortesSinDetalle');
    ul.innerHTML = ''; pie.textContent = '';
    sd.hidden = !rec.sinDetalle;
    sd.textContent = rec.sinDetalle ? `Aparte, ${money(rec.sinDetalle.total)} son pagos a tarjetas de las que no tengo el extracto: no sé en qué se fueron, así que no los cuento para recortar. `
      + 'Si le pasas esos extractos al asesor del chat, quedan en sus categorías.' : '';
    if (rec.falta){ txt.innerHTML = `<p class="hint">${esc(rec.falta)}</p>`; return; }
    if (!rec.items.length){ txt.innerHTML = `<p>No encontré recortes claros ${esc(periodo(rec.meses))}. Vas bien.</p>`; return; }
    const k = Math.min(3, rec.items.length);
    txt.innerHTML = `<p>${k === 1 ? 'Si haces esta' : k < 3 ? `Si haces las ${k}` : 'Si haces las 3 primeras'}: <b>+${m(rec.total3)} al año</b>. `
      + `Invertido 10 años a un 5 % anual (es un supuesto, no una promesa): unos ${b(money(Plan.proyeccion(rec.total3)).replace(/[.,]00$/, ''))}.</p>`;
    ul.innerHTML = rec.items.map((it, i) => {
      let t = it.nombre, d;
      if (it.tipo === 'limite') d = `${money(it.total)} en ${it.meses === 1 ? '1 mes' : it.meses + ' meses'}${it.conGasto < it.meses ? ` (gastaste en ${it.conGasto})` : ''}: ${money(it.exceso)} más que tu límite`;
      else if (it.tipo === 'suscripciones'){ t = it.n === 1 ? '1 suscripción' : `${it.n} suscripciones`; d = `${money(it.mensual)} al mes. Cuáles quitar lo decides tú`; }
      else if (it.tipo === 'hormiga') d = `${it.n} veces en 30 días, ${money(it.total)}. Si lo bajas a la mitad`;
      else d = `subió de ${money(it.antes)} a ${money(it.ahora)} en ${mesNombre(rec.meses[0])}`;
      const sus = it.tipo === 'suscripciones';
      const sub = sus ? `<ul class="ay-sus"${susAbiertas ? '' : ' hidden'}>${it.lista.map(s => `<li><button type="button" data-texto="${esc(s.nombre)}"><span>${esc(s.nombre)}</span><span class="m">${m(s.monto)}</span></button></li>`).join('')}</ul>` : '';
      return `<li${sus && susAbiertas ? ' class="abierto"' : ''}><button type="button" class="ay-rec" data-rec="${i}"${sus ? ` aria-expanded="${susAbiertas}"` : ''}>`
        + `<span class="ay-num">${i + 1}</span><span class="n"><span class="t">${esc(t)}</span><small>${esc(d)}</small></span>`
        + `<span class="m">+${m(it.anual)}<small>al año</small></span><span class="ch" aria-hidden="true">›</span></button>${sub}</li>`;
    }).join('');
    const hormiga = rec.items.some(x => x.tipo === 'hormiga');
    pie.textContent = `Con lo que anotaste ${periodo(rec.meses)}${hormiga ? ' y en los últimos 30 días' : ''}. Toca una para ver sus movimientos.`;
  }

  function pintarAfinar({p, ahorro, hoy}){
    const f = JSON.stringify([p, ahorro, E.cfg.fijos, E.cfg.categorias?.length, hoy]);
    if (f === firma) return;
    if ($('ayAfinar').contains(document.activeElement) && document.activeElement.matches('input,select,textarea')){ pendiente = true; return; }
    firma = f; pendiente = false;
    $('ayAhorroIn').value = p.ahorro != null ? String(p.ahorro) : '';
    $('ayAhorroNota').textContent = p.ahorro == null ? 'Cuenta solo lo que podrías usar en una emergencia: no lo invertido a largo plazo.'
      : `Lo anotaste el ${fechaCorta(p.ahorroFecha)}.` + (ahorro !== +p.ahorro ? ` Con lo que mandaste a tu ahorro desde entonces, vas en ${money(ahorro)}.` : '');
    const deudas = p.deudas || [];
    $('ayDeudas').innerHTML = deudas.map(d => `<li data-deuda="${esc(d.id)}"><span><b>${esc(d.nombre)}</b><small>${esc(TIPOS[d.tipo] || 'otra')} · debes ${m(+d.saldo || 0)}`
      + `${+d.cuota > 0 ? ` · cuota ${m(+d.cuota)}` : ''} · ${d.tasa != null ? `tasa ${esc(d.tasa)} %` : 'sin tasa'}${d.tipo === 'tarjeta' && d.pagaTotal === true ? ' · la pagas completa' : ''}</small></span>`
      + `<span class="ay-acc"><button type="button" class="ghost chico" data-editar>Cambiar</button><button type="button" class="x" data-quitar aria-label="Quitar ${esc(d.nombre)}">×</button></span></li>`).join('')
      || '<li class="nada">Sin deudas anotadas. Si no tienes, perfecto: no hace falta nada más.</li>';
    const sinTasa = new Set(deudas.filter(d => Plan.esCara(d) === null).map(d => d.id));
    const pistas = Plan.deudasSugeridas({fijos: E.cfg.fijos, categorias: E.cfg.categorias, deudas}).map(s =>
      `<li><span>¿${b(s.nombre)} es un préstamo? Agrega lo que debes y su tasa.</span><button type="button" class="ghost chico" data-sugerida="${esc(s.fijo)}">Agregarlo</button></li>`);
    for (const d of deudas) {
      if (sinTasa.has(d.id)) pistas.push(`<li><span>Falta la tasa de ${b(d.nombre)}.</span><button type="button" class="ghost chico" data-editar-id="${esc(d.id)}">Agregarla</button></li>`);
      else if (Plan.saldosViejos([d], hoy).length) pistas.push(`<li><span>¿Actualizas el saldo de ${b(d.nombre)}? Es del ${esc(fechaCorta(d.fecha) || 'día que la anotaste')}.</span><button type="button" class="ghost chico" data-editar-id="${esc(d.id)}">Actualizar</button></li>`);
    }
    $('ayDeudasPistas').innerHTML = pistas.join('');
    for (const g of document.querySelectorAll('#ayAfinar [data-campo]')) for (const x of g.querySelectorAll('[data-v]'))
      x.setAttribute('aria-checked', String(p[g.dataset.campo] === (x.dataset.v === 'si')));
    for (const r of document.querySelectorAll('#ayAfinar input[name=ayPerfil]')) r.checked = r.value === p.perfil;
  }

  // Sin ningún dato todavía, «Para afinar» va segunda; si el presupuesto no deja nada, «Dónde recortar» va antes.
  function ordenar({S, p}){
    const vacio = !CAMPOS.some(k => k !== 'deudas' && k !== 'ahorroFecha' && p[k] != null) && !(p.deudas || []).length;
    const orden = ['ayMes'];
    if (S != null && S <= 0) orden.push('ayRecortes');
    if (vacio) orden.push('ayAfinar');
    for (const id of ['ayAhorro', 'ayRecortes', 'ayAfinar']) if (!orden.includes(id)) orden.push(id);
    orden.forEach((id, i) => { $(id).style.order = i; });
  }

  function pintar(){
    if (!E.listo.cfg) return;
    const hay = !!E.cfg;
    $('aySinPres').hidden = hay; $('ayPila').hidden = !hay;
    if (!hay){ $('ayAsesor').hidden = true; return; }
    if (!E.listo.movs) return;
    ultimo = cuentas();
    ordenar(ultimo); pintarMes(ultimo); pintarAhorro(ultimo); pintarRecortes(ultimo); pintarAfinar(ultimo); pintarAsesor();
    if (App.nav.actual === 'ayuda' && !buscado) alVer();
  }
  $('ayAfinar').addEventListener('focusout', () => setTimeout(() => { if (pendiente) pintar(); }, 0));

  // ---- Guardar respuestas ----
  async function guardarPlan(cambios, msg = 'ayAfinarMsg'){
    const actual = Object.fromEntries(CAMPOS.filter(k => plan()[k] !== undefined).map(k => [k, plan()[k]]));
    try { await App.datos.guardarConfig({plan: {...actual, ...cambios, fuente: 'app', actualizado: hoyStr()}}); aviso(msg, ''); return true; }
    catch(e){ aviso(msg, 'No se pudo guardar. Revisa tu conexión.', true); return false; }
  }

  $('ayAhorroForm').addEventListener('submit', async e => {
    e.preventDefault();
    const t = $('ayAhorroIn').value.trim();
    if (!t){ if (await guardarPlan({ahorro: null, ahorroFecha: null})) toast('Listo: quité tu ahorro.'); return; }
    const v = parseMonto(t);
    if (!(v >= 0)) return aviso('ayAfinarMsg', 'Escribe tu ahorro como un número.', true);
    if (await guardarPlan({ahorro: v, ahorroFecha: hoyStr()})){ $('ayAhorroIn').blur(); toast(`Anotado: ${money(v)} de ahorro.`); }
  });

  $('ayAfinar').addEventListener('click', async e => {
    const pill = e.target.closest('[data-campo] [data-v]');
    if (pill) return guardarPlan({[pill.closest('[data-campo]').dataset.campo]: pill.dataset.v === 'si'});
  });
  $('ayAfinar').addEventListener('change', e => { if (e.target.name === 'ayPerfil') guardarPlan({perfil: e.target.value}); });

  // Deudas: agregar, cambiar y quitar. La misma hoja sirve para las tres.
  const tasaDe = t => { const v = parseFloat(String(t).replace(',', '.').replace('%', '')); return Number.isFinite(v) && v >= 0 && v < 1000 ? v : null; };
  function abrirDeuda(d = {}){
    $('ayDId').value = d.id || ''; $('ayDFijo').value = d.fijo || '';
    $('ayDNombre').value = d.nombre || ''; $('ayDTipo').value = d.tipo || 'otra';
    $('ayDSaldo').value = d.saldo != null ? String(d.saldo) : ''; $('ayDCuota').value = d.cuota ? String(d.cuota) : '';
    $('ayDTasa').value = d.tasa != null ? String(d.tasa) : ''; $('ayDPaga').value = d.pagaTotal === true ? 'si' : d.pagaTotal === false ? 'no' : '';
    $('ayDPagaBox').hidden = $('ayDTipo').value !== 'tarjeta';
    $('ayDGuardar').textContent = d.id ? 'Guardar cambios' : 'Guardar deuda';
    $('ayDeudaForm').hidden = false; $('ayDeudaNueva').hidden = true; aviso('ayDeudaMsg', '');
    $(d.nombre ? (d.saldo != null && d.tasa == null ? 'ayDTasa' : 'ayDSaldo') : 'ayDNombre').focus();
  }
  function cerrarDeuda(){ $('ayDeudaForm').hidden = true; $('ayDeudaNueva').hidden = false; }
  $('ayDTipo').addEventListener('change', () => { $('ayDPagaBox').hidden = $('ayDTipo').value !== 'tarjeta'; });
  $('ayDeudaNueva').addEventListener('click', () => abrirDeuda());
  $('ayDCancelar').addEventListener('click', () => { cerrarDeuda(); aviso('ayDeudaMsg', ''); });
  $('ayDeudaForm').addEventListener('submit', async e => {
    e.preventDefault();
    const nombre = $('ayDNombre').value.trim().slice(0, 40), saldo = parseMonto($('ayDSaldo').value), cuotaTxt = $('ayDCuota').value.trim(), tasaTxt = $('ayDTasa').value.trim();
    if (!nombre) return aviso('ayDeudaMsg', 'Escribe qué deuda es.', true);
    if (!(saldo >= 0) || !$('ayDSaldo').value.trim()) return aviso('ayDeudaMsg', 'Escribe cuánto debes hoy, como un número.', true);
    const cuota = cuotaTxt ? parseMonto(cuotaTxt) : 0;
    if (!(cuota >= 0)) return aviso('ayDeudaMsg', 'Escribe la cuota como un número.', true);
    const tasa = tasaTxt ? tasaDe(tasaTxt) : null;
    if (tasaTxt && tasa == null) return aviso('ayDeudaMsg', 'Escribe la tasa anual como un número, por ejemplo 24.', true);
    const tipo = $('ayDTipo').value, id = $('ayDId').value || 'd' + Date.now().toString(36);
    const d = {id, nombre, tipo, saldo, cuota, tasa, pagaTotal: tipo === 'tarjeta' ? ($('ayDPaga').value === 'si' ? true : $('ayDPaga').value === 'no' ? false : null) : null, fecha: hoyStr()};
    if ($('ayDFijo').value) d.fijo = $('ayDFijo').value;
    const lista = (plan().deudas || []).filter(x => x.id !== id);
    if (await guardarPlan({deudas: [...lista, d]}, 'ayDeudaMsg')){ cerrarDeuda(); aviso('ayDeudaMsg', `Guardada: ${nombre}.`); }
  });
  $('ayDeudas').addEventListener('click', async e => {
    const li = e.target.closest('[data-deuda]'); if (!li) return;
    const d = (plan().deudas || []).find(x => x.id === li.dataset.deuda); if (!d) return;
    if (e.target.closest('[data-editar]')) return abrirDeuda(d);
    if (!e.target.closest('[data-quitar]')) return;
    const ok = await confirmar({titulo: `¿Quitar «${d.nombre}»?`, texto: 'Si ya la pagaste, ¡bien! Deja de contar en tus consejos.', boton: 'Sí, quitar'});
    if (ok) guardarPlan({deudas: (plan().deudas || []).filter(x => x.id !== d.id)}, 'ayDeudaMsg');
  });
  $('ayDeudasPistas').addEventListener('click', e => {
    const s = e.target.closest('[data-sugerida]');
    if (s){
      const x = Plan.deudasSugeridas({fijos: E.cfg.fijos, categorias: E.cfg.categorias, deudas: plan().deudas}).find(y => y.fijo === s.dataset.sugerida);
      if (x) abrirDeuda({nombre: x.nombre, tipo: x.tipo, cuota: x.cuota, fijo: x.fijo});
      return;
    }
    const ed = e.target.closest('[data-editar-id]');
    if (ed){ const d = (plan().deudas || []).find(x => x.id === ed.dataset.editarId); if (d) abrirDeuda(d); }
  });

  // ---- Dónde recortar: ver los movimientos de cada sugerencia ----
  $('ayRecortesLista').addEventListener('click', e => {
    const rec = ultimo?.rec; if (!rec) return;
    const per = periodo(rec.meses);
    const t = e.target.closest('[data-texto]');
    if (t) return App.movs.abrir({titulo: t.dataset.texto, meses: rec.meses, texto: t.dataset.texto, periodo: per, orden: 'fecha'});
    const bt = e.target.closest('[data-rec]'); if (!bt) return;
    const it = rec.items[+bt.dataset.rec]; if (!it) return;
    if (it.tipo === 'suscripciones'){ susAbiertas = !susAbiertas; pintarRecortes(ultimo); return; }
    if (it.tipo === 'hormiga'){
      const desde = new Date(ultimo.hoy + 'T12:00:00Z'); desde.setUTCDate(desde.getUTCDate() - 30);
      const ms = [...new Set([desde.toISOString().slice(0, 7), ultimo.hoy.slice(0, 7)])];
      return App.movs.abrir({titulo: it.nombre, meses: ms, texto: it.nombre, periodo: 'del último mes', orden: 'fecha'});
    }
    const ms = it.tipo === 'disparo' ? [rec.meses[0]] : rec.meses;
    App.movs.abrir({titulo: it.nombre, meses: ms, categorias: [it.categoria], periodo: periodo(ms)});
  });

  $('vistaAyuda').addEventListener('click', e => {
    const ir = e.target.closest('[data-ir]'); if (ir) return App.nav.ver(ir.dataset.ir);
    const f = e.target.closest('[data-foco]'); if (f){ const el = $(f.dataset.foco); el.scrollIntoView({block: 'center'}); el.focus({preventScroll: true}); }
  });

  // ---- Lo que dejó el asesor del chat ----
  const lo = d => JSON.stringify([d?.ahorro ?? null, (d?.deudas || []).map(x => [x.nombre, x.tipo, +x.saldo || 0, +x.cuota || 0, x.tasa ?? null, x.pagaTotal ?? null]),
    d?.otroIngreso ?? null, d?.dependientes ?? null, d?.perfil ?? null]);
  const bloqueDe = (bloques, c) => bloques?.[c.id] ?? bloques?.[slug(c.nombre)];
  const bloquesNuevos = d => d?.bloques && typeof d.bloques === 'object' && (E.cfg.categorias || []).some(c => BLOQUES.has(bloqueDe(d.bloques, c)) && c.bloque !== bloqueDe(d.bloques, c));
  async function alVer(){
    if (!App.datos.listo || !E.cfg) return;
    buscado = true;
    asesorDoc = await App.datos.planDelAsesor();
    pintarAsesor();
  }
  function pintarAsesor(){
    const d = asesorDoc;
    if (!d || !E.cfg){ $('ayAsesor').hidden = true; return; }
    if (lo(d) === lo(plan()) && !bloquesNuevos(d)){
      asesorDoc = null; $('ayAsesor').hidden = true; App.datos.borrarPlanDelAsesor().catch(() => {}); return;
    }
    const partes = [];
    if (d.ahorro != null) partes.push(`ahorro ${money(+d.ahorro || 0)}`);
    const n = (d.deudas || []).length;
    partes.push(n === 0 ? 'sin deudas' : n === 1 ? '1 deuda' : `${n} deudas`);
    if (d.perfil) partes.push(`perfil ${d.perfil}`);
    if (d.otroIngreso != null || d.dependientes != null) partes.push('tu hogar');
    if (bloquesNuevos(d)) partes.push('qué categorías son necesidad');
    $('ayAsesorTxt').innerHTML = `Lo que le contaste en el chat: ${esc(yLista(partes))}. ¿Lo usas aquí?`;
    $('ayAsesor').hidden = false;
  }
  $('ayAsesorUsar').addEventListener('click', async () => {
    const d = asesorDoc; if (!d) return;
    const datos = Object.fromEntries(CAMPOS.filter(k => d[k] !== undefined).map(k => [k, d[k]]));
    datos.deudas = (datos.deudas || []).map((x, i) => ({...x, id: x.id || 'a' + i}));
    const campos = {plan: {...datos, fuente: 'asesor', actualizado: hoyStr()}};
    if (bloquesNuevos(d)) campos.categorias = (E.cfg.categorias || []).map(c => BLOQUES.has(bloqueDe(d.bloques, c)) ? {...c, bloque: bloqueDe(d.bloques, c)} : c);
    const bt = $('ayAsesorUsar'); bt.disabled = true;
    try { await App.datos.guardarConfig(campos); }
    catch(e){ bt.disabled = false; return aviso('ayAsesorMsg', 'No se pudo guardar. Revisa tu conexión.', true); }
    try { await App.datos.borrarPlanDelAsesor(); } catch(e){ /* la copia se vuelve a comparar la próxima vez */ }
    bt.disabled = false; asesorDoc = null; $('ayAsesor').hidden = true;
    toast('Listo: tus consejos usan lo que le contaste al asesor.');
  });
  $('ayAsesorDejar').addEventListener('click', async () => {
    try { await App.datos.borrarPlanDelAsesor(); } catch(e){ return aviso('ayAsesorMsg', 'No se pudo borrar la copia. Revisa tu conexión.', true); }
    asesorDoc = null; $('ayAsesor').hidden = true;
  });

  App.vistas.ayuda = {pintar, alVer};
})();
