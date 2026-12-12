// Hoja "+": gasto, ingreso, dictar y Mi día.
let catSel = null, pend = [], modo = 'gasto', editando = null;   // editando: el movimiento que se corrige
// Estado de Claude y del dictado en Más, y del micrófono: se guardan para volver a escribirlos si cambia el idioma.
let estadoClaude = {clave: 'estado.claude.sinProbar'}, estadoDict = 'estado.dict.buscando', micOyendo = false;
const pintarClaude = () => { $('eClaude').innerHTML = hx(estadoClaude.clave, estadoClaude.datos); };
App.idioma.alCambiar(() => {
  pintarClaude(); $('eDict').textContent = tx(estadoDict);
  $('micTxt').textContent = tx(micOyendo ? 'agregar.detener' : 'agregar.dictar');
  if (!$('entender').disabled) $('entender').textContent = tx('agregar.entender');
});
// Con "Muy insistente", al elegir una categoría ya pasada se recuerda cuánto va por encima.
function pintarPasado(){
  const el = $('pasadoAviso');
  const a = catSel && E.cfg?.insistencia === 'muy' && E.listo.movs
    ? Ritmo.avisos({categorias: E.cfg.categorias || [], movimientos: E.movs, mes: mesHoy(), inicio: E.cfg.inicio, tolerancia: Ritmo.tolerancia(E.cfg)}).find(x => x.id === catSel && x.nivel === 'pasado') : null;
  el.hidden = !a;
  if (a) el.textContent = tx('agregar.pasado', {monto: money(a.gastado - a.limite), nombre: a.nombre});
}
function pintarPills(){
  const cats = E.cfg?.categorias || [];
  $('pills').innerHTML = [...cats, {id:'ahorro', nombre: tx('cat.ahorro')}].map(c => `<button type="button" class="pill" role="radio" aria-checked="${c.id === catSel}" data-cat="${esc(c.id)}">${esc(c.nombre)}</button>`).join('');
  pintarPasado();
}
$('fecha').value = hoyStr();

$('pills').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; catSel = b.dataset.cat; pintarPills(); });

$('rapido').addEventListener('submit', async e => {
  e.preventDefault();
  const m = parseMonto($('monto').value);
  if (!(m > 0)) return aviso('rapMsg', tx('agregar.escribeMonto'), true);
  const cat = modo === 'ingreso' ? 'ingreso' : catSel;
  if (!cat) return aviso('rapMsg', tx('agregar.eligeCat'), true);
  const fecha = C.fechaValida($('fecha').value) ? $('fecha').value : hoyStr(), nota = $('nota').value.trim().slice(0, 60);
  const futuro = fecha > hoyStr() ? tx('agregar.futuro', {fecha: fechaCorta(fecha)}) : '';
  // Antes de anotar un ingreso nuevo, mira si ya está (por ejemplo, el sueldo confirmado en Hoy), para no contarlo dos veces.
  const ya = !editando && cat === 'ingreso' ? Calendario.ingresoRepetido({movimientos: E.movs, monto: m, fecha}) : null;
  if (ya){
    const ok = await confirmar({titulo: tx('agregar.ya.titulo'), texto: tx('agregar.ya.texto'),
      detalle: `${esc(Desglose.limpiar(ya.nota) || tx('cat.ingreso'))} · <b>+${esc(money(+ya.monto || 0))}</b> · ${esc(fechaCorta(ya.fecha))}`, boton: tx('agregar.ya.boton')});
    if (!ok) return aviso('rapMsg', tx('agregar.ya.no'));
  }
  try {
    if (editando){
      const g = editando, campos = {monto: m, tipo: tipoDe(cat), categoria: cat, nota, fecha, editado: true};
      if (g.mes && fecha !== g.fecha) campos.mes = fecha.slice(0, 7);   // si cambió de fecha, cuenta en el mes nuevo
      await App.datos.actualizarMovimiento(g.id, campos);
      limpiarForm(); $('agregarDlg').close();
      toast(tx('agregar.corregido') + futuro);
      return;
    }
    await App.datos.guardarMovimientos([{monto: m, tipo: tipoDe(cat), categoria: cat, nota, fecha, origen: 'manual'}]);
    limpiarForm(); $('agregarDlg').close();
    const monto = (modo === 'ingreso' ? '+' : '') + money(m);
    toast(tx(cat === 'ahorro' ? 'agregar.guardado.ahorro' : modo === 'ingreso' ? 'agregar.guardado' : 'agregar.guardado.en', {monto, cat: catNombre(cat)}) + futuro);
  } catch(err){ aviso('rapMsg', tx('comun.errReintentar'), true); }
});

