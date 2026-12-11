# App propia y aviso rojo con tolerancia — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que el rojo solo salga con más de $25 de exceso, que la app de otra persona se vea como "app personal" y no rota, y que el plugin publique a cada persona su propia app con su presupuesto cargado.

**Architecture:** La tolerancia es lógica pura en `logica/ritmo.js` y la usan las vistas. `ui/datos.js` dice al conectar si la app es ajena y lee/borra el presupuesto compartido `config/presupuesto`; `ui/hoy.js` lo ofrece con "Empezar". El plugin lleva una copia de la app y una skill nueva con un script de Python que arma el presupuesto desde `limites.csv`.

**Tech Stack:** HTML/CSS/JS sin dependencias, runtime de artifacts de Claude (contrato 0.2.109: `db`, `user`, `sample`, `dictation`, `ui`), Node 22 (`node:test`), Python 3 (`unittest`), Playwright con el Claude simulado (`pruebas/claude-simulado.js`).

**Spec:** `docs/superpowers/specs/2026-12-10-app-propia-design.md`

## Global Constraints

- Textos en español, tuteo, sin jerga.
- Tolerancia: `config.toleranciaAviso` si es número ≥ 0; si no, `25 × Dinero.infoMoneda(moneda).unidad`. Rojo solo si el exceso es **mayor** que la tolerancia.
- El rojo de la pantalla completa, la franja, el número grande de Hoy y las barras por categoría siguen la tolerancia. El Historial no cambia.
- "App personal" si no hay `db`, no hay usuario o `id()`, o `isOwner()` es falso y `can("data.write") === false`. `null` o métodos ausentes no la muestran.
- Presupuesto compartido: `config/presupuesto`. Solo se ofrece si no hay configuración privada. Empezar: guardar (normalizado con `Migracion.configNueva`) y después borrar; si guardar falla, no se borra.
- La app que se publica son `index.html`, `estilos.css`, `logica/*.js`, `ui/*.js`; nada de `pruebas/`, `herramientas/`, datos de ejemplo ni README.
- Enlace del repositorio: `https://github.com/stevenmurillo11/asesor-financiero-y-control-de-finnzas-`.
- Republicar la app de la dueña (slug `c622c57e-c6a5-43a8-ad2c-3941886e131d`, título "Mi mes de gastos") con `shared_live: "public"` y `artifact_title: "Mi mes de gastos"`.

## Review Focus

- Moneda desconocida o sin `moneda` en la configuración: la tolerancia usa unidad 1 (25), nunca `NaN` (prueba en Task 1).
- `toleranciaAviso` escrita como texto, negativa o `null`: se ignora y vale el valor por moneda (prueba en Task 1).
- Exceso exactamente igual a la tolerancia: no es rojo (prueba en Task 1).
- El presupuesto del asesor llega con una categoría sin `limite` numérico o con `clase` ausente: Empezar no rompe y la categoría queda como día a día (prueba en Task 4).
- `limites.csv` con montos con miles `.` (Colombia) o `,` (EE. UU.) y nombres con tildes: ids sin tildes, montos correctos (prueba en Task 5).

---

### Task 1: Tolerancia en la lógica de avisos

**Files:**
- Modify: `app/logica/ritmo.js`
- Test: `app/pruebas/ritmo.test.js`

**Interfaces:**
- Produces: `Ritmo.tolerancia(cfg) -> number`; `Ritmo.avisos({categorias, movimientos, mes, inicio, tolerancia = 0})` (misma salida; `nivel` sigue la regla nueva); `Ritmo.nivelBarra(gastado, limite, tolerancia = 0) -> 'over' | 'warn' | ''`.

