// Pestaña Más: presupuesto, pagos fijos, sueldos, insistencia, idioma y privacidad.
// Cada cambio se guarda solo (un update del campo que cambió). No se repinta mientras la persona escribe.
(() => {
  let firma = '', pendiente = false;
  const cfg = () => E.cfg || {};
  const slug = (txt, usados) => {
    const base = String(txt || 'cat').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'cat';
    let id = base, i = 2;
    while (usados.has(id)) id = base + '-' + i++;
    return id;
  };
  const nuevoId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const FREC = new Set(['mensual', 'quincenal', 'cada-2-semanas', 'semanal']);

  // ¿Cuadra el presupuesto? La suma de los límites contra lo que entra en un mes normal (sueldos de abajo o el mes cerrado más bajo).
  function pintarCuadre(){
    const el = $('presCuadre');
    if (!E.cfg || !E.listo.movs){ el.hidden = true; return; }
    const actual = mesHoy(), cerrados = Plan.mesesCompletos({meses: C.listaMeses(E.movs, actual, Object.keys(E.meses)).filter(m => m !== actual), inicio: E.cfg.inicio, movimientos: E.movs}).slice(0, 6);
    const r = C.cuadre({categorias: E.cfg.categorias, ingresos: E.cfg.ingresos, resumenes: cerrados.map(m => C.resumenMes(E.movs, m))});
    const fuente = tx(r.fuente === 'sueldos' ? 'cuadre.fuente.sueldos' : 'cuadre.fuente.historial', {monto: money(r.entra)});
    el.classList.toggle('falta', r.queda < 0);
    el.innerHTML = r.queda == null ? hx('cuadre.suman', {limites: money(r.limites)})
      : r.queda >= 0 ? hx('cuadre.quedan', {limites: money(r.limites), fuente, queda: money(r.queda)})
      : hx('cuadre.faltan', {limites: money(r.limites), fuente, falta: money(-r.queda)});
    // Los sueldos cada 2 semanas traen un tercer pago dos meses al año, y los semanales un quinto cuatro meses al año.
    const fr = new Set((E.cfg.ingresos || []).map(x => x.frecuencia));
    if (r.fuente === 'sueldos' && fr.has('cada-2-semanas')) el.innerHTML += hx('cuadre.extra2');
    else if (r.fuente === 'sueldos' && fr.has('semanal')) el.innerHTML += hx('cuadre.extra4');
    // Lo que ya llegó este mes (un sueldo confirmado en Hoy se ve aquí también).
    const entro = C.resumenMes(E.movs, actual).entro;
    if (entro > 0) el.innerHTML += hx(r.fuente === 'sueldos' ? 'cuadre.yaEntro.de' : 'cuadre.yaEntro', {mes: Textos.mes(+actual.slice(5) - 1), entro: money(entro), espera: money(r.entra)});
    el.hidden = false;
  }

  function pintar(){
    marcarIdioma();
    if (!E.listo.cfg) return;
    pintarCuadre();
    const c = cfg();
    const f = JSON.stringify([E.cfg ? 1 : 0, c.categorias, c.fijos, c.ingresos, c.insistencia, Textos.idioma()]);
    if (f === firma) return;
    if ($('vistaMas').contains(document.activeElement) && document.activeElement.matches('input,select,textarea')){ pendiente = true; return; }
    firma = f; pendiente = false;
    const hay = !!E.cfg;
    $('masSinPres').hidden = hay;
    for (const id of ['masPresupuesto', 'masFijos', 'masSueldos', 'masInsistencia']) $(id).hidden = !hay;
    if (!hay) return;
    const cats = c.categorias || [];
    $('catsEditar').innerHTML = cats.map(k => `<div class="fila-cat" data-cat="${esc(k.id)}">
      <input data-k="nombre" value="${esc(k.nombre)}" maxlength="30" aria-label="${esc(tx('mas.cat.nombre'))}">
      <input data-k="limite" value="${esc(+k.limite || 0)}" inputmode="decimal" aria-label="${esc(tx('mas.cat.limite', {nombre: k.nombre}))}">
      <select data-k="clase" aria-label="${esc(tx('mas.cat.tipo', {nombre: k.nombre}))}"><option value="dia"${k.clase !== 'fijo' ? ' selected' : ''}>${esc(tx('clase.dia'))}</option><option value="fijo"${k.clase === 'fijo' ? ' selected' : ''}>${esc(tx('clase.fijo'))}</option></select>
      <select data-k="grupo" aria-label="${esc(tx('mas.cat.grupo', {nombre: k.nombre}))}">${Grupos.LISTA.map(g => `<option value="${g.id}"${Grupos.de(k) === g.id ? ' selected' : ''}>${esc(Grupos.nombre(g.id))}</option>`).join('')}</select>
      <button type="button" class="x" data-quitar-cat aria-label="${esc(tx('mas.quitarX', {nombre: k.nombre}))}">×</button>
    </div>`).join('');
    const opcCats = cats.map(k => `<option value="${esc(k.id)}">${esc(k.nombre)}</option>`).join('');
    $('fijoCat').innerHTML = opcCats;
    $('fijosLista').innerHTML = (c.fijos || []).map(x => `<li data-fijo="${esc(x.id)}"><span><b>${esc(x.nombre)}</b><small>${esc(money(+x.monto || 0))} · ${esc(tx('mas.fijo.elDia', {d: x.dia}))} · ${esc(catNombre(x.categoria))}</small></span><button type="button" class="x" data-quitar-fijo aria-label="${esc(tx('mas.quitarX', {nombre: x.nombre}))}">×</button></li>`).join('') || `<li class="nada">${esc(tx('mas.fijos.nada'))}</li>`;
    $('sueldosLista').innerHTML = (c.ingresos || []).map(x => `<li data-ingreso="${esc(x.id)}"><span><b>${esc(x.nombre)}</b><small>${esc(money(+x.monto || 0))} · ${esc(FREC.has(x.frecuencia) ? tx('frec.' + x.frecuencia) : x.frecuencia)}${x.frecuencia === 'quincenal' ? esc(tx('mas.sueldo.dias', {dias: (x.dias || []).join(tx('comun.y'))})) : ''}</small></span><button type="button" class="x" data-quitar-ingreso aria-label="${esc(tx('mas.quitarX', {nombre: x.nombre}))}">×</button></li>`).join('') || `<li class="nada">${esc(tx('mas.sueldos.nada'))}</li>`;
    for (const r of document.querySelectorAll('#masInsistencia input[name=insistencia]')) r.checked = r.value === (c.insistencia || 'normal');
    if (!$('sAncla').value) $('sAncla').value = hoyStr();
  }
  $('vistaMas').addEventListener('focusout', () => setTimeout(() => { if (pendiente) pintar(); }, 0));

  // Guarda las categorías y, si el mes en curso existe y no está confirmado, también sus límites.
  async function guardarCategorias(cats){
    try {
      await App.datos.guardarConfig({categorias: cats});
      const mes = mesHoy(), doc = E.meses[mes];
      if (doc && !doc.confirmado) await App.datos.guardarMes(mes, {limites: cats.map(k => ({id: k.id, nombre: k.nombre, limite: +k.limite || 0}))});
      aviso('presMsg', '');
    } catch(e){ aviso('presMsg', tx('comun.errConexion'), true); }
  }
  $('catsEditar').addEventListener('change', e => {
    const fila = e.target.closest('[data-cat]'), k = e.target.dataset.k; if (!fila || !k) return;
    const cats = (cfg().categorias || []).map(x => ({...x}));
    const cat = cats.find(x => x.id === fila.dataset.cat); if (!cat) return;
    if (k === 'limite'){
      const v = parseMonto(e.target.value);
      if (!(v >= 0) || e.target.value.trim() === '') return aviso('presMsg', tx('mas.limiteNumero'), true);
      cat.limite = v;
    } else if (k === 'nombre'){
      const v = e.target.value.trim().slice(0, 30); if (!v) return aviso('presMsg', tx('mas.catNombre'), true);
      cat.nombre = v;
    } else if (k === 'clase') cat.clase = e.target.value === 'fijo' ? 'fijo' : 'dia';
    else if (k === 'grupo'){ if (!Grupos.LISTA.some(g => g.id === e.target.value)) return; cat.grupo = e.target.value; }
    guardarCategorias(cats);
  });
  $('catsEditar').addEventListener('click', async e => {
    const b = e.target.closest('[data-quitar-cat]'); if (!b) return;
    const id = b.closest('[data-cat]').dataset.cat, cat = (cfg().categorias || []).find(x => x.id === id); if (!cat) return;
    const ok = await confirmar({titulo: tx('mas.quitar.titulo', {nombre: cat.nombre}), texto: tx('mas.quitar.cat'), boton: tx('mas.quitar.boton')});
    if (ok) guardarCategorias((cfg().categorias || []).filter(x => x.id !== id));
  });
  $('catNueva').addEventListener('click', () => {
    const cats = cfg().categorias || [];
    const id = slug('nueva', new Set([...cats.map(x => x.id), 'ingreso', 'ahorro']));
    guardarCategorias([...cats, {id, nombre: tx('mas.catNueva.v'), limite: 0, clase: 'dia'}]);
  });

  $('fijoNuevo').addEventListener('submit', async e => {
    e.preventDefault();
    const nombre = $('fijoNombre').value.trim().slice(0, 40), monto = parseMonto($('fijoMonto').value), dia = parseInt($('fijoDia').value, 10);
    if (!nombre) return aviso('fijoMsg', tx('mas.fijo.queEs'), true);
    if (!(monto > 0)) return aviso('fijoMsg', tx('agregar.escribeMonto'), true);
    if (!(dia >= 1 && dia <= 31)) return aviso('fijoMsg', tx('mas.fijo.diaRango'), true);
    const fijos = [...(cfg().fijos || []), {id: slug(nombre, new Set((cfg().fijos || []).map(x => x.id))), nombre, monto, dia, categoria: $('fijoCat').value}];
    try {
      await App.datos.guardarConfig({fijos});
      $('fijoNombre').value = ''; $('fijoMonto').value = ''; $('fijoDia').value = ''; aviso('fijoMsg', tx('mas.agregado', {nombre}));
    } catch(err){ aviso('fijoMsg', tx('comun.errConexion'), true); }
  });
  $('fijosLista').addEventListener('click', async e => {
    const b = e.target.closest('[data-quitar-fijo]'); if (!b) return;
    const id = b.closest('[data-fijo]').dataset.fijo, x = (cfg().fijos || []).find(f => f.id === id); if (!x) return;
    const ok = await confirmar({titulo: tx('mas.quitar.titulo', {nombre: x.nombre}), texto: tx('mas.quitar.fijo'), boton: tx('mas.quitar.boton')});
    if (ok) try { await App.datos.guardarConfig({fijos: (cfg().fijos || []).filter(f => f.id !== id)}); } catch(err){ toast(tx('comun.noSeGuardo')); }
  });

  $('sFrecuencia').addEventListener('change', () => { $('sDias').hidden = $('sFrecuencia').value !== 'quincenal'; });
  $('sueldoNuevo').addEventListener('submit', async e => {
    e.preventDefault();
    const nombre = $('sNombre').value.trim().slice(0, 40) || tx('mas.sueldo.nombre.v'), monto = parseMonto($('sMonto').value), frecuencia = $('sFrecuencia').value, ancla = $('sAncla').value;
    if (!(monto > 0)) return aviso('sueldoNuevoMsg', tx('mas.sueldo.montoErr'), true);
    if (!C.fechaValida(ancla)) return aviso('sueldoNuevoMsg', tx('mas.sueldo.fecha'), true);
    const nuevo = {id: nuevoId('s'), nombre, monto, frecuencia, ancla};
    if (frecuencia === 'quincenal'){
      const d1 = parseInt($('sDia1').value, 10), d2 = parseInt($('sDia2').value, 10);
      if (!(d1 >= 1 && d1 <= 31 && d2 >= 1 && d2 <= 31 && d1 !== d2)) return aviso('sueldoNuevoMsg', tx('mas.sueldo.dosDias'), true);
      nuevo.dias = [Math.min(d1, d2), Math.max(d1, d2)];
    }
    try {
      await App.datos.guardarConfig({ingresos: [...(cfg().ingresos || []), nuevo]});
      $('sMonto').value = ''; aviso('sueldoNuevoMsg', tx('mas.agregado', {nombre}));
    } catch(err){ aviso('sueldoNuevoMsg', tx('comun.errConexion'), true); }
  });
  $('sueldosLista').addEventListener('click', async e => {
    const b = e.target.closest('[data-quitar-ingreso]'); if (!b) return;
    const id = b.closest('[data-ingreso]').dataset.ingreso, x = (cfg().ingresos || []).find(f => f.id === id); if (!x) return;
    const ok = await confirmar({titulo: tx('mas.quitar.titulo', {nombre: x.nombre}), texto: tx('mas.quitar.sueldo'), boton: tx('mas.quitar.boton')});
    if (ok) try { await App.datos.guardarConfig({ingresos: (cfg().ingresos || []).filter(f => f.id !== id)}); } catch(err){ toast(tx('comun.noSeGuardo')); }
  });

  $('masInsistencia').addEventListener('change', async e => {
    if (e.target.name !== 'insistencia') return;
    const v = ['suave', 'normal', 'muy'].includes(e.target.value) ? e.target.value : 'normal';
    try { await App.datos.guardarConfig({insistencia: v}); toast(tx('mas.insistencia.' + v)); }
    catch(err){ toast(tx('comun.noSeGuardo')); }
  });

  // Idioma: se ve con o sin presupuesto. Con presupuesto se guarda en la configuración; si no se puede, no cambia.
  function marcarIdioma(){ for (const r of document.querySelectorAll('#masIdioma input[name=idioma]')) r.checked = r.value === Textos.idioma(); }
  $('masIdioma').addEventListener('change', async e => {
    if (e.target.name !== 'idioma') return;
    try { await App.idioma.cambiar(e.target.value); toast(tx('mas.idioma.listo')); }
    catch(err){ toast(tx('comun.noSeGuardo')); }
    marcarIdioma();
  });

  App.vistas.mas = {pintar};
})();
