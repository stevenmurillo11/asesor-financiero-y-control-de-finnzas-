// Pestaña Ayuda: cuánto deja un mes normal, a dónde va el ahorro, dónde recortar y las preguntas para afinar los
// consejos. Las cuentas están en logica/plan.js y logica/recortes.js; aquí se pintan y las respuestas se guardan en
// config.plan. Si el asesor del chat dejó datos en config/plan, se ofrecen para usarlos.
(() => {
  const TIPOS = new Set(['tarjeta', 'consumo', 'vehiculo', 'estudio', 'vivienda', 'informal', 'otra']);
  const PERFILES = new Set(['conservador', 'moderado', 'arriesgado']);
  const perfilNombre = v => PERFILES.has(v) ? tx('perfil.' + v) : v;
  const BLOQUES = new Set(['necesidad', 'gusto', 'apartado']);
  const CAMPOS = ['ahorro', 'ahorroFecha', 'deudas', 'otroIngreso', 'dependientes', 'perfil'];
  const b = s => `<b>${esc(s)}</b>`;
  const m = n => esc(money(n));
  const pct = x => tx('comun.pct', {n: Math.round(x * 100)});
  const mesNombre = mes => Textos.mes(+mes.slice(5) - 1);
  const yLista = xs => xs.length > 1 ? xs.slice(0, -1).join(', ') + tx('comun.y') + xs[xs.length - 1] : xs[0] || '';
  const meses = ms => yLista(ms.map(mesNombre));
  // Los meses de Dónde recortar (del más nuevo al más viejo): «de julio a noviembre» con 3 o más.
  const periodo = ms => ms.length >= 3 ? tx('ay.periodo.rango', {desde: mesNombre(ms[ms.length - 1]), hasta: mesNombre(ms[0])}) : tx('ay.periodo.en', {meses: meses(ms)});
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
      el.innerHTML = `<p>${esc(tx('ay.mes.sinBase'))}</p><div class="btns"><button class="ghost" type="button" data-ir="mas">${esc(tx('ay.irMas'))}</button></div>`;
      return;
    }
    let h = `<dl class="ay-cuenta"><div><dt>${esc(tx('ay.mes.entra'))}</dt><dd>${m(base.normal)}</dd></div><div><dt>${esc(tx('ay.mes.usa'))}</dt><dd>${m(limites)}</dd></div>`
      + (S >= 0 ? `<div class="total"><dt>${esc(tx('ay.mes.deja'))}${base.normal > 0 ? ` <small>${esc(tx('ay.mes.dejaPct', {pct: pct(S / base.normal)}))}</small>` : ''}</dt><dd>${m(S)}</dd></div></dl>`
        : `<div class="total falta"><dt>${esc(tx('ay.mes.falta'))}</dt><dd>${m(-S)}</dd></div></dl><p class="ay-falta">${hx('ay.mes.usaMas', {monto: money(-S)})}</p>`);
    if (base.fuente === 'mes-bajo') h += `<p class="hint">${hx(base.meses.length === 1 ? 'ay.mes.bajoUnico' : 'ay.mes.bajo', {mes: mesNombre(base.mesBajo)})}</p>`;
    if (quedo) h += `<p>${hx(quedo.tasa != null ? 'ay.mes.quedoTasa' : 'ay.mes.quedo', {monto: money(quedo.promedio), pct: quedo.tasa != null ? pct(quedo.tasa) : '', meses: meses(quedo.meses)})}</p>`;
    if (base.promedio != null && base.meses.length > 1){
      h += `<p class="hint">${hx('ay.mes.promedio', {monto: money(base.promedio), meses: meses(base.meses)})}`;
      if (base.fuente === 'sueldos' && base.promedio > base.normal + 0.5) h += hx('ay.mes.diferencia');
      h += '</p>';
    }
    el.innerHTML = h;
  }

  function pintarAhorro({base, S, N, ahorro, et, rep, extras}){
    const el = $('ayAhorroTxt');
    $('ayUS').hidden = E.cfg.pais !== 'US';
    if (et.paso == null){
      el.innerHTML = `<p>${esc(tx('ay.orden'))}</p><ol class="ay-orden">${[1, 2, 3, 4].map(n => `<li>${esc(tx('ay.orden.' + n))}</li>`).join('')}</ol>`
        + `<p>${esc(tx('ay.orden.pide'))}</p><div class="btns"><button class="ghost" type="button" data-foco="ayAhorroIn">${esc(tx('ay.contestar'))}</button></div>`;
      return;
    }
    let h = `<p class="ay-paso">${esc(tx('ay.paso', {n: et.paso, que: tx('ay.paso.' + et.paso)}))}</p>`;
    if (et.paso === 1 || et.paso === 3){
      const meta = et.paso === 1 ? N.total : et.objetivo, parte = meta > 0 ? Math.min(1, ahorro / meta) : 1;
      h += `<div class="bar ay-bar"><i style="width:${(parte * 100).toFixed(1)}%"></i></div>`
        + `<p class="ay-meta">${hx('ay.meta', {ahorro: money(ahorro), meta: money(meta), meses: et.paso === 1 ? tx('ay.unMes') : tx('ay.nMeses', {n: et.objetivoMeses})})}</p>`;
      h += `<p class="hint">${hx(N.aprox ? 'ay.necesarios.aprox' : 'ay.necesarios', {monto: money(N.total)})}</p>`;
      if (et.paso === 3 && E.cfg.plan?.otroIngreso == null && et.objetivoMeses === 6 && base.fuente === 'sueldos' && E.cfg.plan?.dependientes !== true)
        h += `<p class="hint">${esc(tx('ay.tresMeses'))}</p>`;
    }
    if (et.paso === 2) h += `<p>${hx(et.deudaCara.tasa != null ? 'ay.deudasCaras.tasa' : 'ay.deudasCaras', {monto: money(et.falta), nombre: et.deudaCara.nombre, tasa: et.deudaCara.tasa})}</p>`;
    if (et.paso === 4) h += `<p>${hx('ay.fondoCompleto', {monto: money(ahorro)})}</p>`;
    if (S == null) h += `<p>${esc(tx('ay.cuandoSepa'))}</p>`;
    else if (S <= 0) h += `<p class="ay-falta">${esc(tx('ay.nadaParaAhorrar'))}</p>`;
    else {
      const mz = rep.mezcla;
      const inv = {html: hx('ay.inv', {acciones: money(rep.acciones), renta: money(rep.rentaFija), perfil: perfilNombre(mz.perfil)})};
      if (et.paso === 1) h += `<p class="ay-mes">${hx('ay.este.1', {fondo: money(rep.fondo)})}</p>`;
      if (et.paso === 2) h += `<p class="ay-mes">${hx('ay.este.2', {deuda: money(rep.deuda), nombre: et.deudaCara.nombre})}</p>`;
      if (et.paso === 3) h += `<p class="ay-mes">${hx('ay.este.3', {fondo: money(rep.fondo), invertir: money(rep.invertir), inv})}</p>`;
      if (et.paso === 4) h += `<p class="ay-mes">${hx('ay.este.4', {inv})}</p>`;
      if (rep.invertir > 0 && mz.porDefecto) h += `<p class="hint">${esc(tx('ay.porDefecto'))}</p>`;
      if (rep.invertir > 0 && mz.ajustado) h += `<p class="hint">${esc(tx('ay.ajustado'))}</p>`;
      const cuotas = et.paso === 2 ? (plan().deudas || []).filter(d => Plan.esCara(d) === true).reduce((s, d) => s + (+d.cuota || 0), 0) : 0;
      const t = Plan.tiempo(et.falta, et.paso === 2 ? rep.deuda + cuotas : rep.fondo);
      if (et.paso !== 4 && t) h += `<p>${hx('ay.tiempo', {que: tx(et.paso === 2 ? 'ay.listo.deudas' : et.paso === 1 ? 'ay.listo.mini' : 'ay.listo.fondo'),
        cuando: {html: t === 1 ? b(tx('ay.unMes')) : hx('ay.unosMeses', {n: t})}})}</p>`;
    }
    if (et.provisional) h += `<p class="hint">${hx('ay.faltaTasa', {nombres: yLista(et.sinTasa.map(d => d.nombre))})}</p>`;
    if (extras.length){
      const dest = tx('ay.destino.' + ([1, 2, 3, 4].includes(et.paso) ? et.paso : 0));
      h += `<p class="ay-sub2">${esc(tx('ay.extra.titulo'))}</p><ul class="ay-extras">` + extras.map(x =>
        `<li><b>${esc(mesLargo(x.fecha.slice(0, 7)))}</b>: ${hx('ay.extra.item', {monto: money(x.monto), etapa: money(x.etapa), dest, anual: money(x.anual), libre: money(x.libre)})}</li>`).join('') + '</ul>';
    }
    el.innerHTML = h;
  }

  function pintarRecortes({rec}){
    const txt = $('ayRecortesTxt'), ul = $('ayRecortesLista'), pie = $('ayRecortesPie'), sd = $('ayRecortesSinDetalle');
    ul.innerHTML = ''; pie.textContent = '';
    sd.hidden = !rec.sinDetalle;
    sd.textContent = rec.sinDetalle ? tx('ay.rec.sinDetalle', {monto: money(rec.sinDetalle.total)}) : '';
    if (rec.falta){ txt.innerHTML = `<p class="hint">${esc(rec.falta)}</p>`; return; }
    if (!rec.items.length){ txt.innerHTML = `<p>${esc(tx('ay.rec.nada', {periodo: periodo(rec.meses)}))}</p>`; return; }
    const k = Math.min(3, rec.items.length);
    txt.innerHTML = `<p>${hx('ay.rec.total', {k, total: money(rec.total3), proy: money(Plan.proyeccion(rec.total3)).replace(/[.,]00$/, '')})}</p>`;
    ul.innerHTML = rec.items.map((it, i) => {
      let t = it.nombre, d;
      if (it.tipo === 'limite') d = tx('ay.rec.limite', {total: money(it.total), n: it.meses, con: it.conGasto < it.meses ? it.conGasto : '', exceso: money(it.exceso)});
      else if (it.tipo === 'suscripciones'){ t = tx('ay.rec.sus', {n: it.n}); d = tx('ay.rec.sus.d', {monto: money(it.mensual)}); }
      else if (it.tipo === 'hormiga') d = tx('ay.rec.hormiga', {n: it.n, total: money(it.total)});
      else d = tx('ay.rec.subio', {antes: money(it.antes), ahora: money(it.ahora), mes: mesNombre(rec.meses[0])});
      const sus = it.tipo === 'suscripciones';
      const sub = sus ? `<ul class="ay-sus"${susAbiertas ? '' : ' hidden'}>${it.lista.map(s => `<li><button type="button" data-texto="${esc(s.nombre)}"><span>${esc(s.nombre)}</span><span class="m">${m(s.monto)}</span></button></li>`).join('')}</ul>` : '';
      return `<li${sus && susAbiertas ? ' class="abierto"' : ''}><button type="button" class="ay-rec" data-rec="${i}"${sus ? ` aria-expanded="${susAbiertas}"` : ''}>`
        + `<span class="ay-num">${i + 1}</span><span class="n"><span class="t">${esc(t)}</span><small>${esc(d)}</small></span>`
        + `<span class="m">+${m(it.anual)}<small>${esc(tx('ay.alAnio'))}</small></span><span class="ch" aria-hidden="true">›</span></button>${sub}</li>`;
    }).join('');
    const hormiga = rec.items.some(x => x.tipo === 'hormiga');
    pie.textContent = tx('ay.rec.pie', {periodo: periodo(rec.meses), y30: hormiga ? tx('ay.rec.y30') : ''});
  }

  function pintarAfinar({p, ahorro, hoy}){
    const f = JSON.stringify([p, ahorro, E.cfg.fijos, E.cfg.categorias?.length, hoy, Textos.idioma()]);
    if (f === firma) return;
    if ($('ayAfinar').contains(document.activeElement) && document.activeElement.matches('input,select,textarea')){ pendiente = true; return; }
    firma = f; pendiente = false;
    $('ayAhorroIn').value = p.ahorro != null ? String(p.ahorro) : '';
    $('ayAhorroNota').textContent = p.ahorro == null ? tx('ay.ahorro.nota')
      : tx('ay.ahorro.fecha', {fecha: fechaCorta(p.ahorroFecha)}) + (ahorro !== +p.ahorro ? tx('ay.ahorro.vas', {monto: money(ahorro)}) : '');
    const deudas = p.deudas || [];
    $('ayDeudas').innerHTML = deudas.map(d => `<li data-deuda="${esc(d.id)}"><span><b>${esc(d.nombre)}</b><small>${esc(tx('deudaTipo.' + (TIPOS.has(d.tipo) ? d.tipo : 'otra')))} · ${esc(tx('ay.debes', {monto: money(+d.saldo || 0)}))}`
      + `${+d.cuota > 0 ? ' · ' + esc(tx('ay.cuota', {monto: money(+d.cuota)})) : ''} · ${esc(d.tasa != null ? tx('ay.tasa', {tasa: d.tasa}) : tx('ay.sinTasa'))}${d.tipo === 'tarjeta' && d.pagaTotal === true ? ' · ' + esc(tx('ay.pagasCompleta')) : ''}</small></span>`
      + `<span class="ay-acc"><button type="button" class="ghost chico" data-editar>${esc(tx('ay.cambiar'))}</button><button type="button" class="x" data-quitar aria-label="${esc(tx('mas.quitarX', {nombre: d.nombre}))}">×</button></span></li>`).join('')
      || `<li class="nada">${esc(tx('ay.deudas.nada'))}</li>`;
    const sinTasa = new Set(deudas.filter(d => Plan.esCara(d) === null).map(d => d.id));
    const pistas = Plan.deudasSugeridas({fijos: E.cfg.fijos, categorias: E.cfg.categorias, deudas}).map(s =>
      `<li><span>${hx('ay.pista.prestamo', {nombre: s.nombre})}</span><button type="button" class="ghost chico" data-sugerida="${esc(s.fijo)}">${esc(tx('ay.agregarlo'))}</button></li>`);
    for (const d of deudas) {
      if (sinTasa.has(d.id)) pistas.push(`<li><span>${hx('ay.pista.tasa', {nombre: d.nombre})}</span><button type="button" class="ghost chico" data-editar-id="${esc(d.id)}">${esc(tx('ay.agregarla'))}</button></li>`);
      else if (Plan.saldosViejos([d], hoy).length) pistas.push(`<li><span>${hx('ay.pista.saldo', {nombre: d.nombre, fecha: fechaCorta(d.fecha) || tx('ay.diaQueAnotaste')})}</span><button type="button" class="ghost chico" data-editar-id="${esc(d.id)}">${esc(tx('ay.actualizar'))}</button></li>`);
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
    catch(e){ aviso(msg, tx('comun.errConexion'), true); return false; }
  }

  $('ayAhorroForm').addEventListener('submit', async e => {
    e.preventDefault();
    const t = $('ayAhorroIn').value.trim();
    if (!t){ if (await guardarPlan({ahorro: null, ahorroFecha: null})) toast(tx('ay.ahorro.quitado')); return; }
    const v = parseMonto(t);
    if (!(v >= 0)) return aviso('ayAfinarMsg', tx('ay.ahorro.numero'), true);
    if (await guardarPlan({ahorro: v, ahorroFecha: hoyStr()})){ $('ayAhorroIn').blur(); toast(tx('ay.ahorro.anotado', {monto: money(v)})); }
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
    $('ayDGuardar').textContent = tx(d.id ? 'agregar.guardarCambios' : 'ay.d.guardar');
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
    if (!nombre) return aviso('ayDeudaMsg', tx('ay.d.err.queEs'), true);
    if (!(saldo >= 0) || !$('ayDSaldo').value.trim()) return aviso('ayDeudaMsg', tx('ay.d.err.saldo'), true);
    const cuota = cuotaTxt ? parseMonto(cuotaTxt) : 0;
    if (!(cuota >= 0)) return aviso('ayDeudaMsg', tx('ay.d.err.cuota'), true);
    const tasa = tasaTxt ? tasaDe(tasaTxt) : null;
    if (tasaTxt && tasa == null) return aviso('ayDeudaMsg', tx('ay.d.err.tasa'), true);
    const tipo = $('ayDTipo').value, id = $('ayDId').value || 'd' + Date.now().toString(36);
    const d = {id, nombre, tipo, saldo, cuota, tasa, pagaTotal: tipo === 'tarjeta' ? ($('ayDPaga').value === 'si' ? true : $('ayDPaga').value === 'no' ? false : null) : null, fecha: hoyStr()};
    if ($('ayDFijo').value) d.fijo = $('ayDFijo').value;
    const lista = (plan().deudas || []).filter(x => x.id !== id);
    if (await guardarPlan({deudas: [...lista, d]}, 'ayDeudaMsg')){ cerrarDeuda(); aviso('ayDeudaMsg', tx('ay.d.guardada', {nombre})); }
  });
  $('ayDeudas').addEventListener('click', async e => {
    const li = e.target.closest('[data-deuda]'); if (!li) return;
    const d = (plan().deudas || []).find(x => x.id === li.dataset.deuda); if (!d) return;
    if (e.target.closest('[data-editar]')) return abrirDeuda(d);
    if (!e.target.closest('[data-quitar]')) return;
    const ok = await confirmar({titulo: tx('mas.quitar.titulo', {nombre: d.nombre}), texto: tx('ay.d.quitar'), boton: tx('mas.quitar.boton')});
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
      return App.movs.abrir({titulo: it.nombre, meses: ms, texto: it.nombre, periodo: tx('ay.ultimoMes'), orden: 'fecha'});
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
    if (d.ahorro != null) partes.push(tx('ay.as.ahorro', {monto: money(+d.ahorro || 0)}));
    partes.push(tx('ay.as.deudas', {n: (d.deudas || []).length}));
    if (d.perfil) partes.push(tx('ay.as.perfil', {perfil: perfilNombre(d.perfil)}));
    if (d.otroIngreso != null || d.dependientes != null) partes.push(tx('ay.as.hogar'));
    if (bloquesNuevos(d)) partes.push(tx('ay.as.bloques'));
    $('ayAsesorTxt').innerHTML = hx('ay.as.txt', {lista: yLista(partes)});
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
    catch(e){ bt.disabled = false; return aviso('ayAsesorMsg', tx('comun.errConexion'), true); }
    try { await App.datos.borrarPlanDelAsesor(); } catch(e){ /* la copia se vuelve a comparar la próxima vez */ }
    bt.disabled = false; asesorDoc = null; $('ayAsesor').hidden = true;
    toast(tx('ay.as.listo'));
  });
  $('ayAsesorDejar').addEventListener('click', async () => {
    try { await App.datos.borrarPlanDelAsesor(); } catch(e){ return aviso('ayAsesorMsg', tx('ay.as.errBorrar'), true); }
    asesorDoc = null; $('ayAsesor').hidden = true;
  });

  App.vistas.ayuda = {pintar, alVer};
})();
