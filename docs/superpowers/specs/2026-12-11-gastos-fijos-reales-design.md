# Gastos fijos de verdad — diseño corto

Aprobado por la persona el 2026-12-11 («Si»), con Colegio como día a día.

## Por qué

La persona vio que la app trata la ropa como un gasto de cada mes: «Dónde recortar» decía «Ropa y compras: $X al mes
por encima de tu límite», y multiplicaba eso por 12. Ella no compra ropa todos los meses. Pidió extender la idea a todo:
**fijo es solo lo que se repite cada mes con el mismo monto o casi, en los últimos 5 o 6 meses de extractos; lo demás
es día a día (gastos personales).**

Causas encontradas:

- `recortes.js` promedia los últimos 3 meses de cada categoría y multiplica el exceso por 12; «se disparó» multiplica
  por 12 un solo mes. Con las compras grandes de un solo mes, eso parece un gasto mensual.
- «Tarjetas sin detalle» sale como lo primero que recortar: son totales de extractos que faltan.
- El asesor del chat marca categorías enteras como fijas por su nombre (`extractos/SKILL.md` lista «Gastos fijos:
  Internet y celular, Suscripciones…»), no porque el pago se repita.

## La regla (una sola, en la app y en el asesor)

Un pago es fijo si el mismo pago sale en **al menos 5 de los últimos 6 meses** (con menos meses, en todos, y en al menos
3), con el **mismo monto ±10 %**. Un mes cuyo extracto falta (la cuenta de ese pago no tiene movimientos ese mes) no
cuenta en contra. Todo lo demás es día a día.

## Qué cambia

**App, Ayuda › Dónde recortar**
- Usa hasta 6 meses cerrados, no 3. «Se pasa del límite» dice el total del periodo y en cuántos meses hubo gasto, sin
  «al mes»: «$X en 5 meses (gastaste en 4): $Y más que tu límite». El ahorro al año es el exceso
  promedio × 12.
- «Se disparó» (un mes contra los anteriores, × 12) solo para categorías fijas: en el día a día un mes alto no se repite
  cada mes.
- Las categorías «sin detalle» (pagos a tarjetas sin extracto) no salen como recorte; un aviso dice cuánto suman y que
  el asesor del chat puede repartirlas si recibe esos extractos.
- Las suscripciones detectadas siguen la regla de arriba (antes bastaban 2 de 3 meses).

**App, Más** — el texto de «Fijo» dice la regla.

**Asesor del chat (plugin 0.10.0)**
- Script nuevo `extractos/scripts/pagos-fijos.py`: lee `movimientos.csv` y lista los pagos que cumplen la regla, con
  los meses sin extracto de su cuenta; aparte, los que se repiten pero con montos distintos.
- `extractos`: las categorías ya no se dividen en fijas y variables; «Gastos fijos» del informe es lo que imprime el
  script.
- `presupuesto`: tipo `fijo` solo para categorías hechas de esos pagos; lo demás `variable`. `bienvenida` explica la
  regla cuando la persona dice sus gastos sin extractos.

**Datos de la persona** (después de publicar)
- Una categoría que junta pagos de cada mes con cobros sueltos se parte en dos: la fija, con los pagos de cada mes, y
  otra de día a día con el resto. Sus movimientos pasados van a la nueva categoría.
- Un pago de cada mes con montos que cambian mucho pasa a día a día y sale de los pagos fijos (lo decidió la persona).
- Los datos concretos de la persona quedan solo en su app, no en este repositorio.

## Lo que no cambia

«Tus gastos necesarios» (base del fondo de emergencia): mercado o transporte no son fijos pero sí necesarios. Historial
sigue mostrando promedios «al mes», con su nota de cuántos meses.

## Enfoques considerados

1. **Solo cambiar textos** en la app: barato, pero el asesor seguiría creando fijos por nombre. Descartado.
2. **Detectar fijos en la app**: la app no sabe a qué cuenta pertenece cada movimiento ni qué extractos faltan, así que
   un mes sin extracto contaría en contra (pagos de cada mes dejarían de ser fijos). Descartado como fuente de verdad.
3. **La regla en el asesor (que sí ve cuentas y extractos) y la app sin multiplicar por 12 lo irregular.** Elegido.
