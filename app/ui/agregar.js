// Agregar: anotar a mano y por voz. En la próxima tarea esto pasa a la hoja "+".
let catSel = null, pend = [];
// Con "Muy insistente", al elegir una categoría ya pasada se recuerda cuánto va por encima.
function pintarPasado(){
  const el = $('pasadoAviso');
  const a = catSel && E.cfg?.insistencia === 'muy' && E.listo.movs
    ? Ritmo.avisos({categorias: E.cfg.categorias || [], movimientos: E.movs, mes: mesHoy()}).find(x => x.id === catSel && x.nivel === 'pasado') : null;
  el.hidden = !a;
  if (a) el.textContent = `Ya vas ${money(a.gastado - a.limite)} por encima en ${a.nombre}. ¿De verdad lo necesitas?`;
}
function pintarPills(){
  const cats = E.cfg?.categorias || [];
  $('pills').innerHTML = [...cats, {id:'ingreso', nombre:'Ingreso'}, {id:'ahorro', nombre:'A mi ahorro'}].map(c => `<button type="button" class="pill" role="radio" aria-checked="${c.id === catSel}" data-cat="${esc(c.id)}">${esc(c.nombre)}</button>`).join('');
  pintarPasado();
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
App.vistas.agregar = {pintar: pintarPills};
// Lleva al formulario para anotar un gasto de cierto día (lo usa la lista de días pendientes).
App.agregar = {
  abrir(fecha){
    if (fecha) $('fecha').value = fecha;
    $('anotarBox').scrollIntoView({behavior: 'smooth', block: 'start'});
    $('monto').focus({preventScroll: true});
  }
};
$('btnAgregar').addEventListener('click', () => { App.nav.ver('hoy'); App.agregar.abrir(); });
