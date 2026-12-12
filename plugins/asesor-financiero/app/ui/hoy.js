// Pestaña Hoy: cuánto puedes gastar hoy, días por anotar, sueldo por confirmar, próximos 14 días,
// los 5 grupos con sus categorías y los movimientos del mes. También la lista de días pendientes y el calendario.
let borrado = null, calMes = null, calSel = null;
const selDias = new Set(), pospuestosAqui = new Set();

function fechaLarga(f){ const d = new Date(f + 'T12:00:00'); return tx('fecha.larga', {dia: Textos.dia(d.getDay()), d: d.getDate(), mes: Textos.mes(d.getMonth())}); }
const diasDelMes = mes => new Date(+mes.slice(0, 4), +mes.slice(5, 7), 0).getDate();

// localStorage puede fallar (modo privado, permisos): entonces se recuerda solo mientras la página está abierta.
const clavePospuesto = x => `sueldoPospuesto:${x.ingreso.id}:${x.fecha}`;
function pospuesto(x, hoy){
  try { if (localStorage.getItem(clavePospuesto(x)) === hoy) return true; } catch(e){}
  return pospuestosAqui.has(clavePospuesto(x) + ':' + hoy);
}

function sueldosVisibles(hoy){
  return Calendario.sueldosPorConfirmar({ingresos: E.cfg.ingresos || [], hoy, inicio: E.cfg.inicio, movimientos: E.movs}).filter(x => !pospuesto(x, hoy));
}

function pintarHoy(){
  if (!E.listo.cfg || !E.listo.movs){ $('hoyNum').textContent = '…'; return; }
  const hoy = hoyStr(), mes = hoy.slice(0, 7);
  if (!$('sub').dataset.error) $('sub').textContent = fechaLarga(hoy)[0].toUpperCase() + fechaLarga(hoy).slice(1);
  for (const id of ['pendientes', 'sueldoCard', 'proxBox', 'btnMiDia']) $(id).hidden = !E.cfg;
  pintarMes(mes);
  if (!E.cfg){
    revisarAsesor();
    $('hoyLbl').textContent = tx('hoy.sinPres'); $('hoyNum').hidden = true;
    $('hoySub').textContent = tx(asesorDoc ? 'hoy.asesorListo' : 'hoy.sinPresGuardado');
    $('vacio').hidden = !!asesorDoc; pintarAsesor(); pintarGrupos(mes); pintarLista(mes); return;
  }
  $('vacio').hidden = true; $('asesorCard').hidden = true; $('hoyNum').hidden = false;
  pintarHeroe(hoy);
  pintarPendientes(hoy);
  pintarSueldo(hoy);
  pintarProximos(hoy);
  pintarGrupos(mes);
  pintarLista(mes);
  if ($('diasDlg').open) pintarDias(hoy);
  if ($('calDlg').open) pintarCal();
}

function pintarHeroe(hoy){
  const r = Ritmo.puedesGastarHoy({categorias: E.cfg.categorias || [], movimientos: E.movs, hoy, inicio: E.cfg.inicio});
  const racha = E.listo.dias && C.fechaValida(E.cfg.inicio) ? Dias.racha({inicio: E.cfg.inicio, hoy, diasDocs: E.dias, movimientos: E.movs, mesesDocs: E.meses}) : null;
  const num = $('hoyNum');
  if (r.pasadoMes){
    $('hoyLbl').textContent = tx('hoy.tePasaste');
    num.textContent = '−' + money(-r.quedaMes);
  } else {
    $('hoyLbl').textContent = tx('hoy.puedes');
    num.textContent = money(Math.max(0, r.hoyQueda));
  }
  num.classList.toggle('over', -r.quedaMes > Ritmo.tolerancia(E.cfg));
  const partes = [];
  if (r.hoyQueda < 0) partes.push(tx('hoy.porEncima', {monto: money(-r.hoyQueda)}));
  const txtRacha = racha == null ? '' : tx('hoy.racha', {n: racha});
  if (!r.pasadoMes) partes.push(tx('hoy.quedan', {monto: money(r.quedaMes), n: r.diasQuedan}) + (txtRacha ? ' · ' + txtRacha : '') + '.');
  else partes.push(tx('hoy.cadaGasto') + (txtRacha ? ' ' + txtRacha + '.' : ''));
  if (r.desdeDia) partes.push(tx('hoy.desdeDia', {d: r.desdeDia}));
  $('hoySub').textContent = partes.join(' ');
}

