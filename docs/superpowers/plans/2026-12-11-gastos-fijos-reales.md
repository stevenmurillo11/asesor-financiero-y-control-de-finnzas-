# Gastos fijos de verdad — plan

**Spec:** docs/superpowers/specs/2026-12-11-gastos-fijos-reales-design.md
**Ejecución:** en línea (executing-plans), TDD en cada paso, revisión propia al final.

## Restricciones
- Datos de prueba ficticios; nunca los datos reales de la persona en el repo.
- La app y la copia del plugin quedan iguales (`bash app/herramientas/copiar-al-plugin.sh`).
- Sin productos, marcas ni rendimientos prometidos en textos nuevos.

## Tarea 1 — `app/logica/recortes.js` (pruebas en `app/pruebas/recortes.test.js`)
- `sugerencias` usa hasta 6 meses cerrados (`meses = cerrados.slice(0, 6)`).
- `limite`: `{tipo, categoria, nombre, total, exceso, meses, conGasto, anual}`; `exceso = total − límite × meses`,
  `anual = exceso / meses × 12`; sale si `exceso / meses ≥ 1 % del límite`.
- `disparo` solo para categorías `clase: 'fijo'`.
- Categorías «sin detalle» fuera de `limite` y `disparo`; `sinDetalle: {total, meses}` o `null`.
- `suscripciones`: una vez al mes en al menos 5 de 6 meses, o en todos con menos (mínimo 3).
- Pruebas nuevas: un mes alto de día a día no es «disparo»; «sin detalle» no sale y se informa; suscripción en 3 de 4
  meses no cuenta; el total y los meses con gasto.

## Tarea 2 — `app/ui/ayuda.js` e `index.html`
- Texto de `limite`: «$X en N meses (gastaste en K): $Y más que tu límite».
- Pie y «no encontré»: «de julio a noviembre» con 3 o más meses.
- `<p id="ayRecortesSinDetalle">` con el aviso de tarjetas sin extracto.
- Más: el texto de «Fijo» dice la regla. Pruebas de pantalla existentes siguen pasando.

## Tarea 3 — plugin
- `skills/extractos/scripts/pagos-fijos.py` + `app/pruebas/test_pagos_fijos.py` (datos ficticios): fijo en todos los
  meses; falta un mes con extracto → no; falta un mes sin extracto → sí; montos distintos → aparte; 6 meses con uno
  faltante → sí; menos de 3 meses → nada; descripciones con paréntesis o cifras → misma clave.
- `extractos/SKILL.md` (correr el script, categorías sin «fijos/variables»), `presupuesto/SKILL.md` (tipo `fijo`),
  `bienvenida/references/preguntas.md` (la regla), `app-celular/SKILL.md` (día del script). Versión 0.10.0.

## Tarea 4 — cierre
- `node --test app/pruebas/*.test.js`, `python3 -m unittest`, `bash app/pruebas/todas.sh`.
- Copiar al plugin, publicar la app (patch), corregir los datos de la persona con `db_write`, revisar en Chrome.
