# La app en dos idiomas: plan de trabajo

> **Para quien lo ejecute:** se usa superpowers:executing-plans. Los pasos usan casillas `- [ ]`.

**Meta:** que toda la app se pueda ver en español o en inglés, con el idioma guardado por persona y un selector en Más. El español sigue siendo el idioma por defecto.

**Cómo se arma:**
- Un módulo nuevo, `logica/textos.js`, guarda todos los textos en los dos idiomas.
- El HTML marca sus textos con `data-t` y un módulo de pantalla nuevo, `ui/idioma.js`, los llena.
- La lógica y las pantallas piden sus textos con `t()` (para `textContent`) y `th()` (para `innerHTML`; escapa los datos).

**Tecnología:** JS sin dependencias; pruebas con `node --test` y `unittest`.

**Spec:** `docs/superpowers/specs/2026-12-11-app-en-dos-idiomas-design.md`

## Reglas para todas las tareas

- El repositorio es público. Nada de datos reales en código, pruebas, documentos ni mensajes de commit. Las pruebas usan nombres y montos inventados.
- Las pruebas actuales en español no se cambian. Español es el idioma cuando no hay `idioma`.
- Todo dato de la persona que entra a un `innerHTML` pasa escapado. `th()` escapa cada valor. Para meter HTML propio se pasa `{html: '...'}`.
- El inglés debe sonar natural y directo, en el mismo tono que el español.
- La pestaña Ayuda en inglés sigue las mismas reglas que en español: es educativa, no nombra productos, marcas ni plataformas, no promete rendimientos y termina con el aviso de que no es asesoría profesional.
- Se sube a GitHub solo si el dueño lo dice.

## Riesgos que hay que vigilar

1. Que un nombre escrito por la persona entre sin escapar en una plantilla traducida. Prueba: `th` escapa `<b>` en los datos.
2. Que se cambie de idioma mientras la persona escribe en Más. La firma de Más incluye `idioma`, así que la pantalla se repinta al salir del campo.
3. Que la configuración llegue con un idioma distinto al que tiene guardado el navegador. La app cambia sin dejar textos mezclados. Prueba: `elegir()` prefiere el idioma de la configuración.
4. Que una categoría renombrada al inglés pierda su grupo o su papel. Pruebas con «Groceries», «Cards, no detail» y «Yearly expenses».
5. Que los plurales salgan mal con 0, 1 o muchos («1 month», «3 months»). Prueba de plurales en `textos.test.js`.

---

### Tarea 1: `logica/textos.js`

**Archivos:** crear `app/logica/textos.js` y `app/pruebas/textos.test.js`. Modificar `app/index.html` para cargar `logica/textos.js` antes de los demás módulos de lógica.

**Lo que ofrece a las demás tareas** (`globalThis.Textos` y `module.exports`):
- `t(clave, datos?) → string`. Busca en el idioma actual y, si no está, en español. Si tampoco está, devuelve la clave. Los textos son cadenas con huecos `{x}` o funciones `(datos) → string`.
- `th(clave, datos?) → string`. Igual que `t`, pero escapa cada valor. Un valor `{html}` entra tal cual.
- `idioma() → 'es'|'en'` y `ponerIdioma(l) → 'es'|'en'`. Cualquier valor que no sea `'en'` se vuelve `'es'`.
- `elegir({config, guardado, navegador}) → 'es'|'en'`. Prioridad: `config` válido, luego `guardado` válido, luego `navegador` que empiece por `en`, y si no, `'es'`.
- `mes(i, corto?)` y `dia(i)` en el idioma actual.
- `TEXTOS` = `{es, en}`.

- [ ] **Paso 1: escribir `textos.test.js`.** Prueba que:
  - las claves de `es` y `en` son las mismas
  - cada clave usa los mismos huecos `{x}` en los dos idiomas (en las funciones, el mismo número de parámetros)
  - `t('x.falta')` cae al español con `ponerIdioma('en')`
  - con un texto de prueba, un plural da «1 month» con 1 y «3 months» con 3
  - `th` escapa `<b>` en un dato, pero no en `{html}`
  - `elegir` da `'en'` con `{config: 'en'}`, `'es'` con `{config: 'es', guardado: 'en'}`, `'en'` con `{navegador: 'en-GB'}` y `'es'` con `{}`
  - `mes(11)` da `'December'` en inglés y `'diciembre'` en español

  Cada prueba devuelve el idioma a `'es'` al terminar.