function limpiarForm(){ $('monto').value = ''; $('nota').value = ''; catSel = null; editando = null; pintarPills(); aviso('rapMsg', ''); }

function pintarRevision(){
  const cats = E.cfg?.categorias || [];
  const opts = sel => cats.map(c => `<option value="${esc(c.id)}"${c.id === sel ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('') + `<option value="ingreso"${sel === 'ingreso' ? ' selected' : ''}>${esc(tx('cat.ingreso'))}</option><option value="ahorro"${sel === 'ahorro' ? ' selected' : ''}>${esc(tx('cat.ahorro'))}</option>`;
  $('revLista').innerHTML = pend.map((p, i) => `<li><input aria-label="${esc(tx('agregar.monto'))}" inputmode="decimal" data-i="${i}" data-k="monto" value="${esc(p.monto)}"><select aria-label="${esc(tx('agregar.categoria'))}" data-i="${i}" data-k="categoria">${opts(p.tipo === 'gasto' ? p.categoria : p.tipo)}</select><button class="x" type="button" data-quitar="${i}" aria-label="${esc(tx('agregar.quitar'))}">×</button><span class="full">${esc(p.nota || '')}${p.nota ? ' · ' : ''}${esc(fechaCorta(p.fecha))}</span></li>`).join('');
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
  if (!ok.length) return aviso('vozMsg', tx('agregar.sinMontos'), true);
  try {
    await App.datos.guardarMovimientos(ok.map(p => ({...p, origen: 'voz'})));
    pend = []; pintarRevision(); $('vozTxt').value = ''; aviso('vozMsg', '');
    $('agregarDlg').close();
    toast(tx('agregar.guardeN', {n: ok.length}));
  } catch(err){ aviso('vozMsg', tx('comun.errIntenta'), true); }
});

$('entender').addEventListener('click', async () => {
  const txt = $('vozTxt').value.trim();
  if (!txt) return aviso('vozMsg', tx('agregar.escribeODicta'), true);
  if (!E.cfg) return aviso('vozMsg', tx('agregar.faltaPres'), true);
  const sample = await window.claude?.use?.('sample');
  if (!sample){ estadoClaude = {clave: 'estado.claude.no'}; pintarClaude(); return aviso('vozMsg', tx('agregar.sinClaude'), true); }
  const btn = $('entender'); btn.disabled = true; btn.textContent = tx('agregar.entendiendo'); aviso('vozMsg', '');
  const now = new Date(), cats = E.cfg.categorias;
  const prompt = tx('agregar.prompt', {dia: Textos.dia(now.getDay()), hoy: hoyStr(), cats: cats.map(c => `${c.id} = ${c.nombre}`).join('; '),
    moneda: E.cfg.moneda || 'USD', txt: txt.slice(0, 1500)});
  try {
    const r = await sample.json(prompt, {modelTier: 'quick'});
    const ids = new Set(cats.map(c => c.id));
    const lista = Array.isArray(r?.movimientos) ? r.movimientos : Array.isArray(r) ? r : [];
    pend = lista.map(m => {
      const tipo = m?.tipo === 'ingreso' || m?.tipo === 'ahorro' ? m.tipo : 'gasto';
      return {monto: parseMonto(m?.monto), tipo, categoria: tipo !== 'gasto' ? tipo : (ids.has(m?.categoria) ? m.categoria : (ids.has('otros') ? 'otros' : cats[0].id)), nota: String(m?.nota || '').slice(0, 60), fecha: C.fechaValida(m?.fecha) ? m.fecha : hoyStr()};
    }).filter(m => m.monto > 0);
    pintarRevision();
    estadoClaude = {clave: 'estado.claude.ok'}; pintarClaude();
    const dudas = typeof r?.dudas === 'string' ? r.dudas.trim() : '';
    if (!pend.length) aviso('vozMsg', dudas || tx('agregar.sinMontosVoz'), true);
    else aviso('vozMsg', (dudas ? dudas + ' ' : '') + tx('agregar.revisa'));
  } catch(err){
    if (err?.code === 'not_granted') aviso('vozMsg', tx('agregar.claudeSinPermiso'), true);
    else if (err?.code === 'rate_limited') aviso('vozMsg', tx('agregar.claudeOcupado'), true);
    else aviso('vozMsg', tx('agregar.claudeFallo'), true);
    estadoClaude = {clave: 'estado.claude.fallo', datos: {codigo: err?.code || 'error'}}; pintarClaude();
  } finally { btn.disabled = false; btn.textContent = tx('agregar.entender'); }
});


(async () => {
  const d = await window.claude?.use?.('dictation');
  if (!d){ estadoDict = 'estado.dict.no'; $('eDict').textContent = tx(estadoDict); return; }
  estadoDict = 'estado.dict.si'; $('eDict').textContent = tx(estadoDict);
  const mic = $('mic'); mic.hidden = false; let base = '';
  d.onPartial(({text}) => { $('vozTxt').value = (base + ' ' + text).trim(); });
  d.onFinal(({text}) => { base = (base + ' ' + text).trim(); $('vozTxt').value = base; });
  d.onState(({state}) => { micOyendo = state === 'listening'; mic.classList.toggle('on', micOyendo); $('micTxt').textContent = tx(micOyendo ? 'agregar.detener' : 'agregar.dictar'); });
  mic.addEventListener('click', () => {
    if (micOyendo){ d.stop().catch(() => {}); return; }
    base = $('vozTxt').value.trim();
    d.start().catch(e => { if (e?.code === 'not_granted'){ mic.hidden = true; aviso('vozMsg', tx('agregar.sinMic'), true); } });
  });
})();
const TITULOS = {menu: 'agregar.titulo', gasto: 'agregar.t.gasto', ingreso: 'agregar.t.ingreso', dictar: 'agregar.dictar'};
function panel(p, fecha){
  $('editBorrar').hidden = true; $('editOrigen').hidden = true;
  $('agregarMenu').hidden = p !== 'menu';
  $('panelForm').hidden = p !== 'gasto' && p !== 'ingreso';
  $('panelVoz').hidden = p !== 'dictar';
  $('agregarVolver').hidden = p === 'menu';
  $('agregarTit').textContent = tx(TITULOS[p]);
  if (p === 'gasto' || p === 'ingreso'){
    modo = p; $('catZona').hidden = p === 'ingreso';
    $('fecha').value = fecha || hoyStr(); $('guardarBtn').textContent = tx(p === 'ingreso' ? 'agregar.guardarIngreso' : 'agregar.guardarGasto');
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
const ORIGEN_LARGO = new Set(['extracto', 'voz', 'manual', 'fijo', 'sueldo']);
function editar(id){
  const g = E.movs.find(x => x.id === id); if (!g) return;
  editando = g;
  const d = $('agregarDlg'); if (!d.open) d.showModal();
  panel(g.tipo === 'ingreso' ? 'ingreso' : 'gasto', C.fechaValida(g.fecha) ? g.fecha : hoyStr());
  catSel = g.tipo === 'ahorro' ? 'ahorro' : g.tipo === 'ingreso' ? null : (g.categoria || 'otros'); pintarPills();
  $('monto').value = String(+g.monto || 0); $('nota').value = g.nota || '';
  $('agregarTit').textContent = tx(g.tipo === 'ingreso' ? 'agregar.corregirIngreso' : 'agregar.corregirGasto');
  $('guardarBtn').textContent = tx('agregar.guardarCambios'); $('agregarVolver').hidden = true; $('editBorrar').hidden = false;
  const origen = ORIGEN_LARGO.has(g.origen) ? tx('origenLargo.' + g.origen) : '';
  $('editOrigen').textContent = (origen ? origen + (g.origen === 'extracto' && g.nota ? ': ' + tx('comun.comillas', {x: g.nota}) : '') + '.' : '') + (g.editado ? tx('agregar.yaCorregido') : '');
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
  $('miDiaTxt').textContent = (deHoy.length ? tx('midia.anotaste', {n: deHoy.length, monto: money(gastado)}) : tx('midia.nadaAun'))
    + tx(listo ? 'midia.cerrado' : 'midia.falta.preg');
  $('miDiaLista').innerHTML = deHoy.map(g => `<li><span class="d">${esc(fechaCorta(g.fecha))}</span><span class="n"><span class="t">${esc(Desglose.limpiar(g.nota) || catNombre(g.categoria))}</span><small>${esc(g.tipo === 'ahorro' ? tx('movs.aAhorro') : catNombre(g.categoria))}</small></span><span class="m ${g.tipo === 'ingreso' ? 'in' : g.tipo === 'ahorro' ? 'ah' : ''}">${g.tipo === 'ingreso' ? '+' : ''}${esc(money(+g.monto || 0))}</span></li>`).join('');
}
function abrirMiDia(){
  if ($('agregarDlg').open) $('agregarDlg').close();
  pintarMiDia(); $('miDiaDlg').showModal();
}
async function cerrarDia(texto){
  try { await App.datos.marcarDia(hoyStr(), 'listo'); $('miDiaDlg').close(); toast(texto); }
  catch(e){ toast(tx('comun.errConexion')); }
}
$('diaTodo').addEventListener('click', () => cerrarDia(tx('midia.listoCerrado')));
$('diaNada').addEventListener('click', () => cerrarDia(tx('midia.listoSinGastos')));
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
