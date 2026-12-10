# Historial mensual en la app del celular — diseño

Fecha: 2026-12-10 · Estado: aprobado por la persona dueña en la conversación · Tamaño: cambio pequeño sobre el prototipo `prototipos/app-celular/`

## Para qué

La persona quiere ver, mes a mes y "crudo y realista", cuánto dinero entró, cuánto salió y con cuánto quedó, más un total del período. Hoy la página solo muestra el mes en curso, aunque guarda todos los movimientos con su fecha.

**Éxito:** abre la pestaña Historial y en un vistazo sabe qué meses ganó y cuáles perdió, cuánto en total, y por qué (categorías de ese mes).

**No es:** el saldo real de la cuenta del banco (descartado, ver Enfoques), ni un gráfico de inversión, ni sincronización automática con el banco.

**Sería un fracaso aunque funcione:** que un mes se vea mejor de lo que fue (pagos fijos sin anotar, mes a medio anotar contado como ahorro, transferencias al ahorro contadas como gasto, o el dinero que solo pasó por la cuenta contado como ingreso).

## Enfoques

Qué mostrar:
- **A. Resultado del mes (elegido por la persona):** entró − salió = sobró o faltó, más el acumulado. No necesita saber el saldo del banco.
- B. Saldo de la cuenta mes a mes: necesita el saldo inicial y separar tarjetas (una compra con tarjeta sale de la cuenta al pagar la tarjeta), así que se descuadra fácil. Descartado.

Dónde construirlo:
- **Segunda pestaña en la misma página (elegido):** comparte los datos guardados.
- Página aparte: descartado, cada página tiene su propio espacio de datos y no vería los movimientos.
- Informe generado en el chat: descartado, no vive en el celular.

## Lo que se ve

Dos pestañas arriba: **Este mes** (lo de hoy) e **Historial**.

Historial, de arriba abajo:
1. Selector de período: 6 meses, 12 meses, todo.
2. El total del período en grande: "Te sobró $X" o "Te faltó $X", y debajo "Entró $A · Salió $B". Si hubo movimientos al ahorro: "A tu ahorro: $C" en una línea aparte.
3. Gráfica de barras divergentes: por mes, ingresos hacia arriba y gastos hacia abajo, con la línea del cero siempre visible; el resultado del mes en rojo si fue negativo. Nombres de los meses debajo, sin leyenda aparte.
4. Lista de meses, del más reciente al más viejo: mes, resultado con signo, "ahorraste N%" si fue positivo o "te faltó" si fue negativo, y la marca del estado: *en curso*, *sin confirmar* o nada si está confirmado.
5. Al tocar un mes: su detalle. Entró, salió, resultado, ahorro; gastos por categoría de mayor a menor, cada uno contra el límite que tenía **ese** mes (si ese mes no tenía presupuesto, dice "Ese mes aún no tenías presupuesto" y muestra solo lo gastado); y, si el mes terminó y no está confirmado, el botón "Ya anoté todo este mes".

## Reglas para que sea realista

1. **Pagos fijos:** se configuran una vez (nombre, monto, categoría, día del mes, y opcionalmente hasta qué mes). Cada mes, cuando llega su día, la página los anota sola, marcados "fijo". Si un mes fue distinto, se borra ese movimiento y se anota el real; la página no lo vuelve a crear.
2. **Meses incompletos:** un mes terminado queda *sin confirmar* hasta que la persona toca "Ya anoté todo este mes". Los meses cargados de extractos entran confirmados.
3. **Ahorro aparte:** un movimiento de tipo "ahorro" (pasar plata al ahorro o a la inversión) no cuenta como gasto ni resta del resultado; se muestra en su propia línea.
4. **El mes al que cuenta un movimiento:** cada movimiento puede llevar `mes` (AAAA-MM). Si no lo trae, cuenta en el mes de su fecha. Así un sueldo que llega el 30 puede contar para el mes siguiente, y los meses cargados de extractos respetan el periodo de cada extracto.

## Datos

Se agregan a lo que ya guarda la página (`config/presupuesto`, `gastos/<id>`):

- `gastos/<id>`: nuevos campos opcionales `mes` (AAAA-MM) y tipo `ahorro` además de `gasto` e `ingreso`; `origen` puede ser también `fijo` o `extracto`.
- `config/presupuesto.fijos`: lista de `{id, nombre, monto, categoria, dia, hasta?}`.
- `meses/<AAAA-MM>`: `{limites: [{id, nombre, limite}], confirmado: bool, fuente?: "extractos", fijosAnotados: [ids], nota?}`. Los límites se copian la primera vez que la página ve ese mes en curso; los meses cargados de extractos no tienen límites (el presupuesto no existía).
- Reglas de acceso: `meses` igual que lo demás, solo la dueña o el dueño lee y escribe.

## Carga de los meses reales de la persona

Origen: `mis-finanzas/movimientos.csv` que armó el plugin con sus extractos y que la persona revisó y corrigió en el chat. Los meses que cubren sus extractos, usando la columna `mes` (periodo de cada extracto).

- `ingreso` → ingreso. `gasto` y `cuota` → gasto. `excluido` → no se carga (pagos de tarjeta, que ya están detallados en las compras; dinero de terceros que solo pasó por la cuenta; pagos de tarjetas que no son suyas), salvo las transferencias a su propia cuenta de ahorro, que entran como `ahorro`.
- Categorías del extracto → categorías de su presupuesto real (que reemplaza al de ejemplo): por el mismo nombre o por la lista de alias de cada categoría; lo que no encaja va a la categoría marcada como resto.
- Resultado esperado: los totales por mes que da la herramienta sobre el CSV real son los mismos que la persona revisó en el chat. Se comprueban fuera del repositorio.
- Se borran los movimientos de ejemplo y el presupuesto de ejemplo. Los movimientos que la persona haya anotado desde el celular se conservan.
- Huecos conocidos: los días que ningún extracto cubre quedan dichos en la nota del mes.

## Decisiones del constructor (no las pidió la persona; se pueden cambiar)

- Pagos fijos de la persona desde el mes en curso: los que el plugin encontró en sus extractos (préstamo, internet, celular, cuotas, suscripciones), cada uno con su monto y su día; los que varían cada mes se anotan a mano. La lista vive en su espacio privado de la página, no en el repositorio.
- En esta prueba no hay pantalla para editar los pagos fijos ni las categorías: los configura Claude. Corregir un mes = borrar y anotar.
- La pestaña elegida y el período elegido se recuerdan solo mientras la página está abierta.

## Fuera de alcance

Saldo del banco, gráfica de inversión, exportar, compartir, editar un movimiento ya guardado.