// Lo que entró y salió este mes. Un sueldo confirmado se ve aquí al momento.
function pintarMes(mes){
  const r = C.resumenMes(E.movs, mes), el = $('hoyMes');
  el.hidden = !(r.entro || r.salio);
  const nombre = Textos.mes(+mes.slice(5) - 1);
  el.innerHTML = hx('hoy.mes', {mes: nombre[0].toUpperCase() + nombre.slice(1), entro: money(r.entro), salio: money(r.salio)});
}

function pintarPendientes(hoy){
  if (!E.listo.dias){ $('pendientes').hidden = true; return; }
  const pd = Dias.diasPendientes({inicio: E.cfg.inicio, hoy, diasDocs: E.dias, movimientos: E.movs, mesesDocs: E.meses});
  const n = pd.fechas.length;
  $('pendientes').hidden = !n;
  if (!n) return;
  let t = tx('hoy.pend', {n, rangos: Dias.rangos(pd.fechas)});
  if (n >= 7) t += tx('hoy.pend.muchos');
  if (pd.sinRecuerdo.length) t += tx('hoy.pend.sinRecuerdo', {n: pd.sinRecuerdo.length});
  $('pendTxt').textContent = t;
}

let sueldoActual = null, guardandoSueldo = false;
function pintarSueldo(hoy){
  sueldoActual = sueldosVisibles(hoy)[0] || null;
  $('sueldoCard').hidden = !sueldoActual;
  if (!sueldoActual) return;
  const x = sueldoActual, nombre = x.ingreso.nombre || tx('mas.sueldo.nombre.v');
  const que = /^(sueldo|paycheck)$/i.test(nombre) ? tx('hoy.sueldo.tuyo') : tx('comun.comillas', {x: nombre});
  let t = tx('hoy.sueldo.preg', {que, monto: money(x.monto), fecha: fechaCorta(x.fecha)});
  if (x.extra) t += tx('hoy.sueldo.extra');
  $('sueldoTxt').textContent = t;
}
async function guardarSueldo(monto){
  const x = sueldoActual; if (!x || guardandoSueldo) return;
  guardandoSueldo = true;
  try {
    await App.datos.guardarMovimientos([{tipo: 'ingreso', categoria: 'ingreso', monto, nota: x.ingreso.nombre || tx('mas.sueldo.nombre.v'), fecha: x.fecha, origen: 'sueldo', sueldo: x.ingreso.id, sueldoFecha: x.fecha}]);
    $('sueldoForm').hidden = true; aviso('sueldoMsg', ''); toast(tx('hoy.sueldo.anotado', {monto: money(monto), nombre: x.ingreso.nombre || tx('hoy.sueldo.min'), mes: Textos.mes(+x.fecha.slice(5, 7) - 1)}));
  } catch(e){ aviso('sueldoMsg', tx('comun.errReintentar'), true); }
  finally { guardandoSueldo = false; }
}
$('sueldoSi').addEventListener('click', () => { if (sueldoActual) guardarSueldo(sueldoActual.monto); });
$('sueldoOtro').addEventListener('click', () => { $('sueldoForm').hidden = false; $('sueldoMonto').focus(); });
$('sueldoForm').addEventListener('submit', e => {
  e.preventDefault();
  const m = parseMonto($('sueldoMonto').value);
  if (!(m > 0)) return aviso('sueldoMsg', tx('hoy.sueldo.escribe'), true);
  $('sueldoMonto').value = ''; guardarSueldo(m);
});
$('sueldoNo').addEventListener('click', () => {
  const x = sueldoActual, hoy = hoyStr(); if (!x) return;
  try { localStorage.setItem(clavePospuesto(x), hoy); } catch(e){ pospuestosAqui.add(clavePospuesto(x) + ':' + hoy); }
  pospuestosAqui.add(clavePospuesto(x) + ':' + hoy);
  $('sueldoForm').hidden = true; aviso('sueldoMsg', ''); pintarHoy();
});

