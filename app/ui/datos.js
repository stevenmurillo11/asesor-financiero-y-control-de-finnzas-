// Todo lo que lee o escribe en la base de datos pasa por aquí: el resto de la app no conoce las rutas.
App.datos = (() => {
  let db = null, trabajando = false, otraVez = false;
  const R = {config: 'config/presupuesto', movimientos: 'gastos', meses: 'meses'};
  const nuevoId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // Crea los meses que faltan (con los límites de ese momento) y anota los pagos fijos que ya tocaron, desde el
  // último mes guardado hasta hoy: así se completa el mes que quedó a medias y los que la página no vio.
  // Solo con datos que no vienen de caché. Si la llaman mientras trabaja, vuelve a pasar al terminar.
  async function mantener(){
    if (!db || !E.cfg || !E.listo.movs || !E.mesesFresco) return;
    if (trabajando){ otraVez = true; return; }
    trabajando = true;
    try {
      do {
        otraVez = false;
        const hoy = hoyStr(), ids = new Set(E.movs.map(g => g.id));
        for (const mes of C.mesesPorMantener(E.meses, mesHoy())){
          let doc = E.meses[mes];
          if (!doc){
            doc = {limites: (E.cfg.categorias || []).map(c => ({id: c.id, nombre: c.nombre, limite: +c.limite || 0})), confirmado: false, fijosAnotados: []};
            await db.doc(R.meses + '/' + mes).set(doc);
            E.meses[mes] = doc;
          }
          const pend = C.fijosPendientes(E.cfg.fijos, mes, hoy, doc.fijosAnotados);
          if (!pend.length) continue;
          for (const f of pend) if (!ids.has(f.id)) await db.doc(R.movimientos + '/' + f.id).set({...f, creado: new Date().toISOString()});
          const anotados = [...new Set([...(doc.fijosAnotados || []), ...pend.map(f => f.fijo)])];
          await db.doc(R.meses + '/' + mes).update({fijosAnotados: anotados});
          E.meses[mes] = {...doc, fijosAnotados: anotados};
        }
      } while (otraVez);
    } catch(err){ /* se reintenta con el próximo cambio de datos */ }
    finally { trabajando = false; }
  }

  return {
    get listo(){ return !!db; },
    rutas: () => ({...R}),
    // Abre la base de datos. Devuelve false si esta vista no puede usarla.
    async conectar(){ db = await window.claude.use('db'); return !!db; },
    // handlers: {config(cfg|null), movimientos(lista), meses({mes: doc}, fresco)}; error() si no hay permiso.
    suscribir(h, error){
      db.doc(R.config).onSnapshot(s => h.config(s.exists ? s.data() : null), error);
      db.collection(R.movimientos).onSnapshot(q => h.movimientos(q.docs.map(d => { const v = d.data(); return {...v, id: v.id || d.id}; })), error);
      db.collection(R.meses).onSnapshot(q => { const m = {}; q.docs.forEach(d => { m[d.id] = d.data(); }); h.meses(m, !q.metadata?.fromCache); }, () => {});
    },
    async guardarMovimientos(items){
      if (!db) throw new Error('sin datos');
      for (const it of items){ const id = nuevoId(); await db.doc(R.movimientos + '/' + id).set({id, ...it, creado: new Date().toISOString()}); }
    },
    borrarMovimiento: id => db.doc(R.movimientos + '/' + id).delete(),
    restaurarMovimiento: m => db.doc(R.movimientos + '/' + m.id).set(m),
    guardarConfigEntera: cfg => db.doc(R.config).set(cfg),
    // Escribe campos en el documento de un mes; lo crea si no existe.
    async guardarMes(mes, campos){
      if (E.meses[mes]) await db.doc(R.meses + '/' + mes).update(campos);
      else await db.doc(R.meses + '/' + mes).set({confirmado: false, fijosAnotados: [], ...campos});
    },
    mantener
  };
})();