- [ ] **Step 1: Write the failing tests** in `ritmo.test.js`:
  - `tolerancia usa 25 por la unidad de la moneda`: `tolerancia({moneda:'USD'}) === 25`, `{moneda:'COP'} → 25000`, `{moneda:'MXN'} → 250`, `{} → 25`, `{moneda:'XYZ'} → 25`, `null → 25`.
  - `tolerancia respeta toleranciaAviso válida`: `{moneda:'USD', toleranciaAviso: 0} → 0`, `{..., 10} → 10`; `'10'`, `-5`, `null` → 25.
  - `un fijo pasado por centavos no avisa`: categoría `internet` fija límite 943, gasto 943.02, `tolerancia: 25` → sin fila `internet`.
  - `uno del día a día pasado por menos de la tolerancia queda en alerta`: `comida` límite 150, gasto 170, `tolerancia: 25` → `comida` con `nivel 'alerta'`; gasto 175 (exceso 25 justo) → `'alerta'`; gasto 175.01 → `'pasado'`.
  - `sin tolerancia se comporta como antes`: los tests existentes siguen pasando sin cambios.
  - `nivelBarra`: `(160,150,25) → 'warn'`, `(176,150,25) → 'over'`, `(120,150,25) → 'warn'` (80%), `(100,150,25) → ''`, `(5,0,25) → ''`.
- [ ] **Step 2: Run** `node --test app/pruebas/ritmo.test.js` — Expected: FAIL (`tolerancia is not a function`).
- [ ] **Step 3: Implement** in `ritmo.js`: `tolerancia(cfg)` con `root.Dinero` o `require('./dinero.js')`; `nivel(pct, fijo, exceso, tol)`: `exceso > tol → 'pasado'`; si `pct > 100` y no lo supera: fijo → `null`, día a día → `'alerta'`; el resto igual que hoy. `nivelBarra` con la misma regla (`p >= 80 → 'warn'`), límite 0 → `''`.
- [ ] **Step 4: Run** `node --test app/pruebas/*.test.js` — Expected: all pass.
- [ ] **Step 5: Commit** `App: el rojo solo sale con más de 25 de exceso (lógica)`.

### Task 2: Las vistas usan la tolerancia

**Files:**
- Modify: `app/ui/avisos.js` (`lista()` pasa `tolerancia: Ritmo.tolerancia(E.cfg)`), `app/ui/agregar.js` (`pintarPasado`, igual), `app/ui/hoy.js` (`pintarHeroe`: clase `over` solo si `-r.quedaMes > tol`; `pintarCategorias`: clase con `Ritmo.nivelBarra(v, c.limite, tol)`).
- Test: `app/pruebas/avisos.js` (nuevo caso).

**Interfaces:**
- Consumes: Task 1.

- [ ] **Step 1: Add browser case** to `pruebas/avisos.js`: insistencia `muy`, Comida 160 de 150 (exceso 10) → no se abre `#pantalla`, `#franja` visible sin clase `pasado` y con texto "Vas en el 107% de Comida"; la barra de Comida tiene clase `warn`. Comida 180 → `#pantalla` abierto.
- [ ] **Step 2: Implement** the three call sites.
- [ ] **Step 3: Verify** `node --test app/pruebas/*.test.js` pasa y, en el navegador con el Claude simulado, los dos casos del Step 1 se ven así.
- [ ] **Step 4: Commit** `App: franja, pantalla, número y barras siguen la tolerancia`.

### Task 3: Pantalla "Esta app es personal"

**Files:**
- Modify: `app/ui/datos.js` (`conectar()` devuelve `{ok: true}` o `{ok: false, motivo: 'sin-usuario' | 'ajena'}`), `app/ui/app.js` (muestra `#ajena`), `app/index.html` (sección `#ajena`), `app/estilos.css`, `app/pruebas/claude-simulado.js` (opción `__ajena`: `isOwner → false`, `can → false`).
- Test: `app/pruebas/ajena.js` (nuevo), agregado a `todas.sh`.

**Interfaces:**
- Produces: `App.datos.conectar() -> Promise<{ok: boolean, motivo?: 'sin-usuario' | 'ajena'}>`; `mostrarAjena()` en `app.js` pone `document.body.dataset.ajena = '1'` y CSS esconde `.wrap > :not(#ajena)`, `.barra`, `.fab`.