- [ ] **Paso 2:** correr `node --test app/pruebas/textos.test.js`. Debe fallar porque el módulo no existe.
- [ ] **Paso 3: escribir `textos.js`.** Para que las demás tareas se puedan probar en Node, los diccionarios de cada pantalla viven en el mismo archivo, agrupados por prefijo (`hoy.`, `mas.`, `ayuda.`, ...).
- [ ] **Paso 4:** volver a correr la prueba. Debe pasar.
- [ ] **Paso 5:** commit «App: textos en español e inglés».

### Tarea 2: la lógica en los dos idiomas

**Archivos:**
- Modificar `app/logica/ritmo.js` (mensajes y «Día a día»), `recortes.js` (`falta`, más palabras en inglés), `grupos.js` (`nombre(id)`, que `resumir` use el nombre traducido, más pistas en inglés), `desglose.js` («Sin descripción») y `plan.js` (gasto del año en inglés).
- Pruebas: los `*.test.js` de cada módulo.

**Lo que ofrece:** `Grupos.nombre(id) → string`. `Grupos.LISTA` conserva `id` y `color`; su `nombre` en español queda solo como respaldo.

- [ ] **Paso 1: escribir las pruebas en inglés.** Cada una pone el idioma en `'en'` y lo devuelve a `'es'` al terminar.
  - El mensaje de ritmo empieza con «To stay within your total, spend at most».
  - La fila `_dia` se llama «Day to day».
  - `Grupos.nombre('otros')` da «Yearly & other».
  - `adivinar({nombre: 'Groceries'})` da `comida`, `{nombre: 'Rent'}` da `casa` y `{nombre: 'Apps & games'}` da `gustos`.
  - `sugerencias` deja fuera una categoría «Cards, no detail» y la cuenta en `sinDetalle`.
  - `Plan.bloqueDe({nombre: 'Yearly expenses'})` da `'apartado'`.
  - «Subscriptions» cuenta como suscripciones.
- [ ] **Paso 2:** correr `node --test app/pruebas/`. Las pruebas nuevas deben fallar y las de antes seguir pasando.
- [ ] **Paso 3:** cambiar los módulos. Cada uno lee los textos con el mismo `dep('Textos', './textos.js')` que ya usan para otros módulos.
- [ ] **Paso 4:** volver a correr `node --test app/pruebas/`. Todo debe pasar.
- [ ] **Paso 5:** commit «App: la lógica habla español o inglés».

### Tarea 3: el HTML marcado y `ui/idioma.js`

**Archivos:** crear `app/ui/idioma.js` y `app/pruebas/textos-html.test.js`. Modificar `app/index.html` (`data-t`, `data-t-placeholder`, `data-t-aria`, `data-t-title`, el script nuevo y la sección «Idioma · Language» en Más).

**Lo que ofrece:** `App.idioma`, con:
- `aplicar(raiz = document)`: llena cada `[data-t]` con `innerHTML`, porque los textos del diccionario son nuestros, y llena también los atributos marcados. Pone `document.documentElement.lang`.
- `iniciar()`: elige el idioma con `elegir({guardado: localStorage, navegador: navigator.language})` antes de que lleguen los datos, y aplica.
- `conConfig(cfg)`: si `cfg.idioma` no coincide con el actual, cambia, guarda en `localStorage` y aplica. Devuelve `true` si cambió.
- `cambiar(l)`: guarda `{idioma: l}` en la configuración, más `ponerIdioma`, `localStorage`, `aplicar` y `App.repintar`.

`localStorage` siempre va dentro de `try`, porque en el marco de la página puede fallar.

- [ ] **Paso 1: escribir `textos-html.test.js`.** Un lector simple de etiquetas recorre `index.html` sin entrar en `script` ni `style`, y falla si:
  - hay texto con letras fuera de un elemento con `data-t`
  - hay un `placeholder`, `aria-label` o `title` con letras sin su `data-t-*`
  - hay una clave de `data-t*` que no existe en `es` o en `en`

  Las excepciones van en una lista explícita: «×», «›», «$» y los nombres «Claude» y «English/Español» del selector.
- [ ] **Paso 2:** correrla. Debe fallar.
- [ ] **Paso 3:** marcar `index.html`, agregar las claves a `textos.js` y escribir `ui/idioma.js`. Se carga después de `ui/base.js` y `iniciar()` corre antes que `ui/app.js`.
- [ ] **Paso 4:** correr `node --test app/pruebas/`. Todo debe pasar.
- [ ] **Paso 5:** commit «App: el HTML en dos idiomas».

### Tarea 4: las pantallas en los dos idiomas

