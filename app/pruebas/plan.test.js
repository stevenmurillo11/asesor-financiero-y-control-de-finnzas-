// Plan: el mes normal, la etapa del ahorro, el reparto de lo que queda y los sueldos extra. Datos ficticios.
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.Calculos = require('../logica/calculos.js');
globalThis.Calendario = require('../logica/calendario.js');
globalThis.Grupos = require('../logica/grupos.js');
const P = require('../logica/plan.js');

test('ingresoNormal cuenta los pagos de un mes normal: cada 2 semanas son 2 y semanal son 4', () => {
  assert.equal(P.ingresoNormal([{monto: 2000, frecuencia: 'cada-2-semanas'}]), 4000);
  assert.equal(P.ingresoNormal([{monto: 100, frecuencia: 'semanal'}, {monto: 500, frecuencia: 'quincenal'}, {monto: 300, frecuencia: 'mensual'}]), 1700);
  assert.equal(P.ingresoNormal([]), 0);
  assert.equal(P.ingresoNormal(undefined), 0);
});

test('baseIngreso usa los sueldos y pone al lado el promedio de los meses cerrados con ingreso', () => {
  const resumenes = [{mes: '2026-11', entro: 4400, n: 5}, {mes: '2026-10', entro: 6600, n: 5}, {mes: '2026-09', entro: 0, n: 2}];
  assert.deepEqual(P.baseIngreso({ingresos: [{monto: 2200, frecuencia: 'cada-2-semanas'}], resumenes}),
    {normal: 4400, fuente: 'sueldos', mesBajo: null, promedio: 5500, meses: ['2026-11', '2026-10']});
});

test('baseIngreso sin sueldos toma el mes más bajo; con un solo mes, ese mes; sin nada, null', () => {
  assert.deepEqual(P.baseIngreso({ingresos: [], resumenes: [{mes: '2026-11', entro: 3000, n: 4}, {mes: '2026-10', entro: 2500, n: 4}]}),
    {normal: 2500, fuente: 'mes-bajo', mesBajo: '2026-10', promedio: 2750, meses: ['2026-11', '2026-10']});
  assert.deepEqual(P.baseIngreso({ingresos: [], resumenes: [{mes: '2026-11', entro: 3000, n: 4}]}),
    {normal: 3000, fuente: 'mes-bajo', mesBajo: '2026-11', promedio: 3000, meses: ['2026-11']});
  assert.deepEqual(P.baseIngreso({ingresos: [], resumenes: []}), {normal: null, fuente: null, mesBajo: null, promedio: null, meses: []});
});

test('quedoReal promedia lo que quedó en los 3 meses cerrados más nuevos con movimientos', () => {
  const r = [{mes: '2026-11', entro: 4000, resultado: 400, n: 9}, {mes: '2026-10', entro: 4000, resultado: 800, n: 9}, {mes: '2026-09', entro: 0, resultado: 0, n: 0},
    {mes: '2026-08', entro: 4000, resultado: -300, n: 9}, {mes: '2026-07', entro: 4000, resultado: 4000, n: 9}];
  assert.deepEqual(P.quedoReal(r), {promedio: 300, tasa: 0.075, meses: ['2026-11', '2026-10', '2026-08']});
  assert.equal(P.quedoReal([]), null);
});

test('necesidades suma las categorías de necesidad: usa el bloque si viene y, si no, lo aproxima', () => {
  const cats = [
    {id: 'mercado', nombre: 'Mercado', limite: 500},
    {id: 'salidas', nombre: 'Salidas', limite: 200},
    {id: 'anual', nombre: 'Gastos del año', limite: 100},
    {id: 'arriendo', nombre: 'Arriendo', limite: 1000},
    {id: 'comida', nombre: 'Comida fuera', limite: 300, grupo: 'gustos'},
  ];
  assert.deepEqual(P.necesidades(cats), {total: 1500, aprox: true, porBloque: {necesidad: 1500, gusto: 500, apartado: 100}});
  const conBloque = cats.map(c => ({...c, bloque: c.id === 'comida' ? 'necesidad' : P.bloqueDe(c)}));
  assert.deepEqual(P.necesidades(conBloque), {total: 1800, aprox: false, porBloque: {necesidad: 1800, gusto: 200, apartado: 100}});
  assert.equal(P.bloqueDe({nombre: 'Gastos únicos'}), 'apartado');
  assert.equal(P.bloqueDe({nombre: 'Mercado', bloque: 'otra cosa'}), 'necesidad');
});

