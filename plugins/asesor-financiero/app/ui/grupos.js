// Vista de los 5 grupos: la barra partida y una fila por grupo, en el mismo orden fijo. La usan Hoy e Historial.
// Tocar un grupo lo abre y muestra sus categorías; tocar una categoría (o «Ver todo») avisa a quien la pintó,
// que abre la hoja con los movimientos. Los grupos abiertos siguen abiertos cuando llegan datos nuevos.
const GruposVista = (() => {
  const pct = p => esc(tx('comun.pct', {n: p > 0 && p < .005 ? '<1' : Math.round(p * 100)}));
  const abiertos = {}, avisar = {};
  const abierto = (clave, id) => !!abiertos[clave]?.has(id);

  // Una categoría dentro de su grupo. Con límites (Hoy): su barra contra el límite. Sin límites (Historial): su parte del grupo.
  function filaCat(d, f, {limites, tol, sufijo}){
    if (limites){
      const L = limites[d.id], lim = +L?.limite || 0, cls = Ritmo.nivelBarra(d.monto, lim, tol), p = lim ? Math.max(0, d.monto) / lim * 100 : 0;
      return `<button type="button" class="cat catb ${cls}" data-cat="${esc(d.id)}"><b>${esc(d.nombre)}${L?.clase === 'fijo' ? `<span class="tag">${esc(tx('tag.fijo'))}</span>` : ''}</b>`
        + `<span class="v"><strong>${esc(money(d.monto))}</strong>${lim ? hx('grupos.deLimite', {limite: money(lim)}) : ''}</span><span class="bar"><i class="${cls}" style="width:${Math.min(100, p).toFixed(1)}%"></i></span></button>`;
    }
    const p = f.monto > 0 ? Math.max(0, d.monto) / f.monto * 100 : 0;
    return `<button type="button" class="cat catb" data-cat="${esc(d.id)}"><b>${esc(d.nombre)}</b><span class="v"><strong>${esc(money(d.monto))}</strong>${sufijo ? ' ' + esc(sufijo) : ''}</span>`
      + `<span class="bar"><i style="width:${Math.min(100, p).toFixed(1)}%;background:${f.color}"></i></span></button>`;
  }

  // Cuántas categorías del grupo van cerca del límite o pasadas (solo con límites).
  function marca(f, {limites, tol}){
    if (!limites) return '';
    let warn = 0, over = 0;
    for (const d of f.detalle){ const n = Ritmo.nivelBarra(d.monto, +limites[d.id]?.limite || 0, tol); if (n === 'over') over++; else if (n === 'warn') warn++; }
    if (over) return `<span class="badge over">${esc(tx('grupos.pasadas', {n: over}))}</span>`;
    if (warn) return `<span class="badge sc">${esc(tx('grupos.cerca', {n: warn}))}</span>`;
    return '';
  }

  // opciones: {clave (id del contenedor), vacio, limites ({id: categoría}) y tol para Hoy, sufijo para los montos de Historial}
  function html(r, opciones = {}){
    const {clave = '', vacio = tx('grupos.vacio')} = opciones;
    if (!(r.total > 0)) return `<p class="hint">${esc(vacio)}</p>`;
    const con = r.filas.filter(f => f.parte > 0);
    const seg = con.map(f => `<i data-g="${f.id}" style="flex-grow:${Math.max(1, Math.round(f.parte * 1000))};background:${f.color}"></i>`).join('');
    const etiqueta = con.map(f => `${f.nombre} ${tx('comun.pct', {n: f.parte < .005 ? '<1' : Math.round(f.parte * 100)})}`).join(', ');
    const filas = r.filas.map(f => {
      const ab = abierto(clave, f.id), idDet = `gd-${clave}-${f.id}`;
      const cats = f.detalle.map(d => filaCat(d, f, opciones)).join('');
      return `<li data-g="${f.id}" class="${f.monto ? '' : 'cero'}${ab ? ' abierto' : ''}">`
        + `<button type="button" class="gfila" data-grupo="${f.id}" aria-expanded="${ab}" aria-controls="${idDet}"><i class="sw" style="background:${f.color}"></i>`
        + `<span><b>${esc(f.nombre)}</b>${marca(f, opciones)}<small class="cats">${esc(f.cats.join(', ') || tx('grupos.sinCats'))}</small></span>`
        + `<span class="v"><strong>${esc(money(f.monto))}</strong><small>${pct(f.parte)}</small></span><span class="ch" aria-hidden="true">›</span></button>`
        + `<div class="gdet" id="${idDet}"${ab ? '' : ' hidden'}>${cats || `<p class="hint">${esc(tx('grupos.sinCatsHint'))}</p>`}`
        + (f.monto > 0 ? `<button type="button" class="ghost gtodo" data-grupo-todo="${f.id}">${hx('grupos.verTodo', {nombre: f.nombre})}</button>` : '') + `</div></li>`;
    }).join('');
    return `<div class="gbarra" role="img" aria-label="${esc(etiqueta)}">${seg}</div><ul class="glista">${filas}</ul>`;
  }

  // fn({cats: [ids], titulo}) se llama al tocar una categoría o «Ver todo» del contenedor con ese id.
  function alTocar(clave, fn){ avisar[clave] = fn; }

  function activar(el){
    const clave = el.id, marcar = g => { for (const x of el.querySelectorAll('.gbarra [data-g], .glista > li')) x.classList.toggle('apagado', !!g && x.dataset.g !== g); };
    // Con el mouse, pasar por un grupo atenúa los demás; en el celular el toque ya abre el grupo.
    el.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const t = e.target.closest('[data-g]'); marcar(t ? t.dataset.g : null); });
    el.addEventListener('pointerleave', () => marcar(null));
    el.addEventListener('click', e => {
      const g = e.target.closest('[data-grupo]');
      if (g){
        const id = g.dataset.grupo, s = abiertos[clave] || (abiertos[clave] = new Set()), li = g.closest('li');
        if (s.has(id)) s.delete(id); else s.add(id);
        const ab = s.has(id);
        g.setAttribute('aria-expanded', String(ab)); li.classList.toggle('abierto', ab); li.querySelector('.gdet').hidden = !ab;
        return;
      }
      const c = e.target.closest('[data-cat]'), todo = e.target.closest('[data-grupo-todo]');
      if (!(c || todo) || !avisar[clave]) return;
      if (c) avisar[clave]({cats: [c.dataset.cat], titulo: c.querySelector('b')?.firstChild?.textContent || ''});
      else {
        const li = todo.closest('li'), cats = [...li.querySelectorAll('[data-cat]')].map(x => x.dataset.cat);
        avisar[clave]({cats, titulo: li.querySelector('.gfila b').textContent});
      }
    });
  }
  document.querySelectorAll('.grupos').forEach(activar);
  return {html, alTocar};
})();
