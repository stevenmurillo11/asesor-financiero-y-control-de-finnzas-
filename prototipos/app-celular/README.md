# Prototipo: app para el celular

> **Es una prueba desechable**, no la app final. Sirve para comprobar tres cosas antes de diseñar la app de verdad:
> que guarda los datos, que Claude entiende lo que dictas y que el chat puede leer lo que la página guardó.

Es una página de Claude (un *artifact*) pensada para el celular:

- **Cuánto te queda del mes**, a qué ritmo vas y una línea del mes con el día de hoy.
- **Barras por categoría**, en verde, ámbar (80 %) y rojo cuando te pasas, con un aviso rojo arriba.
- **"Cuéntame qué gastaste"**: escribes o dictas con el micrófono del teclado ("45 en el súper y 12 de gasolina"), Claude lo convierte en movimientos, los revisas y los guardas.
- **Anotar a mano**: monto, fecha, categoría y nota.
- **Últimos movimientos**: para borrar uno, la página pide confirmación y después deja **Deshacer** unos segundos.

## Cómo funciona por dentro

- Los datos se guardan en el espacio privado de la página dentro de la cuenta de Claude de cada persona: `config/presupuesto` (moneda y límites por categoría) y `gastos/<id>` (monto, tipo, categoría, nota, fecha y si vino por voz o a mano). Solo la dueña o el dueño de la página puede leerlos o escribirlos.
- Para entender lo dictado usa Claude con el plan de la propia persona; no hay servidor ni llave de API.
- El botón **Dictar** de la página solo aparece en Chrome de Android y en la app de escritorio; en iPhone se usa el micrófono del teclado.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La página completa |
| `datos-ejemplo.json` | Presupuesto y 12 movimientos de ejemplo (ficticios) |
| `pruebas/vistazo.js` | Prueba en Chromium con una versión simulada de Claude: guarda, entiende, borra y toma capturas en celular y computador |
| `pruebas/confirmar-borrado.js` | Prueba del cuadro de confirmación al borrar |

Para correr las pruebas (necesitan Node y Playwright):

```bash
node pruebas/vistazo.js datos-ejemplo.json "$PWD/index.html" /tmp
node pruebas/confirmar-borrado.js datos-ejemplo.json "$PWD/index.html" /tmp
```
