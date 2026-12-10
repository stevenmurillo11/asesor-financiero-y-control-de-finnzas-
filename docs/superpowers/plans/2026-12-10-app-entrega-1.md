# App completa — Entrega 1 (base y Hoy) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir la página de prueba en la base de la app: código repartido en archivos, datos en el espacio privado de cada persona, barra de navegación y la pestaña Hoy completa (puedes gastar hoy, avisos insistentes, días pendientes y racha, Mi día, sueldos previstos, próximos 14 días y calendario), con la hoja "+" y los ajustes básicos en Más.

**Architecture:** La página sigue siendo un artifact de Claude sin paso de compilación. La lógica pura vive en `app/logica/*.js` con el mismo patrón de `calculos.js` (un objeto global en el navegador y `module.exports` en Node), y se prueba con `node:test`. La interfaz vive en `app/ui/*.js` como scripts clásicos que comparten el objeto `window.App`, y se prueba con Playwright y la simulación de `window.claude`.

**Tech Stack:** HTML, CSS y JavaScript sin dependencias; Node 22 (`node:test`); Playwright 1.63 (Chromium preinstalado; `page.clock` para fijar la fecha); herramientas del servidor de artifacts (`publish_files`, `db_list`, `db_write`).

**Spec:** `docs/superpowers/specs/2026-12-10-app-completa-design.md` (secciones 4, 5, 6.1–6.3, 6.6, 7, 8.1–8.5, 8.16, 9 y 10, entrega 1).

## Global Constraints

- Repositorio público: código, pruebas, documentación y mensajes de los cambios **sin datos personales**. Las pruebas usan montos y nombres ficticios. Los datos reales del dueño solo se tocan con scripts en el scratchpad (`/tmp/claude-0/s/297492337977/scratchpad/`), nunca en el repositorio.
- Español neutro, tuteo. Copias fijadas por la spec: "Puedes gastar hoy", "Hoy vas $X por encima del ritmo", "Te pasaste $X este mes", "Te faltan N días por anotar", "¿Te llegó tu sueldo de $X?", "Sí", "Llegó otro monto", "Todavía no", "Ya anoté todo", "Hoy no gasté nada", "Agregar lo que falta", "Entendido", "Este mes cuenta desde el día N".
- Todo texto que venga de la persona, de Claude o de la base de datos se pinta con `textContent` o con `esc()`.
- Datos de cada persona solo en `data/users/<uid>/` (`uid = await user.id()`): config en `data/users/<uid>/config`; listas en `data/users/<uid>/lists/<lista>` (`movimientos`, `meses`, `dias`).
- Capacidades de la página en esta entrega: `db` (las reglas de solo dueño para `config`, `gastos` y `meses` se mantienen), `user`, `sample`, `dictation`, `ui`. No se agregan otras.
- Gráficas y colores: rojo solo como estado y siempre con signo; texto con tinta de texto; modo oscuro.
- No se guardan fotos ni extractos; las cuentas no llevan números.

## Review Focus

1. **Configuraciones sin `clase` en las categorías** (las de antes, o una invitada que arma la suya a mano): deben contar como `'dia'`, no romper ni dejar el margen en cero. Prueba en la Tarea 4.
2. **Fechas que no existen en el mes** (un fijo o sueldo del 31, o la quincena del 30 en febrero): caen en el último día del mes. Pruebas en la Tarea 6.
3. **`inicio` ausente, en el futuro o igual a hoy:** cero días pendientes, racha 0, sin errores. Prueba en la Tarea 5.
4. **Movimientos con fecha inválida** (por ejemplo `2026-13-01`) en el ritmo y los días: se ignoran. Pruebas en las Tareas 4 y 5.
5. **Datos que llegan tarde:** mientras falten la config o los movimientos, Hoy no muestra "Te pasaste" ni la pantalla de aviso. Prueba en la Tarea 8.

---

### Task 1: Mover la app a `app/` y repartir el código

**Files:**
- Move: `prototipos/app-celular/` → `app/` (`git mv`; incluye `pruebas/`, `herramientas/`, `datos-ejemplo.json`, `README.md`)
- Move: `app/calculos.js` → `app/logica/calculos.js`
- Create: `app/estilos.css` (el `<style>` actual, sin cambios)
- Create: `app/ui/base.js`, `app/ui/datos.js`, `app/ui/historial.js`, `app/ui/mes.js`, `app/ui/app.js` (el `<script>` actual repartido, sin cambiar comportamiento)
- Modify: `app/index.html` (solo marcado y `<link>`/`<script src>` en este orden: `logica/calculos.js`, `ui/base.js`, `ui/datos.js`, `ui/historial.js`, `ui/mes.js`, `ui/app.js`)
- Modify: `app/pruebas/vistazo.js` (usar `claude-simulado.js` en vez de su simulación propia y servir por `http://app.prueba`)
- Modify: `app/pruebas/claude-simulado.js` (respuesta por defecto de `sample.json`: nota `'a mi ahorro'` en vez de una marca)
- Modify: rutas en `app/pruebas/*.js`, `app/pruebas/test_csv_a_app.py` y `app/README.md`

**Interfaces:**
- Produces: `window.App = {estado, ui, datos, vistas}`.
  - `App.estado = {uid: null, cfg: null, movs: [], meses: {}, dias: {}, listo: {cfg: false, movs: false, meses: false, dias: false}}`.
  - `App.ui = {$, esc, pad, hoyStr, mesHoy, MESES, fechaCorta, money, conSigno, toast, confirmar, aviso}` (las funciones que hoy están sueltas, mismos nombres).
  - `App.vistas = {mes: {pintar()}, historial: {pintar()}}`; `App.repintar()` llama a `pintar()` de cada vista.
  - `App.datos` envuelve la base de datos (en esta tarea, con las rutas de siempre).

