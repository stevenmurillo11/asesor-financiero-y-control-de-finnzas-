# La app del asesor para el celular

Una página de Claude (un *artifact*) pensada para el celular. Es la cara visible del asesor financiero: muestra cómo va el mes, deja anotar gastos e ingresos a mano o por voz, y avisa, con la insistencia que la persona eligió, cuando se acerca al límite o se pasa.

Esta es la **entrega 1** del diseño en [`docs/superpowers/specs/2026-12-10-app-completa-design.md`](../docs/superpowers/specs/2026-12-10-app-completa-design.md): la base, la pestaña Hoy, los avisos, la hoja para agregar y los ajustes. La pestaña Plan llega en una entrega futura y, mientras no exista, no aparece en la barra.

## Las pestañas

La barra de abajo tiene **Hoy · Historial · Ayuda · Más** y un botón **+** para agregar.

### Hoy

- **"Puedes gastar hoy"**: lo que queda del dinero del día a día en el mes, repartido entre los días que faltan. No cambia con la hora: baja con cada gasto. Debajo dice si hoy vas por encima del ritmo, cuánto queda para el resto del mes y la racha de días anotados. Más abajo, **lo que entró y salió en el mes** («Diciembre: entró $5,300 · salió $1,893»); al tocarlo se ven los movimientos del mes.
- **Días por anotar**: cuántos días faltan y cuáles (un mes confirmado, por ejemplo cargado de extractos, no deja días pendientes) ("Te faltan 3 días por anotar: 6 a 8 de diciembre"). Al tocarlo se abre la lista para marcar cada día como "no gasté nada", "ya anoté todo" o "no me acuerdo" (ese queda esperando el extracto), o para anotar sus gastos.
- **¿Te llegó tu sueldo?**: el día que toca un sueldo configurado en Más, la app pregunta. "Sí" lo anota con un toque; "Llegó otro monto" deja escribir la cifra; "Todavía no" vuelve a preguntar después. Si ya hay un ingreso parecido (±20 % del monto, ±4 días), anotado a mano, por voz o del extracto, no pregunta: así el sueldo no se cuenta dos veces. Al confirmarlo, suma de inmediato a lo que entró en el mes, en Hoy, en Historial y en Más. Si después se anota a mano un ingreso parecido en esos días, la app pregunta «¿Ya lo anotaste?» antes de guardarlo.
- **Próximos 14 días** (pagos fijos y sueldos) y un **calendario** del mes.
- **En qué se te va**: los gastos del mes en 5 grupos. Tocar un grupo lo abre con sus categorías y la barra de cada una contra su límite; el grupo avisa si alguna va cerca del límite o pasada. Tocar una categoría (o «Ver todo lo de…») abre la **hoja de movimientos**.
- **Movimientos del mes**: los 8 más nuevos y «Ver los N del mes». Tocar uno abre la hoja para **corregirlo** (monto, categoría, nota, fecha) o **borrarlo**; borrar pide confirmación y deja **Deshacer** unos segundos.

### La hoja de movimientos

Lo que hay detrás de una categoría, un grupo, un mes o una búsqueda. **Por comercio** junta las compras del mismo lugar («Uber Trip · 6 veces · $84,20»), del mayor total al menor; tocar un comercio despliega cada compra. **Por fecha** lista todo, del más nuevo al más viejo. Las descripciones del banco se muestran legibles («SUPERMERCADO LA CANASTA 0412» → «Supermercado la Canasta»); lo guardado no cambia. Un movimiento corregido lleva la marca «corregido» y uno con fecha futura, «programado».

### Historial

