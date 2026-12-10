// Pestaña del mes: resumen, categorías, movimientos, anotar a mano y por voz.
let catSel = null, pend = [], borrado = null;
function render(){
  if (!E.listo.cfg || !E.listo.movs) return;
  const now = new Date(), y = now.getFullYear(), mi = now.getMonth();
  const dias = new Date(y, mi + 1, 0).getDate(), dia = now.getDate(), mes = `${y}-${pad(mi+1)}`;
  $('mes').textContent = MESES[mi][0].toUpperCase() + MESES[mi].slice(1);
  if (!E.cfg){
    $('sub').textContent = 'Aún no hay presupuesto guardado.'; $('heroLbl').textContent = 'Sin presupuesto';
    $('heroNum').textContent = '—'; $('vacio').hidden = false; return;
  }
  $('vacio').hidden = true;
  const cats = E.cfg.categorias || [];
  const delMes = E.movs.filter(g => C.mesDe(g) === mes), rm = C.resumenMes(E.movs, mes);
  const limite = cats.reduce((t, c) => t + (+c.limite || 0), 0), gastado = rm.salio, queda = limite - gastado, entro = rm.entro;
  const resto = dias - dia + 1, esperado = limite * dia / dias, pct = limite ? gastado / limite * 100 : 0;
  $('sub').textContent = `Límite para gastos del mes: ${money(limite)}`;
  $('heroLbl').textContent = queda >= 0 ? 'Te quedan' : 'Te pasaste por';
  $('heroNum').textContent = money(Math.abs(queda));
  $('heroNum').classList.toggle('over', queda < 0);
  const pace = $('pace'); pace.textContent = '';
  if (queda >= 0){
    pace.append('Unos ', Object.assign(document.createElement('b'), {textContent: money(queda / resto) + ' por día'}), ` hasta el ${dias} de ${MESES[mi]}.`);
    if (gastado > esperado * 1.05){ const s = document.createElement('span'); s.className = 'fast'; s.textContent = ` Vas más rápido que el mes: a hoy deberías llevar ${money(esperado)}.`; pace.append(s); }
  } else pace.textContent = `Ya no queda margen este mes. Cada gasto que no sea necesario aumenta los ${money(-queda)} de más.`;
  const fill = $('fill'); fill.style.width = Math.min(100, pct) + '%';
  fill.className = 'fill' + (pct > 100 ? ' over' : gastado > esperado * 1.05 ? ' warn' : '');
  const pos = d => ((d - 1) / (dias - 1) * 100).toFixed(2) + '%';
  let st = '';
  for (let d = 1; d <= dias - 3; d += 7) if (Math.abs(d - dia) > 2) st += `<div class="st" style="left:${pos(d)}"></div>`;
  if (Math.abs(dias - dia) > 2) st += `<div class="st" style="left:${pos(dias)}"></div>`;
  const tl = Math.min(88, Math.max(12, (dia - 1) / (dias - 1) * 100));
  st += `<div class="today" style="left:${pos(dia)}"></div><div class="tlab" style="left:${tl}%">hoy, día ${dia}</div>`;
  $('stops').innerHTML = st;
  $('ini').textContent = `1 ${MESES[mi].slice(0,3)}`; $('fin').textContent = `${dias} ${MESES[mi].slice(0,3)}`;
  $('gastadoLbl').textContent = `Gastado: ${money(gastado)} (${Math.round(pct)}%)`;
  $('limiteLbl').textContent = `Límite: ${money(limite)}`;
  $('entroLbl').textContent = entro ? `Entró este mes: ${money(entro)}` : '';

  const porCat = rm.porCategoria;
  const pasadas = [];
  $('cats').innerHTML = cats.map(c => {
    const v = porCat[c.id] || 0, p = c.limite ? Math.max(0, v) / c.limite * 100 : 0, cls = p > 100 ? 'over' : p >= 80 ? 'warn' : '';
    if (p > 100) pasadas.push(`<p>Te pasaste en <b>${esc(c.nombre)}</b> por <b>${esc(money(v - c.limite))}</b>. No gastes más ahí este mes.</p>`);
    return `<div class="cat ${cls}"><b>${esc(c.nombre)}</b><span class="v"><strong>${esc(money(v))}</strong> de ${esc(money(+c.limite || 0))}</span><div class="bar"><i class="${cls}" style="width:${Math.min(100, p).toFixed(1)}%"></i></div></div>`;
  }).join('');
  if (queda < 0) pasadas.unshift(`<p><b>Te pasaste del presupuesto del mes por ${esc(money(-queda))}.</b></p>`);
  $('alert').innerHTML = pasadas.join(''); $('alert').hidden = !pasadas.length;

  const orden = [...delMes].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.creado || '').localeCompare(a.creado || ''));
  $('lista').innerHTML = orden.slice(0, 15).map(g => `<li><span class="d">${esc(fechaCorta(g.fecha))}</span><span class="n">${esc(g.nota || catNombre(g.categoria))}${g.ejemplo ? '<span class="tag">ejemplo</span>' : g.origen === 'fijo' ? '<span class="tag">fijo</span>' : g.origen === 'extracto' ? '<span class="tag">extracto</span>' : ''}<small>${g.tipo === 'ahorro' ? '→ ahorro' : esc(catNombre(g.categoria))}${g.origen === 'voz' ? ' · por voz' : ''}</small></span><span class="m ${g.tipo === 'ingreso' ? 'in' : g.tipo === 'ahorro' ? 'ah' : ''}">${g.tipo === 'ingreso' ? '+' : ''}${esc(money(+g.monto || 0))}</span><button class="x" data-del="${esc(g.id)}" aria-label="Borrar">×</button></li>`).join('') || '<li><span></span><span class="n">Nada anotado este mes todavía.</span></li>';
  $('borrarEj').hidden = !E.movs.some(g => g.ejemplo);
  pintarPills();
}
function pintarPills(){
  const cats = E.cfg?.categorias || [];
  $('pills').innerHTML = [...cats, {id:'ingreso', nombre:'Ingreso'}, {id:'ahorro', nombre:'A mi ahorro'}].map(c => `<button type="button" class="pill" role="radio" aria-checked="${c.id === catSel}" data-cat="${esc(c.id)}">${esc(c.nombre)}</button>`).join('');
}
$('fecha').value = hoyStr();

