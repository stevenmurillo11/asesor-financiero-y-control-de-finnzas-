// Barra de navegación de abajo: Hoy · Historial · Plan · Más.
App.nav = (() => {
  const VISTAS = {hoy: ['vistaHoy', 'Hoy'], hist: ['vistaHist', 'Historial'], plan: ['vistaPlan', 'Plan'], mas: ['vistaMas', 'Más']};
  const nav = {actual: 'hoy', ver};
  function ver(v){
    if (!VISTAS[v]) return;
    nav.actual = v;
    for (const [k, [id]] of Object.entries(VISTAS)){
      $(id).hidden = k !== v;
      const b = document.querySelector(`.barra [data-vista="${k}"]`);
      if (k === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
    $('titulo').textContent = VISTAS[v][1];
    App.avisos?.pintarFranja();
    window.scrollTo(0, 0);
  }
  document.querySelector('.barra').addEventListener('click', e => { const b = e.target.closest('[data-vista]'); if (b) ver(b.dataset.vista); });
  return nav;
})();