test('esCara: tarjeta sin pagar completa, consumo e informal siempre; las demás desde el 15 %; sin tasa no se sabe', () => {
  assert.equal(P.esCara({tipo: 'tarjeta', saldo: 900, pagaTotal: false}), true);
  assert.equal(P.esCara({tipo: 'tarjeta', saldo: 900, pagaTotal: null}), true);
  assert.equal(P.esCara({tipo: 'tarjeta', saldo: 900, pagaTotal: true}), false);
  assert.equal(P.esCara({tipo: 'consumo', saldo: 900, tasa: 8}), true);
  assert.equal(P.esCara({tipo: 'informal', saldo: 900}), true);
  assert.equal(P.esCara({tipo: 'vehiculo', saldo: 9000, tasa: 15}), true);
  assert.equal(P.esCara({tipo: 'vehiculo', saldo: 9000, tasa: 7.5}), false);
  assert.equal(P.esCara({tipo: 'vehiculo', saldo: 9000, tasa: null}), null);
  assert.equal(P.esCara({tipo: 'consumo', saldo: 0}), false);
});

test('etapa sigue el orden del método: mini fondo, deudas caras, fondo completo, invertir', () => {
  const base = {N: 2000, deudas: [], ingresoFijo: true, dependientes: false, otroIngreso: false};
  const de = e => [e.paso, e.objetivoMeses, e.objetivo, e.falta];
  assert.equal(P.etapa({...base, ahorro: null}).paso, null);
  const e1 = P.etapa({...base, ahorro: 500});
  assert.deepEqual([e1.paso, e1.falta], [1, 1500]);
  const tarjeta = {id: 'd1', nombre: 'Tarjeta', tipo: 'tarjeta', saldo: 3000, cuota: 100, tasa: 28, pagaTotal: false};
  const consumo = {id: 'd2', nombre: 'Crédito', tipo: 'consumo', saldo: 1000, cuota: 80, tasa: 35};
  const e2 = P.etapa({...base, ahorro: 2500, deudas: [tarjeta, consumo]});
  assert.deepEqual([e2.paso, e2.deudaCara.id, e2.falta], [2, 'd2', 4000]);
  assert.deepEqual(de(P.etapa({...base, ahorro: 5000})), [3, 6, 12000, 7000]);
  assert.deepEqual(de(P.etapa({...base, ahorro: 6500, otroIngreso: true})), [4, 3, 6000, 0]);
  assert.equal(P.etapa({...base, ahorro: 6500, otroIngreso: true, dependientes: true}).objetivoMeses, 6);
  assert.equal(P.etapa({...base, ahorro: 6500, otroIngreso: true, ingresoFijo: false}).objetivoMeses, 6);
  assert.equal(P.etapa({...base, ahorro: 6500, otroIngreso: null}).objetivoMeses, 6);
});

test('etapa: una deuda sin tasa deja la etapa provisional y sigue al siguiente paso', () => {
  const carro = {id: 'd3', nombre: 'Carro', tipo: 'vehiculo', saldo: 15000, cuota: 400, tasa: null};
  const e = P.etapa({N: 2000, deudas: [carro], ingresoFijo: true, dependientes: false, otroIngreso: true, ahorro: 3000});
  assert.deepEqual([e.paso, e.provisional, e.sinTasa.map(d => d.id)], [3, true, ['d3']]);
  assert.equal(P.etapa({N: 2000, deudas: [], ingresoFijo: true, ahorro: 3000}).provisional, false);
});

