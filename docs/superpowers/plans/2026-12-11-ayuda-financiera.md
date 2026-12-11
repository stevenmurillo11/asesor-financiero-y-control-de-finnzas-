# Pestaña Ayuda financiera — plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una pestaña «Ayuda» que, con los números de la persona, dice cuánto le deja su mes normal, a dónde mandar ese ahorro (con la cifra para fondos indexados) y dónde recortar; el plugin le llena los datos que la app no tiene.

**Architecture:** Las cuentas son lógica pura UMD en `app/logica/plan.js` y `app/logica/recortes.js`, con pruebas de `node --test` y datos ficticios. `app/ui/ayuda.js` las pinta en una vista nueva; lo que la persona contesta va a `config.plan` en su espacio privado. El plugin escribe `config/plan` compartido (solo la dueña lo lee) con un script nuevo, `plan-a-app.py`, y la app lo ofrece como ya hace con `config/presupuesto`.

**Tech Stack:** JavaScript sin dependencias (UMD), CSS, Python 3 (scripts del plugin y `unittest`), Markdown (skills).

**Spec:** `docs/superpowers/specs/2026-12-11-ayuda-financiera-design.md` (aprobado por Steven el 2026-12-11, con el mes normal como base).

## Global Constraints

- Textos en español, tuteo, sin jerga; montos con `money()` de la página.
- Educativo: nunca nombra productos, marcas, fondos ni plataformas; nunca promete rendimientos. El aviso de cierre va siempre, con el texto exacto del spec.
- Datos de prueba solo ficticios. Nada de los datos reales de Steven en el repo, el banco ni las pruebas.
- Mismas reglas que `metodo.md` e `inversion.md`; donde la app aproxima, lo dice.
- Montos repartidos en centavos enteros, para que las partes sumen exacto (70/30, 50/20/30, mezcla de inversión).
- Barra: Hoy · Historial · Ayuda · Más. Título de la vista: «Ayuda financiera».
- Pruebas: `node --test app/pruebas/*.test.js` y `cd app/pruebas && python3 -m unittest`.

## Review Focus

1. Meses incompletos (a un mes le faltan días): la tarjeta nombra los meses usados y no inventa precisión.
2. Pagos de préstamos o colegio que llegan del extracto una vez al mes no deben salir como «suscripciones».
3. Devoluciones (montos negativos) e ingresos del mismo comercio no crean suscripciones ni gastos hormiga.
4. Una categoría con límite 0 o sin límite nunca dice «se pasa del límite» ni «se disparó».
5. Sin sueldos y con un solo mes cerrado: el mes normal es ese mes, y la tarjeta lo dice.

---

### Task 1: Lógica del plan (`logica/plan.js`)

**Files:** Create `app/logica/plan.js`, `app/pruebas/plan.test.js`. Modify `app/logica/calculos.js` (pagos normales) y `app/pruebas/calculos.test.js`.

**Interfaces — Produces (`root.Plan`):**
- `PAGOS_NORMALES = {mensual: 1, quincenal: 2, 'cada-2-semanas': 2, semanal: 4}`; `Calculos.ingresoMensual` pasa a usar estos mismos pagos (es el mes normal) y `Plan.ingresoNormal = Calculos.ingresoMensual`.
- `baseIngreso({ingresos, resumenes}) -> {normal: number|null, fuente: 'sueldos'|'mes-bajo'|null, mesBajo: 'AAAA-MM'|null, promedio: number|null, meses: string[]}`. `resumenes` = `Calculos.resumenMes` de los meses cerrados, del más nuevo al más viejo (máx. 6). `promedio` y `meses` usan los que tuvieron `entro > 0`.
- `quedoReal(resumenes) -> {promedio, tasa, meses} | null`: los 3 más nuevos con `n > 0`; `tasa = Σresultado / Σentro`.
- `bloqueDe(cat) -> 'necesidad'|'gusto'|'apartado'` y `necesidades(categorias) -> {total, aprox, porBloque}`: usa `cat.bloque` si es válido; si no, grupo `gustos` → gusto, nombre con año/anual/únicos → apartado, resto → necesidad; `aprox` = alguna sin `bloque`.
- `esCara(d) -> true|false|null` (null = falta la tasa): tarjeta con `pagaTotal !== true`, consumo e informal son caras; las demás, `tasa >= 15`; saldo ≤ 0 → false.
- `ahorroActual(plan, movimientos) -> number|null`: `plan.ahorro` + movimientos `tipo: 'ahorro'` con fecha posterior a `ahorroFecha`.
- `etapa({ahorro, N, deudas, ingresoFijo, dependientes, otroIngreso}) -> {paso: 1..4|null, provisional, objetivoMeses: 3|6, objetivo, falta, deudaCara, sinTasa}`. Sin `ahorro` → `paso: null`. Objetivo 6 si `!ingresoFijo || dependientes === true || otroIngreso !== true`.
- `mezcla(perfil, fondoCompleto) -> {perfil, acciones, ajustado, porDefecto}` con 0.35 / 0.60 / 0.85.
- `reparto({paso, S, perfil}) -> {fondo, deuda, invertir, acciones, rentaFija, mezcla} | null`.
- `sueldosExtra({ingresos, hoy, dias = 365}) -> [{fecha, nombre, monto, etapa, anual, libre}]` (50/20/30 con `Calendario.esPagoExtra`).
- `tiempo(falta, aporte) -> meses|null` (`Math.ceil`), `proyeccion(anual, años = 10, tasa = 0.05)` (aporte al final de cada año, redondeado a la unidad).
- `deudasSugeridas({fijos, categorias, deudas}) -> [{fijo, nombre, cuota, tipo}]` y `saldosViejos(deudas, hoy) -> deudas` (más de 30 días).