$('pills').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; catSel = b.dataset.cat; pintarPills(); });

$('rapido').addEventListener('submit', async e => {
  e.preventDefault();
  const m = parseMonto($('monto').value);
  if (!(m > 0)) return aviso('rapMsg', 'Escribe el monto.', true);
  if (!catSel) return aviso('rapMsg', 'Elige una categoría.', true);
  try {
    await App.datos.guardarMovimientos([{monto: m, tipo: tipoDe(catSel), categoria: catSel, nota: $('nota').value.trim().slice(0, 60), fecha: $('fecha').value || hoyStr(), origen: 'manual'}]);
    $('monto').value = ''; $('nota').value = ''; catSel = null; pintarPills();
    aviso('rapMsg', `Guardado: ${money(m)}.`);
  } catch(err){ aviso('rapMsg', 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.', true); }
});

$('lista').addEventListener('click', async e => {
  const b = e.target.closest('[data-del]'); if (!b || !App.datos.listo) return;
  const g = E.movs.find(x => x.id === b.dataset.del); if (!g) return;
  const que = g.nota || catNombre(g.categoria);
  const ok = await confirmar({
    titulo: g.tipo === 'ingreso' ? '¿Borrar este ingreso?' : g.tipo === 'ahorro' ? '¿Borrar este movimiento al ahorro?' : '¿Borrar este gasto?',
    texto: 'Se quita de tu mes y de tus totales.',
    detalle: `${esc(que)} · <b>${g.tipo === 'ingreso' ? '+' : ''}${esc(money(+g.monto || 0))}</b> · ${esc(fechaCorta(g.fecha))}`
  });
  if (!ok) return;
  try { await App.datos.borrarMovimiento(g.id); borrado = g; toast(`Borrado: ${g.nota || catNombre(g.categoria)}.`, true); }
  catch(err){ toast('No se pudo borrar.'); }
});
$('deshacer').addEventListener('click', async () => {
  if (!borrado || !App.datos.listo) return; const g = borrado; borrado = null;
  try { await App.datos.restaurarMovimiento(g); toast('Listo, volvió.'); } catch(err){ toast('No se pudo deshacer.'); }
});
$('borrarEj').addEventListener('click', async () => {
  const ej = E.movs.filter(g => g.ejemplo); if (!ej.length || !App.datos.listo) return;
  const ok = await confirmar({
    titulo: `¿Borrar los ${ej.length} ejemplos?`,
    texto: 'Solo se borran los movimientos marcados «ejemplo». Lo que anotaste tú se queda.',
    boton: `Sí, borrar ${ej.length}`
  });
  if (!ok) return;
  try { for (const g of ej) await App.datos.borrarMovimiento(g.id); toast(`Borré ${ej.length} ejemplos.`); } catch(err){ toast('No se pudieron borrar todos.'); }
});
$('usarEj').addEventListener('click', async () => {
  try { await App.datos.guardarConfigEntera(EJEMPLO); } catch(err){ aviso('vozMsg', 'No se pudo guardar el presupuesto.', true); }
});
function pintarRevision(){
  const cats = E.cfg?.categorias || [];
  const opts = sel => cats.map(c => `<option value="${esc(c.id)}"${c.id === sel ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('') + `<option value="ingreso"${sel === 'ingreso' ? ' selected' : ''}>Ingreso</option><option value="ahorro"${sel === 'ahorro' ? ' selected' : ''}>A mi ahorro</option>`;
  $('revLista').innerHTML = pend.map((p, i) => `<li><input aria-label="Monto" inputmode="decimal" data-i="${i}" data-k="monto" value="${esc(p.monto)}"><select aria-label="Categoría" data-i="${i}" data-k="categoria">${opts(p.tipo === 'gasto' ? p.categoria : p.tipo)}</select><button class="x" type="button" data-quitar="${i}" aria-label="Quitar">×</button><span class="full">${esc(p.nota || '')}${p.nota ? ' · ' : ''}${esc(fechaCorta(p.fecha))}</span></li>`).join('');
  $('revision').hidden = !pend.length;
}
$('revLista').addEventListener('input', e => {
  const el = e.target, i = +el.dataset.i; if (!pend[i]) return;
  if (el.dataset.k === 'monto') pend[i].monto = parseMonto(el.value);
  if (el.dataset.k === 'categoria'){ pend[i].tipo = tipoDe(el.value); pend[i].categoria = el.value; }
});
$('revLista').addEventListener('click', e => { const b = e.target.closest('[data-quitar]'); if (!b) return; pend.splice(+b.dataset.quitar, 1); pintarRevision(); });
$('cancelarRev').addEventListener('click', () => { pend = []; pintarRevision(); aviso('vozMsg', ''); });
$('guardarRev').addEventListener('click', async () => {
  const ok = pend.filter(p => p.monto > 0);
  if (!ok.length) return aviso('vozMsg', 'No hay montos para guardar.', true);
  try {
    await App.datos.guardarMovimientos(ok.map(p => ({...p, origen: 'voz'})));
    pend = []; pintarRevision(); $('vozTxt').value = '';
    aviso('vozMsg', ok.length === 1 ? 'Guardé 1 movimiento.' : `Guardé ${ok.length} movimientos.`);
  } catch(err){ aviso('vozMsg', 'No se pudo guardar. Intenta de nuevo.', true); }
});

$('entender').addEventListener('click', async () => {
  const txt = $('vozTxt').value.trim();
  if (!txt) return aviso('vozMsg', 'Escribe o dicta lo que gastaste.', true);
  if (!E.cfg) return aviso('vozMsg', 'Primero hace falta un presupuesto.', true);
  const sample = await window.claude?.use?.('sample');
  if (!sample){ $('eClaude').innerHTML = 'Claude entiende lo que dices: <span class="no">no disponible aquí</span>.'; return aviso('vozMsg', 'Aquí no puedo pedirle ayuda a Claude. Usa «Anotar a mano».', true); }
  const btn = $('entender'); btn.disabled = true; btn.textContent = 'Entendiendo…'; aviso('vozMsg', '');
  const now = new Date(), cats = E.cfg.categorias;
  const prompt = `Eres el registro de una app de presupuesto personal. Hoy es ${DIAS[now.getDay()]} ${hoyStr()}. Convierte lo que dijo la persona en movimientos de dinero.
Categorías de gasto (usa el id exacto): ${cats.map(c => `${c.id} = ${c.nombre}`).join('; ')}.
Reglas:
- Un movimiento por cada monto. "monto" es un número positivo en ${E.cfg.moneda || 'USD'}, sin símbolos.
- "tipo" es "gasto", "ingreso" o "ahorro". Es ingreso si le pagaron, le entró, le devolvieron o le transfirieron dinero; entonces "categoria" es "ingreso". Es ahorro si pasó dinero a su ahorro o a su inversión; entonces "categoria" es "ahorro".
- "fecha" en formato AAAA-MM-DD. Interpreta "ayer", "el lunes", etc. respecto a hoy; si no lo dice, es hoy.
- "nota": 1 a 4 palabras en español con qué fue o dónde.
- No inventes montos. Si algo no se entiende, explícalo en "dudas" en una frase corta; si no hay dudas, deja "".
Responde solo con JSON así: {"movimientos":[{"monto":45,"tipo":"gasto","categoria":"mercado","nota":"súper","fecha":"${hoyStr()}"}],"dudas":""}
Lo que dijo la persona:
"""${txt.slice(0, 1500)}"""`;
  try {
    const r = await sample.json(prompt, {modelTier: 'quick'});
    const ids = new Set(cats.map(c => c.id));
    const lista = Array.isArray(r?.movimientos) ? r.movimientos : Array.isArray(r) ? r : [];
    pend = lista.map(m => {
      const tipo = m?.tipo === 'ingreso' || m?.tipo === 'ahorro' ? m.tipo : 'gasto';
      return {monto: parseMonto(m?.monto), tipo, categoria: tipo !== 'gasto' ? tipo : (ids.has(m?.categoria) ? m.categoria : (ids.has('otros') ? 'otros' : cats[0].id)), nota: String(m?.nota || '').slice(0, 60), fecha: C.fechaValida(m?.fecha) ? m.fecha : hoyStr()};
    }).filter(m => m.monto > 0);
    pintarRevision();
    $('eClaude').innerHTML = 'Claude entiende lo que dices: <span class="ok">funciona</span>.';
    const dudas = typeof r?.dudas === 'string' ? r.dudas.trim() : '';
    if (!pend.length) aviso('vozMsg', dudas || 'No encontré montos. Prueba con «45 en el súper».', true);
    else aviso('vozMsg', (dudas ? dudas + ' ' : '') + 'Revisa y toca «Guardar todo».');
  } catch(err){
    if (err?.code === 'not_granted') aviso('vozMsg', 'No diste permiso para usar Claude aquí. Puedes anotar a mano.', true);
    else if (err?.code === 'rate_limited') aviso('vozMsg', 'Claude está ocupado. Espera un momento y vuelve a intentar.', true);
    else aviso('vozMsg', 'No pude entenderlo esta vez. Intenta de nuevo o anótalo a mano.', true);
    $('eClaude').innerHTML = 'Claude entiende lo que dices: <span class="no">falló (' + esc(err?.code || 'error') + ')</span>.';
  } finally { btn.disabled = false; btn.textContent = 'Entender'; }
});


(async () => {
  const d = await window.claude?.use?.('dictation');
  if (!d){ $('eDict').textContent = 'Dictado propio de la página: no disponible aquí; usa el micrófono del teclado.'; return; }
  $('eDict').textContent = 'Dictado propio de la página: disponible.';
  const mic = $('mic'); mic.hidden = false; let oyendo = false, base = '';
  d.onPartial(({text}) => { $('vozTxt').value = (base + ' ' + text).trim(); });
  d.onFinal(({text}) => { base = (base + ' ' + text).trim(); $('vozTxt').value = base; });
  d.onState(({state}) => { oyendo = state === 'listening'; mic.classList.toggle('on', oyendo); $('micTxt').textContent = oyendo ? 'Detener' : 'Dictar'; });
  mic.addEventListener('click', () => {
    if (oyendo){ d.stop().catch(() => {}); return; }
    base = $('vozTxt').value.trim();
    d.start().catch(e => { if (e?.code === 'not_granted'){ mic.hidden = true; aviso('vozMsg', 'Sin permiso de micrófono: usa el del teclado.', true); } });
  });
})();
App.vistas.mes = {pintar: render};
