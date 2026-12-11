# Auditoría de «Mi mes de gastos» y desglose de gastos

Fecha: 2026-12-10. Estado: propuesta, pendiente de aprobación.

## Lo que pidió Steven

1. Al tocar una categoría en los gráficos, ver los gastos reales que vienen de los extractos, para saber en qué se fue exactamente la plata.
2. Una auditoría exhaustiva de la app y de cómo se siente usarla, con el objetivo de que quede «10 veces mejor».
3. Qué le falta o qué está pasando por alto.

## Cómo se hizo la auditoría

- Se leyó todo el código de la app (`app/ui`, `app/logica`) y las skills del plugin que la alimentan (`app-celular`, `extractos`, `registro`).
- Se recorrió la app a tamaño de celular (390 px) en el banco de pruebas con un caso nuevo, «realista»: 16 categorías como las de Steven, 4 meses cerrados cargados de extractos y diciembre en curso, 221 movimientos con descripciones de banco (comercios, montos y nombres inventados).
- Ningún dato real salió del computador ni se usó en el banco.

## Hallazgos

### A. Errores que cuestan plata o confianza

| # | Qué pasa | Por qué | Qué se hace |
|---|---|---|---|
| A1 | **El sueldo se puede contar dos veces.** Si anotas el sueldo con «+ Ingreso», por voz, o llega en un extracto, la tarjeta «¿Te llegó tu sueldo?» sigue preguntando; si tocas «Sí», queda el ingreso duplicado y el mes se ve mejor de lo que fue. | `Calendario.sueldosPorConfirmar` solo reconoce ingresos con el campo `sueldo` (los que crea esa misma tarjeta). | Cuenta como recibido cualquier ingreso de un monto parecido (±20 %) dentro de ±4 días de la fecha esperada. |
| A2 | **Los meses cargados de extractos cuentan como días por anotar.** En el banco: «Te faltan 123 días por anotar». | `Dias.diasPendientes` solo da por listos los días marcados o con algo anotado a mano; ignora los meses confirmados. | Un mes confirmado no deja días pendientes. |
| A3 | **Un movimiento con fecha futura entra al mes como si ya hubiera pasado** (por ejemplo, un sueldo con fecha del 15 anotado el 11). | No se valida la fecha al guardar. | Se avisa al guardar una fecha futura y se marca «programado» en la lista. (Menor.) |

### B. Fricción al usarla

| # | Qué pasa | Qué se hace |
|---|---|---|
| B1 | **No se puede corregir un movimiento**, solo borrarlo. Un gasto del extracto que cayó en «Otros sin identificar» no se puede pasar a «Mercado». | Tocar cualquier movimiento abre una hoja para cambiar monto, categoría, nota y fecha, con «Borrar» dentro. |
| B2 | **Hoy mide unos 4.000 px en el celular**: días pendientes, cifra del día, sueldo, próximos 14 días, 5 grupos, 16 barras por categoría y 15 movimientos. Lo importante queda lejos. | Las 16 barras pasan a vivir dentro de los 5 grupos (ver el desglose): cada grupo se abre y muestra sus categorías con su barra contra el límite. Un grupo con una categoría en ámbar o pasada lo dice en su fila. Movimientos del mes muestra 8 y «Ver todos». |
| B3 | **Las descripciones del banco se leen mal**: «SUPERMERCADO LA CANASTA 0412», «UBER *TRIP», en mayúsculas y partidas en 4 líneas. | Se muestran limpias («Supermercado La Canasta», «Uber Trip»), en una línea con «…». El texto original no se toca. |
| B4 | **No hay cómo buscar** «¿cuánto gasté en Uber?». | Buscador en Historial: escribe «uber» y ves cada movimiento y el total. |
| B5 | **La pestaña Plan está vacía** («Llega en la próxima entrega») y ocupa un lugar en la barra. Parece una app sin terminar. | Se quita de la barra hasta que exista. |
| B6 | **Los grupos no responden al toque en el celular**: solo reaccionan al pasar el mouse. | Cada fila de grupo es un botón que abre su desglose. |
| B7 | **El detalle de un mes en Historial** muestra categorías pero no qué se compró. | Tocar una categoría abre sus movimientos de ese mes. |
| B8 | **En Más no se ve si el presupuesto cuadra**: no hay suma de límites contra lo que te entra. | Arriba de «Mi presupuesto»: «Tus límites suman $X. Te entra en promedio $Y al mes. Quedan $Z para ahorrar» (o «te faltan»). |
| B9 | En Más, el nombre de una categoría larga se corta («Préstamo del carr»). | El nombre ocupa toda la fila; límite y tipo van debajo. |
| B10 | Diciembre en curso dice «ahorraste 29 %» con medio mes por delante. | El mes en curso dice «va +$757». |

### C. Lo que se te está pasando por alto

