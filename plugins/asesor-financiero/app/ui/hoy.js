// Pestaña Hoy: cuánto puedes gastar hoy, días por anotar, sueldo por confirmar, próximos 14 días,
// los 5 grupos con sus categorías y los movimientos del mes. También la lista de días pendientes y el calendario.
let borrado = null, calMes = null, calSel = null;
const selDias = new Set(), pospuestosAqui = new Set();

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
function fechaLarga(f){ const d = new Date(f + 'T12:00:00'); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; }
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
    $('hoyLbl').textContent = 'Sin presupuesto'; $('hoyNum').hidden = true;
    $('hoySub').textContent = asesorDoc ? 'Tu asesor ya lo armó: revísalo aquí abajo.' : 'Aún no hay presupuesto guardado.';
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
    $('hoyLbl').textContent = 'Te pasaste este mes';
    num.textContent = '−' + money(-r.quedaMes);
  } else {
    $('hoyLbl').textContent = 'Puedes gastar hoy';
    num.textContent = money(Math.max(0, r.hoyQueda));
  }
  num.classList.toggle('over', -r.quedaMes > Ritmo.tolerancia(E.cfg));
  const partes = [];
  if (r.hoyQueda < 0) partes.push(`Hoy vas ${money(-r.hoyQueda)} por encima del ritmo.`);
  const txtRacha = racha == null ? '' : `Racha: ${plural(racha, 'día anotado', 'días anotados')}`;
  if (!r.pasadoMes) partes.push(`Del día a día te quedan ${money(r.quedaMes)} para ${plural(r.diasQuedan, 'día', 'días')}` + (txtRacha ? ' · ' + txtRacha : '') + '.');
  else partes.push(`Cada gasto que no sea necesario aumenta lo que te pasaste.` + (txtRacha ? ' ' + txtRacha + '.' : ''));
  if (r.desdeDia) partes.push(`Este mes cuenta desde el día ${r.desdeDia}.`);
  $('hoySub').textContent = partes.join(' ');
}

// Lo que entró y salió este mes. Un sueldo confirmado se ve aquí al momento.
function pintarMes(mes){
  const r = C.resumenMes(E.movs, mes), el = $('hoyMes');
  el.hidden = !(r.entro || r.salio);
  const nombre = MESES[+mes.slice(5) - 1];
  el.innerHTML = `<span>${esc(nombre[0].toUpperCase() + nombre.slice(1))}: entró <b>${esc(money(r.entro))}</b></span> · <span>salió <b>${esc(money(r.salio))}</b></span>`;
}

function pintarPendientes(hoy){
  if (!E.listo.dias){ $('pendientes').hidden = true; return; }
  const pd = Dias.diasPendientes({inicio: E.cfg.inicio, hoy, diasDocs: E.dias, movimientos: E.movs, mesesDocs: E.meses});
  const n = pd.fechas.length;
  $('pendientes').hidden = !n;
  if (!n) return;
  let t = `${n === 1 ? 'Te falta' : 'Te faltan'} ${plural(n, 'día', 'días')} por anotar: ${Dias.rangos(pd.fechas)}.`;
  if (n >= 7) t += ' Si son muchos, pásale capturas o el extracto al asesor del chat, o márcalos juntos aquí.';
  if (pd.sinRecuerdo.length) t += ` ${pd.sinRecuerdo.length} sin recordar: pide el extracto.`;
  $('pendTxt').textContent = t;
}

