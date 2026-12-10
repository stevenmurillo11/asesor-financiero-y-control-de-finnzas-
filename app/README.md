# Prototipo: app para el celular

> **Es una prueba desechable**, no la app final. Sirve para comprobar, antes de diseñar la app de verdad,
> que guarda los datos, que Claude entiende lo que dictas, que el chat puede leer lo que la página guardó
> y cómo se ve el historial mes a mes.

Es una página de Claude (un *artifact*) pensada para el celular. Tiene dos pestañas.

### Este mes

- **Cuánto te queda del mes**, a qué ritmo vas y una línea del mes con el día de hoy.
- **Barras por categoría**, en verde, ámbar (80 %) y rojo cuando te pasas, con un aviso rojo arriba.
- **"Cuéntame qué gastaste"**: escribes o dictas con el micrófono del teclado ("45 en el súper y 12 de gasolina"), Claude lo convierte en movimientos, los revisas y los guardas.
- **Anotar a mano**: monto, fecha, categoría y nota. Entre las categorías están también **Ingreso** y **A mi ahorro**.
- **Pagos fijos automáticos**: la cuota del carro, el celular o las suscripciones se configuran una vez y se anotan solos cada mes, el día que tocan. Si la página no se abrió ese mes, o no después de ese día, se anotan la próxima vez que se abra. Si un mes cambian, se corrigen como cualquier otro movimiento.
- **Últimos movimientos**: para borrar uno, la página pide confirmación y después deja **Deshacer** unos segundos.

### Historial

- **El resultado del período** en grande: "Te sobró" o "Te faltó", cuánto entró y cuánto salió. Se cambia entre 6 meses, 12 meses y todo. Cuenta solo los meses terminados y lo dice: el mes en curso va a medias y lo deformaría.
- **Una gráfica por mes**: lo que entró hacia arriba y lo que salió hacia abajo, desde cero, y debajo de cada mes con cuánto quedaste, en rojo si te faltó (con muchos meses, un punto rojo o negro).
- **La lista de meses** con el resultado de cada uno y el % que ahorraste. Al tocar un mes se abre su detalle por categoría, comparado con los límites que tenías **ese** mes.
- **Lo que pasas a tu ahorro no cuenta como gasto** ni cambia el resultado: se muestra aparte, en su propia línea ("A tu ahorro: $Y").
- **Meses sin confirmar**: un mes con días sin anotar parece un mes de ahorro. Por eso cada mes pasado sale "sin confirmar" hasta que la persona lo confirma en su detalle. El mes actual sale "en curso". Los meses cargados de extractos dicen "Cargado de tus extractos" y muestran su nota, por ejemplo qué días faltan.

## Cómo funciona por dentro

- Los datos se guardan en el espacio privado de la página dentro de la cuenta de Claude de cada persona. Solo la dueña o el dueño de la página puede leerlos o escribirlos:
  - `config/presupuesto`: moneda, límites por categoría y pagos fijos.
  - `gastos/<id>`: monto, tipo (`gasto`, `ingreso` o `ahorro`), categoría, nota, fecha y de dónde vino (voz, a mano, fijo o extracto).
  - `meses/<AAAA-MM>`: los límites que tenía ese mes, si está confirmado y qué pagos fijos ya se anotaron.
- Las cuentas (resultado del mes, del período, estado de cada mes y pagos fijos pendientes) viven en `logica/calculos.js`, que la página carga junto a `index.html`.
- Para entender lo dictado usa Claude con el plan de la propia persona; no hay servidor ni llave de API.
- El botón **Dictar** de la página solo aparece en Chrome de Android y en la app de escritorio; en iPhone se usa el micrófono del teclado.

## Cargar meses pasados desde el plugin

Si la persona ya usó el plugin con sus extractos, `herramientas/csv-a-app.py` convierte su `mis-finanzas/movimientos.csv` en datos de la página, para que el historial arranque lleno:

```bash
python3 herramientas/csv-a-app.py mis-finanzas/movimientos.csv presupuesto.json > salida.json
```

- `presupuesto.json` es el presupuesto de la página. Cada categoría del extracto va a la categoría con su mismo nombre o con ese nombre en su lista `alias`; lo que no encaja va a la categoría marcada `"resto": true` (o a la de id `otros`) y se avisa por pantalla. Hay un ejemplo en `pruebas/presupuesto-ficticio.json`.
- Los ingresos entran como ingreso; los gastos y las cuotas, como gasto; lo excluido (dinero de terceros, pagos de tarjeta) no entra, salvo las transferencias a cuentas propias, que entran como ahorro.
- La salida trae los movimientos, los meses (confirmados y marcados como venidos de extractos) y los totales de cada mes para revisarlos antes de cargar. Los ids salen siempre iguales para el mismo archivo, así una segunda carga reemplaza en vez de duplicar.
- Los datos reales de una persona nunca van al repositorio: el presupuesto y la salida se quedan en su computador o en su espacio privado de Claude.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La página completa |
| `logica/calculos.js` | Las cuentas del mes y del historial |
| `estilos.css` | Los estilos de la página |
| `ui/base.js` | Ayudas comunes y el estado de la app (`App.estado`) |
| `ui/datos.js` | Todo lo que lee o escribe en la base de datos (`App.datos`) |
| `ui/historial.js` | La pestaña Historial |
| `ui/mes.js` | La pestaña del mes: resumen, movimientos, anotar a mano y por voz |
| `ui/app.js` | Arranque y pestañas |
| `datos-ejemplo.json` | Presupuesto y 12 movimientos de ejemplo (ficticios) |
| `herramientas/csv-a-app.py` | Pasa los movimientos del plugin a datos de la página |
| `pruebas/calculos.test.js` | Pruebas de las cuentas |
| `pruebas/fijos-y-ahorro.js` | Prueba en Chromium de los pagos fijos y el ahorro |
| `pruebas/historial.js` | Prueba en Chromium de la pestaña Historial (con `datos-historial.json`) |
| `pruebas/vistazo.js` | Prueba en Chromium con una versión simulada de Claude: guarda, entiende, borra y toma capturas en celular y computador |
| `pruebas/confirmar-borrado.js` | Prueba del cuadro de confirmación al borrar |
| `pruebas/test_csv_a_app.py` | Pruebas de la herramienta (con datos ficticios) |

Para correr las pruebas (necesitan Node, Playwright y Python 3), desde esta carpeta:

```bash
bash pruebas/todas.sh          # todas; termina con «TODAS OK»
node --test pruebas/*.test.js  # solo las de lógica
```