- [ ] **Step 1: Write** `pruebas/ajena.js`: con `__sinUsuario` y con `__ajena`, `#ajena` visible con el texto "Esta app es personal", `.barra` y `.fab` ocultos, enlace a GitHub con `href` del repositorio; con el usuario normal, `#ajena` oculto.
- [ ] **Step 2: Implement.** Copia exacta de `#ajena`: título "Esta app es personal"; párrafo "Guarda el presupuesto y los gastos de quien la creó, y solo esa persona puede usarla."; párrafo "Para tener la tuya, instala el Asesor financiero en Claude (en el computador): te hace unas preguntas, arma tu presupuesto y te deja tu propia app."; enlace "Ver cómo instalarlo". `conectar()` llama `user.isOwner?.()` y `user.can?.('data.write')` dentro de `try` (un fallo cuenta como `null`).
- [ ] **Step 3: Verify** en el navegador con `__sinUsuario`, `__ajena` y normal.
- [ ] **Step 4: Commit** `App: pantalla clara cuando la app es de otra persona`.

### Task 4: Empezar con el presupuesto del asesor

**Files:**
- Modify: `app/logica/migracion.js` (`desdeAsesor`), `app/ui/datos.js`, `app/ui/hoy.js`, `app/index.html` (carga `logica/migracion.js` antes de `ui/base.js`; tarjeta `#asesorCard` dentro de `#vistaHoy`), `app/estilos.css`.
- Test: `app/pruebas/migracion.test.js`, `app/pruebas/hoy.js` (nuevo caso).

**Interfaces:**
- Produces: `Migracion.desdeAsesor(doc, hoy) -> config` (= `configNueva` sin `origen`, `inicio` = `doc.inicio` válido o `hoy`, categorías con `limite` numérico o 0); `App.datos.presupuestoDelAsesor() -> Promise<object|null>` (lee `config/presupuesto`; `null` si no existe o falla); `App.datos.borrarPresupuestoDelAsesor() -> Promise<void>`.

- [ ] **Step 1: Write the failing tests** in `migracion.test.js`: `desdeAsesor` con `{moneda:'COP', categorias:[{id:'mercado',nombre:'Mercado',limite:450000,clase:'dia'},{id:'arriendo',nombre:'Arriendo',limite:'900000'}], fijos:[], ingresos:[], insistencia:'normal', origen:'asesor'}` y hoy `2026-12-10` → `version 2`, `unidad 1000`, `inicio '2026-12-10'`, sin `origen`, `arriendo` con `clase 'dia'` y `limite 900000`.
- [ ] **Step 2: Run** `node --test app/pruebas/migracion.test.js` — FAIL.
- [ ] **Step 3: Implement** `desdeAsesor`, the two `datos` functions, and in `hoy.js`: when `E.listo.cfg && !E.cfg`, ask once `presupuestoDelAsesor()`; if it exists, show `#asesorCard` ("Tu asesor te dejó tu presupuesto", lista de categorías con límite, botón "Empezar") and hide `#vacio`. Empezar: `guardarConfigEntera(desdeAsesor(doc, hoyStr()))`, then `borrarPresupuestoDelAsesor()`; on save error show "No se pudo guardar. Revisa tu conexión." and keep the shared doc.
- [ ] **Step 4: Add browser case** to `pruebas/hoy.js`: seed with shared `config/presupuesto` and no private config → `#asesorCard` visible; click Empezar → private config exists with `version 2`, shared doc gone, `#hoyLbl` "Puedes gastar hoy". With private config and shared doc → card hidden.
- [ ] **Step 5: Run** `node --test app/pruebas/*.test.js` and check the browser case. Commit `App: empezar con el presupuesto que dejó el asesor`.

### Task 5: Script que arma el presupuesto para la app

**Files:**
- Create: `plugins/asesor-financiero/skills/app-celular/scripts/presupuesto-a-app.py`
- Test: `app/pruebas/test_presupuesto_a_app.py`

**Interfaces:**
- Produces: CLI `python3 presupuesto-a-app.py <limites.csv> --moneda COP --hoy 2026-12-10 [--insistencia alta] [--sueldo "3200000;quincenal;15,30"] [--dias-fijos "Arriendo=5;Internet y celular=10"]` → JSON en la salida estándar; función `armar(texto_csv, moneda, hoy, insistencia=None, sueldo=None, dias_fijos=None) -> dict`.

