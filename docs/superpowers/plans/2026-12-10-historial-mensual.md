# Historial mensual Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Agregar a la página de prueba del celular una pestaña Historial con el resultado de cada mes, y cargar los meses reales de la persona.

**Architecture:** La lógica de cuentas pasa a `calculos.js` (funciones puras, probadas con `node --test`), que la página carga junto a `index.html`. La página agrega la colección `meses/` y la pestaña Historial; los pagos fijos se anotan con ids fijos para no duplicarse. Un script de Python convierte el `movimientos.csv` del plugin en documentos de la página.

**Tech Stack:** HTML/CSS/JS sin dependencias, runtime de artifacts de Claude (`db`, `sample`), Node 22 (`node:test`), Playwright con Claude simulado, Python 3.

**Spec:** `docs/superpowers/specs/2026-12-10-historial-mensual-design.md`

## Global Constraints

- Textos en español, tuteo, sin jerga. Montos con `money()` de la página (moneda de `config/presupuesto.moneda`).
- Tipos de movimiento: `gasto`, `ingreso`, `ahorro`. Cualquier otro valor o ausencia cuenta como `gasto` (así se comportan los datos viejos).
- Un movimiento cuenta en `mes` (AAAA-MM) si lo trae; si no, en el mes de su `fecha`.
- El ahorro no suma a lo que salió ni resta del resultado: `resultado = entró − salió`.
- Datos privados: nada del CSV real de la persona entra al repositorio; las pruebas usan datos ficticios.
- Reglas de acceso de `meses` iguales a las demás: solo `owner` lee y escribe.
- Gráficas: seguir la skill `dataviz` (leerla antes de escribir la gráfica).

## Review Focus

- Un mes sin ingresos: no mostrar `NaN%` ni "ahorraste"; decir "te faltó $X".
- Un pago fijo del día 31 en un mes de 30 días o en febrero: se anota el último día del mes.
- La página abierta en dos teléfonos o recargada: un pago fijo no se duplica.
- Un reembolso (gasto negativo): baja lo que salió; la barra de su categoría no se dibuja con ancho negativo.
- Movimientos viejos sin `tipo` o con un tipo raro: cuentan como gasto.

---

### Task 1: Cálculos del mes y del período

**Files:**
- Create: `prototipos/app-celular/calculos.js`
- Test: `prototipos/app-celular/pruebas/calculos.test.js`

**Interfaces:**
- Produces (en `globalThis.Calculos` y `module.exports`):
  - `mesDe(g) -> 'AAAA-MM'`
  - `resumenMes(gastos, mes) -> {mes, entro, salio, ahorro, resultado, tasa: number|null, porCategoria: {[id]: number}, n}` (montos redondeados a centavos; `tasa = resultado / entro` si `entro > 0`, si no `null`)
  - `listaMeses(gastos, mesActual) -> string[]` (meses con movimientos más el actual, del más nuevo al más viejo)
  - `resumenPeriodo(resumenes) -> {entro, salio, ahorro, resultado}`
  - `fijosPendientes(fijos, mes, hoy, anotados) -> Array<{id, monto, tipo:'gasto', categoria, nota, fecha, mes, origen:'fijo', fijo}>` con `id = 'fijo-' + f.id + '-' + mes`
  - `estadoMes(mes, mesActual, mesDoc) -> 'en-curso' | 'confirmado' | 'sin-confirmar'`

- [ ] **Step 1: Write the failing tests** (`node:test` + `assert/strict`)
  - `mesDe usa mes si viene y si no la fecha`: `{mes:'2026-07', fecha:'2026-06-26'}` → `'2026-07'`; `{fecha:'2026-12-03'}` → `'2026-12'`.
  - `resumenMes separa ingreso, gasto y ahorro`: ingreso 2500 + 2500, gasto 900, gasto −275.02, ahorro 6000, gasto sin tipo 10 → `entro 5000, salio 634.98, ahorro 6000, resultado 4365.02, n 6`.
  - `resumenMes sin ingresos da tasa null`.
  - `listaMeses ordena y agrega el actual`: datos en 2026-07 y 2026-09, actual 2026-12 → `['2026-12','2026-09','2026-07']`.
  - `fijosPendientes respeta día, hasta y anotados`: fijo día 8 con hoy 2026-12-07 → `[]`; hoy 2026-12-08 → uno con id `fijo-internet-2026-12` y fecha `2026-12-08`; `hasta:'2026-11'` → `[]`; anotados `['internet']` → `[]`.
  - `fijosPendientes del día 31 cae el último día`: mes 2027-02, hoy 2027-02-28 → fecha `2027-02-28`.
  - `estadoMes`: actual → `en-curso`; pasado con `{confirmado:true}` → `confirmado`; pasado sin doc → `sin-confirmar`.
