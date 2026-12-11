// Hoja "+": gasto, ingreso, dictar y Mi día.
let catSel = null, pend = [], modo = 'gasto', editando = null;   // editando: el movimiento que se corrige
// Con "Muy insistente", al elegir una categoría ya pasada se recuerda cuánto va por encima.
function pintarPasado(){
  const el = $('pasadoAviso');
  const a = catSel && E.cfg?.insistencia === 'muy' && E.listo.movs
    ? Ritmo.avisos({categorias: E.cfg.categorias || [], movimientos: E.movs, mes: mesHoy(), inicio: E.cfg.inicio, tolerancia: Ritmo.tolerancia(E.cfg)}).find(x => x.id === catSel && x.nivel === 'pasado') : null;
  el.hidden = !a;
  if (a) el.textContent = `Ya vas ${money(a.gastado - a.limite)} por encima en ${a.nombre}. ¿De verdad lo necesitas?`;
}
function pintarPills(){
  const cats = E.cfg?.categorias || [];
  $('pills').innerHTML = [...cats, {id:'ahorro', nombre:'A mi ahorro'}].map(c => `<button type="button" class="pill" role="radio" aria-checked="${c.id === catSel}" data-cat="${esc(c.id)}">${esc(c.nombre)}</button>`).join('');
  pintarPasado();
}
$('fecha').value = hoyStr();

$('pills').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; catSel = b.dataset.cat; pintarPills(); });