- [ ] **Step 1: Pruebas que fallan** en `plan.test.js` (datos ficticios), entre ellas:
  - `ingresoNormal([{monto: 2000, frecuencia: 'cada-2-semanas'}]) === 4000`; `calculos.test.js`: `cada-2-semanas` 1200 → 2400 y `semanal` 100 → 400.
  - `baseIngreso` sin sueldos y un solo mes cerrado con ingreso: `{fuente: 'mes-bajo', mesBajo: ese mes, normal: su entro}`.
  - `reparto({paso: 3, S: 1056.06, perfil: null})` → fondo 739.24, invertir 316.82, acciones 190.09, rentaFija 126.73, `mezcla.porDefecto` true.
  - `reparto({paso: 3, perfil: 'arriesgado'})` usa 0.60 con `ajustado: true`; en paso 4 usa 0.85.
  - `sueldosExtra` de un `cada-2-semanas` de 2639.53 con ancla 2027-01-01 → abril de 2027 con 1319.77 / 527.91 / 791.85.
  - `etapa`: ahorro < N → 1; tarjeta sin pagar completa → 2 con `deudaCara`; vehículo sin tasa → `provisional` y sigue a 3/4; `otroIngreso: true` + fijo + sin dependientes → objetivo 3.
  - `necesidades`: grupo gustos → gusto; «Gastos del año» → apartado; `bloque` explícito gana; `aprox` false si todas traen bloque.
  - `deudasSugeridas` propone «Cuota del carro» como vehiculo y no repite una deuda con ese `fijo`.
- [ ] **Step 2:** `node --test app/pruebas/plan.test.js app/pruebas/calculos.test.js` → FAIL (`Cannot find module` y las cifras viejas).
- [ ] **Step 3:** Implementar `plan.js` y el cambio de `calculos.js`.
- [ ] **Step 4:** Toda la suite de node → PASS.
- [ ] **Step 5:** Commit.

### Task 2: Dónde recortar (`logica/recortes.js`)

**Files:** Create `app/logica/recortes.js`, `app/pruebas/recortes.test.js`.

**Interfaces — Produces (`root.Recortes`):** `sugerencias({movimientos, categorias, fijos, cerrados, hoy, ingresoBase}) -> {items, meses, total3, falta}`. `cerrados` = meses cerrados con movimientos, del más nuevo al más viejo. Cada item: `{tipo: 'limite'|'suscripciones'|'hormiga'|'disparo', anual, ...}`:
- `limite`: `{categoria, nombre, mensual}` (promedio de los meses usados − límite; solo límites > 0).
- `suscripciones`: `{n, mensual, lista: [{nombre, monto}]}`. Misma `Desglose.clave` en ≥ 2 de los 3 meses, una vez por mes, montos a ±10 % de su mediana, todos > 0 y sin ingresos ni devoluciones de esa clave. No cuentan los movimientos de pagos fijos (`m.fijo`) ni los de categorías que tienen un pago fijo, salvo la de suscripciones; se suman los fijos de la categoría de suscripciones (nombre o id con «suscrip»), sin repetir una clave que empiece igual.
- `hormiga`: `{clave, nombre, n, total}` con `anual = total × 365 / 30 / 2`; compras de categorías «día a día» de monto ≤ 1 % de `ingresoBase`, en los 30 días hasta `hoy`, 4 o más.
- `disparo`: `{categoria, nombre, antes, ahora}`; último cerrado > 1,5 × promedio de los hasta 3 anteriores y diferencia ≥ 10 % del límite (> 0). Si la categoría ya tiene `limite`, queda el de mayor `anual`.
- Orden por `anual`, las 5 primeras; `total3` = suma de las 3 primeras; `falta` = texto si no hay meses cerrados.