El resultado de cada mes (lo que entró menos lo que salió), una gráfica por mes y el total del período, sin contar el mes en curso. Al tocar un mes se ve su detalle por categoría contra los límites que tenía **ese** mes. Lo que se pasa al ahorro se muestra aparte y no cuenta como gasto. «En qué se te fue» muestra el promedio al mes por grupo; tocar una categoría abre sus movimientos de esos meses. En el detalle de un mes, cada categoría se puede tocar, y «Ver todos los movimientos del mes» abre la lista completa. El **buscador** encuentra movimientos por su descripción en todo el historial («uber», «arriendo», «4421»). Los meses pasados salen "sin confirmar" hasta que la persona los confirma.

### Ayuda financiera

Orientación educativa con los números de la persona. No recomienda productos, marcas ni plataformas, y cierra siempre con ese aviso. Las reglas son las del plugin (`skills/presupuesto/references/metodo.md` e `inversion.md`).

- **Tu mes normal**: lo que entra en un mes normal, lo que usa el presupuesto y lo que deja para ahorrar. Un mes normal es el de los sueldos de Más sin el pago extra: cada 2 semanas cuenta 2 pagos, semanal 4. Sin sueldos, el mes cerrado más bajo. Al lado: lo que de verdad quedó en los últimos 3 meses cerrados y el promedio de lo que entró en los últimos 6.
- **A dónde va tu ahorro**: la etapa (1 mini fondo de un mes de necesidades, 2 deudas caras, 3 fondo completo de 3 o 6 meses, 4 invertir) y cuánto va a cada lado este mes: en la etapa 3, 70 % al fondo y 30 % a invertir; la inversión se parte en fondos indexados de acciones y renta fija según el perfil (35/65, 60/40 u 85/15; moderado si no hay). Cada sueldo extra de los próximos 12 meses se reparte 50 % a la etapa, 20 % a gastos del año y 30 % libre. «Cómo invertir» y, en EE. UU., una nota sobre el 401(k) y la IRA.
- **Dónde recortar**: hasta 5 opciones ordenadas por lo que ahorrarían al año: categorías por encima del límite, suscripciones, gastos hormiga y categorías que se dispararon. Los gastos del año no cuentan, porque se gastan de golpe. Cada una abre sus movimientos.
- **Para afinar tus consejos**: ahorro disponible, deudas (sugiere los pagos fijos que parecen préstamos), hogar y la pregunta de la caída del 20 %. Todo es opcional y se guarda en `config.plan`. Si el asesor del chat dejó esos datos, la app los ofrece con **Usar estos** o **Dejar los míos**.

### Más

- **Mi presupuesto**: arriba, si cuadra: lo que suman los límites contra lo que entra en un mes normal (los sueldos de abajo o, si no hay, el mes cerrado más bajo). Después, nombre, límite, clase y grupo de cada categoría. «Día a día» cuenta para "Puedes gastar hoy"; «Fijo» es para pagos que ya se sabe cuánto son. Al quitar una categoría, sus movimientos se quedan.
- **Pagos fijos**: se anotan solos el día que tocan.
- **Sueldos**: mensual, quincenal (dos días fijos), cada 2 semanas o semanal, con la fecha de un pago real.
- **Qué tan insistente soy**:
  - *Suave*: una franja en Hoy cuando se acerca al límite o se pasa.
  - *Normal*: además, una pantalla completa la primera vez que abre la app cada día que está pasado.
  - *Muy insistente*: la pantalla cada vez que abre la app mientras esté pasado, la franja en todas las pestañas y un aviso al anotar en una categoría pasada.
  - "Pasado" quiere decir pasado por más de $25 (o 25 veces la unidad de redondeo de su moneda: $250 en pesos mexicanos, $25.000 en pesos colombianos). Pasarse por menos no pone nada en rojo: una categoría del día a día queda en ámbar y un pago fijo no avisa. Se puede cambiar con `toleranciaAviso` en la configuración.
- **Privacidad** y el estado de la conexión.

### La hoja +

Agrega un **gasto**, un **ingreso**, lo que la persona **dicta** ("45 en el súper y 12 de gasolina": Claude lo convierte en movimientos, se revisan y se guardan) o abre **Mi día** para cerrar el día.