function filaProximo(x){
  const signo = x.tipo === 'sueldo' ? '+' : '−';
  return `<li><span class="d">${esc(fechaCorta(x.fecha))}</span><span class="n">${esc(x.nombre)}<small>${esc(tx(x.tipo === 'sueldo' ? 'prox.ingreso' : 'prox.fijo'))}</small></span><span class="m ${x.tipo === 'sueldo' ? 'in' : ''}">${signo}${esc(money(x.monto))}</span></li>`;
}
function pintarProximos(hoy){
  const lista = Calendario.proximos({cfg: E.cfg, hoy});
  $('proximos').innerHTML = lista.map(filaProximo).join('') || `<li class="nada">${esc(tx('hoy.prox.nada'))}</li>`;
}

// Los 5 grupos de este mes; cada categoría lleva su barra contra el límite.
function pintarGrupos(mes){
  const cats = E.cfg?.categorias || [], porCat = C.resumenMes(E.movs, mes).porCategoria;
  $('gruposHoy').innerHTML = GruposVista.html(Grupos.resumir(cats, porCat), {clave: 'gruposHoy', vacio: tx('hoy.grupos.vacio'),
    limites: Object.fromEntries(cats.map(c => [c.id, c])), tol: Ritmo.tolerancia(E.cfg)});
}
GruposVista.alTocar('gruposHoy', ({cats, titulo}) => App.movs.abrir({titulo, meses: [mesHoy()], categorias: cats, periodo: mesPeriodo(mesHoy()),
  vacio: tx('hoy.movs.vacio')}));

const EN_HOY = 8;
function movsDelMes(mes){
  return E.movs.filter(g => C.mesDe(g) === mes).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.creado || '').localeCompare(a.creado || ''));
}
function pintarLista(mes){
  const orden = movsDelMes(mes);
  $('lista').innerHTML = orden.slice(0, EN_HOY).map(g => App.movs.fila(g)).join('') || `<li class="nada">${esc(tx('hoy.lista.nada'))}</li>`;
  $('verTodos').hidden = orden.length <= EN_HOY;
  $('verTodos').textContent = tx('hoy.verLos', {n: orden.length});
  $('borrarEj').hidden = !E.movs.some(g => g.ejemplo);
}
const verMes = () => App.movs.abrir({titulo: tx('hoy.movs'), meses: [mesHoy()], tipos: App.movs.TODOS, orden: 'fecha', periodo: mesPeriodo(mesHoy())});
$('verTodos').addEventListener('click', verMes);
$('hoyMes').addEventListener('click', verMes);

// Borrar pide confirmación y deja Deshacer unos segundos. Lo usa la hoja para corregir un movimiento.
async function borrarConConfirmar(g){
  if (!g || !App.datos.listo) return;
  const que = Desglose.limpiar(g.nota) || catNombre(g.categoria);
  const ok = await confirmar({
    titulo: tx(g.tipo === 'ingreso' ? 'borrar.ingreso' : g.tipo === 'ahorro' ? 'borrar.ahorro' : 'borrar.gasto'),
    texto: tx('borrar.texto'),
    detalle: `${esc(que)} · <b>${g.tipo === 'ingreso' ? '+' : ''}${esc(money(+g.monto || 0))}</b> · ${esc(fechaCorta(g.fecha))}`
  });
  if (!ok) return;
  try { await App.datos.borrarMovimiento(g.id); borrado = g; toast(tx('borrar.hecho', {que}), true); }
  catch(err){ toast(tx('borrar.error')); }
}