- [ ] **Step 2: Run** `node --test prototipos/app-celular/pruebas/` → FAIL (no existe `calculos.js`).
- [ ] **Step 3: Implement** las seis funciones en `calculos.js`, sin dependencias, envueltas para funcionar en el navegador y en Node.
- [ ] **Step 4: Run** `node --test prototipos/app-celular/pruebas/` → todas PASS.
- [ ] **Step 5: Commit** `Historial: cálculos del mes y del período`.

### Task 2: "Este mes" con ahorro, pagos fijos y meses guardados

**Files:**
- Modify: `prototipos/app-celular/index.html` (cálculo en `render()`, formulario, revisión, prompt de `sample`, arranque)
- Test: `prototipos/app-celular/pruebas/fijos-y-ahorro.js` (Playwright, reutiliza el Claude simulado de `vistazo.js`)

**Interfaces:**
- Consumes: `Calculos.*` de la Task 1 (`<script src="calculos.js">` antes del script de la página).
- Produces: `meses/<AAAA-MM> = {limites:[{id,nombre,limite}], confirmado:false, fijosAnotados:[]}` creado al abrir un mes en curso que no lo tenga; `asegurarMes(mes)` y `anotarFijos(mes)` en la página.

- [ ] **Step 1: Write the failing test** con `config/presupuesto.fijos = [{id:'internet',nombre:'Internet',monto:30,categoria:'otros',dia:1}]`:
  - tras cargar, existe `gastos/fijo-internet-<mes actual>` y `meses/<mes actual>.fijosAnotados` contiene `'internet'`;
  - recargar dos veces → sigue habiendo 1 movimiento de Internet;
  - borrarlo (con confirmación) y recargar → no vuelve;
  - guardar a mano 100 con la pastilla "A mi ahorro" → "Gastado" no cambia y la lista lo muestra como ahorro.
- [ ] **Step 2: Run** `node prototipos/app-celular/pruebas/fijos-y-ahorro.js prototipos/app-celular/datos-ejemplo.json "$PWD/prototipos/app-celular/index.html" /tmp` → FAIL.
- [ ] **Step 3: Implement**
  - `render()` usa `Calculos.resumenMes(gastos, mesActual)`; la lista filtra con `Calculos.mesDe`.
  - Escuchar `db.collection('meses')`; al tener config y meses, `asegurarMes(mesActual)` y luego `anotarFijos(mesActual)` (escribe con `set` en el id fijo y agrega el id del fijo a `fijosAnotados`).
  - Pastillas extra al final: "Ingreso" (`tipo:'ingreso'`, `categoria:'ingreso'`) y "A mi ahorro" (`tipo:'ahorro'`, `categoria:'ahorro'`); la revisión de voz ofrece las mismas dos opciones.
  - Prompt: agregar `"ahorro"` cuando la persona pasa dinero a su ahorro o inversión.
  - Lista: etiqueta "fijo" o "extracto" según `origen`; el ahorro se muestra con "→ ahorro" en azul.
- [ ] **Step 4: Run** el test de la Task 2, `confirmar-borrado.js` y `vistazo.js` → PASS, "errores: ninguno".
- [ ] **Step 5: Commit** `App: pagos fijos automáticos, ahorro aparte y meses guardados`.

### Task 3: Pestaña Historial

**Files:**
- Modify: `prototipos/app-celular/index.html` (pestañas, vista Historial, detalle del mes)
- Create: `prototipos/app-celular/pruebas/historial.js` y `prototipos/app-celular/pruebas/datos-historial.json` (5 meses ficticios)