test('ahorroActual suma lo que la persona mandó a su ahorro después de contestar', () => {
  const movs = [{tipo: 'ahorro', monto: 200, fecha: '2026-11-20'}, {tipo: 'ahorro', monto: 300, fecha: '2026-11-10'}, {tipo: 'gasto', monto: 50, fecha: '2026-11-21'}];
  assert.equal(P.ahorroActual({ahorro: 1000, ahorroFecha: '2026-11-15'}, movs), 1200);
  assert.equal(P.ahorroActual({ahorro: null}, movs), null);
  assert.equal(P.ahorroActual(null, movs), null);
});

test('reparto del paso 3: 70 % al fondo y 30 % a invertir, partido según el perfil (moderado si no hay)', () => {
  const r = P.reparto({paso: 3, S: 1056.06, perfil: null});
  assert.deepEqual([r.fondo, r.deuda, r.invertir, r.acciones, r.rentaFija], [739.24, 0, 316.82, 190.09, 126.73]);
  assert.deepEqual([r.mezcla.perfil, r.mezcla.porDefecto], ['moderado', true]);
});

test('reparto: paso 1 todo al fondo, paso 2 todo a la deuda, paso 4 todo a invertir; sin etapa, null', () => {
  const de = r => [r.fondo, r.deuda, r.invertir];
  assert.deepEqual(de(P.reparto({paso: 1, S: 500})), [500, 0, 0]);
  assert.deepEqual(de(P.reparto({paso: 2, S: 500})), [0, 500, 0]);
  const r4 = P.reparto({paso: 4, S: 1000, perfil: 'conservador'});
  assert.deepEqual([r4.invertir, r4.acciones, r4.rentaFija], [1000, 350, 650]);
  assert.equal(P.reparto({paso: null, S: 500}), null);
  assert.deepEqual(de(P.reparto({paso: 3, S: -20})), [0, 0, 0]);
});

test('mezcla: arriesgado solo con el fondo completo; antes cuenta como moderado', () => {
  assert.deepEqual(P.mezcla('arriesgado', false), {perfil: 'moderado', acciones: 0.6, ajustado: true, porDefecto: false});
  assert.deepEqual(P.mezcla('arriesgado', true), {perfil: 'arriesgado', acciones: 0.85, ajustado: false, porDefecto: false});
  assert.deepEqual(P.mezcla(null, true), {perfil: 'moderado', acciones: 0.6, ajustado: false, porDefecto: true});
  assert.equal(P.reparto({paso: 3, S: 100, perfil: 'arriesgado'}).mezcla.ajustado, true);
  assert.equal(P.reparto({paso: 4, S: 100, perfil: 'arriesgado'}).acciones, 85);
});

test('sueldosExtra: un sueldo sin nombre se llama como en el idioma de la app', () => {
  const T = require('../logica/textos.js');
  const ing = {monto: 1000, frecuencia: 'cada-2-semanas', ancla: '2027-01-01'};
  T.ponerIdioma('en');
  try { assert.equal(P.sueldosExtra({ingresos: [ing], hoy: '2027-01-02'})[0].nombre, 'Paycheck'); } finally { T.ponerIdioma('es'); }
});

test('sueldosExtra reparte cada tercer pago del mes: 50 % a la etapa, 20 % a gastos del año y 30 % libre', () => {
  const ing = {id: 's1', nombre: 'Sueldo', monto: 1999.99, frecuencia: 'cada-2-semanas', ancla: '2027-01-01'};
  const xs = P.sueldosExtra({ingresos: [ing], hoy: '2027-01-02'});
  assert.deepEqual(xs.map(x => x.fecha), ['2027-01-29', '2027-07-30', '2027-12-31']);
  assert.deepEqual([xs[0].nombre, xs[0].monto, xs[0].etapa, xs[0].anual, xs[0].libre], ['Sueldo', 1999.99, 1000, 400, 599.99]);
  assert.deepEqual(P.sueldosExtra({ingresos: [{monto: 1000, frecuencia: 'quincenal', dias: [15, 30]}], hoy: '2027-01-02'}), []);
});