let sueldoActual = null, guardandoSueldo = false;
function pintarSueldo(hoy){
  sueldoActual = sueldosVisibles(hoy)[0] || null;
  $('sueldoCard').hidden = !sueldoActual;
  if (!sueldoActual) return;
  const x = sueldoActual, nombre = x.ingreso.nombre || 'Sueldo';
  const que = /^sueldo$/i.test(nombre) ? 'tu sueldo' : `«${nombre}»`;
  let t = `¿Te llegó ${que} de ${money(x.monto)}? Tocaba el ${fechaCorta(x.fecha)}.`;
  if (x.extra) t += ' Es un pago extra: la idea es 50% a tu etapa de ahorro, 20% a apartados o metas y 30% libre.';
  $('sueldoTxt').textContent = t;
}
async function guardarSueldo(monto){
  const x = sueldoActual; if (!x || guardandoSueldo) return;
  guardandoSueldo = true;
  try {
    await App.datos.guardarMovimientos([{tipo: 'ingreso', categoria: 'ingreso', monto, nota: x.ingreso.nombre || 'Sueldo', fecha: x.fecha, origen: 'sueldo', sueldo: x.ingreso.id, sueldoFecha: x.fecha}]);
    $('sueldoForm').hidden = true; aviso('sueldoMsg', ''); toast(`Anotado: ${money(monto)} de ${x.ingreso.nombre || 'sueldo'}. Ya suma a lo que entró en ${MESES[+x.fecha.slice(5, 7) - 1]}.`);
  } catch(e){ aviso('sueldoMsg', 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.', true); }
  finally { guardandoSueldo = false; }
}
$('sueldoSi').addEventListener('click', () => { if (sueldoActual) guardarSueldo(sueldoActual.monto); });
$('sueldoOtro').addEventListener('click', () => { $('sueldoForm').hidden = false; $('sueldoMonto').focus(); });
$('sueldoForm').addEventListener('submit', e => {
  e.preventDefault();
  const m = parseMonto($('sueldoMonto').value);
  if (!(m > 0)) return aviso('sueldoMsg', 'Escribe el monto que llegó.', true);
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
  return `<li><span class="d">${esc(fechaCorta(x.fecha))}</span><span class="n">${esc(x.nombre)}<small>${x.tipo === 'sueldo' ? 'ingreso' : 'pago fijo'}</small></span><span class="m ${x.tipo === 'sueldo' ? 'in' : ''}">${signo}${esc(money(x.monto))}</span></li>`;
}
function pintarProximos(hoy){
  const lista = Calendario.proximos({cfg: E.cfg, hoy});
  $('proximos').innerHTML = lista.map(filaProximo).join('') || '<li class="nada">Nada programado en estos días.</li>';
}

// Los 5 grupos de este mes; cada categoría lleva su barra contra el límite.
function pintarGrupos(mes){
  const cats = E.cfg?.categorias || [], porCat = C.resumenMes(E.movs, mes).porCategoria;
  $('gruposHoy').innerHTML = GruposVista.html(Grupos.resumir(cats, porCat), {clave: 'gruposHoy', vacio: 'Todavía no hay gastos este mes.',
    limites: Object.fromEntries(cats.map(c => [c.id, c])), tol: Ritmo.tolerancia(E.cfg)});
}
GruposVista.alTocar('gruposHoy', ({cats, titulo}) => App.movs.abrir({titulo, meses: [mesHoy()], categorias: cats, periodo: mesLargo(mesHoy()).toLowerCase(),
  vacio: 'Todavía no hay gastos aquí este mes.'}));

const EN_HOY = 8;
function movsDelMes(mes){
  return E.movs.filter(g => C.mesDe(g) === mes).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.creado || '').localeCompare(a.creado || ''));
}
function pintarLista(mes){
  const orden = movsDelMes(mes);
  $('lista').innerHTML = orden.slice(0, EN_HOY).map(g => App.movs.fila(g)).join('') || '<li class="nada">Nada anotado este mes todavía.</li>';
  $('verTodos').hidden = orden.length <= EN_HOY;
  $('verTodos').textContent = `Ver los ${orden.length} del mes`;
  $('borrarEj').hidden = !E.movs.some(g => g.ejemplo);
}
const verMes = () => App.movs.abrir({titulo: 'Movimientos del mes', meses: [mesHoy()], tipos: App.movs.TODOS, orden: 'fecha', periodo: mesLargo(mesHoy()).toLowerCase()});
$('verTodos').addEventListener('click', verMes);
$('hoyMes').addEventListener('click', verMes);

// Borrar pide confirmación y deja Deshacer unos segundos. Lo usa la hoja para corregir un movimiento.
async function borrarConConfirmar(g){
  if (!g || !App.datos.listo) return;
  const que = Desglose.limpiar(g.nota) || catNombre(g.categoria);
  const ok = await confirmar({
    titulo: g.tipo === 'ingreso' ? '¿Borrar este ingreso?' : g.tipo === 'ahorro' ? '¿Borrar este movimiento al ahorro?' : '¿Borrar este gasto?',
    texto: 'Se quita de tu mes y de tus totales.',
    detalle: `${esc(que)} · <b>${g.tipo === 'ingreso' ? '+' : ''}${esc(money(+g.monto || 0))}</b> · ${esc(fechaCorta(g.fecha))}`
  });
  if (!ok) return;
  try { await App.datos.borrarMovimiento(g.id); borrado = g; toast(`Borrado: ${que}.`, true); }
  catch(err){ toast('No se pudo borrar.'); }
}

$('lista').addEventListener('click', e => { const b = e.target.closest('[data-mov]'); if (b) App.agregar.editar(b.dataset.mov); });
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
  try { await App.datos.guardarConfigEntera({...EJEMPLO, inicio: hoyStr()}); } catch(err){ toast('No se pudo guardar el presupuesto.'); }
});

