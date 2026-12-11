// Pestaña Plan: por ahora solo anuncia lo que viene.
App.vistas.plan = {pintar(){
  if ($('vistaPlan').childElementCount) return;
  $('vistaPlan').innerHTML = '<section class="card"><h2><svg class="ico" aria-hidden="true"><use href="#i-ancla"/></svg>Tu plan del dinero</h2><p class="hint" style="margin:0">Llega en la próxima entrega: apartados, patrimonio, cierre de mes y salud financiera.</p></section>';
}};
