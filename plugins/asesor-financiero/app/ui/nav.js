// Barra de navegación de abajo: Hoy · Historial · Ayuda · Más.
App.nav = (() => {
  const VISTAS = {hoy: ['vistaHoy', 'nav.hoy'], hist: ['vistaHist', 'nav.hist'], ayuda: ['vistaAyuda', 'titulo.ayuda'], mas: ['vistaMas', 'nav.mas']};
  const nav = {actual: 'hoy', ver};
  function ver(v){
    if (!VISTAS[v]) return;
    nav.actual = v;
    for (const [k, [id]] of Object.entries(VISTAS)){
      $(id).hidden = k !== v;
      const b = document.querySelector(`.barra [data-vista="${k}"]`);
      if (k === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
    $('titulo').textContent = tx(VISTAS[v][1]);
    App.avisos?.pintarFranja();
    if (v === 'ayuda') App.vistas.ayuda?.alVer?.();
    window.scrollTo(0, 0);
  }
  document.querySelector('.barra').addEventListener('click', e => { const b = e.target.closest('[data-vista]'); if (b) ver(b.dataset.vista); });
  App.idioma.alCambiar(() => { $('titulo').textContent = tx(VISTAS[nav.actual][1]); });
  return nav;
})();