- [ ] **Step 1: Correr las pruebas actuales y guardar el resultado como base**

Run: `cd prototipos/app-celular && node --test pruebas/ && python3 -m unittest discover -s pruebas -p 'test_*.py' && node pruebas/historial.js index.html && node pruebas/fijos-y-ahorro.js index.html && node pruebas/confirmar-borrado.js index.html`
Expected: 16/16, OK, "todo bien", "todo bien", "errores: ninguno".

- [ ] **Step 2: Mover y repartir.** `git mv` de la carpeta; mover el CSS y el JS a los archivos de arriba. Cada archivo de `ui/` agrega sus funciones a `App`; no hay lógica nueva.

- [ ] **Step 3: Correr las mismas pruebas desde `app/`**

Run: `cd app && node --test pruebas/ && python3 -m unittest discover -s pruebas -p 'test_*.py' && node pruebas/historial.js index.html && node pruebas/fijos-y-ahorro.js index.html && node pruebas/confirmar-borrado.js index.html && node pruebas/vistazo.js datos-ejemplo.json index.html /tmp/claude-0/s/297492337977/scratchpad/vistazo`
Expected: los mismos resultados del Step 1, y `vistazo` con "errores: ninguno".

- [ ] **Step 4: Commit**

```bash
git add -A app prototipos
git commit -m "App: mover a app/ y repartir el código en archivos"
```

### Task 2: Moneda y formato por país

**Files:**
- Create: `app/logica/dinero.js` (global `Dinero`)
- Test: `app/pruebas/dinero.test.js`
- Modify: `app/ui/base.js` (`money` usa `Dinero.formato` con la moneda de la config)

**Interfaces:**
- Produces:
  - `Dinero.infoMoneda(moneda: string) -> {moneda, locale, unidad, pais}`. Tabla: COP es-CO 1000 CO · MXN es-MX 10 MX · EUR es-ES 1 ES · ARS es-AR 1000 AR · CLP es-CL 1000 CL · PEN es-PE 1 PE · USD es-US 1 US · PAB es-PA 1 PA · CRC es-CR 1 CR · GTQ es-GT 1 GT · DOP es-DO 10 DO · UYU es-UY 10 UY. Desconocida → `{moneda, locale: 'es', unidad: 1, pais: null}`.
  - `Dinero.formato(monto: number, moneda: string) -> string`: `Intl.NumberFormat(locale, {style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: d, maximumFractionDigits: d})`, con `d = unidad >= 10 ? 0 : 2`.

- [ ] **Step 1: Write the failing test** `pruebas/dinero.test.js`:
  - `infoMoneda('COP')` deep-equals `{moneda: 'COP', locale: 'es-CO', unidad: 1000, pais: 'CO'}`.
  - `infoMoneda('XYZ').unidad === 1` and `.pais === null`.
  - `formato(1234.5, 'USD') === '$1,234.50'`.
  - `formato(1234567.5, 'COP')` equals `new Intl.NumberFormat('es-CO', {style: 'currency', currency: 'COP', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 0, maximumFractionDigits: 0}).format(1234567.5)` and contains no `,5`.
  - `formato(10, 'MXN')` contains no decimal separator.
- [ ] **Step 2: Run** `node --test pruebas/dinero.test.js` — Expected: FAIL, "Cannot find module '../logica/dinero.js'".
- [ ] **Step 3: Implement** `app/logica/dinero.js` and switch `App.ui.money` to it (loaded before `ui/base.js` in `index.html`).
- [ ] **Step 4: Run** `node --test pruebas/ && node pruebas/historial.js index.html` — Expected: PASS and "todo bien" (USD sigue viéndose `$1,234.50`).
- [ ] **Step 5: Commit** `git commit -m "App: formato de dinero según la moneda"`.

### Task 3: Espacio privado por persona y paso de datos

**Files:**
- Create: `app/logica/migracion.js` (global `Migracion`)
- Test: `app/pruebas/migracion.test.js`
- Modify: `app/ui/datos.js` (rutas privadas), `app/ui/app.js` (arranque con `user.id()`)
- Modify: `app/pruebas/claude-simulado.js`: colecciones anidadas (los documentos directos de la colección `c` son las claves `c/<id>` con exactamente un segmento más); `use('user')` → `{id: async () => 'u_prueba', isOwner: async () => true}`; exportar `module.exports.privada(semilla, uid = 'u_prueba')`, que traduce claves `config/presupuesto` → `data/users/<uid>/config`, `gastos/<id>` → `data/users/<uid>/lists/movimientos/<id>`, `meses/<m>` → `.../lists/meses/<m>`, `dias/<m>` → `.../lists/dias/<m>`.
- Modify: las pruebas de Playwright existentes siembran con `privada(...)`.

**Interfaces:**
- Consumes: `Dinero.infoMoneda` (Task 2).
- Produces:
  - `Migracion.configNueva(vieja, {movimientos, hoy}) -> config`: conserva todo; `version: 2`; `clase: 'fijo'` en las categorías con algún `fijos[].categoria` igual a su `id`, si no `'dia'`; `pais`, `locale`, `unidad` de `infoMoneda(vieja.moneda)`; `inicio` = el día siguiente a la fecha más reciente de los movimientos con `origen: 'extracto'`, o `hoy` si no hay; `insistencia: 'normal'`; `ingresos: []` si no existe.
  - `Migracion.planCopia(viejos: {[ruta]: data}, uid, hoy) -> {nuevos: {[ruta]: data}, ignorados: [ruta]}`.
  - `Migracion.verificar(viejos, nuevos, uid) -> {ok: boolean, faltan: [ruta], distintos: [ruta]}`: cada `gastos/*` y `meses/*` existe en su ruta nueva con datos idénticos, y `Calculos.resumenMes` da lo mismo para cada mes.
  - `App.datos.rutas(uid) -> {config, movimientos, meses, dias}`; `App.datos.guardarMovimientos(items)`, `borrarMovimiento(id)`, `restaurarMovimiento(m)`, `guardarConfig(campos)` (`update` del documento), `marcarDia(fecha, estado)` (lee el documento del mes de `dias` y escribe `{...doc, [fecha]: estado}`; `estado = null` quita la fecha).

