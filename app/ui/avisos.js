// Avisos insistentes: la franja (en Hoy, o en todas las pestañas con "Muy insistente") y la pantalla completa
// cuando ya se pasó. Nada se avisa hasta tener la configuración y los movimientos.
App.avisos = (() => {
  let revisada = false;
  const insistencia = () => E.cfg?.insistencia || 'normal';
  const nombre = a => a.id === '_dia' ? tx('avisos.elDia') : a.nombre;
  function lista(){
    if (!E.listo.cfg || !E.listo.movs || !E.cfg) return null;
    return Ritmo.avisos({categorias: E.cfg.categorias || [], movimientos: E.movs, mes: mesHoy(), inicio: E.cfg.inicio, tolerancia: Ritmo.tolerancia(E.cfg)});
  }
  function pintarFranja(){
    const f = $('franja'), l = lista();
    const top = l?.find(a => a.nivel === 'pasado' || a.nivel === 'alerta');
    if (!top){ f.hidden = true; return; }
    f.hidden = !(App.nav.actual === 'hoy' || insistencia() === 'muy');
    f.classList.toggle('pasado', top.nivel === 'pasado');
    f.textContent = top.nivel === 'pasado' ? tx('avisos.pasado', {nombre: nombre(top), monto: money(top.gastado - top.limite)}) : tx('avisos.va', {pct: Math.round(top.pct), nombre: nombre(top)});
  }
  function revisarPantalla(){
    if (revisada) return;
    const l = lista(); if (!l) return;
    revisada = true;
    const pasados = l.filter(a => a.nivel === 'pasado'), hoy = hoyStr();
    let visto = null; try { visto = localStorage.getItem('avisoVisto'); } catch(e){}
    if (!Ritmo.debeMostrarPantalla({insistencia: insistencia(), hayPasado: pasados.length > 0, hoy, vistoEl: visto})) return;
    const a = pasados[0];
    $('pantallaTit').textContent = tx('avisos.pantalla', {monto: money(a.gastado - a.limite), nombre: nombre(a)});
    const ritmo = Ritmo.puedesGastarHoy({categorias: E.cfg.categorias || [], movimientos: E.movs, hoy, inicio: E.cfg.inicio});
    $('pantallaTxt').textContent = Ritmo.consejo({ritmo, avisos: l, categorias: E.cfg.categorias || [], fmt: money});
    $('pantalla').showModal();
  }
  $('pantallaOk').addEventListener('click', () => { try { localStorage.setItem('avisoVisto', hoyStr()); } catch(e){} });
  App.vistas.avisos = {pintar(){ pintarFranja(); revisarPantalla(); }};
  return {pintarFranja};
})();