$('lista').addEventListener('click', e => { const b = e.target.closest('[data-mov]'); if (b) App.agregar.editar(b.dataset.mov); });
$('deshacer').addEventListener('click', async () => {
  if (!borrado || !App.datos.listo) return; const g = borrado; borrado = null;
  try { await App.datos.restaurarMovimiento(g); toast(tx('deshacer.hecho')); } catch(err){ toast(tx('deshacer.error')); }
});
$('borrarEj').addEventListener('click', async () => {
  const ej = E.movs.filter(g => g.ejemplo); if (!ej.length || !App.datos.listo) return;
  const ok = await confirmar({
    titulo: tx('ejemplos.titulo', {n: ej.length}),
    texto: tx('ejemplos.texto'),
    boton: tx('ejemplos.boton', {n: ej.length})
  });
  if (!ok) return;
  try { for (const g of ej) await App.datos.borrarMovimiento(g.id); toast(tx('ejemplos.hecho', {n: ej.length})); } catch(err){ toast(tx('ejemplos.error')); }
});
$('usarEj').addEventListener('click', async () => {
  try { await App.datos.guardarConfigEntera({...ejemplo(), inicio: hoyStr(), ...idiomaElegido()}); } catch(err){ toast(tx('hoy.ejemplo.error')); }
});

$('btnMiDia').addEventListener('click', () => App.agregar.miDia());

// ---- Días pendientes ----
const ACCIONES = {nada: 'listo', todo: 'listo', olvido: 'sin-recuerdo'};
function pintarDias(hoy){
  const pd = Dias.diasPendientes({inicio: E.cfg.inicio, hoy, diasDocs: E.dias, movimientos: E.movs, mesesDocs: E.meses});
  const sin = new Set(pd.sinRecuerdo);
  for (const f of [...selDias]) if (!pd.fechas.includes(f)) selDias.delete(f);
  $('diasLista').innerHTML = pd.fechas.map(f => `<li data-dia="${f}">
    <label class="dia-sel"><input type="checkbox" data-sel="${f}"${selDias.has(f) ? ' checked' : ''}><span><b>${esc(fechaLarga(f))}</b>${sin.has(f) ? `<small>${esc(tx('dias.sinRecuerdo'))}</small>` : ''}</span></label>
    <div class="acc"><button type="button" class="ghost" data-accion="gasto">${esc(tx('dias.agregarGasto'))}</button><button type="button" class="ghost" data-accion="nada">${esc(tx('dias.nada'))}</button><button type="button" class="ghost" data-accion="todo">${esc(tx('dias.todo'))}</button><button type="button" class="ghost" data-accion="olvido">${esc(tx('dias.olvido'))}</button></div>
  </li>`).join('') || `<li class="listos">${esc(tx('dias.listos'))}</li>`;
  pintarSeleccion();
}
function pintarSeleccion(){
  $('diasCuantos').textContent = tx('dias.elegidos', {n: selDias.size});
  for (const id of ['diasNada', 'diasTodo', 'diasOlvido']) $(id).disabled = !selDias.size;
}
async function marcar(fechas, estado){
  try { for (const f of fechas) await App.datos.marcarDia(f, estado); }
  catch(e){ toast(tx('comun.errConexion')); }
}
$('pendAbrir').addEventListener('click', () => { selDias.clear(); pintarDias(hoyStr()); $('diasDlg').showModal(); });
$('diasLista').addEventListener('change', e => {
  const c = e.target.closest('[data-sel]'); if (!c) return;
  if (c.checked) selDias.add(c.dataset.sel); else selDias.delete(c.dataset.sel);
  pintarSeleccion();
});
$('diasLista').addEventListener('click', e => {
  const b = e.target.closest('[data-accion]'); if (!b) return;
  const f = b.closest('[data-dia]').dataset.dia, a = b.dataset.accion;
  if (a === 'gasto'){ $('diasDlg').close(); App.agregar.abrir(f); return; }
  selDias.delete(f); marcar([f], ACCIONES[a]);
});
for (const [id, a] of [['diasNada', 'nada'], ['diasTodo', 'todo'], ['diasOlvido', 'olvido']])
  $(id).addEventListener('click', () => { const fs = [...selDias]; selDias.clear(); pintarSeleccion(); marcar(fs, ACCIONES[a]); });

