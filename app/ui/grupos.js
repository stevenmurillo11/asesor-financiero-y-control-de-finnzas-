// Vista de los 5 grupos: la barra partida y una fila por grupo, en el mismo orden fijo. La usan Hoy e Historial.
const GruposVista = (() => {
  const pct = p => p > 0 && p < .005 ? '<1 %' : Math.round(p * 100) + ' %';
  function html(r, {alMes = false} = {}){
    if (!(r.total > 0)) return '<p class="hint">Todavía no hay gastos en este período.</p>';
    const con = r.filas.filter(f => f.parte > 0);
    const seg = con.map(f => `<i data-g="${f.id}" style="flex-grow:${Math.max(1, Math.round(f.parte * 1000))};background:${f.color}"></i>`).join('');
    const etiqueta = con.map(f => `${f.nombre} ${pct(f.parte)}`).join(', ');
    const filas = r.filas.map(f => `<li data-g="${f.id}"${f.monto ? '' : ' class="cero"'}><i class="sw" style="background:${f.color}"></i>`
      + `<span><b>${esc(f.nombre)}</b><small>${esc(f.cats.join(', ') || 'Sin categorías')}</small></span>`
      + `<span class="v"><strong>${esc(money(f.monto))}</strong>${alMes ? '<small>al mes</small>' : ''}<small>${pct(f.parte)}</small></span></li>`).join('');
    return `<div class="gbarra" role="img" aria-label="${esc(etiqueta)}">${seg}</div><ul class="glista">${filas}</ul>`;
  }
  // Al pasar por un segmento o una fila, los demás grupos se atenúan en la barra y en la lista.
  function activar(el){
    const marcar = g => { for (const x of el.querySelectorAll('[data-g]')) x.classList.toggle('apagado', !!g && x.dataset.g !== g); };
    el.addEventListener('pointerover', e => { const t = e.target.closest('[data-g]'); marcar(t ? t.dataset.g : null); });
    el.addEventListener('pointerleave', () => marcar(null));
  }
  document.querySelectorAll('.grupos').forEach(activar);
  return {html};
})();