## Dónde quedan los datos

Cada persona tiene su espacio privado dentro de la base de datos de la página, `data/users/<su id>/`. Nadie más lo puede leer, ni siquiera quien publicó la página. Por eso un solo enlace sirve para todos: cada quien ve solo lo suyo.

- `data/users/<id>/config`: moneda y país, categorías con su límite, clase, grupo y bloque, pagos fijos, sueldos, insistencia, fecha de inicio y `plan` (ahorro, deudas, hogar y perfil de la pestaña Ayuda).
- `data/users/<id>/lists/movimientos/<id>`: monto, tipo (`gasto`, `ingreso` o `ahorro`), categoría, nota, fecha y de dónde vino (voz, a mano, fijo, sueldo o extracto).
- `data/users/<id>/lists/meses/<AAAA-MM>`: los límites que tenía ese mes, si está confirmado y qué pagos fijos ya se anotaron.
- `data/users/<id>/lists/dias/<AAAA-MM>`: el estado de cada día del mes: `listo` (lo cerró: no gastó nada o ya anotó todo) o `sin-recuerdo` (no se acuerda y espera el extracto). Un día también queda listo si la persona anotó algo propio con esa fecha.

La app no guarda fotos, extractos, contraseñas, números de cuenta o de tarjeta, documentos ni direcciones. Para entender lo dictado usa Claude con el plan de la propia persona: no hay servidor ni llave de API. El botón **Dictar** de la página solo aparece en Chrome de Android y en la app de escritorio; en iPhone se usa el micrófono del teclado.

Las versiones anteriores guardaban todo en `config/`, `gastos/` y `meses/`. `logica/migracion.js` pasa esos documentos al espacio privado de su dueño (`planCopia`) y comprueba que llegó todo (`verificar`).

## Cargar meses pasados desde el plugin

Si la persona ya usó el plugin con sus extractos, `herramientas/csv-a-app.py` convierte su `mis-finanzas/movimientos.csv` en movimientos y meses de la app, para que el historial arranque lleno:

```bash
python3 herramientas/csv-a-app.py mis-finanzas/movimientos.csv presupuesto.json > salida.json
```

- La salida trae `gastos` (los movimientos), `meses` y `totales` por mes para revisarlos antes de cargar. Cada movimiento va a `data/users/<id>/lists/movimientos/<id>` y cada mes a `data/users/<id>/lists/meses/<AAAA-MM>`. Los ids salen siempre iguales para el mismo archivo, así una segunda carga reemplaza en vez de duplicar.
- Cada categoría del extracto va a la categoría con su mismo nombre o con ese nombre en su lista `alias`; lo que no encaja va a la categoría marcada `"resto": true` (o a la de id `otros`) y se avisa por pantalla. Hay un ejemplo en `pruebas/presupuesto-ficticio.json`.
- Los ingresos entran como ingreso; los gastos y las cuotas, como gasto; lo excluido (dinero de terceros, pagos de tarjeta) no entra, salvo las transferencias a cuentas propias, que entran como ahorro.
- Los datos reales de una persona nunca van al repositorio: el presupuesto y la salida se quedan en su computador o en su espacio privado de Claude.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La página: vistas, hojas y diálogos, y el orden de los scripts |
| `estilos.css` | Los estilos |
| `logica/calculos.js` | Las cuentas del mes y del historial |
| `logica/dinero.js` | El formato del dinero según la moneda y el país |
| `logica/ritmo.js` | "Puedes gastar hoy", los niveles de aviso y el consejo |
| `logica/dias.js` | Días pendientes, racha y rangos de fechas |
| `logica/calendario.js` | Fechas de sueldo, sueldos por confirmar, próximos días y calendario |
| `logica/migracion.js` | El paso de los datos viejos al espacio privado |
| `logica/grupos.js` | Los 5 grupos y a cuál va cada categoría |
| `logica/desglose.js` | Descripciones legibles, filtrar movimientos y juntarlos por comercio |
| `logica/plan.js` | El mes normal, la etapa del ahorro, el reparto y los sueldos extra |
| `logica/recortes.js` | Dónde recortar: límites, suscripciones, gastos hormiga y picos |
| `ui/base.js` | Ayudas comunes y el estado de la app (`App.estado`) |
| `ui/datos.js` | Todo lo que lee o escribe en la base de datos (`App.datos`) |
| `ui/nav.js` | La barra de abajo |
| `ui/hoy.js` | La pestaña Hoy, los días por anotar y el calendario |
| `ui/historial.js` | La pestaña Historial |
| `ui/ayuda.js` | La pestaña Ayuda financiera |
| `ui/mas.js` | La pestaña Más |
| `ui/agregar.js` | La hoja +, corregir un movimiento y Mi día |
| `ui/grupos.js` | Los 5 grupos que se abren con sus categorías |
| `ui/movs.js` | La hoja de movimientos |
| `ui/avisos.js` | La franja y la pantalla de aviso |
| `ui/app.js` | El arranque |
| `datos-ejemplo.json` | Presupuesto y 12 movimientos de ejemplo (ficticios) |
| `herramientas/csv-a-app.py` | Pasa los movimientos del plugin a datos de la app |
| `pruebas/` | Las pruebas (abajo) |

