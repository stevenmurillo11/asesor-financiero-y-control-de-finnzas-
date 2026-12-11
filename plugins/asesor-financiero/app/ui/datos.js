// Todo lo que lee o escribe en la base de datos pasa por aquí: el resto de la app no conoce las rutas.
App.datos = (() => {
  let db = null, trabajando = false, otraVez = false, R = null;
  const colaDias = {};   // una escritura a la vez por mes: dos toques seguidos no se pisan
  // Todo vive en el espacio privado de la persona: solo ella lo ve, ni siquiera el dueño de la página.
  const rutas = uid => {
    const base = 'data/users/' + uid;
    return {config: base + '/config', movimientos: base + '/lists/movimientos', meses: base + '/lists/meses', dias: base + '/lists/dias'};
  };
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
    rutas,
    // Abre la base de datos y averigua quién es la persona. {ok: false, motivo: 'sin-usuario'} si no hay base de
    // datos o no hay usuario (alguien que abre un enlace público sin sesión); 'ajena' si quien la abre no es la
    // dueña y no puede escribir (alguien con el enlace de la app de otra persona). Si no se sabe, se deja entrar.
    async conectar(){
      let base = null, user = null, uid = null;
      try {
        [base, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        uid = base && user ? await user.id() : null;
      } catch(e){ /* sin usuario */ }
      if (!uid) return {ok: false, motivo: 'sin-usuario'};
      const pregunta = async f => { try { return await f(); } catch(e){ return null; } };
      const duena = await pregunta(() => user.isOwner?.()), escribe = await pregunta(() => user.can?.('data.write'));
      if (duena === false && escribe === false) return {ok: false, motivo: 'ajena'};
      db = base; E.uid = uid; R = rutas(uid);
      return {ok: true};
    },
    // handlers: {config(cfg|null), movimientos(lista), meses({mes: doc}, fresco), dias({mes: doc})}; error() si no hay permiso.
    suscribir(h, error){
      db.collection(R.dias).onSnapshot(q => { const m = {}; q.docs.forEach(d => { m[d.id] = d.data(); }); h.dias(m); }, () => {});
      db.doc(R.config).onSnapshot(s => h.config(s.exists ? s.data() : null), error);
      db.collection(R.movimientos).onSnapshot(q => h.movimientos(q.docs.map(d => { const v = d.data(); return {...v, id: v.id || d.id}; })), error);
      db.collection(R.meses).onSnapshot(q => { const m = {}; q.docs.forEach(d => { m[d.id] = d.data(); }); h.meses(m, !q.metadata?.fromCache); }, () => {});
    },
    async guardarMovimientos(items){
      if (!db) throw new Error('sin datos');
      for (const it of items){ const id = nuevoId(); await db.doc(R.movimientos + '/' + id).set({id, ...it, creado: new Date().toISOString()}); }
    },
    // El presupuesto que dejó el asesor del chat (documento compartido que solo la dueña lee). null si no hay o falla.
    async presupuestoDelAsesor(){
      try { const s = await db.doc('config/presupuesto').get(); return s.exists ? s.data() : null; } catch(e){ return null; }
    },
    borrarPresupuestoDelAsesor: () => db.doc('config/presupuesto').delete(),
    // Los datos para afinar los consejos que dejó el asesor del chat (config/plan, solo la dueña lo lee). null si no hay o falla.
    async planDelAsesor(){
      try { const s = await db.doc('config/plan').get(); return s.exists ? s.data() : null; } catch(e){ return null; }
    },
    borrarPlanDelAsesor: () => db.doc('config/plan').delete(),
    borrarMovimiento: id => db.doc(R.movimientos + '/' + id).delete(),
    actualizarMovimiento: (id, campos) => db.doc(R.movimientos + '/' + id).update(campos),
    restaurarMovimiento: m => db.doc(R.movimientos + '/' + m.id).set(m),
    guardarConfigEntera: cfg => db.doc(R.config).set(cfg),
    guardarConfig: campos => db.doc(R.config).update(campos),
    // Marca un día como 'listo' o 'sin-recuerdo'; con estado null lo quita. Un documento por mes.
    marcarDia(fecha, estado){
      const mes = fecha.slice(0, 7), ref = db.doc(R.dias + '/' + mes);
      const paso = (colaDias[mes] || Promise.resolve()).catch(() => {}).then(async () => {
        const s = await ref.get(), doc = {...(s.exists ? s.data() : {})};
        if (estado == null) delete doc[fecha]; else doc[fecha] = estado;
        await ref.set(doc);
      });
      colaDias[mes] = paso;
      return paso;
    },
    // Escribe campos en el documento de un mes; lo crea si no existe.
    async guardarMes(mes, campos){
      if (E.meses[mes]) await db.doc(R.meses + '/' + mes).update(campos);
      else await db.doc(R.meses + '/' + mes).set({confirmado: false, fijosAnotados: [], ...campos});
    },
    mantener
  };
})();
