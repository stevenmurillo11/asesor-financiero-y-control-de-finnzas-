// Arranque: conexión con los datos y repintado. La barra de abajo vive en ui/nav.js.
// Las claves del estado de la conexión quedan guardadas para volver a escribirlas si cambia el idioma.
let motivoSinDatos = null, estadoDb = 'estado.db.conectando';
function pintarDb(){ if (estadoDb) $('eDb').innerHTML = hx(estadoDb); }
function sinDatos(motivo){
  motivoSinDatos = motivo;
  $('sub').textContent = tx(motivo); $('sub').dataset.error = '1';
  $('hoyLbl').textContent = tx('app.sinConexion'); $('hoyNum').hidden = true; $('hoySub').textContent = '';
  estadoDb = 'estado.db.no'; pintarDb();
}
App.idioma.alCambiar(() => { if (motivoSinDatos) sinDatos(motivoSinDatos); pintarDb(); });

// La app de otra persona, o sin sesión: un aviso claro en lugar de la app vacía.
function mostrarAjena(){
  document.body.dataset.ajena = '1'; $('ajena').hidden = false;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
}

(async () => {
  const c = window.claude;
  if (!c?.use) return sinDatos('app.abrirDesdeClaude');
  const espera = setTimeout(() => { if (!E.listo.cfg || !E.listo.movs) sinDatos('app.tardan'); }, 10000);
  if (!(await App.datos.conectar()).ok){ clearTimeout(espera); return mostrarAjena(); }
  const conectado = () => { if (E.listo.cfg && E.listo.movs){ clearTimeout(espera); estadoDb = 'estado.db.ok'; pintarDb(); } };
  const despues = () => { conectado(); App.repintar(); App.datos.mantener(); };
  App.datos.suscribir({
    config(cfg){ E.cfg = cfg; if (cfg?.moneda) setMoney(cfg.moneda); E.listo.cfg = true; App.idioma.conConfig(cfg); despues(); },
    movimientos(lista){ E.movs = lista; E.listo.movs = true; despues(); },
    meses(m, fresco){ E.meses = m; E.mesesFresco = fresco; E.listo.meses = true; despues(); },
    dias(m){ E.dias = m; E.listo.dias = true; despues(); }
  }, () => { clearTimeout(espera); sinDatos('app.sinPermiso'); });
})();