- [ ] **Step 1: Write the failing tests** `pruebas/migracion.test.js` (datos ficticios):
  - `configNueva` con categorías `mercado`, `internet` y un fijo con `categoria: 'internet'` → `mercado.clase === 'dia'`, `internet.clase === 'fijo'`.
  - movimientos con extracto hasta `2026-11-23` y uno manual del `2026-12-05` → `inicio === '2026-11-24'`; sin extractos y `hoy = '2026-12-11'` → `inicio === '2026-12-11'`.
  - `moneda: 'USD'` → `locale === 'es-US'`, `unidad === 1`; `insistencia === 'normal'`; `version === 2`.
  - `planCopia` con `config/presupuesto`, `gastos/g1`, `meses/2026-11` y `otra/x` → claves `data/users/u1/config`, `data/users/u1/lists/movimientos/g1`, `data/users/u1/lists/meses/2026-11`; `ignorados` deep-equals `['otra/x']`.
  - `verificar` da `ok: true` con la copia exacta; quitando `movimientos/g1` da `faltan: ['gastos/g1']`; cambiando su monto da `distintos: ['gastos/g1']` y `ok: false`.
- [ ] **Step 2: Run** `node --test pruebas/migracion.test.js` — Expected: FAIL, "Cannot find module".
- [ ] **Step 3: Implement** `migracion.js`; switch `datos.js` to the private paths and `app.js` to `user.id()` (si `use('user')` o `id()` no responden, mostrar "No pude abrir tus datos. ¿Iniciaste sesión en Claude?"). Update the mock and the seeds.
- [ ] **Step 4: Run** `node --test pruebas/ && node pruebas/historial.js index.html && node pruebas/fijos-y-ahorro.js index.html && node pruebas/confirmar-borrado.js index.html` — Expected: PASS, "todo bien", "todo bien", "errores: ninguno"; y `window.__store()` no tiene ninguna clave fuera de `data/users/u_prueba/` después de guardar un gasto (agregar ese chequeo a `fijos-y-ahorro.js`).
- [ ] **Step 5: Commit** `git commit -m "App: datos en el espacio privado de cada persona"`.

### Task 4: Puedes gastar hoy y avisos (lógica)

**Files:**
- Create: `app/logica/ritmo.js` (global `Ritmo`)
- Test: `app/pruebas/ritmo.test.js`

**Interfaces:**
- Consumes: `Calculos.fechaValida`, `Calculos.mesDe`.
- Produces:
  - `Ritmo.puedesGastarHoy({categorias, movimientos, hoy, inicio}) -> {margenMes, gastadoMes, gastadoAntes, gastadoHoy, diasQuedan, baseHoy, hoyQueda, quedaMes, pasadoMes, desdeDia}`. Cuentan los `tipo: 'gasto'` del mes de `hoy`, con fecha válida, en categorías de clase `'dia'` (sin `clase` = `'dia'`) y sin `apartado`. `baseHoy = max(0, centavos((margenMes − gastadoAntes) / diasQuedan))`; `hoyQueda = centavos(baseHoy − gastadoHoy)`; `quedaMes = centavos(margenMes − gastadoMes)`; `pasadoMes = quedaMes < 0`. Si `inicio` cae en el mes de `hoy` después del día 1: `margenMes = centavos(suma × (díasDelMes − díaInicio + 1) / díasDelMes)` y `desdeDia = díaInicio`; si no, `desdeDia = null`.
  - `Ritmo.avisos({categorias, movimientos, mes}) -> [{id, nombre, gastado, limite, pct, nivel}]`, con `nivel` `'nota'` (≥70%), `'alerta'` (≥80%) o `'pasado'` (>100%), ordenado de mayor a menor `pct`. Cubre todas las categorías con límite > 0 más una entrada `id: '_dia'`, `nombre: 'Día a día'`, para el total de las de clase `'dia'`. Las de menos de 70% no salen.
  - `Ritmo.debeMostrarPantalla({insistencia, hayPasado, hoy, vistoEl}) -> boolean`: `'suave'` → `false`; `'normal'` → `hayPasado && vistoEl !== hoy`; `'muy'` → `hayPasado`.
  - `Ritmo.consejo({ritmo, avisos, categorias, fmt}) -> string`: si `pasadoMes`: "Ya no queda margen este mes: cada gasto que no sea necesario aumenta los {fmt(−quedaMes)} de más."; si no: "Para no pasarte del total, gasta máximo {fmt(quedaMes / diasQuedan)} por día. Donde más margen te queda: {nombre de la categoría 'dia' con más límite − gastado}."

