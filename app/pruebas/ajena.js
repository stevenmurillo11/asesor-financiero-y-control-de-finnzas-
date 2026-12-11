// Uso: node ajena.js <ruta absoluta de index.html> [carpeta de capturas]
// Quien abre la app de otra persona (sin sesión, o con sesión pero sin permiso de escribir) ve "Esta app es
// personal", no la app rota. La dueña la ve normal.
const { chromium } = require('playwright');
const path = require('path');
const simulado = require('./claude-simulado.js');
const index = path.resolve(process.argv[2]);
const out = process.argv[3];
const REPO = 'https://github.com/stevenmurillo11/asesor-financiero-y-control-de-finnzas-';

const datos = simulado.privada({'config/presupuesto': {version: 2, moneda: 'USD', inicio: '2026-12-01', categorias: [{id: 'mercado', nombre: 'Mercado', limite: 300, clase: 'dia'}], fijos: [], ingresos: []}});

let fallos = 0;
const ok = (cond, txt) => { console.log((cond ? 'ok   ' : 'FALLA') + ' ' + txt); if (!cond) fallos++; };
(async () => {
  const b = await chromium.launch();
  const errs = [];
  async function abrir(semilla, nombre){
    const ctx = await b.newContext({viewport: {width: 390, height: 900}});
    const url = await simulado.servir(ctx, index);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(nombre + ': ' + e.message));
    await p.clock.setFixedTime(new Date('2026-12-11T15:00:00'));
    await p.addInitScript(simulado, semilla);
    await p.goto(url); await p.waitForTimeout(600);
    return {p, ctx};
  }
  for (const [nombre, semilla] of [['sin sesión', {__sinUsuario: true}], ['de otra persona', {...datos, __ajena: true}]]){
    const {p, ctx} = await abrir(semilla, nombre);
    ok(await p.isVisible('#ajena'), nombre + ': se ve "Esta app es personal"');
    ok((await p.textContent('#ajena h1')).includes('Esta app es personal'), nombre + ': con su título');
    ok(await p.getAttribute('#ajena a', 'href') === REPO, nombre + ': enlaza al asesor en GitHub');
    ok(!(await p.isVisible('.barra')) && !(await p.isVisible('.fab')) && !(await p.isVisible('#vistaHoy')), nombre + ': sin la barra, el botón + ni Hoy');
    if (out) await p.screenshot({path: `${out}/ajena-${nombre.replace(/ /g, '-')}.png`});
    await ctx.close();
  }
  const {p, ctx} = await abrir(datos, 'dueña');
  ok(!(await p.isVisible('#ajena')) && await p.isVisible('.barra') && await p.isVisible('#vistaHoy'), 'dueña: ve su app normal');
  await ctx.close();
  ok(errs.length === 0, 'sin errores en la página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fallos ? `FALLARON ${fallos}` : 'todo bien');
  process.exit(fallos ? 1 : 0);
})();