test('tiempo redondea hacia arriba; proyeccion suma aportes al final de cada año al 5 %', () => {
  assert.equal(P.tiempo(1000, 300), 4);
  assert.equal(P.tiempo(0, 300), 0);
  assert.equal(P.tiempo(1000, 0), null);
  assert.equal(P.proyeccion(1000), 12578);
  assert.equal(P.proyeccion(1000, 1), 1000);
});

test('deudasSugeridas propone los pagos fijos que parecen préstamos y no repite los ya agregados', () => {
  const categorias = [{id: 'carro', nombre: 'Préstamo del carro'}, {id: 'colegio', nombre: 'Colegio'}, {id: 'subs', nombre: 'Suscripciones'}, {id: 'compras', nombre: 'Compras'}];
  const fijos = [{id: 'f1', nombre: 'Cuota del carro', monto: 400, categoria: 'carro'}, {id: 'f2', nombre: 'Colegio', monto: 300, categoria: 'colegio'},
    {id: 'f3', nombre: 'Netflix', monto: 15, categoria: 'subs'}, {id: 'f4', nombre: 'Cuota del celular', monto: 40, categoria: 'compras'},
    {id: 'f5', nombre: 'Tarjeta Visa', monto: 60, categoria: 'compras'}, {id: 'f6', nombre: 'Seguro del carro', monto: 120, categoria: 'carro'}];
  assert.deepEqual(P.deudasSugeridas({fijos, categorias, deudas: []}), [
    {fijo: 'f1', nombre: 'Cuota del carro', cuota: 400, tipo: 'vehiculo'},
    {fijo: 'f4', nombre: 'Cuota del celular', cuota: 40, tipo: 'otra'},
    {fijo: 'f5', nombre: 'Tarjeta Visa', cuota: 60, tipo: 'tarjeta'}]);
  assert.deepEqual(P.deudasSugeridas({fijos, categorias, deudas: [{fijo: 'f1'}, {fijo: 'f4'}, {fijo: 'f5'}]}), []);
});

test('saldosViejos avisa las deudas con saldo cuyo dato tiene más de 30 días', () => {
  const d = [{id: 'a', saldo: 100, fecha: '2026-10-01'}, {id: 'b', saldo: 100, fecha: '2026-11-20'}, {id: 'c', saldo: 0, fecha: '2026-01-01'}, {id: 'e', saldo: 50}];
  assert.deepEqual(P.saldosViejos(d, '2026-12-11').map(x => x.id), ['a', 'e']);
});

test('mesesCompletos quita el mes en que empezó a mitad, salvo que tenga movimientos de antes', () => {
  const meses = ['2026-11', '2026-10', '2026-09'];
  const movs = [{tipo: 'gasto', monto: 10, fecha: '2026-10-25'}];
  assert.deepEqual(P.mesesCompletos({meses, inicio: '2026-10-20', movimientos: movs}), ['2026-11', '2026-09']);
  assert.deepEqual(P.mesesCompletos({meses, inicio: '2026-10-01', movimientos: movs}), meses);
  assert.deepEqual(P.mesesCompletos({meses, inicio: '2026-10-20', movimientos: [...movs, {tipo: 'ingreso', monto: 900, fecha: '2026-10-05'}]}), meses);
  assert.deepEqual(P.mesesCompletos({meses, inicio: undefined, movimientos: movs}), meses);
});

test('gastos del año con nombre en inglés', () => {
  assert.equal(P.bloqueDe({nombre: 'Yearly expenses'}), 'apartado');
  assert.equal(P.bloqueDe({nombre: 'Annual fees'}), 'apartado');
  assert.equal(P.bloqueDe({nombre: 'One-time expenses'}), 'apartado');
  assert.equal(P.bloqueDe({nombre: 'Groceries'}), 'necesidad');
});
