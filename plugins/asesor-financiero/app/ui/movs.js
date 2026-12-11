// Hoja de movimientos: lo que hay detrás de una categoría, un grupo, un mes o una búsqueda, junto por comercio o
// por fecha. Tocar un movimiento abre la hoja para corregirlo. Se vuelve a pintar sola cuando cambian los datos.
App.movs = (() => {
  const ORIGEN = {extracto: 'extracto', manual: 'a mano', voz: 'por voz', fijo: 'pago fijo', sueldo: 'sueldo', foto: 'foto', captura: 'captura'};
  const TODOS = ['gasto', 'ingreso', 'ahorro'];
  let q = null, orden = 'comercio';
  const abiertos = new Set();
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  // La línea de abajo de un movimiento: categoría (si hace falta), de dónde vino y marcas.
  function meta(g, conCategoria){
    const partes = [];
    if (conCategoria) partes.push(g.tipo === 'ahorro' ? '→ ahorro' : catNombre(g.categoria));
    if (ORIGEN[g.origen]) partes.push(ORIGEN[g.origen]);
    let tags = '';
    if (g.ejemplo) tags += '<span class="tag">ejemplo</span>';
    if (g.fecha > hoyStr()) tags += '<span class="tag">programado</span>';
    if (g.editado) tags += '<span class="tag">corregido</span>';
    return esc(partes.join(' · ')) + tags;
  }
  const montoTxt = g => `<span class="m ${g.tipo === 'ingreso' ? 'in' : g.tipo === 'ahorro' ? 'ah' : ''}">${g.tipo === 'ingreso' ? '+' : ''}${esc(money(+g.monto || 0))}</span>`;
  const nombre = g => Desglose.limpiar(g.nota) || catNombre(g.categoria);

  // Una fila tocable. La usan esta hoja y Movimientos del mes en Hoy.
  function fila(g, {conCategoria = true} = {}){
    return `<li><button type="button" class="fila" data-mov="${esc(g.id)}"><span class="d">${esc(fechaCorta(g.fecha))}</span>`
      + `<span class="n"><span class="t">${esc(nombre(g))}</span><small>${meta(g, conCategoria)}</small></span>${montoTxt(g)}</button></li>`;
  }

  function lista(){ return Desglose.filtrar({movimientos: E.movs, meses: q.meses, categorias: q.categorias, texto: q.texto, tipos: q.tipos || ['gasto']}); }

  function pintar(){
    if (!q) return;
    const l = lista(), conCat = !(q.categorias?.length === 1);
    const gastos = l.filter(g => g.tipo !== 'ingreso' && g.tipo !== 'ahorro'), entro = Desglose.total(l.filter(g => g.tipo === 'ingreso'));
    $('movsTit').textContent = q.titulo;
    const partes = [];
    if (gastos.length) partes.push(`${money(Desglose.total(gastos))} en ${plural(gastos.length, 'gasto', 'gastos')}`);
    if (entro) partes.push(`entró ${money(entro)}`);
    $('movsSub').textContent = (partes.join(' · ') || 'Nada por aquí') + (q.periodo ? ` · ${q.periodo}` : '') + '.';
    document.querySelectorAll('#movsDlg [data-orden]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.orden === orden)));
    $('movsOrden').hidden = !l.length;
    if (!l.length){ $('movsLista').innerHTML = `<p class="hint">${esc(q.vacio || 'No hay movimientos aquí en este período.')}</p>`; return; }
    if (orden === 'fecha'){ $('movsLista').innerHTML = `<ul class="list toca">${Desglose.porFecha(l).map(g => fila(g, {conCategoria: conCat})).join('')}</ul>`; return; }
    $('movsLista').innerHTML = '<ul class="clist">' + Desglose.porComercio(l).map(c => {
      if (c.n === 1){
        const g = c.movs[0];
        return `<li><button type="button" class="com" data-mov="${esc(g.id)}"><span class="n"><span class="t">${esc(c.nombre)}</span><small>${esc(fechaCorta(g.fecha))} · ${meta(g, conCat)}</small></span>${montoTxt(g)}</button></li>`;
      }
      const ab = abiertos.has(c.clave), signo = c.movs.every(g => g.tipo === 'ingreso') ? '+' : '';
      return `<li class="${ab ? 'abierto' : ''}"><button type="button" class="com" data-com="${esc(c.clave)}" aria-expanded="${ab}"><span class="n"><span class="t">${esc(c.nombre)}</span>`
        + `<small>${c.n} veces · la última el ${esc(fechaCorta(c.ultima))}</small></span><span class="m">${signo}${esc(money(c.total))}</span><span class="ch" aria-hidden="true">›</span></button>`
        + `<ul class="list toca sub"${ab ? '' : ' hidden'}>${c.movs.map(g => fila(g, {conCategoria: conCat})).join('')}</ul></li>`;
    }).join('') + '</ul>';
  }

  // opciones: {titulo, periodo, meses?, categorias?, texto?, tipos? (por defecto gastos), orden?, vacio?}
  function abrir(opciones){
    q = opciones; orden = opciones.orden || 'comercio'; abiertos.clear();
    pintar();
    const d = $('movsDlg');
    if (!d.open) d.showModal();
    d.querySelector('form').scrollTop = 0;
  }

  $('movsOrden').addEventListener('click', e => { const b = e.target.closest('[data-orden]'); if (!b) return; orden = b.dataset.orden; pintar(); });
  $('movsLista').addEventListener('click', e => {
    const c = e.target.closest('[data-com]');
    if (c){ const k = c.dataset.com; if (abiertos.has(k)) abiertos.delete(k); else abiertos.add(k); pintar(); return; }
    const m = e.target.closest('[data-mov]'); if (m) App.agregar.editar(m.dataset.mov);
  });
  $('movsDlg').addEventListener('click', e => { if (e.target === $('movsDlg')) $('movsDlg').close(); });
  $('movsDlg').addEventListener('close', () => { q = null; });

  App.vistas.movs = {pintar(){ if ($('movsDlg').open) pintar(); }};
  return {abrir, fila, TODOS};
})();
