// Pestaña Historial: total del período, gráfica mes a mes y detalle de cada mes.
let periodo = '6', mesDet = null, mesesGrupos = [];
const mesCorto = m => Textos.mes(+m.slice(5) - 1, true) + ' ' + m.slice(0, 4);
function lineaMes(r, est){
  if (est === 'en-curso') return r.n ? tx('hist.va', {monto: conSigno(r.resultado)}) : tx('hist.sinMovs');
  if (r.resultado < 0) return tx('hist.teFalto');
  if (r.resultado > 0) return r.tasa !== null ? tx('hist.ahorraste', {pct: Math.round(r.tasa * 100)}) : tx('hist.teSobro');
  return tx('hist.igual');
}
function barra(x, y0, h, w, arriba){
  if (!(h >= .5)) return '';
  const r = Math.min(4, h, w / 2), l = (x - w / 2).toFixed(1), d = (x + w / 2).toFixed(1), s = arriba ? -1 : 1, f = n => n.toFixed(1);
  return `M${l},${f(y0)}V${f(y0 + s * (h - r))}Q${l},${f(y0 + s * h)} ${f(+l + r)},${f(y0 + s * h)}H${f(+d - r)}Q${d},${f(y0 + s * h)} ${d},${f(y0 + s * (h - r))}V${f(y0)}Z`;
}
// Resultado corto para la fila de la gráfica: −$4,834 o +$2.3k cuando no cabe.
function grafica(rs, actual){
  // A la izquierda, "entró" y "salió" nombran las barras; debajo de cada mes, su resultado (cifra si cabe, punto si no).
  const n = rs.length || 1, G = 40, W = 340, slot = (W - G) / n, cifras = slot >= 46;
  const H = 222, top = 8, bot = 48;
  const maxIn = Math.max(1, ...rs.map(r => Math.max(0, r.entro))), maxOut = Math.max(1, ...rs.map(r => Math.max(0, r.salio)));
  const k = (H - top - bot) / (maxIn + maxOut), y0 = top + maxIn * k, bw = Math.max(6, Math.min(18, slot * .4));
  const cada = Math.ceil(26 / slot); // si no caben todos los nombres, uno de cada tantos, contando desde el más nuevo
  const g = rs.map((r, i) => {
    const x = G + slot * i + slot / 2, mes = Textos.mes(+r.mes.slice(5) - 1, true), neg = r.resultado < 0 ? ' neg' : '';
    const res = cifras ? `<text class="rt${neg}" x="${x.toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(corto(r.resultado))}</text>`
      : `<circle class="rt${neg}" cx="${x.toFixed(1)}" cy="${H - 10}" r="4"><title>${esc(conSigno(r.resultado))}</title></circle>`;
    return `<g class="mes" data-abrir="${esc(r.mes)}" tabindex="0" role="button" aria-label="${esc(tx('hist.aria', {mes: mesLargo(r.mes), entro: money(r.entro), salio: money(r.salio), que: tx(r.resultado < 0 ? 'hist.teFalto' : 'hist.teSobro'), monto: money(Math.abs(r.resultado))}))}">`
      + `<rect class="hit" x="${(G + slot * i).toFixed(1)}" y="0" width="${slot.toFixed(1)}" height="${H}" rx="6" fill="transparent"/>`
      + `<path d="${barra(x, y0 - 1, Math.max(0, r.entro) * k, bw, true)}" fill="var(--s-in)"/>`
      + `<path d="${barra(x, y0 + 1, Math.max(0, r.salio) * k, bw, false)}" fill="var(--s-out)"/>`
      + ((n - 1 - i) % cada ? '' : `<text x="${x.toFixed(1)}" y="${H - bot + 18}" text-anchor="middle"${r.mes === actual ? ' class="act"' : ''}>${esc(mes)}</text>`) + `${res}</g>`;
  }).join('');
  const lbl = `<text class="lbl" x="0" y="${(y0 - 6).toFixed(1)}">${esc(tx('hist.g.entro'))}</text><text class="lbl" x="0" y="${(y0 + 16).toFixed(1)}">${esc(tx('hist.g.salio'))}</text><text class="lbl" x="0" y="${H - 6}">${esc(tx('hist.g.quedo'))}</text>`;
  // La curva de lo que quedó cada mes, en la misma escala que las barras: arriba de la línea si sobró, abajo si faltó.
  const pts = rs.map((r, i) => [G + slot * i + slot / 2, y0 - r.resultado * k]), d = Curva.camino(pts);
  const curva = (pts.length > 1 ? `<path class="curva-fondo" d="${d}"/><path class="curva" d="${d}"/>` : '')
    + pts.map(([x, y]) => `<circle class="punto" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`).join('');
  $('hGraf').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tx('hist.g.aria'))}">${lbl}<line class="cero" x1="${G}" x2="${W}" y1="${y0.toFixed(1)}" y2="${y0.toFixed(1)}"/>${g}${curva}</svg><div class="tip" id="hTip" hidden></div>`;
}
function pintarHistorial(){
  if (!E.listo.cfg || !E.listo.movs) return;
  const actual = mesHoy(), todos = C.listaMeses(E.movs, actual, Object.keys(E.meses));
  const sel = periodo === 'todo' ? todos : todos.slice(0, +periodo);
  // El total cuenta los meses terminados: el mes en curso va a medias y lo deformaría. Si no hay otro, va él solo.
  const rs = sel.map(m => C.resumenMes(E.movs, m)), cerrados = rs.filter(r => r.mes !== actual), base = cerrados.length ? cerrados : rs, t = C.resumenPeriodo(base);
  $('hLbl').textContent = tx(t.resultado < 0 ? 'hist.TeFalto' : 'hist.TeSobro');
  $('hNum').textContent = money(Math.abs(t.resultado)); $('hNum').classList.toggle('over', t.resultado < 0);
  const enCurso = base.length < rs.length ? tx('hist.sinContar', {mes: Textos.mes(+actual.slice(5) - 1)}) : base.some(r => r.mes === actual) ? tx('hist.vaEnCurso') : '';
  $('hSub').textContent = tx('hist.sub', {entro: money(t.entro), salio: money(t.salio), n: base.length}) + enCurso;
  $('hAhorro').textContent = tx('hist.ahorro', {monto: money(t.ahorro)}); $('hAhorro').hidden = !t.ahorro;
  grafica([...rs].reverse(), actual);
  const g = Grupos.resumir(E.cfg?.categorias || [], Grupos.juntar(base.map(r => r.porCategoria)), base.length);
  mesesGrupos = base.map(r => r.mes);
  $('hGrupos').innerHTML = GruposVista.html(g, {clave: 'hGrupos', sufijo: base.length > 1 ? tx('hist.alMes') : ''});
  $('hGruposNota').textContent = base.length > 1 ? tx('hist.promedio', {n: base.length}) + (base.length < rs.length ? tx('hist.sinElMes') : '') + '.' : base.length ? tx('hist.loDe', {mes: mesPeriodo(base[0].mes)}) : '';
  let sinConf = 0;
  $('hLista').innerHTML = rs.map(r => {
    const est = C.estadoMes(r.mes, actual, E.meses[r.mes]); if (est === 'sin-confirmar') sinConf++;
    const badge = est === 'en-curso' ? `<span class="badge">${esc(tx('hist.badge.enCurso'))}</span>` : est === 'sin-confirmar' ? `<span class="badge sc">${esc(tx('hist.badge.sinConf'))}</span>` : '';
    return `<li data-mes="${esc(r.mes)}"><button type="button" data-abrir="${esc(r.mes)}"><span><b>${esc(mesLargo(r.mes))}</b>${badge}<small>${esc(lineaMes(r, est))}</small></span><span class="r${r.resultado < 0 ? ' neg' : ''}">${esc(conSigno(r.resultado))}</span><span class="ch" aria-hidden="true">›</span></button></li>`;
  }).join('');
  $('hNota').textContent = sinConf ? tx('hist.nota') : '';
  if ($('detalle').open && mesDet) pintarDetalle();
}
// Lo que hay detrás de una categoría o un grupo en el período: totales de esos meses, no promedios.
GruposVista.alTocar('hGrupos', ({cats, titulo}) => {
  const ms = [...mesesGrupos].sort(), n = ms.length;
  const desde = ms[0]?.slice(0, 4) === ms[n - 1]?.slice(0, 4) ? Textos.mes(+ms[0].slice(5) - 1, true) : mesCorto(ms[0] || '');
  App.movs.abrir({titulo, meses: ms, categorias: cats, periodo: n > 1 ? tx('hist.rango', {desde, hasta: mesCorto(ms[n - 1]), n}) : n ? mesPeriodo(ms[0]) : ''});
});
function pintarDetalle(){
  const m = mesDet, r = C.resumenMes(E.movs, m), doc = E.meses[m], est = C.estadoMes(m, mesHoy(), doc);
  $('dTit').textContent = mesLargo(m);
  const estado = tx(est === 'en-curso' ? 'hist.est.enCurso' : est === 'sin-confirmar' ? 'hist.est.sinConf' : doc?.fuente === 'extractos' ? 'hist.est.extractos' : 'hist.est.confirmado');
  $('dEstado').textContent = estado + (typeof doc?.nota === 'string' && doc.nota ? ' ' + doc.nota : '');
  $('dNums').innerHTML = `<div><span>${esc(tx('hist.Entro'))}</span><b>${esc(money(r.entro))}</b></div><div><span>${esc(tx('hist.Salio'))}</span><b>${esc(money(r.salio))}</b></div>`
    + `<div><span>${esc(tx(r.resultado < 0 ? 'hist.TeFalto' : 'hist.TeSobro'))}</span><b class="${r.resultado < 0 ? 'neg' : ''}">${esc(money(Math.abs(r.resultado)))}</b></div>`
    + (r.ahorro ? `<div><span>${esc(tx('hist.aTuAhorro'))}</span><b>${esc(money(r.ahorro))}</b></div>` : '');
  const lim = Array.isArray(doc?.limites) && doc.limites.length ? doc.limites : null;
  $('dSinPres').hidden = !!lim;
  const filas = Object.entries(r.porCategoria).sort((a, b) => b[1] - a[1]);
  const maxV = Math.max(1, ...filas.map(f => f[1]));
  $('dCats').innerHTML = filas.map(([id, v]) => {
    const L = lim?.find(c => c.id === id), nombre = L?.nombre || catNombre(id);
    if (lim){
      const p = L?.limite ? Math.max(0, v) / L.limite * 100 : (v > 0 ? 101 : 0), cls = p > 100 ? 'over' : p >= 80 ? 'warn' : '';
      return `<button type="button" class="cat catb ${cls}" data-cat="${esc(id)}"><b>${esc(nombre)}</b><span class="v"><strong>${esc(money(v))}</strong>${hx('grupos.deLimite', {limite: money(+L?.limite || 0)})}</span><span class="bar"><i class="${cls}" style="width:${Math.min(100, p).toFixed(1)}%"></i></span></button>`;
    }
    return `<button type="button" class="cat catb" data-cat="${esc(id)}"><b>${esc(nombre)}</b><span class="v"><strong>${esc(money(v))}</strong></span><span class="bar"><i style="width:${(Math.max(0, v) / maxV * 100).toFixed(1)}%;background:var(--mute)"></i></span></button>`;
  }).join('') || `<p class="hint">${esc(tx('hist.sinGastos'))}</p>`;
  $('dConfirmar').hidden = est !== 'sin-confirmar';
}
$('dCats').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]'); if (!b || !mesDet) return;
  App.movs.abrir({titulo: b.querySelector('b').textContent, meses: [mesDet], categorias: [b.dataset.cat], periodo: mesPeriodo(mesDet)});
});
$('dTodos').addEventListener('click', () => { if (mesDet) App.movs.abrir({titulo: mesLargo(mesDet), meses: [mesDet], tipos: App.movs.TODOS, orden: 'fecha', periodo: tx('hist.todoElMes')}); });
function abrirDetalle(m){ mesDet = m; pintarDetalle(); if (!$('detalle').open) $('detalle').showModal(); }
document.querySelector('.periodo').addEventListener('click', e => {
  const b = e.target.closest('[data-periodo]'); if (!b) return;
  periodo = b.dataset.periodo;
  document.querySelectorAll('[data-periodo]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  pintarHistorial();
});
$('vistaHist').addEventListener('click', e => { const b = e.target.closest('[data-abrir]'); if (b) abrirDetalle(b.dataset.abrir); });
$('vistaHist').addEventListener('keydown', e => { const b = e.target.closest('g[data-abrir]'); if (b && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); abrirDetalle(b.dataset.abrir); } });
$('hGraf').addEventListener('pointerover', e => {
  const g = e.target.closest('g[data-abrir]'), tip = $('hTip'); if (!g || !tip) return;
  const r = C.resumenMes(E.movs, g.dataset.abrir), box = g.getBoundingClientRect(), base = $('hGraf').getBoundingClientRect();
  tip.textContent = tx('hist.tip', {mes: mesLargo(r.mes), entro: money(r.entro), salio: money(r.salio), que: tx(r.resultado < 0 ? 'hist.TeFalto' : 'hist.TeSobro'), monto: money(Math.abs(r.resultado))});
  tip.hidden = false;
  const x = Math.min(Math.max(box.left + box.width / 2 - base.left, tip.offsetWidth / 2), base.width - tip.offsetWidth / 2);
  tip.style.left = x + 'px'; tip.style.top = '0px';
});
$('hGraf').addEventListener('pointerleave', () => { const t = $('hTip'); if (t) t.hidden = true; });
$('dConfirmar').addEventListener('click', async () => {
  if (!App.datos.listo || !mesDet) return;
  try {
    await App.datos.guardarMes(mesDet, {confirmado: true});
    toast(tx('hist.confirmado', {mes: mesLargo(mesDet)}));
  } catch(err){ toast(tx('comun.errIntenta')); }
});
// Buscar en todo el historial: «uber», «arriendo», «4421».
$('hBuscarForm').addEventListener('submit', e => {
  e.preventDefault();
  const txt = $('hBuscar').value.trim(); if (!txt) return $('hBuscar').focus();
  $('hBuscar').blur();
  App.movs.abrir({titulo: tx('comun.comillas', {x: txt}), texto: txt, tipos: App.movs.TODOS, periodo: tx('hist.buscar.periodo'), vacio: tx('hist.buscar.vacio', {x: txt})});
});
App.vistas.historial = {pintar: pintarHistorial};
