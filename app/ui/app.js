// Arranque: pestañas, conexión con los datos y repintado.
function verVista(v){
  const hist = v === 'hist';
  $('tabMes').setAttribute('aria-selected', String(!hist)); $('tabHist').setAttribute('aria-selected', String(hist));
  $('vistaMes').hidden = hist; $('vistaHist').hidden = !hist;
}
$('tabMes').addEventListener('click', () => verVista('mes'));
$('tabHist').addEventListener('click', () => verVista('hist'));
function sinDatos(motivo){
  $('sub').textContent = motivo; $('heroLbl').textContent = 'Sin conexión con tus datos'; $('heroNum').textContent = '—';
  $('eDb').innerHTML = 'Datos guardados: <span class="no">no conectados</span>.';
}

(async () => {
  const c = window.claude;
  if (!c?.use) return sinDatos('Abre esta página desde Claude, con tu cuenta, para ver tus datos.');
  const t = setTimeout(() => { if (!E.listo.cfg || !E.listo.movs) sinDatos('Tus datos tardan en llegar. Revisa la conexión y vuelve a abrir la página.'); }, 10000);
  if (!await App.datos.conectar()){ clearTimeout(t); return sinDatos('No pude abrir tus datos. ¿Iniciaste sesión en Claude?'); }
  const conectado = () => { if (E.listo.cfg && E.listo.movs){ clearTimeout(t); $('eDb').innerHTML = 'Datos guardados: <span class="ok">conectados a tu cuenta de Claude</span>.'; } };
  const despues = () => { conectado(); App.repintar(); App.datos.mantener(); };
  App.datos.suscribir({
    config(cfg){ E.cfg = cfg; if (cfg?.moneda) setMoney(cfg.moneda); E.listo.cfg = true; despues(); },
    movimientos(lista){ E.movs = lista; E.listo.movs = true; despues(); },
    meses(m, fresco){ E.meses = m; E.mesesFresco = fresco; E.listo.meses = true; despues(); },
    dias(m){ E.dias = m; E.listo.dias = true; despues(); }
  }, () => { clearTimeout(t); sinDatos('No tengo permiso para leer estos datos.'); });
})();