- [ ] **Step 1: Write the failing tests** con categorías `mercado` (300, `'dia'`), `comida` (150, sin `clase`) e `internet` (60, `'fijo'`), y `hoy = '2026-12-11'`:
  - Movimientos: mercado 100 (`12-01`), comida 50 (`12-05`), internet 60 (`12-01`, `origen: 'fijo'`), mercado 30 (`12-11`), comida 40 con `apartado: 'viaje'` (`12-03`), ingreso 1000, mercado 20 (`2026-11-30`), mercado 500 con fecha `2026-13-01` → `margenMes === 450`, `gastadoAntes === 150`, `gastadoHoy === 30`, `diasQuedan === 21`, `baseHoy === 14.29`, `hoyQueda === -15.71`, `quedaMes === 270`, `pasadoMes === false`, `desdeDia === null`.
  - Agregando mercado 400 (`12-02`): `pasadoMes === true`, `quedaMes === -130`, `baseHoy === 0`.
  - Sin movimientos e `inicio = '2026-12-11'`: `margenMes === 304.84`, `desdeDia === 11`.
  - `avisos` con mercado 250 de 300 y comida 160 de 150 → primero `{id: 'comida', nivel: 'pasado'}`, luego `{id: '_dia', nivel: 'alerta'}` (410/450) y `{id: 'mercado', nivel: 'alerta'}` (83%); ninguna entrada para `internet` (0%).
  - `debeMostrarPantalla`: `('normal', true, '2026-12-11', '2026-12-11') === false`, `('normal', true, '2026-12-11', '2026-12-10') === true`, `('muy', true, …, mismo día) === true`, `('suave', true, …) === false`, `(*, false, …) === false`.
  - `consejo` con `fmt = n => '$' + n.toFixed(2)` y el primer caso → `"Para no pasarte del total, gasta máximo $12.86 por día. Donde más margen te queda: Mercado."`
- [ ] **Step 2: Run** `node --test pruebas/ritmo.test.js` — Expected: FAIL, "Cannot find module".
- [ ] **Step 3: Implement** `app/logica/ritmo.js` (reusar el redondeo a centavos de `calculos.js`).
- [ ] **Step 4: Run** `node --test pruebas/` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "App: cálculo de puedes gastar hoy y avisos"`.

### Task 5: Días pendientes, racha y rangos (lógica)

**Files:**
- Create: `app/logica/dias.js` (global `Dias`)
- Test: `app/pruebas/dias.test.js`

**Interfaces:**
- Produces:
  - `Dias.esPropio(m) -> boolean`: `!m.ejemplo` y `origen` ausente o en `['manual', 'voz', 'foto']`.
  - `Dias.diasPendientes({inicio, hoy, diasDocs, movimientos}) -> {fechas: string[], sinRecuerdo: string[]}`: los días desde `inicio` hasta el día anterior a `hoy` que no están `'listo'` en `diasDocs[AAAA-MM][fecha]` y no tienen un movimiento propio con fecha válida ese día. Los `'sin-recuerdo'` siguen en `fechas` y además van en `sinRecuerdo`. Con `inicio` ausente, inválido o ≥ `hoy`: `{fechas: [], sinRecuerdo: []}`.
  - `Dias.racha({inicio, hoy, diasDocs, movimientos}) -> number`: los días listos seguidos que terminan ayer, más hoy si hoy está listo; nunca cuenta antes de `inicio`.
  - `Dias.rangos(fechas: string[]) -> string`: tramos de días seguidos; un tramo de un día es `"3 dic"`; de varios, `"8 al 10 dic"` o `"29 nov al 1 dic"`; los tramos se unen con `", "` y el último con `" y "`. Meses: `ene feb mar abr may jun jul ago sep oct nov dic`.

- [ ] **Step 1: Write the failing tests:**
  - `rangos(['2026-12-08','2026-12-09','2026-12-10']) === '8 al 10 dic'`
  - `rangos(['2026-11-29','2026-11-30','2026-12-01','2026-12-03','2026-12-05','2026-12-06']) === '29 nov al 1 dic, 3 dic y 5 al 6 dic'`
  - `rangos([]) === ''`
  - `diasPendientes` con `inicio '2026-12-01'`, `hoy '2026-12-08'`, listos `12-02` y `12-03` en `diasDocs['2026-12']`, `12-05` como `'sin-recuerdo'`, un gasto manual el `12-04`, un fijo (`origen: 'fijo'`) el `12-06`, un ejemplo el `12-07` y uno con fecha `2026-13-01` → `fechas` deep-equals `['2026-12-01','2026-12-05','2026-12-06','2026-12-07']` y `sinRecuerdo` deep-equals `['2026-12-05']`.
  - Con `inicio` `'2026-12-08'`, `'2026-12-20'`, `undefined` o `'basura'` y `hoy '2026-12-08'` → `{fechas: [], sinRecuerdo: []}`.
  - `racha` con los datos anteriores → `0` (ayer `12-07` no está listo); marcando `12-06` y `12-07` como listos → `2`; además un gasto manual hoy (`12-08`) → `3`.
- [ ] **Step 2: Run** `node --test pruebas/dias.test.js` — Expected: FAIL, "Cannot find module".
- [ ] **Step 3: Implement** `app/logica/dias.js`.
- [ ] **Step 4: Run** `node --test pruebas/` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "App: días pendientes, racha y rangos"`.

### Task 6: Sueldos previstos, próximos 14 días y calendario (lógica)

**Files:**
- Create: `app/logica/calendario.js` (global `Calendario`)
- Test: `app/pruebas/calendario.test.js`

