// Arranque: conexión con los datos y repintado. La barra de abajo vive en ui/nav.js.
function sinDatos(motivo){
  $('sub').textContent = motivo; $('sub').dataset.error = '1';
  $('hoyLbl').textContent = 'Sin conexión con tus datos'; $('hoyNum').textContent = '—'; $('hoySub').textContent = '';
  $('eDb').innerHTML = 'Datos guardados: <span class="no">no conectados</span>.';
}

// La app de otra persona, o sin sesión: un aviso claro en lugar de la app vacía.
function mostrarAjena(){
  document.body.dataset.ajena = '1'; $('ajena').hidden = false;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
}

(async () => {
  const c = window.claude;
  if (!c?.use) return sinDatos('Abre esta página desde Claude, con tu cuenta, para ver tus datos.');
  const t = setTimeout(() => { if (!E.listo.cfg || !E.listo.movs) sinDatos('Tus datos tardan en llegar. Revisa la conexión y vuelve a abrir la página.'); }, 10000);
  if (!(await App.datos.conectar()).ok){ clearTimeout(t); return mostrarAjena(); }
  const conectado = () => { if (E.listo.cfg && E.listo.movs){ clearTimeout(t); $('eDb').innerHTML = 'Datos guardados: <span class="ok">conectados a tu cuenta de Claude</span>.'; } };
  const despues = () => { conectado(); App.repintar(); App.datos.mantener(); };
  App.datos.suscribir({
    config(cfg){ E.cfg = cfg; if (cfg?.moneda) setMoney(cfg.moneda); E.listo.cfg = true; despues(); },
    movimientos(lista){ E.movs = lista; E.listo.movs = true; despues(); },
    meses(m, fresco){ E.meses = m; E.mesesFresco = fresco; E.listo.meses = true; despues(); },
    dias(m){ E.dias = m; E.listo.dias = true; despues(); }
  }, () => { clearTimeout(t); sinDatos('No tengo permiso para leer estos datos.'); });
})();