$('rapido').addEventListener('submit', async e => {
  e.preventDefault();
  const m = parseMonto($('monto').value);
  if (!(m > 0)) return aviso('rapMsg', 'Escribe el monto.', true);
  const cat = modo === 'ingreso' ? 'ingreso' : catSel;
  if (!cat) return aviso('rapMsg', 'Elige una categoría.', true);
  const fecha = C.fechaValida($('fecha').value) ? $('fecha').value : hoyStr(), nota = $('nota').value.trim().slice(0, 60);
  const futuro = fecha > hoyStr() ? ` Queda programado para el ${fechaCorta(fecha)}.` : '';
  // Antes de anotar un ingreso nuevo, mira si ya está (por ejemplo, el sueldo confirmado en Hoy), para no contarlo dos veces.
  const ya = !editando && cat === 'ingreso' ? Calendario.ingresoRepetido({movimientos: E.movs, monto: m, fecha}) : null;
  if (ya){
    const ok = await confirmar({titulo: '¿Ya lo anotaste?', texto: 'Ya hay un ingreso parecido en esos días. Si es el mismo, no lo anotes otra vez: contaría dos veces.',
      detalle: `${esc(Desglose.limpiar(ya.nota) || 'Ingreso')} · <b>+${esc(money(+ya.monto || 0))}</b> · ${esc(fechaCorta(ya.fecha))}`, boton: 'Anotarlo también'});
    if (!ok) return aviso('rapMsg', 'No lo anoté. Si es otro ingreso, toca Guardar y elige «Anotarlo también».');
  }
  try {
    if (editando){
      const g = editando, campos = {monto: m, tipo: tipoDe(cat), categoria: cat, nota, fecha, editado: true};
      if (g.mes && fecha !== g.fecha) campos.mes = fecha.slice(0, 7);   // si cambió de fecha, cuenta en el mes nuevo
      await App.datos.actualizarMovimiento(g.id, campos);
      limpiarForm(); $('agregarDlg').close();
      toast('Listo, quedó corregido.' + futuro);
      return;
    }
    await App.datos.guardarMovimientos([{monto: m, tipo: tipoDe(cat), categoria: cat, nota, fecha, origen: 'manual'}]);
    limpiarForm(); $('agregarDlg').close();
    toast(`Guardado: ${modo === 'ingreso' ? '+' : ''}${money(m)}${cat === 'ahorro' ? ' a tu ahorro' : modo === 'ingreso' ? '' : ' en ' + catNombre(cat)}.` + futuro);
  } catch(err){ aviso('rapMsg', 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.', true); }
});

function limpiarForm(){ $('monto').value = ''; $('nota').value = ''; catSel = null; editando = null; pintarPills(); aviso('rapMsg', ''); }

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
    pend = []; pintarRevision(); $('vozTxt').value = ''; aviso('vozMsg', '');
    $('agregarDlg').close();
    toast(ok.length === 1 ? 'Guardé 1 movimiento.' : `Guardé ${ok.length} movimientos.`);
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
const TITULOS = {menu: 'Agregar', gasto: 'Anotar un gasto', ingreso: 'Anotar un ingreso', dictar: 'Dictar'};
function panel(p, fecha){
  $('editBorrar').hidden = true; $('editOrigen').hidden = true;
  $('agregarMenu').hidden = p !== 'menu';
  $('panelForm').hidden = p !== 'gasto' && p !== 'ingreso';
  $('panelVoz').hidden = p !== 'dictar';
  $('agregarVolver').hidden = p === 'menu';
  $('agregarTit').textContent = TITULOS[p];
  if (p === 'gasto' || p === 'ingreso'){
    modo = p; $('catZona').hidden = p === 'ingreso';
    $('fecha').value = fecha || hoyStr(); $('guardarBtn').textContent = p === 'ingreso' ? 'Guardar ingreso' : 'Guardar gasto';
    aviso('rapMsg', ''); pintarPills(); if (!editando) $('monto').focus();
  }
  if (p === 'dictar') $('vozTxt').focus();
}
function abrirHoja(p, fecha){
  if (editando) limpiarForm();
  const d = $('agregarDlg');
  if (!d.open) d.showModal();
  panel(p, fecha);
}

// ---- Corregir un movimiento: la misma hoja con sus datos, «Guardar cambios» y «Borrar» ----
const ORIGEN_LARGO = {extracto: 'Viene de tu extracto', voz: 'Lo dictaste', manual: 'Lo anotaste a mano', fijo: 'Pago fijo que se anotó solo', sueldo: 'Sueldo que confirmaste'};
function editar(id){
  const g = E.movs.find(x => x.id === id); if (!g) return;
  editando = g;
  const d = $('agregarDlg'); if (!d.open) d.showModal();
  panel(g.tipo === 'ingreso' ? 'ingreso' : 'gasto', C.fechaValida(g.fecha) ? g.fecha : hoyStr());
  catSel = g.tipo === 'ahorro' ? 'ahorro' : g.tipo === 'ingreso' ? null : (g.categoria || 'otros'); pintarPills();
  $('monto').value = String(+g.monto || 0); $('nota').value = g.nota || '';
  $('agregarTit').textContent = g.tipo === 'ingreso' ? 'Corregir ingreso' : 'Corregir gasto';
  $('guardarBtn').textContent = 'Guardar cambios'; $('agregarVolver').hidden = true; $('editBorrar').hidden = false;
  const origen = ORIGEN_LARGO[g.origen];
  $('editOrigen').textContent = (origen ? origen + (g.origen === 'extracto' && g.nota ? `: «${g.nota}»` : '') + '.' : '') + (g.editado ? ' Ya lo corregiste antes.' : '');
  $('editOrigen').hidden = !$('editOrigen').textContent;
}
$('editBorrar').addEventListener('click', () => {
  const g = editando; if (!g) return;
  limpiarForm(); $('agregarDlg').close(); borrarConConfirmar(g);
});
$('agregarDlg').addEventListener('close', () => { if (editando) limpiarForm(); });

// ---- Mi día ----
function pintarMiDia(){
  const hoy = hoyStr(), deHoy = E.movs.filter(g => g.fecha === hoy && C.mesDe(g) === hoy.slice(0, 7));
  const listo = (E.dias?.[hoy.slice(0, 7)] || {})[hoy] === 'listo';
  const gastado = deHoy.filter(g => g.tipo === 'gasto').reduce((t, g) => t + (+g.monto || 0), 0);
  $('miDiaTxt').textContent = (deHoy.length ? `Hoy anotaste ${deHoy.length === 1 ? '1 movimiento' : deHoy.length + ' movimientos'}: ${money(gastado)} en gastos.` : 'Todavía no anotaste nada hoy.')
    + (listo ? ' Hoy ya quedó cerrado.' : ' ¿Falta algo?');
  $('miDiaLista').innerHTML = deHoy.map(g => `<li><span class="d">${esc(fechaCorta(g.fecha))}</span><span class="n"><span class="t">${esc(Desglose.limpiar(g.nota) || catNombre(g.categoria))}</span><small>${g.tipo === 'ahorro' ? '→ ahorro' : esc(catNombre(g.categoria))}</small></span><span class="m ${g.tipo === 'ingreso' ? 'in' : g.tipo === 'ahorro' ? 'ah' : ''}">${g.tipo === 'ingreso' ? '+' : ''}${esc(money(+g.monto || 0))}</span></li>`).join('');
}
function abrirMiDia(){
  if ($('agregarDlg').open) $('agregarDlg').close();
  pintarMiDia(); $('miDiaDlg').showModal();
}
async function cerrarDia(texto){
  try { await App.datos.marcarDia(hoyStr(), 'listo'); $('miDiaDlg').close(); toast(texto); }
  catch(e){ toast('No se pudo guardar. Revisa tu conexión.'); }
}
$('diaTodo').addEventListener('click', () => cerrarDia('Listo: hoy quedó cerrado.'));
$('diaNada').addEventListener('click', () => cerrarDia('Listo: hoy sin gastos.'));
$('diaFalta').addEventListener('click', () => { $('miDiaDlg').close(); abrirHoja('gasto'); });

$('agregarMenu').addEventListener('click', e => {
  const b = e.target.closest('[data-agregar]'); if (!b) return;
  if (b.dataset.agregar === 'midia') abrirMiDia(); else panel(b.dataset.agregar);
});
$('agregarVolver').addEventListener('click', () => panel('menu'));
$('agregarCerrar').addEventListener('click', () => $('agregarDlg').close());
for (const id of ['agregarDlg', 'miDiaDlg']) $(id).addEventListener('click', e => { if (e.target === $(id)) $(id).close(); });
$('btnAgregar').addEventListener('click', () => abrirHoja('menu'));

App.vistas.agregar = {pintar(){ pintarPills(); if ($('miDiaDlg').open) pintarMiDia(); }};
// Lo usan Hoy (botón Mi día) y la lista de días pendientes ("Agregar gasto" de un día).
App.agregar = {abrir: fecha => abrirHoja('gasto', fecha), miDia: abrirMiDia, editar};