**Interfaces:**
- Produces:
  - `Calendario.fechasSueldo(ingreso, desde, hasta) -> string[]` para `frecuencia` `'mensual'` (el día de `ancla`, o el último día del mes si no existe), `'quincenal'` (cada número de `dias`, con el mismo tope), `'cada-2-semanas'` (`ancla` ± 14 k días) y `'semanal'` (± 7 k días). Incluye los dos extremos.
  - `Calendario.esPagoExtra(ingreso, fecha) -> boolean`: solo `'cada-2-semanas'`, y es el tercer pago de su mes.
  - `Calendario.sueldosPorConfirmar({ingresos, hoy, inicio, movimientos}) -> [{ingreso, fecha, monto, extra}]`: fechas desde `max(inicio, hoy − 31 días, ancla)` hasta `hoy`, sin un movimiento `tipo: 'ingreso'` con `sueldo === ingreso.id` y `sueldoFecha === fecha`. Ordenado por fecha.
  - `Calendario.proximos({cfg, hoy, dias = 14}) -> [{fecha, tipo: 'fijo' | 'sueldo', nombre, monto}]`: fijos (por su `dia`, con tope en el fin de mes) y sueldos con fecha en `[hoy, hoy + dias − 1]`, ordenados por fecha y después por tipo (`'sueldo'` primero).
  - `Calendario.semanas(mes: 'AAAA-MM') -> (number | null)[][]`: semanas de lunes a domingo, con `null` fuera del mes.

- [ ] **Step 1: Write the failing tests:**
  - `fechasSueldo({frecuencia: 'cada-2-semanas', ancla: '2026-12-04'}, '2026-12-01', '2027-01-31')` deep-equals `['2026-12-04','2026-12-18','2027-01-01','2027-01-15','2027-01-29']`.
  - `fechasSueldo({frecuencia: 'quincenal', dias: [15, 30], ancla: '2026-01-15'}, '2027-02-01', '2027-02-28')` deep-equals `['2027-02-15','2027-02-28']`.
  - `fechasSueldo({frecuencia: 'mensual', ancla: '2026-01-31'}, '2027-02-01', '2027-03-31')` deep-equals `['2027-02-28','2027-03-31']`.
  - `esPagoExtra({frecuencia: 'cada-2-semanas', ancla: '2027-01-01'}, '2027-01-29') === true`; con `'2027-01-15'` → `false`.
  - `sueldosPorConfirmar` con un sueldo cada 2 semanas de 1500, `ancla '2026-11-20'`, `hoy '2026-12-11'`, `inicio '2026-11-01'` y un ingreso guardado con `sueldo: 's1'` y `sueldoFecha: '2026-11-20'` → una sola entrada: `{fecha: '2026-12-04', monto: 1500, extra: false}`.
  - `proximos` con `hoy '2026-12-25'`, un fijo `internet` día 31 de 60, un fijo `luz` día 2 de 40 y el sueldo anterior → fechas `['2026-12-31', '2027-01-01', '2027-01-02']` con tipos `['fijo', 'sueldo', 'fijo']`.
  - `semanas('2026-12')[0]` deep-equals `[null, 1, 2, 3, 4, 5, 6]`; la última semana termina en `31` seguido de `null, null, null`.
- [ ] **Step 2: Run** `node --test pruebas/calendario.test.js` — Expected: FAIL, "Cannot find module".
- [ ] **Step 3: Implement** `app/logica/calendario.js` (fechas en UTC a mediodía, como `fechaValida`, para no correr días por la zona horaria).
- [ ] **Step 4: Run** `node --test pruebas/` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "App: sueldos previstos, próximos días y calendario"`.

### Task 7: Barra de navegación y pantalla Hoy

**Files:**
- Create: `app/ui/hoy.js` (reemplaza la vista del mes de `ui/mes.js`; lo que siga sirviendo se mueve aquí), `app/ui/nav.js`
- Modify: `app/index.html`, `app/estilos.css`, `app/ui/app.js`, `app/ui/historial.js` (vive en la pestaña Historial, sin cambios de comportamiento)
- Create: `app/ui/plan.js` (marcador: "Llega en la próxima entrega: apartados, patrimonio, cierre de mes y salud financiera.")
- Test: `app/pruebas/hoy.js` (Playwright, `page.clock.setFixedTime('2026-12-11T15:00:00')`)

**Interfaces:**
- Consumes: `Ritmo.puedesGastarHoy`, `Ritmo.avisos` (Task 4); `Dias.diasPendientes`, `Dias.racha`, `Dias.rangos` (Task 5); `Calendario.sueldosPorConfirmar`, `Calendario.proximos`, `Calendario.semanas` (Task 6); `App.datos.marcarDia`, `App.datos.guardarMovimientos` (Task 3).
- Produces (ids que usan las pruebas y las tareas siguientes):
  - Barra: `#navHoy`, `#navHist`, `#navPlan`, `#navMas` (`aria-current="page"` en la activa); vistas `#vistaHoy`, `#vistaHist`, `#vistaPlan`, `#vistaMas`; botón `#btnAgregar`.
  - Hoy, en este orden: `#franja` (aviso), `#pendientes` (`#pendTxt`, `#pendAbrir`), héroe (`#hoyLbl` "Puedes gastar hoy", `#hoyNum`, `#hoySub`), `#sueldoCard` (`#sueldoTxt`, `#sueldoSi`, `#sueldoOtro`, `#sueldoNo`), `#proximos` (lista `li`) y `#verCal`, categorías `#cats`, movimientos `#lista`, `#btnMiDia`.
  - Diálogos `#diasDlg` (una fila por día pendiente con `[data-dia]` y botones "Agregar gasto", "No gasté nada", "Ya está todo", "No me acuerdo"; casillas para elegir varios y aplicar una acción a todos) y `#calDlg` (cuadrícula de `Calendario.semanas`; un punto en los días con algo; al tocar un día se listan sus elementos).
  - `App.vistas.hoy.pintar()`.