- [ ] **Step 1: Pruebas que fallan:** un caso por tipo, más: el pago mensual del carro del extracto en una categoría con fijo no es suscripción; una devolución de la clave la descarta; límite 0 nunca da `limite` ni `disparo`; una compra de mercado de $90 con ingreso base 4000 no es hormiga; sin meses cerrados → `items: []` y `falta`.
- [ ] **Step 2:** `node --test app/pruebas/recortes.test.js` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Suite de node → PASS.
- [ ] **Step 5:** Commit.

### Task 3: La pestaña en la app

**Files:** Create `app/ui/ayuda.js`. Modify `app/index.html` (vista `#vistaAyuda`, botón `navAyuda` antes de Más, iconos, scripts), `app/ui/nav.js`, `app/ui/datos.js`, `app/ui/mas.js`, `app/estilos.css`, `app/README.md`.

**Interfaces — Consumes:** Tasks 1 y 2. `App.movs.abrir({titulo, meses, categorias?, texto?, tipos, orden, periodo})`.
**Produces:** `App.datos.planDelAsesor() -> Promise<object|null>` y `App.datos.borrarPlanDelAsesor()` (documento `config/plan`); `App.vistas.ayuda = {pintar}`.

- [ ] **Step 1:** Vista con las cuatro tarjetas del spec, en este orden; si `config.plan` no tiene ningún dato, «Para afinar» va segunda. Aviso educativo al final.
- [ ] **Step 2:** «Para afinar»: ahorro (con fecha de hoy), deudas (agregar, quitar, actualizar saldo; sugerencias de `deudasSugeridas` con la cuota llena; aviso de saldos de más de 30 días), hogar (dos preguntas Sí/No con la pista de dependientes) y la pregunta D2. Cada respuesta se guarda sola con `guardarConfig({plan})` y `fuente: 'app'`.
- [ ] **Step 3:** Oferta del asesor: si `config/plan` existe y difiere de `config.plan`, tarjeta «Tu asesor actualizó tus datos» con **Usar estos** (guarda el plan con `fuente: 'asesor'` y, si trae `bloques`, el `bloque` de cada categoría) y **Dejar los míos**; las dos borran la copia.
- [ ] **Step 4:** Más: el cuadre dice «un mes normal te deja» y agrega «Dos meses al año te llega un sueldo extra» si hay un sueldo cada 2 semanas.
- [ ] **Step 5:** Banco: caso realista (con y sin plan), vacío y un plan del asesor; 390 px; sin errores en la consola.
- [ ] **Step 6:** Commit.

### Task 4: El plugin llena los datos

**Files:** Modify `plugins/asesor-financiero/skills/app-celular/scripts/presupuesto-a-app.py`, `app/pruebas/test_presupuesto_a_app.py`, `plugins/.../skills/app-celular/SKILL.md`, `plugins/.../skills/presupuesto/SKILL.md`, `plugins/.../skills/presupuesto/references/inversion.md`. Create `plugins/.../skills/app-celular/scripts/plan-a-app.py`, `app/pruebas/test_plan_a_app.py`.

**Interfaces — Produces:** cada categoría del presupuesto lleva `bloque` (necesidad, gusto o apartado; otro valor se omite). `plan-a-app.py <perfil.md> --hoy AAAA-MM-DD [--limites limites.csv]` imprime `{ahorro, ahorroFecha, deudas, otroIngreso, dependientes, perfil, bloques?, fuente: 'asesor', actualizado}`, con `desconocido` → null.

- [ ] **Step 1: Pruebas que fallan** con `ejemplos/luis/perfil.md` (ficticio): ahorro 5000; dos deudas (tarjeta con tasa 60 y `pagaTotal: false`; Coppel como consumo con tasa null); `dependientes: false`; `otroIngreso: null` (el perfil no tiene el campo); `perfil: 'conservador'`; y `bloque` en `presupuesto-a-app.py`.
- [ ] **Step 2:** `cd app/pruebas && python3 -m unittest` → FAIL.
- [ ] **Step 3:** Implementar los dos scripts.
- [ ] **Step 4:** `python3 -m unittest` → PASS.
- [ ] **Step 5:** Skills: `app-celular` escribe `config/plan` en la sección 5 y al actualizar (sección 6); `presupuesto` lo actualiza si la persona tiene la app. `inversion.md` suma la nota de EE. UU.
- [ ] **Step 6:** Commit.

### Task 5: Entregar

- [ ] **Step 1:** `bash app/herramientas/copiar-al-plugin.sh`; versión 0.9.0 en `marketplace.json` y `plugin.json`; README del plugin.
- [ ] **Step 2:** Suite completa (node y Python) → PASS.
- [ ] **Step 3:** Publicar en el artefacto (`list_files` y `publish_files` en modo patch, `shared_live: "public"`).
- [ ] **Step 4:** Commit. Subir a GitHub solo si Steven lo dice.