- [ ] **Step 1: Write the failing tests** with the `limites.csv` example from `skills/presupuesto/SKILL.md` (miles `.`):
  - categorías: `Arriendo` → `{'id':'arriendo','nombre':'Arriendo','limite':900000,'clase':'fijo'}`; `Mercado` → `clase 'dia'`; `Tarjeta de crédito` → id `tarjeta-de-credito`, `fijo`; `Gastos del año o únicos` → `fijo`.
  - miles `,` con `# miles=,` y `1,250.50` → `1250.5`.
  - insistencia: `alta → 'normal'`, `muy alta → 'muy'`, `suave → 'suave'`, ausente → `'normal'`.
  - sueldo `3200000;quincenal;15,30` → `[{'id':'s-sueldo','nombre':'Sueldo','monto':1600000,'frecuencia':'quincenal','dias':[15,30],'ancla':'2026-12-15'}]`; `2400;mensual;30` → `monto 2400`, `ancla '2026-12-30'`; `mensual;31` en febrero → ancla el último día; `cada dos semanas` → `[]`.
  - dias-fijos `Arriendo=5` → `fijos: [{'id':'f-arriendo','nombre':'Arriendo','monto':900000,'dia':5,'categoria':'arriendo'}]`; un fijo sin día no aparece en `fijos`.
  - salida con `moneda`, `inicio = hoy`, `origen 'asesor'`.
- [ ] **Step 2: Run** `python3 -m unittest discover -s app/pruebas -p 'test_*.py'` — FAIL.
- [ ] **Step 3: Implement** `armar` and the CLI (`argparse`, ids con `unicodedata` sin tildes y `-` en lugar de espacios).
- [ ] **Step 4: Run** the same command — PASS. Commit `Plugin: script que arma el presupuesto de la app`.

### Task 6: Skill `app-celular` y copia de la app en el plugin

**Files:**
- Create: `app/herramientas/copiar-al-plugin.sh`, `plugins/asesor-financiero/app/**` (generada), `plugins/asesor-financiero/skills/app-celular/SKILL.md`.
- Modify: `app/pruebas/todas.sh` (falla si `diff -r` encuentra diferencias; corre `ajena`), `plugins/asesor-financiero/skills/presupuesto/SKILL.md` (al presentar, ofrecer la app), `plugins/asesor-financiero/README.md`, `app/README.md`, `plugin.json` y `marketplace.json` → `0.6.0`.

- [ ] **Step 1: Write** `copiar-al-plugin.sh` (borra y vuelve a copiar `index.html estilos.css logica ui` a `plugins/asesor-financiero/app/`) and run it.
- [ ] **Step 2: Write** `SKILL.md` siguiendo el spec, sección 4, con: los archivos a publicar desde `${CLAUDE_PLUGIN_ROOT}/app/` (leerlos todos antes de `publish_files`), título "Mi mes de gastos", icono `wallet`; la declaración exacta `{"db":{"rules":[{"path":"config","read":"owner","write":"owner"}]},"dictation":{},"sample":{},"ui":{"claims":"all"},"user":{}}`; `db_write` de `config/presupuesto` con la salida del script; cómo abrirla en el celular (iPhone/Android: abrir el enlace en Safari o Chrome con su cuenta de Claude y "Agregar a pantalla de inicio"); `App del celular: sí` en el perfil; qué hacer si no hay herramientas de artefactos; volver a correrla después republica en la misma app (guardar el slug en el perfil: `App del celular: sí (<enlace>)`).
- [ ] **Step 3: Verify** `bash app/pruebas/todas.sh` hasta la parte que no necesita Playwright, y `diff -r` limpio.
- [ ] **Step 4: Commit** `Plugin: paso que publica la app propia de cada persona`.

### Task 7: Verificar y republicar la app de la dueña

- [ ] **Step 1:** `node --test app/pruebas/*.test.js` y `python3 -m unittest discover -s app/pruebas -p 'test_*.py'` pasan; revisión en el navegador a 390 px de ancho de Hoy, franja, pantalla, "app personal" y "Empezar".
- [ ] **Step 2:** `list_files` del slug; `publish_files` modo `replace` con los archivos de la app (las rutas de `list_files`), `shared_live: "public"`, `artifact_title: "Mi mes de gastos"`. La declaración no cambia.
- [ ] **Step 3:** Abrir la app publicada y comprobar que carga sus datos.