- Reglas de pintado:
  - `#hoyNum` = `money(max(0, hoyQueda))`. Si `hoyQueda < 0`, `#hoySub` empieza con "Hoy vas {money(−hoyQueda)} por encima del ritmo". Si `pasadoMes`, el héroe dice "Te pasaste {money(−quedaMes)} este mes" en rojo con signo `−`.
  - Si no se pasó del mes, `#hoySub` sigue (o empieza, si va al ritmo) con "Del día a día te quedan {money(quedaMes)} para {diasQuedan} días · Racha: {racha} días anotados". Si `desdeDia`, se agrega "Este mes cuenta desde el día {desdeDia}".
  - `#pendientes` solo si hay fechas: "Te faltan {n} días por anotar: {rangos}". Con 7 o más agrega: "Si son muchos, pásale capturas o el extracto al asesor del chat, o márcalos juntos aquí". Se cuentan aparte los `sinRecuerdo` ("{k} sin recordar: pide el extracto").
  - `#sueldoCard` muestra el primero de `sueldosPorConfirmar` que no esté pospuesto hoy. Pospuesto = `localStorage['sueldoPospuesto:' + id + ':' + fecha] === hoy`. **Sí** guarda `{tipo: 'ingreso', categoria: 'ingreso', monto, nota: nombre, fecha, origen: 'sueldo', sueldo: id, sueldoFecha: fecha}`; **Llegó otro monto** pide el monto y guarda igual; **Todavía no** pospone. Si `extra`, el texto agrega: "Es un pago extra: la idea es 50% a tu etapa de ahorro, 20% a apartados o metas y 30% libre."
  - Antes de tener `cfg` y `movs`, el héroe muestra "…" y nada más se calcula.

- [ ] **Step 1: Write the failing browser test** `pruebas/hoy.js`, con datos ficticios (categorías y movimientos de la Tarea 4, `inicio '2026-12-01'`, `diasDocs` con `12-02` y `12-03` listos, un sueldo `s1` de 1500 cada 2 semanas con ancla `2026-11-20` y un fijo `internet` día 15 de 60). Checks:
  - `#navHoy[aria-current=page]` y `#vistaHoy` visible; tocar `#navHist` muestra `#vistaHist` y oculta `#vistaHoy`.
  - `#hoyLbl` dice "Puedes gastar hoy"; `#hoyNum` es `$0.00` y `#hoySub` contiene "Hoy vas $15.71 por encima del ritmo".
  - `#pendTxt` contiene "Te faltan 6 días por anotar: 4 dic y 6 al 10 dic". El `12-01` y el `12-05` tienen gasto propio; el `12-02` y el `12-03` están listos.
  - `#sueldoTxt` contiene "¿Te llegó tu sueldo de $1,500.00?". `#sueldoSi` guarda un ingreso con `sueldo: 's1'` y `sueldoFecha: '2026-12-04'`, y la tarjeta desaparece.
  - `#proximos li` incluye "Internet" el 15 dic y "Sueldo" el 18 dic.
  - En `#diasDlg`, "No gasté nada" en `2026-12-04` deja `data/users/u_prueba/lists/dias/2026-12` con `'2026-12-04': 'listo'`, y `#pendTxt` pasa a "Te faltan 5 días".
  - `#calDlg` muestra 31 días y la primera fila empieza con una celda vacía.
  - Sin errores de página ni de consola.
- [ ] **Step 2: Run** `node pruebas/hoy.js index.html` — Expected: FAIL (no existe `#navHoy`).
- [ ] **Step 3: Implement** la barra, Hoy, los dos diálogos y el marcador de Plan. Los estilos de la barra: fija abajo, alto 64 px, respetando `env(safe-area-inset-bottom)`; el botón `+` de 56 px, sobre la barra a la derecha.
- [ ] **Step 4: Run** `node pruebas/hoy.js index.html && node pruebas/historial.js index.html && node pruebas/confirmar-borrado.js index.html` — Expected: "todo bien", "todo bien", "errores: ninguno" (ajustar en `historial.js` y `confirmar-borrado.js` solo cómo llegan a su pestaña).
- [ ] **Step 5: Commit** `git commit -m "App: barra de navegación y pantalla Hoy"`.

### Task 8: Avisos insistentes

**Files:**
- Modify: `app/ui/hoy.js`, `app/ui/nav.js`, `app/index.html` (diálogo `#pantalla` con `#pantallaTit`, `#pantallaTxt`, `#pantallaOk` "Entendido"), `app/estilos.css`
- Test: `app/pruebas/avisos.js` (Playwright, fecha fija `2026-12-11`)

**Interfaces:**
- Consumes: `Ritmo.avisos`, `Ritmo.debeMostrarPantalla`, `Ritmo.consejo`, `App.estado.cfg.insistencia` (sin valor = `'normal'`).
- Reglas:
  - **`#franja`**: el aviso de mayor nivel. Con `'pasado'` lleva fondo de estado rojo y texto "Te pasaste en {nombre} por {money}"; con `'alerta'`: "Vas en el {pct}% de {nombre}".
  - **Dónde sale la franja:** solo en Hoy, salvo con `'muy'`, que la pone arriba de todas las vistas.
  - **`#pantalla`**: se abre una vez al cargar, cuando `debeMostrarPantalla` da verdadero. Título "Te pasaste {money} en {nombre}" (o del día a día); texto `consejo(...)`. "Entendido" guarda `localStorage.avisoVisto = hoy`; si `localStorage` falla, se ignora sin romper.
  - **Con `'muy'`:** al elegir en la hoja "+" una categoría pasada, se muestra "Ya vas {money} por encima en {nombre}" (el id de ese texto lo fija la Tarea 9).