**Archivos:** modificar `app/ui/base.js`, `app.js`, `nav.js`, `hoy.js`, `historial.js`, `agregar.js`, `avisos.js`, `grupos.js`, `movs.js`, `mas.js` y `ayuda.js`. Crear `app/pruebas/textos-ui.test.js`.

**Decisiones:**
- `MESES`, `DIAS`, `fechaCorta`, `mesLargo`, `catNombre` («Ingreso», «A mi ahorro») y el presupuesto de ejemplo salen de `Textos`. El ejemplo sale en el idioma actual cuando se usa.
- El pedido a Claude en Agregar es una clave de función (`agregar.prompt`) en los dos idiomas, y pide la nota en el idioma de la app.
- `ui/app.js` llama a `App.idioma.conConfig(cfg)` al llegar la configuración, antes de repintar.

- [ ] **Paso 1: escribir `textos-ui.test.js`.** Falla si:
  - quedan letras propias del español (`[áéíóúñ¿¡«»]`) en cadenas de `ui/*.js`, sin contar los comentarios
  - una clave usada con `t('…')`, `th('…')` o `Textos.t('…')` en `ui/*.js` o `logica/*.js` no existe en los dos idiomas
- [ ] **Paso 2:** correrla. Debe fallar.
- [ ] **Paso 3:** pasar cada archivo a `t`/`th`, agregando sus claves en `es` (con el texto de hoy, sin cambios) y en `en`.
- [ ] **Paso 4:** correr `node --test app/pruebas/` y la suite de Python. Todo debe pasar. Después, revisar a mano las palabras en español sin tilde que la prueba no detecta, con `grep` de palabras comunes como `de|la|tu|para|con`.
- [ ] **Paso 5:** commit «App: las pantallas en dos idiomas».

### Tarea 5: el selector en Más

**Archivos:** modificar `app/ui/mas.js`. La sección ya quedó en el HTML en la tarea 3.

- [ ] **Paso 1:**
  - En Más, la sección «Idioma · Language» marca el idioma actual. Al cambiar, llama a `App.idioma.cambiar` y muestra el aviso «Listo: English» o «Listo: español», en el idioma nuevo.
  - La firma de `pintar` incluye `idioma`, así que los selects de clase y grupo se repintan traducidos.
  - Si falla al guardar, muestra «No se pudo guardar.» y deja el idioma como estaba.
- [ ] **Paso 2:** correr `node --test app/pruebas/`. Todo debe pasar.
- [ ] **Paso 3:** commit «App: elegir el idioma en Más».

### Tarea 6: el plugin 0.11.0

**Archivos:**
- `plugins/asesor-financiero/skills/app-celular/SKILL.md`: una línea para el idioma en Más y los nombres de las pestañas en inglés (Today, History, Help, More).
- `plugins/asesor-financiero/.claude-plugin/plugin.json` y `.claude-plugin/marketplace.json`: versión 0.11.0.
- `plugins/asesor-financiero/app/`: la copia de la app.

- [ ] **Paso 1:** correr `bash app/herramientas/copiar-al-plugin.sh` y editar la skill y las versiones.
- [ ] **Paso 2:** correr `bash app/pruebas/todas.sh`. Las pruebas de pantalla fallan por falta de Playwright, como antes. Se anota cuáles corrieron.
- [ ] **Paso 3:** antes del commit, revisar con `grep` el diff completo de la rama en busca de datos reales. Commit «Plugin 0.11.0: la app en español o inglés».

### Tarea 7: publicar y pasar los datos del dueño al inglés

Esto no va al repositorio. Los datos del dueño se tocan desde el scratchpad.

- [ ] **Paso 1:**
  - `list_files` y `publish_files` de la app del dueño, con `textos.js` e `idioma.js` nuevos.
  - Título «My Spending».
  - `shared_live: 'public'` y el título actual.
- [ ] **Paso 2:** `db_get` de su configuración y `db_write` con `ifVersion`. Cambian:
  - `idioma: 'en'`
  - los nombres de categorías, pagos fijos e ingreso según la lista que él aprobó (los `id` no cambian)
  - el nombre en `limites` de cada mes guardado
- [ ] **Paso 3:** revisar la app publicada en Chrome, a tamaño de celular, en inglés y en español:
  - Today, History, Help, More y Add
  - cambiar de idioma en More
  - que no quede texto mezclado
- [ ] **Paso 4:** revisar toda la rama (sin subagente, porque el dueño no pidió uno). Corregir lo grave con prueba primero y anotar lo menor.
