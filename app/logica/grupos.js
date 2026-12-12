// Los 5 grupos que juntan las categorías para ver en qué se va la plata.
// Cada categoría usa el grupo que la persona eligió en Más o, si no eligió, el que se adivina por su nombre.
(function (root) {
  // Orden fijo: es el orden de la barra y de las filas. Los colores se validaron en este orden (vecinos y
  // vecinos a dos pasos) sobre la tarjeta #17537f; ninguno es rojo ni amarillo, que la app usa para avisar.
  const LISTA = [
    {id: 'transporte', nombre: 'Carro y transporte', color: '#c282d0'},
    {id: 'comida', nombre: 'Comida', color: '#8cac4b'},
    {id: 'casa', nombre: 'Casa y familia', color: '#ba6826'},
    {id: 'gustos', nombre: 'Gustos', color: '#9e8fe9'},
    {id: 'otros', nombre: 'Gastos del año y otros', color: '#0fb89a'},
  ];
  const IDS = new Set(LISTA.map(g => g.id));
  // El nombre del grupo en el idioma de la app (el de LISTA es el respaldo en español).
  const Textos = () => root.Textos || (typeof require !== 'undefined' ? require('./textos.js') : null);
  const nombre = id => { const T = Textos(), k = 'grupo.' + id; return T && T.t(k) !== k ? T.t(k) : (LISTA.find(g => g.id === id) || {}).nombre || id; };

  // Palabras que delatan el grupo, sin acentos, en español y en inglés. Se prueban en este orden: si un nombre tiene
  // palabras de dos grupos, gana el primero ("Compras del mercado" es comida). Las de 4 letras o más valen como raíz.
  const PISTAS = [
    ['comida', 'mercado comida supermercado super restaurante domicilio almuerzo cafe viveres despensa'
      + ' grocer food restaurant dining eating delivery takeout lunch coffee'],
    ['transporte', 'carro auto moto transporte gasolina combustible uber taxi bus metro parqueadero parqueo parking peaje vehiculo'
      + ' car transport fuel gasoline toll train subway transit lyft'],
    ['casa', 'casa hogar arriendo alquiler renta hipoteca vivienda servicio luz agua internet celular telefon colegio escuela estudio universidad educacion salud medic farmacia cuidado mascota compartido familia hijo hermano seguro'
      + ' home house rent mortgage housing utilit electric water phone school tuition education health doctor pharmacy pets care shared family kids child insurance'],
    ['gustos', 'compra ropa salida entretenimiento suscripcion streaming gusto ocio cuota gimnasio gym juego viaje'
      + ' shop clothes clothing entertain subscription game movie travel trip gift hobby install'],
  ].map(([id, txt]) => [id, txt.split(' ')]);

  const palabras = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  const coincide = (p, clave) => p === clave || (clave.length >= 4 && p.startsWith(clave));
  const centavos = x => Math.round((x + Number.EPSILON) * 100) / 100;

  function adivinar(cat) {
    const ps = palabras((cat?.id || '') + ' ' + (cat?.nombre || ''));
    for (const [id, claves] of PISTAS) if (ps.some(p => claves.some(c => coincide(p, c)))) return id;
    return 'otros';
  }

  const de = cat => IDS.has(cat?.grupo) ? cat.grupo : adivinar(cat);

  function juntar(dicts) {
    const t = {};
    for (const d of dicts) for (const [k, v] of Object.entries(d || {})) t[k] = centavos((t[k] || 0) + (+v || 0));
    return t;
  }

  // Suma lo gastado por grupo. Con meses > 1 da el promedio al mes. "parte" es la fracción de lo gastado
  // entre los grupos que suman más de cero (un grupo con más reembolsos que gastos no resta a los demás).
  function resumir(categorias = [], porCategoria = {}, meses = 1) {
    const div = meses > 0 ? meses : 1;
    const grupoDe = {}, cats = Object.fromEntries(LISTA.map(g => [g.id, []]));
    for (const c of categorias || []) { const g = de(c); grupoDe[c.id] = g; cats[g].push(c.nombre || c.id); }
    const suma = Object.fromEntries(LISTA.map(g => [g.id, 0])), detalle = Object.fromEntries(LISTA.map(g => [g.id, []]));
    for (const c of categorias || []) detalle[grupoDe[c.id]].push({id: c.id, nombre: c.nombre || c.id, monto: 0});
    for (const [id, v] of Object.entries(porCategoria || {})) {
      const g = grupoDe[id] || adivinar({id});
      suma[g] += +v || 0;
      const d = detalle[g].find(x => x.id === id);
      if (d) d.monto = +v || 0; else detalle[g].push({id, nombre: id, monto: +v || 0});
    }
    // Cada grupo con sus categorías, de la que más gastó a la que menos (las sin gasto, en su orden).
    for (const g of LISTA) {
      detalle[g.id] = detalle[g.id].map((d, i) => ({...d, monto: centavos(d.monto / div), i})).sort((a, b) => b.monto - a.monto || a.i - b.i).map(({i, ...d}) => d);
    }
    const filas = LISTA.map(g => ({...g, nombre: nombre(g.id), monto: centavos(suma[g.id] / div), cats: cats[g.id], detalle: detalle[g.id]}));
    const total = centavos(filas.reduce((s, f) => s + Math.max(0, f.monto), 0));
    for (const f of filas) f.parte = total > 0 ? Math.max(0, f.monto) / total : 0;
    return {total, filas};
  }

  const api = {LISTA, nombre, adivinar, de, resumir, juntar};
  root.Grupos = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