// ---- Calendario ----
function pintarCal(){
  const mes = calMes, n = diasDelMes(mes), hoy = hoyStr();
  const items = E.cfg ? Calendario.proximos({cfg: E.cfg, hoy: mes + '-01', dias: n}) : [];
  const conAlgo = new Set(items.map(x => +x.fecha.slice(8, 10)));
  $('calTit').textContent = mesLargo(mes);
  $('calGrid').innerHTML = Calendario.semanas(mes).flat().map(d => d == null ? '<span class="vacio"></span>'
    : `<button type="button" data-dia="${d}" class="${conAlgo.has(d) ? 'hay' : ''}${`${mes}-${pad(d)}` === hoy ? ' hoy' : ''}${d === calSel ? ' sel' : ''}" aria-label="${esc(tx('cal.dia', {d, mes: Textos.mes(+mes.slice(5) - 1)}) + (conAlgo.has(d) ? tx('cal.conPagos') : ''))}">${d}</button>`).join('');
  if (calSel == null){ $('calDia').innerHTML = `<p class="hint">${esc(tx('cal.hint'))}</p>`; return; }
  const delDia = items.filter(x => +x.fecha.slice(8, 10) === calSel);
  $('calDia').innerHTML = `<h4>${esc(tx('cal.dia', {d: calSel, mes: Textos.mes(+mes.slice(5) - 1)}))}</h4>` + (delDia.length ? `<ul class="list prox">${delDia.map(filaProximo).join('')}</ul>` : `<p class="hint">${esc(tx('cal.nada'))}</p>`);
}
const moverMes = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
$('verCal').addEventListener('click', () => { calMes = mesHoy(); calSel = null; pintarCal(); $('calDlg').showModal(); });
$('calAnt').addEventListener('click', () => { calMes = moverMes(calMes, -1); calSel = null; pintarCal(); });
$('calSig').addEventListener('click', () => { calMes = moverMes(calMes, 1); calSel = null; pintarCal(); });
$('calGrid').addEventListener('click', e => { const b = e.target.closest('[data-dia]'); if (!b) return; calSel = +b.dataset.dia; pintarCal(); });

for (const id of ['diasDlg', 'calDlg']) $(id).addEventListener('click', e => { if (e.target === $(id)) $(id).close(); });

// ---- Presupuesto que dejó el asesor del chat ----
// Solo se busca si todavía no hay configuración propia; Empezar lo guarda en el espacio privado y borra el compartido.
let asesorDoc = null, asesorBuscado = false;
function revisarAsesor(){
  if (asesorBuscado || !App.datos.listo) return;
  asesorBuscado = true;
  App.datos.presupuestoDelAsesor().then(d => { asesorDoc = d; if (!E.cfg) pintarHoy(); });
}
function pintarAsesor(){
  $('asesorCard').hidden = !asesorDoc;
  if (!asesorDoc) return;
  const fmt = n => Dinero.formato(+n || 0, asesorDoc.moneda || 'USD');
  $('asesorLista').innerHTML = (asesorDoc.categorias || []).map(c => `<li><span><b>${esc(c.nombre)}</b><small>${esc(tx(c.clase === 'fijo' ? 'clase.fijo' : 'clase.dia'))}</small></span><span>${esc(fmt(c.limite))}</span></li>`).join('');
}
$('asesorEmpezar').addEventListener('click', async () => {
  if (!asesorDoc) return;
  const b = $('asesorEmpezar'); b.disabled = true; aviso('asesorMsg', '');
  try { await App.datos.guardarConfigEntera({...Migracion.desdeAsesor(asesorDoc, hoyStr()), ...idiomaElegido()}); }
  catch(err){ b.disabled = false; return aviso('asesorMsg', tx('comun.errConexion'), true); }
  try { await App.datos.borrarPresupuestoDelAsesor(); } catch(err){ /* queda guardado igual; no se vuelve a ofrecer porque ya hay configuración */ }
  asesorDoc = null; b.disabled = false; $('asesorCard').hidden = true;
  toast(tx('hoy.asesor.listo'));
});

App.vistas.hoy = {pintar: pintarHoy};