$('btnMiDia').addEventListener('click', () => App.agregar.miDia());

// ---- Días pendientes ----
const ACCIONES = {nada: 'listo', todo: 'listo', olvido: 'sin-recuerdo'};
function pintarDias(hoy){
  const pd = Dias.diasPendientes({inicio: E.cfg.inicio, hoy, diasDocs: E.dias, movimientos: E.movs, mesesDocs: E.meses});
  const sin = new Set(pd.sinRecuerdo);
  for (const f of [...selDias]) if (!pd.fechas.includes(f)) selDias.delete(f);
  $('diasLista').innerHTML = pd.fechas.map(f => `<li data-dia="${f}">
    <label class="dia-sel"><input type="checkbox" data-sel="${f}"${selDias.has(f) ? ' checked' : ''}><span><b>${esc(fechaLarga(f))}</b>${sin.has(f) ? '<small>no lo recuerdas: pide el extracto</small>' : ''}</span></label>
    <div class="acc"><button type="button" class="ghost" data-accion="gasto">Agregar gasto</button><button type="button" class="ghost" data-accion="nada">No gasté nada</button><button type="button" class="ghost" data-accion="todo">Ya está todo</button><button type="button" class="ghost" data-accion="olvido">No me acuerdo</button></div>
  </li>`).join('') || '<li class="listos">¡Listo! No te falta ningún día.</li>';
  pintarSeleccion();
}
function pintarSeleccion(){
  $('diasCuantos').textContent = `Elegidos: ${selDias.size}`;
  for (const id of ['diasNada', 'diasTodo', 'diasOlvido']) $(id).disabled = !selDias.size;
}
async function marcar(fechas, estado){
  try { for (const f of fechas) await App.datos.marcarDia(f, estado); }
  catch(e){ toast('No se pudo guardar. Revisa tu conexión.'); }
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
    : `<button type="button" data-dia="${d}" class="${conAlgo.has(d) ? 'hay' : ''}${`${mes}-${pad(d)}` === hoy ? ' hoy' : ''}${d === calSel ? ' sel' : ''}" aria-label="${d} de ${MESES[+mes.slice(5) - 1]}${conAlgo.has(d) ? ', con pagos' : ''}">${d}</button>`).join('');
  if (calSel == null){ $('calDia').innerHTML = '<p class="hint">Los días con punto tienen un pago fijo o un sueldo. Toca un día para verlo.</p>'; return; }
  const delDia = items.filter(x => +x.fecha.slice(8, 10) === calSel);
  $('calDia').innerHTML = `<h4>${calSel} de ${MESES[+mes.slice(5) - 1]}</h4>` + (delDia.length ? `<ul class="list prox">${delDia.map(filaProximo).join('')}</ul>` : '<p class="hint">Nada programado este día.</p>');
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
  $('asesorLista').innerHTML = (asesorDoc.categorias || []).map(c => `<li><span><b>${esc(c.nombre)}</b><small>${c.clase === 'fijo' ? 'Fijo' : 'Día a día'}</small></span><span>${esc(fmt(c.limite))}</span></li>`).join('');
}
$('asesorEmpezar').addEventListener('click', async () => {
  if (!asesorDoc) return;
  const b = $('asesorEmpezar'); b.disabled = true; aviso('asesorMsg', '');
  try { await App.datos.guardarConfigEntera(Migracion.desdeAsesor(asesorDoc, hoyStr())); }
  catch(err){ b.disabled = false; return aviso('asesorMsg', 'No se pudo guardar. Revisa tu conexión.', true); }
  try { await App.datos.borrarPresupuestoDelAsesor(); } catch(err){ /* queda guardado igual; no se vuelve a ofrecer porque ya hay configuración */ }
  asesorDoc = null; b.disabled = false; $('asesorCard').hidden = true;
  toast('Listo: tu presupuesto quedó guardado.');
});

App.vistas.hoy = {pintar: pintarHoy};