**Interfaces:**
- Consumes: `Calculos.listaMeses`, `resumenMes`, `resumenPeriodo`, `estadoMes`; docs `meses/*`.
- Produces: `pintarHistorial()`; botón "Ya anoté todo este mes" hace `merge {confirmado:true}` en `meses/<mes>`.

- [ ] **Step 1: Write the failing test** con `datos-historial.json` (meses 2026-07 a 2026-11 ficticios: resultados −100, +2000, −1500, −4000, +500; ahorro 6000 en 2026-08; 2026-11 confirmado, 2026-10 sin confirmar):
  - la pestaña Historial muestra "Te faltó" y `$3,100` para "todo";
  - hay 6 meses en la gráfica (5 + el actual) y 6 filas;
  - 2026-10 dice "sin confirmar"; el mes actual dice "en curso";
  - "A tu ahorro: $6,000" aparece en el total;
  - al tocar 2026-10 se ve su detalle por categoría y el botón "Ya anoté todo este mes"; tocarlo quita la marca;
  - un mes sin `limites` dice "Ese mes aún no tenías presupuesto";
  - a 390 px de ancho no hay desplazamiento horizontal.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** según la sección "Lo que se ve" del spec. Gráfica en SVG: barras divergentes por mes, cero visible, etiquetas directas; colores y contraste según `dataviz`. Selector 6 / 12 / todo (6 por defecto).
- [ ] **Step 4: Run** los cuatro tests de `pruebas/` → PASS; revisar capturas en claro, oscuro y computador.
- [ ] **Step 5: Commit** `App: pestaña Historial con el resultado de cada mes`.

### Task 4: Convertir el CSV del plugin en datos de la página

**Files:**
- Create: `prototipos/app-celular/herramientas/csv-a-app.py`
- Test: `prototipos/app-celular/pruebas/test_csv_a_app.py` y `prototipos/app-celular/pruebas/movimientos-ficticios.csv`

**Interfaces:**
- Produces: `python3 csv-a-app.py <movimientos.csv> <presupuesto.json> > salida.json` con `{"gastos": {id: doc}, "meses": {mes: doc}, "totales": {mes: {entro, salio, ahorro, resultado}}}`. Ids `x-<AAAAMMDD>-<n>`; docs con `origen:'extracto'` y `mes`.

- [ ] **Step 1: Write the failing tests** (`unittest`): lee bien una fila con `;` dentro de la descripción; `excluido` no entra salvo "Transferencia propia" que entra como `ahorro`; `cuota` entra como gasto; el mapa de categorías del spec; totales del CSV ficticio exactos.
- [ ] **Step 2: Run** `python3 -m unittest discover -s prototipos/app-celular/pruebas -p 'test_*.py'` → FAIL.
- [ ] **Step 3: Implement** el mapa de categorías y tipos del spec ("Carga de los meses reales de la persona").
- [ ] **Step 4: Run** los tests → PASS. Correr sobre el CSV real (fuera del repo) y comprobar que los totales por mes son los que la persona revisó en el chat.
- [ ] **Step 5: Commit** `Herramienta: pasar los movimientos del plugin a la app`.

### Task 5: Publicar y cargar los datos reales

**Files:**
- Modify: `prototipos/app-celular/README.md`

- [ ] **Step 1:** Publicar `index.html` y `calculos.js` en el artifact de la persona; declarar la regla de `meses` (owner/owner) conservando las demás capacidades.
- [ ] **Step 2:** En la base de la página: borrar los movimientos `ejemplo:true`; reemplazar `config/presupuesto` por el presupuesto real con sus `fijos` (decisiones del constructor del spec); escribir los 5 `meses` y los movimientos del CSV en tandas de 50.
- [ ] **Step 3:** Verificar leyendo la base completa: mismos totales por mes que la Task 4 y ningún movimiento de ejemplo.
- [ ] **Step 4:** Actualizar el README del prototipo (pestaña Historial, ahorro, fijos, herramienta), commit `App: historial publicado` y push a `origin main`.
