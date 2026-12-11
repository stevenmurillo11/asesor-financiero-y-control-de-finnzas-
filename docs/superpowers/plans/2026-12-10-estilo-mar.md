# Estilo "mar" — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la app del celular se vea de la familia de Tides Near Me, sin cambiar lo que hace.

**Architecture:** Nuevos tokens y reglas en `app/estilos.css`, con algunos cambios de marcado en `app/index.html` (meta `theme-color`, se quita Google Fonts). La curva del Historial es una función pura en `app/logica/curva.js` que usa `app/ui/historial.js`.

**Tech Stack:** CSS, SVG, JS sin dependencias, Node 22 (`node:test`).

**Spec:** `docs/superpowers/specs/2026-12-10-estilo-mar-design.md`

## Global Constraints

- Paleta, letra y medidas exactamente como la tabla de tokens del spec.
- Colores de la gráfica: entró `#3aa8dc`, salió `#ee6d4f`.
- No cambian los textos, los ids ni el comportamiento.
- Siempre oscuro (`color-scheme: dark`).
- Contraste: texto normal ≥ 4.5:1 sobre su fondo.
- Foco visible en botones y campos.
- `prefers-reduced-motion` se sigue respetando.
- Después de cambiar la app: `bash app/herramientas/copiar-al-plugin.sh`.

## Review Focus

- Montos largos en pesos colombianos (`$12.345.678`) en la cifra grande a 375 px: no se cortan ni desbordan (revisar en el banco con COP).
- La gráfica con un solo mes, o con todos los meses en cero: la curva no da `NaN` ni rompe el SVG (prueba en Task 2).
- La pantalla "Esta app es personal" y la tarjeta del asesor también toman el estilo.
- Diálogos (calendario, días pendientes, confirmar borrado) legibles sobre el fondo nuevo.
- Teclado: el foco se ve sobre azul en botones blancos y translúcidos.

---

### Task 1: Tokens, letra y tarjetas

**Files:** Modify `app/estilos.css`, `app/index.html`.

- [ ] **Step 1:** Reescribe `:root` con los tokens del spec; mapea los viejos (`--bg`, `--ink`, `--mute`, `--rule`, `--panel`, `--rail`, `--blue`, `--green`, `--amber`, `--red`) a los nuevos; cambia `body` a la letra del sistema y al degradado. En `index.html`, quita los `<link>` de Google Fonts y agrega `<meta name="theme-color" content="#0b2c47">`.
- [ ] **Step 2:** Hero de Hoy e Historial como tarjeta viva centrada; `#proxBox`, `.cols>section`, `#vistaMas .card`, `.viz` y `#hLista` como tarjetas con título centrado en mayúsculas e ícono (máscaras SVG en `::before`); filas tipo tabla con fondo alterno; barras de 6px; franja; fichas de período; botones; campos; diálogos; barra de abajo; botón +; pantalla roja.
- [ ] **Step 3: Verify** en el banco a 390 px: Hoy (casos `poco`, `mucho`, `asesor`, `ajena`), Historial, Más, hoja +, calendario. Capturas revisadas a ojo; ningún texto cortado.
- [ ] **Step 4: Commit** `App: estilo mar (paleta, letra y tarjetas)`.

### Task 2: La curva de lo que quedó

**Files:** Create `app/logica/curva.js`; Test `app/pruebas/curva.test.js`; Modify `app/ui/historial.js` (`grafica`), `app/index.html` (carga `logica/curva.js`), `app/estilos.css`.

**Interfaces:**
- Produces: `Curva.camino(puntos: Array<[x, y]>) -> string` (atributo `d` de SVG): `''` sin puntos; `M x,y` con uno; con dos o más, `M` y un `C` por tramo que termina exactamente en cada punto. Es monótona: los puntos de control de cada tramo quedan entre las `y` de sus extremos.

- [ ] **Step 1: Write the failing tests:**
  - `camino([])` es `''`.
  - `camino([[0,5]])` es `'M0,5'`.
  - `camino([[0,0],[10,10],[20,10],[30,0]])` empieza con `M0,0`, tiene 3 `C`, y cada `C` termina en `10,10`, `20,10` y `30,0`.
  - Ningún control de `y` sale de `[0,10]` (no se pasa de lo que dicen los datos).
  - Todos los números son finitos con `x` iguales.
- [ ] **Step 2: Run** `node --test app/pruebas/curva.test.js`. Expected: FAIL (no module).
- [ ] **Step 3: Implement** Fritsch–Carlson (pendientes por secante, ceros en los extremos locales, recorte α²+β² ≤ 9) y controles a un tercio del tramo, con 1 decimal.
- [ ] **Step 4: Run** `node --test app/pruebas/*.test.js`. Expected: PASS.
- [ ] **Step 5:** En `grafica()`, después de las barras, dibuja `<path class="curva">` con los puntos `(x del mes, y0 - resultado*k)` y un `<circle class="punto">` de radio 4 por mes, ambos con un anillo del color de la tarjeta. Las barras pasan a los colores validados. Se mantienen `.rt`, `.mes`, "entró", "salió" y "quedó".
- [ ] **Step 6: Verify** en el banco con los datos de `pruebas/datos-historial.json`: la curva pasa por cada punto, octubre queda bajo la línea del cero y no hay errores en la consola. **Commit** `App: la curva de lo que quedó en el Historial`.

### Task 3: Copiar al plugin y publicar

- [ ] **Step 1:** `bash app/herramientas/copiar-al-plugin.sh`; `node --test app/pruebas/*.test.js` y `python3 -m unittest discover -s app/pruebas -p 'test_*.py'` pasan. Commit `Plugin: copia de la app con el estilo mar`.
- [ ] **Step 2:** `publish_files` en modo `patch` con los archivos que cambiaron (comparar sha256 con `list_files`), `shared_live: "public"`, `artifact_title: "Mi mes de gastos"`. Abrir la app publicada y mirarla.