Los archivos de `logica/` no tocan la página: se prueban solos con Node. Los de `ui/` se cargan como scripts clásicos y comparten el estado en `App`.

## Pruebas

Necesitan Node, Playwright (con Chromium) y Python 3. Desde esta carpeta:

```bash
bash pruebas/todas.sh            # todas; termina con «TODAS OK»
node --test pruebas/*.test.js    # solo las de lógica
node pruebas/hoy.js "$PWD/index.html" /ruta/de/capturas   # una sola prueba en Chromium
```

- **Lógica** (`*.test.js`): dinero, ritmo, días, calendario, migración y cuentas.
- **En Chromium**, con una versión simulada de Claude (`pruebas/claude-simulado.js`) y la fecha fija en el 11 de diciembre de 2026: `hoy`, `avisos`, `agregar`, `mas`, `historial`, `fijos-y-ahorro`, `confirmar-borrado` y `vistazo`. Revisan lo que se ve, lo que se guarda y que todo quede dentro del espacio privado, y dejan capturas de celular y computador en la carpeta que se les pasa.
- **Herramientas** (`test_csv_a_app.py` y `test_presupuesto_a_app.py`), con datos ficticios.
- **Copia del plugin:** `todas.sh` falla si `plugins/asesor-financiero/app/` no es igual a esta app.

## Publicar

La página se publica con las herramientas de Claude para *artifacts*: primero `list_files` para ver lo que hay, y después `publish_files` en modo `replace` con todo lo que usa la página: `index.html`, `estilos.css`, `logica/*.js` y `ui/*.js`. La declaración de la página (base de datos, Claude, usuario y dictado) no cambia al publicar.

La app es personal: guarda los datos en la cuenta de quien la abre, y quien abre la app de otra persona solo ve "Esta app es personal". Para darla a alguien, esa persona instala el plugin y la skill `app-celular` le publica **su propia** copia, con su presupuesto. Por eso el plugin lleva una copia de la app: después de cambiar la app, corre `bash app/herramientas/copiar-al-plugin.sh`.

El presupuesto que deja el asesor va en `config/presupuesto` (solo la dueña lo lee); al abrir la app sin configuración propia, Hoy lo ofrece con **Empezar**, lo pasa al espacio privado y borra esa copia. Los datos para afinar los consejos van en `config/plan` (también solo la dueña): la pestaña Ayuda los ofrece si no coinciden con los suyos, y con **Usar estos** los pasa a `config.plan` (y el `bloque` de cada categoría, si lo trae) y borra la copia.