- [ ] **Step 1: Write the failing browser test** `pruebas/avisos.js`, con comida en 160 de 150:
  - `'normal'`: al cargar, `#pantalla[open]`, cuyo título contiene "Te pasaste $10.00 en Comida". Después de "Entendido", al recargar ya no se abre y `#franja` sigue visible en Hoy.
  - `'muy'`: al recargar se abre de nuevo; `#franja` se ve también en `#vistaHist`.
  - `'suave'`: no se abre; `#franja` visible.
  - Con la simulación retrasando 1,5 s el primer pedido de movimientos: antes de que lleguen no hay `#pantalla[open]` y `#franja` está oculta.
  - Sin errores.
- [ ] **Step 2: Run** `node pruebas/avisos.js index.html` — Expected: FAIL (no existe `#pantalla`).
- [ ] **Step 3: Implement.** Para el caso del retraso: `claude-simulado.js` acepta `semilla.__retrasoMovimientos` en milisegundos (es un dato de la semilla, no código de producción).
- [ ] **Step 4: Run** `node pruebas/avisos.js index.html && node pruebas/hoy.js index.html` — Expected: "todo bien", "todo bien".
- [ ] **Step 5: Commit** `git commit -m "App: avisos insistentes según el nivel elegido"`.

### Task 9: Hoja "+" (agregar) y Mi día

**Files:**
- Create: `app/ui/agregar.js` (la tarjeta de voz y la de "Anotar a mano" de hoy se mudan aquí)
- Modify: `app/index.html` (`#agregarDlg` con botones `[data-agregar="gasto"|"ingreso"|"dictar"|"midia"]`; formulario `#rapido` con `#monto`, `#fecha`, `#pills`, `#nota`; zona de voz `#vozTxt`, `#mic`, `#entender`, `#revLista`, `#guardarRev`; `#pasadoAviso` para el aviso de la Tarea 8; `#miDiaDlg` con la lista del día, `#diaTodo` "Ya anoté todo", `#diaNada` "Hoy no gasté nada" y `#diaFalta` "Agregar lo que falta")
- Test: `app/pruebas/agregar.js` (Playwright, fecha fija `2026-12-11`); actualizar `fijos-y-ahorro.js` y `vistazo.js` para llegar a los formularios por `#btnAgregar`

**Interfaces:**
- Consumes: `App.datos.guardarMovimientos`, `App.datos.marcarDia` (Task 3); ids de la Tarea 7.
- Reglas:
  - **Gasto:** el formulario de hoy.
  - **Ingreso:** el mismo formulario sin categorías; guarda `tipo: 'ingreso'`, `categoria: 'ingreso'`.
  - **Dictar:** el flujo de voz de hoy, igual.
  - **Mi día:** "Ya anoté todo" y "Hoy no gasté nada" marcan hoy como `'listo'` y cierran; "Agregar lo que falta" abre el formulario de gasto.
  - **Al guardar:** cierra la hoja, muestra el toast de siempre y repinta Hoy.
  - **"Foto de recibo"** no aparece en esta entrega.

- [ ] **Step 1: Write the failing browser test** `pruebas/agregar.js`:
  - `#btnAgregar` abre `#agregarDlg` con exactamente 4 opciones.
  - Gasto de `12,50` en Mercado → existe un movimiento con `monto: 12.5`, `fecha: '2026-12-11'`, `origen: 'manual'` en `data/users/u_prueba/lists/movimientos/`, y `#hoyNum` baja.
  - Ingreso de 300 → `tipo: 'ingreso'`.
  - Mi día → "Hoy no gasté nada" escribe `'2026-12-11': 'listo'` en `dias/2026-12`.
  - Dictado con la respuesta simulada → dos movimientos, uno de tipo `'ahorro'`.
  - Sin errores.
- [ ] **Step 2: Run** `node pruebas/agregar.js index.html` — Expected: FAIL (no existe `#agregarDlg`).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `node pruebas/agregar.js index.html && node pruebas/fijos-y-ahorro.js index.html && node pruebas/avisos.js index.html` — Expected: "todo bien" en las tres.
- [ ] **Step 5: Commit** `git commit -m "App: hoja para agregar y Mi día"`.

### Task 10: Más — presupuesto, fijos, sueldos e insistencia

**Files:**
- Create: `app/ui/mas.js`
- Modify: `app/index.html` (`#vistaMas` con secciones `#masPresupuesto`, `#masFijos`, `#masSueldos`, `#masInsistencia` y `#masPrivacidad`, más el pie de estado que hoy está al final de la página)
- Test: `app/pruebas/mas.js` (Playwright)

**Interfaces:**
- Consumes: `App.datos.guardarConfig(campos)` (Task 3).
- Reglas:
  - **Presupuesto:** cada categoría con nombre, límite y clase (Día a día / Fijo). Se puede agregar o quitar una; quitar pide confirmación y no borra sus movimientos.
  - **Fijos:** nombre, monto, día (1–31) y categoría.
  - **Sueldos:** nombre, monto, frecuencia, fecha de un pago real y, si es quincenal, los dos días.
  - **Insistencia:** tres opciones con una línea cada una (8.2).
  - **Privacidad:** un párrafo que dice quién ve los datos (solo la persona), qué no se guarda y que lo que se le manda a Claude pasa por su cuenta.
  - **Al guardar categorías:** si el documento del mes en curso existe y no está `confirmado`, su `limites` se reemplaza por los nuevos (los meses pasados no se tocan).
  - **Escrituras:** cada guardado hace un solo `update` con el campo que cambió.

