// Pestaña Más: presupuesto, pagos fijos, sueldos, insistencia y privacidad.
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
  const FREC = {mensual: 'una vez al mes', quincenal: 'dos veces al mes', 'cada-2-semanas': 'cada 2 semanas', semanal: 'cada semana'};

  // ¿Cuadra el presupuesto? La suma de los límites contra lo que entra en un mes normal (sueldos de abajo o el mes cerrado más bajo).
  function pintarCuadre(){
    const el = $('presCuadre');
    if (!E.cfg || !E.listo.movs){ el.hidden = true; return; }
    const actual = mesHoy(), cerrados = Plan.mesesCompletos({meses: C.listaMeses(E.movs, actual, Object.keys(E.meses)).filter(m => m !== actual), inicio: E.cfg.inicio, movimientos: E.movs}).slice(0, 6);
    const r = C.cuadre({categorias: E.cfg.categorias, ingresos: E.cfg.ingresos, resumenes: cerrados.map(m => C.resumenMes(E.movs, m))});
    const fuente = r.fuente === 'sueldos' ? `en un mes normal te entran ${money(r.entra)}` : `en tu mes más bajo de los últimos te entraron ${money(r.entra)}`;
    el.classList.toggle('falta', r.queda < 0);
    el.innerHTML = r.queda == null ? `Tus límites suman <b>${esc(money(r.limites))}</b> al mes.`
      : r.queda >= 0 ? `Tus límites suman <b>${esc(money(r.limites))}</b> al mes y ${esc(fuente)}: quedan <b>${esc(money(r.queda))}</b> para ahorrar.`
      : `Tus límites suman <b>${esc(money(r.limites))}</b> al mes, pero ${esc(fuente)}: te faltan <b>${esc(money(-r.queda))}</b>. Baja algún límite.`;
    // Los sueldos cada 2 semanas traen un tercer pago dos meses al año, y los semanales un quinto cuatro meses al año.
    const fr = new Set((E.cfg.ingresos || []).map(x => x.frecuencia));
    if (r.fuente === 'sueldos' && fr.has('cada-2-semanas')) el.innerHTML += ' Dos meses al año te llega un sueldo extra: en Ayuda ves cómo repartirlo.';
    else if (r.fuente === 'sueldos' && fr.has('semanal')) el.innerHTML += ' Cuatro meses al año te llega un pago extra.';
    // Lo que ya llegó este mes (un sueldo confirmado en Hoy se ve aquí también).
    const entro = C.resumenMes(E.movs, actual).entro;
    if (entro > 0) el.innerHTML += ` En ${esc(MESES[+actual.slice(5) - 1])} ya te entró <b>${esc(money(entro))}</b>${r.fuente === 'sueldos' ? ` de unos ${esc(money(r.entra))} que esperas al mes` : ''}.`;
    el.hidden = false;
  }

  function pintar(){
    if (!E.listo.cfg) return;
    pintarCuadre();
    const c = cfg();
    const f = JSON.stringify([E.cfg ? 1 : 0, c.categorias, c.fijos, c.ingresos, c.insistencia]);
    if (f === firma) return;
    if ($('vistaMas').contains(document.activeElement) && document.activeElement.matches('input,select,textarea')){ pendiente = true; return; }
    firma = f; pendiente = false;
    const hay = !!E.cfg;
    $('masSinPres').hidden = hay;
    for (const id of ['masPresupuesto', 'masFijos', 'masSueldos', 'masInsistencia']) $(id).hidden = !hay;
    if (!hay) return;
    const cats = c.categorias || [];
    $('catsEditar').innerHTML = cats.map(k => `<div class="fila-cat" data-cat="${esc(k.id)}">
      <input data-k="nombre" value="${esc(k.nombre)}" maxlength="30" aria-label="Nombre de la categoría">
      <input data-k="limite" value="${esc(+k.limite || 0)}" inputmode="decimal" aria-label="Límite de ${esc(k.nombre)}">
      <select data-k="clase" aria-label="Tipo de ${esc(k.nombre)}"><option value="dia"${k.clase !== 'fijo' ? ' selected' : ''}>Día a día</option><option value="fijo"${k.clase === 'fijo' ? ' selected' : ''}>Fijo</option></select>
      <select data-k="grupo" aria-label="Grupo de ${esc(k.nombre)}">${Grupos.LISTA.map(g => `<option value="${g.id}"${Grupos.de(k) === g.id ? ' selected' : ''}>${esc(g.nombre)}</option>`).join('')}</select>
      <button type="button" class="x" data-quitar-cat aria-label="Quitar ${esc(k.nombre)}">×</button>
    </div>`).join('');
    const opcCats = cats.map(k => `<option value="${esc(k.id)}">${esc(k.nombre)}</option>`).join('');
    $('fijoCat').innerHTML = opcCats;
    $('fijosLista').innerHTML = (c.fijos || []).map(x => `<li data-fijo="${esc(x.id)}"><span><b>${esc(x.nombre)}</b><small>${esc(money(+x.monto || 0))} · día ${esc(x.dia)} · ${esc(catNombre(x.categoria))}</small></span><button type="button" class="x" data-quitar-fijo aria-label="Quitar ${esc(x.nombre)}">×</button></li>`).join('') || '<li class="nada">Todavía no hay pagos fijos.</li>';
    $('sueldosLista').innerHTML = (c.ingresos || []).map(x => `<li data-ingreso="${esc(x.id)}"><span><b>${esc(x.nombre)}</b><small>${esc(money(+x.monto || 0))} · ${esc(FREC[x.frecuencia] || x.frecuencia)}${x.frecuencia === 'quincenal' ? ' (días ' + esc((x.dias || []).join(' y ')) + ')' : ''}</small></span><button type="button" class="x" data-quitar-ingreso aria-label="Quitar ${esc(x.nombre)}">×</button></li>`).join('') || '<li class="nada">Todavía no hay sueldos.</li>';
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
    } catch(e){ aviso('presMsg', 'No se pudo guardar. Revisa tu conexión.', true); }
  }
  $('catsEditar').addEventListener('change', e => {
    const fila = e.target.closest('[data-cat]'), k = e.target.dataset.k; if (!fila || !k) return;
    const cats = (cfg().categorias || []).map(x => ({...x}));
    const cat = cats.find(x => x.id === fila.dataset.cat); if (!cat) return;
    if (k === 'limite'){
      const v = parseMonto(e.target.value);
      if (!(v >= 0) || e.target.value.trim() === '') return aviso('presMsg', 'Escribe el límite como un número.', true);
      cat.limite = v;
    } else if (k === 'nombre'){
      const v = e.target.value.trim().slice(0, 30); if (!v) return aviso('presMsg', 'La categoría necesita un nombre.', true);
      cat.nombre = v;
    } else if (k === 'clase') cat.clase = e.target.value === 'fijo' ? 'fijo' : 'dia';
    else if (k === 'grupo'){ if (!Grupos.LISTA.some(g => g.id === e.target.value)) return; cat.grupo = e.target.value; }
    guardarCategorias(cats);
  });
  $('catsEditar').addEventListener('click', async e => {
    const b = e.target.closest('[data-quitar-cat]'); if (!b) return;
    const id = b.closest('[data-cat]').dataset.cat, cat = (cfg().categorias || []).find(x => x.id === id); if (!cat) return;
    const ok = await confirmar({titulo: `¿Quitar «${cat.nombre}»?`, texto: 'Deja de tener límite. Lo que ya anotaste en ella no se borra.', boton: 'Sí, quitar'});
    if (ok) guardarCategorias((cfg().categorias || []).filter(x => x.id !== id));
  });
  $('catNueva').addEventListener('click', () => {
    const cats = cfg().categorias || [];
    const id = slug('nueva', new Set([...cats.map(x => x.id), 'ingreso', 'ahorro']));
    guardarCategorias([...cats, {id, nombre: 'Nueva categoría', limite: 0, clase: 'dia'}]);
  });

  $('fijoNuevo').addEventListener('submit', async e => {
    e.preventDefault();
    const nombre = $('fijoNombre').value.trim().slice(0, 40), monto = parseMonto($('fijoMonto').value), dia = parseInt($('fijoDia').value, 10);
    if (!nombre) return aviso('fijoMsg', 'Escribe qué es.', true);
    if (!(monto > 0)) return aviso('fijoMsg', 'Escribe el monto.', true);
    if (!(dia >= 1 && dia <= 31)) return aviso('fijoMsg', 'El día va de 1 a 31.', true);
    const fijos = [...(cfg().fijos || []), {id: slug(nombre, new Set((cfg().fijos || []).map(x => x.id))), nombre, monto, dia, categoria: $('fijoCat').value}];
    try {
      await App.datos.guardarConfig({fijos});
      $('fijoNombre').value = ''; $('fijoMonto').value = ''; $('fijoDia').value = ''; aviso('fijoMsg', `Agregado: ${nombre}.`);
    } catch(err){ aviso('fijoMsg', 'No se pudo guardar. Revisa tu conexión.', true); }
  });
  $('fijosLista').addEventListener('click', async e => {
    const b = e.target.closest('[data-quitar-fijo]'); if (!b) return;
    const id = b.closest('[data-fijo]').dataset.fijo, x = (cfg().fijos || []).find(f => f.id === id); if (!x) return;
    const ok = await confirmar({titulo: `¿Quitar «${x.nombre}»?`, texto: 'Deja de anotarse solo cada mes. Lo ya anotado se queda.', boton: 'Sí, quitar'});
    if (ok) try { await App.datos.guardarConfig({fijos: (cfg().fijos || []).filter(f => f.id !== id)}); } catch(err){ toast('No se pudo guardar.'); }
  });

  $('sFrecuencia').addEventListener('change', () => { $('sDias').hidden = $('sFrecuencia').value !== 'quincenal'; });
  $('sueldoNuevo').addEventListener('submit', async e => {
    e.preventDefault();
    const nombre = $('sNombre').value.trim().slice(0, 40) || 'Sueldo', monto = parseMonto($('sMonto').value), frecuencia = $('sFrecuencia').value, ancla = $('sAncla').value;
    if (!(monto > 0)) return aviso('sueldoNuevoMsg', 'Escribe el monto que te llega.', true);
    if (!C.fechaValida(ancla)) return aviso('sueldoNuevoMsg', 'Elige la fecha de un pago real.', true);
    const nuevo = {id: nuevoId('s'), nombre, monto, frecuencia, ancla};
    if (frecuencia === 'quincenal'){
      const d1 = parseInt($('sDia1').value, 10), d2 = parseInt($('sDia2').value, 10);
      if (!(d1 >= 1 && d1 <= 31 && d2 >= 1 && d2 <= 31 && d1 !== d2)) return aviso('sueldoNuevoMsg', 'Escribe los dos días del mes (de 1 a 31).', true);
      nuevo.dias = [Math.min(d1, d2), Math.max(d1, d2)];
    }
    try {
      await App.datos.guardarConfig({ingresos: [...(cfg().ingresos || []), nuevo]});
      $('sMonto').value = ''; aviso('sueldoNuevoMsg', `Agregado: ${nombre}.`);
    } catch(err){ aviso('sueldoNuevoMsg', 'No se pudo guardar. Revisa tu conexión.', true); }
  });
  $('sueldosLista').addEventListener('click', async e => {
    const b = e.target.closest('[data-quitar-ingreso]'); if (!b) return;
    const id = b.closest('[data-ingreso]').dataset.ingreso, x = (cfg().ingresos || []).find(f => f.id === id); if (!x) return;
    const ok = await confirmar({titulo: `¿Quitar «${x.nombre}»?`, texto: 'Hoy deja de preguntarte por este pago. Lo ya anotado se queda.', boton: 'Sí, quitar'});
    if (ok) try { await App.datos.guardarConfig({ingresos: (cfg().ingresos || []).filter(f => f.id !== id)}); } catch(err){ toast('No se pudo guardar.'); }
  });

  $('masInsistencia').addEventListener('change', async e => {
    if (e.target.name !== 'insistencia') return;
    try { await App.datos.guardarConfig({insistencia: e.target.value}); toast('Listo: insistencia ' + {suave: 'suave', normal: 'normal', muy: 'muy alta'}[e.target.value] + '.'); }
    catch(err){ toast('No se pudo guardar.'); }
  });

  App.vistas.mas = {pintar};
})();