1. **La app y el asesor del chat llevan dos cuentas separadas.** Los extractos que procesas en el chat quedan en `mis-finanzas/movimientos.csv`; a la app se cargaron **una sola vez**. Lo que anotas en el celular no llega al chat. Si no se cierra ese circuito, cada mes la app tendrá solo lo que anotes a mano y el desglose no mostrará el extracto nuevo. Es lo más importante de esta lista.
2. **Gastos dobles entre lo anotado y el extracto.** Si anotas «45 en el súper» y después llega el extracto con esa misma compra, hoy nada lo detecta. Cerrar el punto 1 exige conciliar: mismo monto, ±2 días, y se queda la versión del extracto.
3. **Los gastos del año llegan de golpe.** El seguro del carro o la matrícula caen en un solo mes y lo descuadran. Conviene apartar cada mes 1/12 de lo que suman al año.
4. **No hay respaldo ni forma de sacar tus datos** de la app (un CSV), por si cambias de cuenta o quieres usarlos en una hoja de cálculo.
5. **No hay metas de ahorro** (fondo de emergencia, viaje): la app mide cuánto sobra pero no para qué.
6. **La app no puede recordarte que anotes**; depende de que la abras. El chequeo diario del chat sí puede.

## Diseño del desglose (lo pedido)

### Dónde aparece

- **Hoy, «En qué se te va»** (este mes).
- **Historial, «En qué se te fue»** (los meses del período, sin el mes en curso).
- **Historial, detalle de un mes** (al tocar una categoría).
- **Buscador de Historial** (mismo listado, filtrado por texto en todo el historial).

### Cómo se usa

1. **Tocar un grupo** lo abre ahí mismo y muestra sus categorías, de la que más gastó a la que menos. En Hoy, cada categoría lleva su barra contra el límite (las mismas de «Por categoría», que deja de ser una sección aparte). En Historial, el promedio al mes.
2. **Tocar una categoría** abre una hoja desde abajo: «Mercado · diciembre», el total, cuántos movimientos, y la lista.
   - Dos vistas: **Por comercio** (la que abre) junta lo del mismo comercio, «Uber Trip · 6 veces · $84,20», del mayor al menor; tocar un comercio despliega cada compra. **Por fecha** lista todo, del más nuevo al más viejo.
   - Cada movimiento muestra fecha, descripción limpia, monto y de dónde vino (extracto, a mano, voz, fijo).
   - Tocar un movimiento abre la hoja para corregirlo (B1). Si lo pasas a otra categoría, sale de esta lista y la cuenta se actualiza.
   - En Historial, la hoja dice el período («ago a nov 2026, 4 meses») y los montos son totales de esos meses, no promedios.
3. Si una categoría no tiene movimientos en el período, la hoja lo dice y no queda vacía.

### Cómo se junta por comercio

- Descripción limpia: `*` y `/` pasan a espacio; se quitan al final los números de 3 o más cifras y los códigos con letras y números («0412», «P1A2B3»); lo que está en mayúsculas pasa a «Tipo Título» con «de», «la», «y»… en minúscula. «Cuota 4/12» se respeta.
- Clave para juntar: la descripción limpia en minúsculas, sin cifras ni tildes. «Retiro cajero 4421» y «Retiro cajero 8812» quedan juntos.
- Sin descripción: «Sin descripción».

### Piezas

- `logica/desglose.js` (nuevo, con pruebas en Node): `limpiar(nota)`, `clave(nota)`, `filtrar({movimientos, meses, categorias, texto})`, `porComercio(lista)`, `porFecha(lista)`.
- `logica/grupos.js`: `resumir` agrega a cada grupo `detalle: [{id, nombre, monto}]`, ordenado.
- `logica/calendario.js` (A1) y `logica/dias.js` (A2): las correcciones, con pruebas.
- `ui/grupos.js`: filas como botones (`aria-expanded`), categorías dentro.
- `ui/movs.js` (nuevo): la hoja de movimientos (título, vistas, lista) y la hoja para corregir un movimiento.
- `ui/datos.js`: `actualizarMovimiento(id, campos)`.
- `index.html`, `estilos.css`, `ui/hoy.js`, `ui/historial.js`, `ui/mas.js`, `ui/nav.js`.

### Qué no cambia

- Los datos guardados: no se reescribe ningún movimiento salvo los que la persona corrija (llevan `editado: true`).
- Los colores y el orden de los 5 grupos.
- La privacidad: todo se calcula en el celular.

## Fuera de esta entrega

- **C1 y C2** (pasar cada extracto del chat a la app y conciliar duplicados) son trabajo del plugin, no de la app. Se proponen como el siguiente paso.
- C3 a C6 quedan anotados como ideas.

## Enfoques considerados para el desglose

- **Acordeón de tres niveles** (grupo → categoría → movimientos, todo dentro de la tarjeta): sin hojas nuevas, pero en el celular queda muy profundo y largo.
- **Hoja desde abajo para la categoría** (elegido): el grupo se abre ahí mismo para no perder contexto, y los movimientos van en una hoja con espacio, dos vistas y la corrección a mano. Es el patrón que ya usa la app para el detalle del mes.
- **Pantalla nueva por categoría**: más espacio, pero la app no tiene navegación entre pantallas y habría que construirla.