- [ ] **Step 1: Write the failing browser test** `pruebas/mas.js`:
  - Cambiar el límite de Mercado de 300 a 350 → `config.categorias` lo tiene, `lists/meses/2026-12.limites` también, y `lists/meses/2026-11.limites` no cambia.
  - Con los movimientos de la Tarea 4: después del cambio anterior, `#hoySub` contiene "te quedan $320.00"; al cambiar la clase de Comida a Fijo pasa a "te quedan $220.00".
  - Agregar un sueldo quincenal con días 15 y 30 → `config.ingresos[0]` deep-equals `{id: <cualquiera>, nombre: 'Sueldo', monto: 1500, frecuencia: 'quincenal', ancla: '2026-12-15', dias: [15, 30]}`.
  - Elegir "Muy insistente" → `config.insistencia === 'muy'`.
  - Sin errores.
- [ ] **Step 2: Run** `node pruebas/mas.js index.html` — Expected: FAIL (no existe `#masPresupuesto`).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `node --test pruebas/ && for t in hoy avisos agregar mas historial fijos-y-ahorro confirmar-borrado; do node pruebas/$t.js index.html || exit 1; done` — Expected: todo pasa.
- [ ] **Step 5: Commit** `git commit -m "App: ajustes de presupuesto, fijos, sueldos e insistencia"`.

### Task 11: El chequeo de las 9 p. m. del chat invita a usar la app

**Files:**
- Modify: `plugins/asesor-financiero/skills/chequeo-diario/SKILL.md` (nueva subsección en "3. Hacer el chequeo")
- Modify: `plugins/asesor-financiero/skills/bienvenida/references/formato-perfil.md` (línea nueva en el perfil: `- App del celular: sí | no`)
- Modify: `plugins/asesor-financiero/.claude-plugin/plugin.json` (versión `0.5.0`)

**Contenido fijado por la spec (8.16):** si el perfil dice `App del celular: sí`, el chequeo no pregunta ni lleva su propia cuenta de días pendientes. Dice, en una o dos líneas: "Es hora de cerrar tu día: abre tu app y toca «Mi día». Si prefieres contármelo aquí, también lo anoto". Si la persona lo cuenta en el chat, se anota como siempre en sus archivos.

- [ ] **Step 1: Check** `grep -n 'App del celular' plugins/asesor-financiero/skills/chequeo-diario/SKILL.md plugins/asesor-financiero/skills/bienvenida/references/formato-perfil.md` — Expected: sin resultados.
- [ ] **Step 2: Edit** the two files and bump the version.
- [ ] **Step 3: Run** `grep -c 'App del celular' plugins/asesor-financiero/skills/chequeo-diario/SKILL.md plugins/asesor-financiero/skills/bienvenida/references/formato-perfil.md && claude plugin validate plugins/asesor-financiero` — Expected: al menos 1 por archivo y "Validation passed".
- [ ] **Step 4: Commit** `git commit -m "Plugin: el chequeo diario invita a cerrar el día en la app"`.

### Task 12: Documentación, publicación y paso de los datos del dueño

**Files:**
- Modify: `app/README.md` (qué es, archivos, cómo correr cada prueba y cómo publicar con `publish_files` en modo `replace`), `README.md` del repositorio (enlace a `app/`)
- Scratch only (nunca en el repositorio): `/tmp/claude-0/s/297492337977/scratchpad/entrega1/` con lo leído de la base de datos y el script que arma las escrituras.

**Interfaces:**
- Consumes: `Migracion.planCopia`, `Migracion.verificar` (Task 3).

- [ ] **Step 1: Run the whole suite** `cd app && node --test pruebas/ && python3 -m unittest discover -s pruebas -p 'test_*.py' && for t in hoy avisos agregar mas historial fijos-y-ahorro confirmar-borrado; do node pruebas/$t.js index.html || exit 1; done && node pruebas/vistazo.js datos-ejemplo.json index.html /tmp/claude-0/s/297492337977/scratchpad/vistazo` — Expected: todo pasa; las capturas de celular (claro y oscuro) y de computador se ven bien al mirarlas.
- [ ] **Step 2: Copy the owner's data.** Leer con `db_list` (`as_file`) `config`, `gastos` y `meses`. Armar con `Migracion.planCopia(viejos, <uid de db_whoami>, hoy)` las escrituras. Agregar a la config, solo en el scratch, lo que el dueño ya dijo: insistencia `'muy'` y su sueldo cada 2 semanas (monto y fecha de un pago real, sacados de sus extractos). Escribir con `db_write`, máximo 50 operaciones por llamada y 2 s entre llamadas.
- [ ] **Step 3: Verify the copy.** Leer las rutas nuevas con `db_list` y correr `Migracion.verificar`. Expected: `ok: true`, `faltan: []`, `distintos: []`. Si no, parar: no publicar y avisar.
- [ ] **Step 4: Publish.** `list_files`, después `publish_files` en modo `replace` con todos los archivos de `app/` que usa la página (`index.html`, `estilos.css`, `logica/*.js` y `ui/*.js`). La declaración no cambia; `read_declaration` lo confirma.
- [ ] **Step 5: Check the live page.** Repetir el Step 2 solo para los documentos viejos que aparecieron después de la copia, y verificar de nuevo. Expected: `ok: true`.
- [ ] **Step 6: Commit and push** `git add -A app README.md && git commit -m "App: entrega 1 publicada" && git push origin main`.
- [ ] **Step 7: Stop and ask.** Los documentos viejos (`config/`, `gastos/`, `meses/`) se quedan hasta que el dueño confirme que la app nueva muestra bien sus datos: borrarlos es irreversible. Las reglas de solo dueño los mantienen fuera de la vista de otros mientras tanto.
