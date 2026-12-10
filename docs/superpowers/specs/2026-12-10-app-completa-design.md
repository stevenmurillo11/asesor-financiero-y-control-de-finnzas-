# App completa "Mi mes" — diseño

Fecha: 2026-12-10 · Estado: borrador para aprobar · Parte de: asesor-financiero

## 1. Intención

La página de prueba "Mi mes de gastos" (en `prototipos/app-celular/`) ya registra gastos e ingresos por texto y voz, anota sola los pagos fijos y muestra el historial mes a mes. Esta etapa la convierte en **la app** del asesor: la cara visible que una persona abre en el celular todos los días.

El salto es de **registrar** a **decidir y adelantarse**:

- saber cuánto se puede gastar hoy sin romper el mes;
- ver venir los pagos grandes y apartar para ellos;
- cerrar cada mes y decidir a dónde va lo que sobró;
- encontrar fugas (suscripciones, gastos hormiga, cobros raros);
- ver el avance real (patrimonio y un puntaje de salud financiera).

Y debe servir **a cualquier persona en cualquier país**, no solo a quien la creó: alguien abre el enlace, responde unas preguntas o sube sus extractos, y en minutos tiene su presupuesto y su tablero.

## 2. Para quién

- **Principal:** una persona hispanohablante que quiere controlar su dinero desde el celular, sin saber de finanzas. Abre la app varias veces al día unos segundos (anotar un gasto) y una vez al mes unos minutos (cerrar el mes).
- **Dispositivo:** sobre todo el teléfono (360–430 px de ancho), dentro de la app de Claude o en el navegador. También debe verse bien en computador.
- **Requisito:** cuenta de Claude con sesión iniciada. Las funciones que le piden algo a Claude (entender lo dictado, leer un recibo o un extracto) gastan del plan de la propia persona.

## 3. Metas, no metas y anti-metas

**Metas**
1. Un número principal claro: "Puedes gastar hoy".
2. Que ningún día quede sin anotar sin que la app lo recuerde, con el número exacto de días pendientes.
3. Avisos insistentes cuando la persona se pasa, con el nivel de insistencia que ella elija.
4. Planear los gastos grandes del año con apartados.
5. Un cierre de mes guiado de unos 2 minutos.
6. Patrimonio neto y puntaje de salud financiera, ambos explicados.
7. Detectar suscripciones, gastos hormiga y cobros raros.
8. Empezar desde cero dentro de la app: cuestionario o extractos, y foto de recibo para el día a día.
9. Adaptarse al país: moneda, formato de números, ingresos extra típicos y nombres de los instrumentos de inversión.

**No metas (quedan fuera de esta etapa)**
- El simulador "¿y si...?".
- Gastos compartidos con otra persona.
- Lectura automática de correos del banco o conexión directa al banco.
- Notificaciones push al teléfono (una página no puede mandarlas). El recordatorio de las 9 p. m. sigue a cargo del asesor del chat; por ahora solo invita a cerrar el día en la app (ver 8.16).
- Presupuesto en varias monedas para una misma persona.
- Sincronizar los archivos del plugin (`mis-finanzas/`) con la app.

**Anti-metas (fracaso aunque funcione)**
- Mostrar números más bonitos que la realidad. Un mes incompleto debe decirlo.
- Pedir contraseñas, números de cuenta o tarjeta, documentos de identidad o direcciones, o guardar fotos y extractos.
- Recomendar productos o marcas concretas como asesoría. La inversión se explica en términos educativos (fondos indexados, bajo costo, aportes mensuales).
- Que el dueño de la app pueda ver los datos de otra persona.
- Regañar con tono infantil o humillante. Insistente sí; humillante no.
- Volverse lenta con años de datos.
- Perder o duplicar datos que ya existen.

## 4. Restricciones

- **Sin servidores ni costos para el creador.** Todo vive en una página de Claude (artifact) con su base de datos.
- **Plataforma:** contrato de ejecución 0.2.109. Capacidades disponibles: `db`, `user`, `sample` (con imágenes cuando `sample.limits()` lo permite), `dictation`, `downloads` (para descargar los datos) y `ui`. Notificaciones solo en la app de escritorio; en el celular, los avisos salen al abrir la app.
- **Repositorio público:** el código, las pruebas, la documentación y los mensajes de los cambios no llevan datos personales de nadie. Los ejemplos usan personas y montos ficticios (por ejemplo, el caso de Ana en `metodo.md`).
- **Idioma:** español neutro, tuteo ("¿vives por tu cuenta?").
- **Seguridad del contenido:** todo texto que venga de la persona, de Claude o de la base de datos se pinta con `textContent` o escapado.
- **Gráficas:** siguen la skill de visualización de datos: el texto usa la tinta de texto, el rojo es un color de estado que va siempre con signo, se rotula directo en vez de usar leyendas sueltas, y hay modo oscuro.
- **El método del presupuesto** es el del plugin (`plugins/asesor-financiero/skills/presupuesto/references/metodo.md`). La app lo implementa tal cual y no inventa otro.

## 5. Enfoques considerados

| Enfoque | A favor | En contra | Decisión |
|---|---|---|---|
| **A. Hacer crecer la página actual** hasta que sea la app, con el código repartido en varios archivos | Mismo enlace; conserva los datos y las pruebas; un solo lugar | Requiere reorganizar el código actual (un archivo de 47 KB) | **Elegido** |
| B. Una página nueva desde cero | Empieza limpia | Cambia el enlace y obliga a mudar los datos; cada página guarda los suyos aparte | Descartado |
| C. Una página por función (presupuesto, patrimonio, etc.) | Piezas pequeñas | Una página no ve los datos de otra | Descartado |

**Cómo le llega a otras personas (decisión del constructor).** Los datos de cada persona van siempre en `data/users/<id>/`, un espacio privado que ni el dueño de la página puede leer desde la página. La plataforma solo da ese `id` a quien reconoce: el dueño, su organización y los invitados por nombre. Quien abre un enlace público sin estar invitado no tiene `id` y no podría guardar nada. Por eso hay dos caminos, y los dos usan el mismo almacenamiento:

- **Invitados por nombre:** el dueño comparte el enlace con personas concretas desde claude.ai (estas herramientas no pueden cambiar con quién se comparte). Cada invitado tiene sus datos privados. Sirve para un grupo pequeño: familia, amigos, una prueba.
- **Cualquier persona:** instala el plugin, y una skill nueva, "Instala tu app", publica una copia de la app en su propia cuenta de Claude con los archivos del repositorio. La persona es dueña de su copia, la abre en su celular y, cuando haya versión nueva, le pide al plugin que la actualice.
- **Versiones:** quien ve una página compartida se queda en la versión que se compartió hasta que el dueño la avanza en claude.ai. Cada entrega lleva ese paso en su lista.

Comprobado el 2026-12-10: las herramientas de la base de datos que usa Claude en el chat sí leen y escriben el espacio privado del dueño. El asesor del chat sigue pudiendo leer la app de esa persona.

## 6. Pantallas

### 6.1 Estructura

Barra de navegación abajo con cuatro pestañas: **Hoy · Historial · Plan · Más**. Además hay un **botón "+"** grande, siempre a mano, que abre la hoja para agregar.

```
┌──────────────────────────────────────┐
│ (contenido de la pestaña)             │
│                                       │
│                                 [ + ] │
├──────────────────────────────────────┤
│  Hoy    Historial    Plan     Más     │
└──────────────────────────────────────┘
```

### 6.2 Hoy

```
┌──────────────────────────────────────┐
│ ⚠ Te faltan 3 días por anotar         │
│   8, 9 y 10 dic        [Completarlos] │
├──────────────────────────────────────┤
│ Puedes gastar hoy                     │
│ $42                                   │
│ Del día a día te quedan $630 para     │
│ 15 días · Racha: 12 días anotados     │
├──────────────────────────────────────┤
│ ¿Te llegó tu sueldo de $1,500?        │
│ [Sí] [Llegó otro monto] [Todavía no]  │
├──────────────────────────────────────┤
│ Cierra noviembre · 5 pasos   [Empezar]│
├──────────────────────────────────────┤
│ Próximos 14 días                      │
│ 15 dic  Internet          −$60        │
│ 19 dic  Sueldo            +$1,500     │
│ 22 dic  Apartado: viaje   −$150       │
│                     [Ver calendario]  │
├──────────────────────────────────────┤
│ Por categoría (barras, como hoy)      │
│ Movimientos del mes (lista, como hoy) │
│ [Mi día: cerrar el día]               │
└──────────────────────────────────────┘
```

Orden de las tarjetas de arriba hacia abajo, y solo aparecen si aplican: aviso de que se pasó (o el aviso de 80%), días pendientes, puedes gastar hoy, sueldo por confirmar, cierre de mes pendiente, cobros raros nuevos (máximo 2, el resto en Historial › Revisión), próximos 14 días, categorías y movimientos.

### 6.3 Hoja "+" (agregar)

Opciones: **Gasto · Ingreso · Dictar · Foto de recibo · Mi día**.
- **Gasto e Ingreso:** el formulario actual (monto, categoría, nota, fecha). Un gasto tiene además "Lo pagué con un apartado: [ninguno ▾]".
- **Dictar:** el flujo actual (dictado o teclado → Claude entiende → revisar → guardar).
- **Foto de recibo:** se toma o elige la foto → Claude la lee → se revisa igual que lo dictado → se guarda. Se oculta si la plataforma no permite imágenes.
- **Mi día:** muestra lo anotado del día y ofrece **"Ya anoté todo"**, **"Hoy no gasté nada"** o **"Agregar lo que falta"**. Cualquiera de las dos primeras marca el día como listo.

### 6.4 Historial

Un selector arriba: **Meses | Revisión**.
- **Meses:** la pantalla actual (total del período, gráfica entró/salió/quedó y lista de meses con su detalle). Además, el detalle de un mes muestra lo que fue a ahorro y a apartados, y si el mes se cerró.
- **Revisión:** suscripciones, gastos hormiga y cobros raros (sección 8.9 y 8.10).

### 6.5 Plan

```
┌──────────────────────────────────────┐
│ Salud financiera   68 / 100           │
│ Ahorro 18/25 · Colchón 20/25 ·        │
│ Deudas 15/20 · Presupuesto 10/20 ·    │
│ Gastos grandes 5/10   [Ver por qué]   │
│ Etapa: 3 — completar tu fondo         │
├──────────────────────────────────────┤
│ Apartados                 [+ Nuevo]   │
│ Seguro del carro  $300 de $600  ▓▓░░  │
│   Aparta $50 al mes · vence en mar     │
│ Viaje             $450 de $2,000 ▓░░░ │
├──────────────────────────────────────┤
│ Patrimonio neto   $14,200             │
│ (línea de los últimos 12 meses)       │
│ Tienes $21,500 · Debes $7,300         │
│                 [Actualizar saldos]   │
├──────────────────────────────────────┤
│ Cierres de mes: nov ✓ · oct ✓ · sep ✓ │
└──────────────────────────────────────┘
```

### 6.6 Más

- **Mi presupuesto:** categorías y límites, día a día o fijo, y el nivel de insistencia.
- **Pagos fijos y sueldos.**
- **Cuentas y deudas.**
- **País y moneda.**
- **Volver a hacer el cuestionario** y **Subir extractos.**
- **Privacidad:** qué se guarda, quién lo ve y cómo borrar todo.
- **Descargar mis datos** (CSV).
- **Borrar todos mis datos**, con doble confirmación.

### 6.7 Bienvenida (primera vez)

Aparece cuando la persona no tiene presupuesto guardado.

1. Una frase de qué hace la app, y otra de privacidad: "Tus datos son solo tuyos; ni quien creó la app puede verlos".
2. **¿Cómo quieres empezar?**
   - **Subir extractos de los últimos meses** (más exacto; lee los PDF o capturas y gasta más del plan).
   - **Responder unas 7 preguntas** (unos 5 minutos).
   - **Probar con datos de ejemplo** (se borran con un toque).
3. Preguntas: solo las que no respondieron los extractos.
4. Resumen del presupuesto propuesto (los 4 bloques, los límites por categoría y los apartados) → **Guardar**.
5. Elegir el nivel de insistencia → Hoy.

## 7. Datos

Todo vive en el espacio privado de cada persona: `data/users/<id>/`, donde `<id>` = `await user.id()`. Las rutas exactas las fija el constructor siguiendo la forma que pide la plataforma (documentos en `data/users/<id>/<doc>` y listas en `data/users/<id>/lists/<lista>`).

| Qué | Forma | Notas |
|---|---|---|
| **Configuración** (un documento) | `{version, pais, moneda, locale, unidad, inicio, insistencia, categorias:[{id, nombre, limite, clase}], fijos:[…], ingresos:[…], necesidadesMes, ingresoBase, etapa, perfilInversion, fondoObjetivoMeses}` | `clase`: `'dia'` (día a día) o `'fijo'`. `inicio`: la fecha desde la que se cuentan los días por anotar. `insistencia`: `'suave'`, `'normal'` o `'muy'`. `unidad`: la unidad de redondeo de la moneda (8.13). `necesidadesMes` (N del método) e `ingresoBase` (I) se guardan al calcular el presupuesto, para recalcular la etapa al cerrar cada mes. |
| **Movimientos** (uno por documento) | Los de hoy, más `apartado?` (id) en los gastos pagados con un apartado y `cuenta?` (id) cuando se sabe de qué cuenta salió | `tipo`: `'gasto'`, `'ingreso'`, `'ahorro'` o `'apartado'`. `origen`: `'manual'`, `'voz'`, `'foto'`, `'fijo'`, `'sueldo'` o `'extracto'`. |
| **Meses** (uno por mes) | Los de hoy, más `resumen` al cerrar: `{entro, salio, ahorro, apartados, resultado, porCategoria}` y `cerradoEn` | Un mes cerrado se lee de su resumen, sin recorrer sus movimientos. |
| **Días** (un documento por mes) | `{ "AAAA-MM-DD": "listo" \| "sin-recuerdo" }` | Ver 8.4. |
| **Apartados** | `{id, nombre, clase ('anual' o 'meta'), meta, fecha ('AAAA-MM' o null), aporte, guardado}` | Ver 8.6. |
| **Cuentas** | `{id, apodo, clase ('efectivo', 'banco', 'ahorro', 'tarjeta', 'inversion', 'retiro' o 'deuda'), tipoDeuda? ('consumo', 'informal', 'vehiculo', 'hipoteca', 'estudios' u 'otra'), saldo, actualizado, tasa?, cuota?, paraEmergencias}` | Solo apodos, nunca números de cuenta. Una `tarjeta` es una cuenta con extracto; su saldo pendiente cuenta como deuda en el patrimonio. |
| **Patrimonio** (uno por mes) | `{activos, deudas, neto, porCuenta}` | Se guarda al cerrar el mes y al actualizar saldos. |
| **Revisión** | `{clave, decision ('la-uso', 'cancelar', 'no-es', 'esta-bien'), fecha}` | Lo que la persona decidió sobre una suscripción o un cobro raro. |

**Escala:** la app lee en vivo solo los movimientos de los meses que no están cerrados, como máximo 13 meses. Los meses cerrados se leen de su resumen.

**Datos que ya existen:** hoy la app guarda en `config/`, `gastos/` y `meses/`, con reglas de solo el dueño. Esos datos se pasan al espacio privado del dueño una sola vez, se verifican (mismo número de documentos y mismos totales por mes) y solo después se borran las rutas viejas. Si algo no cuadra, no se borra nada y se avisa. Las reglas de solo el dueño para esas rutas se mantienen aunque estén vacías, para que nada quede a la vista de otras personas. Cómo se hace (desde la página o con las herramientas de la base de datos, que sí llegan al espacio del dueño) lo decide el constructor.

Lo que la configuración vieja no tiene se llena así al pasarla:
- **`clase` de cada categoría:** `'fijo'` si algún pago fijo cae en ella; si no, `'dia'`. La persona lo cambia en Más.
- **`inicio`:** el día siguiente al último día cubierto por extractos, o el día del paso si no hubo extractos. Así los días pendientes cuentan desde donde terminan los datos, no desde el primer mes cargado.
- **`insistencia`:** `'normal'`, salvo que la persona ya haya dicho otra cosa.
- **`pais`, `locale` y `unidad`:** salen de la moneda guardada.
- **`ingresos`:** vacío. La tarjeta de sueldo no aparece hasta que la persona lo configura en Más.

## 8. Reglas de cada función

### 8.1 Puedes gastar hoy

- `margenMes` = la suma de los límites de las categorías de clase `'dia'`.
- `gastadoAntes` = los gastos del mes **antes de hoy** en esas categorías, sin contar los pagados con un apartado.
- `diasQuedan` = los días del mes desde hoy, incluido hoy.
- `baseHoy` = (`margenMes` − `gastadoAntes`) ÷ `diasQuedan`.
- **Puedes gastar hoy** = `baseHoy` − lo gastado hoy en esas categorías. Así el número no cambia durante el día por la mera hora y baja con cada gasto.
- Si queda negativo: **"Hoy vas $X por encima del ritmo"**.
- **Primer mes de alguien que empieza a mitad de mes:** `margenMes` se multiplica por los días que quedan ÷ los días del mes, y se dice: "Este mes cuenta desde el día N".
- **Los apartados no mueven este número:** el método ya reserva su aporte (A) fuera de las categorías del día a día.
- Si `margenMes` − (todo lo gastado del mes en el día a día) < 0: **"Te pasaste $X este mes"**, y se activa el aviso de 8.2.
- Debajo, en pequeño: lo que queda del mes y los días, y la racha.

### 8.2 Avisos insistentes

Usan los umbrales del método: 70%, 80% y 100%, por categoría y para el total del día a día.

| Nivel | Al 80% | Al 100% o más |
|---|---|---|
| Suave | Franja en Hoy | Franja roja en Hoy |
| Normal (por defecto) | Franja en Hoy | Pantalla completa la primera vez que abre la app cada día; franja roja en Hoy |
| Muy insistente | Franja en todas las pestañas | Pantalla completa **cada vez** que abre la app, hasta que el mes termine o el gasto vuelva bajo el límite; franja roja en todas las pestañas; al anotar un gasto en esa categoría, la hoja dice cuánto va pasado |

La pantalla completa dice cuánto se pasó, en qué, y una acción concreta, por ejemplo: "Para cerrar el mes en cero, gasta máximo $X por día en [categoría con más margen]". Se cierra con **"Entendido"**. El tono es directo y respetuoso, nunca burlón.

### 8.3 Calendario y "Próximos 14 días"

- **Contenido:** los pagos fijos (por su día), los sueldos previstos (8.5), los aportes a apartados del mes y las fechas de los apartados.
- **"Ver calendario"** abre el mes en cuadrícula, con un punto por día que tiene algo. Al tocar un día se ven los detalles.
- **Fechas imposibles:** un fijo del día 31 cae el último día del mes, como hoy.

### 8.4 Días anotados, racha y días pendientes

- **Un día está listo cuando:**
  - la persona anotó al menos un movimiento propio ese día (no cuentan los fijos automáticos ni los sueldos confirmados);
  - o lo cerró en "Mi día";
  - o ese día está cubierto por extractos o capturas de **todas sus cuentas con extracto** (clases `banco`, `ahorro` y `tarjeta`) y, si tiene cuenta de `efectivo`, la persona dio el total de efectivo de esa semana (puede ser cero).
- **"No me acuerdo"** marca el día `sin-recuerdo`: **sigue contando** como pendiente y la app pide el extracto cuando salga.
- **Días pendientes** = los días desde `inicio` hasta ayer que no están listos. Hoy no cuenta hasta que termina. La tarjeta muestra **el número exacto y las fechas** (resumidas en rangos) y nunca desaparece mientras haya alguno.
- **Con 7 o más pendientes** la tarjeta propone el camino corto: capturas o extracto del banco, más un total de efectivo por semana. El conteo no baja hasta que lleguen los datos.
- **Racha** = los días listos seguidos que terminan ayer, o hoy si hoy ya está listo.
- **Cuentas de la persona:** las saca de sus cuentas en "Cuentas y deudas". Si no tiene ninguna con extracto, un extracto basta.

### 8.5 Sueldos previstos

- **Configuración:** `ingresos: [{id, nombre, monto, frecuencia ('mensual', 'quincenal', 'cada-2-semanas' o 'semanal'), ancla ('AAAA-MM-DD', la fecha de un pago real), dias (para quincenal, por ejemplo [15, 30])}]`.
- **Desde el día previsto,** Hoy pregunta **"¿Te llegó tu sueldo de $X?"**: **Sí** anota el ingreso (origen `'sueldo'`); **Llegó otro monto** pide el monto; **Todavía no** vuelve a preguntar al día siguiente. **No se anota solo**, porque el sueldo puede variar o llegar tarde.
- **Con pago cada 2 semanas,** el tercer pago de un mes se marca "pago extra" y se sugiere el reparto del método: 50% a la etapa, 20% a apartados o metas y 30% libre.

### 8.6 Apartados

Hay dos clases, porque el método los paga de lugares distintos:

| Clase | Ejemplos | De dónde sale el aporte | Aporte del mes |
|---|---|---|---|
| **Gasto del año** (`'anual'`) | Seguros, registro del carro, regalos de fin de año, cuotas anuales | Del apartado anual A del método, que ya está fuera del día a día | `meta` ÷ 12, siempre igual. La suma de todos es A |
| **Meta** (`'meta'`) | Un viaje, una compra grande con fecha | Del bloque de ahorro S (etapa 3 del método: metas cortas hasta el 30% de S) | (`meta` − `guardado`) ÷ los meses que faltan hasta `fecha`, contando el actual |

- **Primer año de un gasto del año:** si la fecha llega antes de juntar la meta con aportes iguales, la app lo dice al crearlo: "Este año te van a faltar $X cuando llegue [mes]". Cuando se paga, esa diferencia sale del día a día de ese mes (regla de pagar más que lo guardado, abajo). Así el aporte no se dispara en los primeros meses.
- **Metas que no caben:** si los aportes de todas las metas pasan del 30% de S, la app lo avisa y propone mover la fecha.
- **"Aparté $X"** anota un movimiento de tipo `'apartado'` y suma a `guardado`. No es gasto; en el historial sale aparte: "A tus apartados: $Y".
- **Pagar con un apartado:** el gasto lleva `apartado: id`.
  - Resta de `guardado`.
  - **Sí cuenta** en "salió" en el historial, porque el dinero salió de verdad.
  - **No cuenta** contra el margen del día a día ni contra los avisos.
- **Gastos del año, al pasar la fecha:** la fecha se mueve 12 meses y el sobrante sigue guardado.
- **Pagar más que lo guardado:** la diferencia sí cuenta contra el día a día del mes y la app lo dice.
- **De dónde salen:**
  - los crea la persona;
  - o salen solos de los gastos del año que dio en el cuestionario o que se ven en sus extractos (seguros, registro del carro, viajes, regalos, cuotas anuales). La fecha que falte, la app la pide.
- **Dónde está el dinero:** la app lleva la cuenta de forma virtual. El texto lo aclara: "Este dinero puede quedarse en tu cuenta de ahorro; aquí solo llevamos la cuenta". Por eso, lo guardado en apartados **se resta** de las cuentas `paraEmergencias` al medir el colchón (8.11) y la etapa, para no contarlo dos veces.

### 8.7 Cierre de mes guiado

Está disponible desde el día 1 del mes siguiente hasta completarlo. La tarjeta aparece en Hoy y en Plan. Tiene cinco pasos y se puede dejar a medias y retomar.

1. **Días sin anotar** del mes: completarlos o marcar "no me acuerdo".
2. **Resultado:** entró, salió y quedó. Las 3 categorías que más se pasaron, contra su límite. Si quedan días `sin-recuerdo`, se marca "incompleto".
3. **Saldos:** actualizar el saldo de cada cuenta (viene lleno con el último). Se guarda la foto del patrimonio del mes.
4. **Qué hacer con el resultado:**
   - **Si sobró:** recomendación según la etapa del método. Por ejemplo, "Pasa $X a tu fondo de emergencia", "Abona $X a [deuda cara]" o "Invierte $X en tu fondo indexado de bajo costo". La persona hace la transferencia en su banco y en la app confirma cuánto movió, que queda como movimiento `'ahorro'`.
   - **Si faltó:** "Te faltaron $X. ¿De dónde salió?" [Ahorro] [Tarjeta] [Otro], más **una** sugerencia concreta para el mes siguiente: la categoría que más se pasó y un límite realista.
5. **Confirmar:** el mes queda `confirmado` con su `resumen` y `cerradoEn`.

### 8.8 Patrimonio neto

- **Neto** = la suma de los saldos de las cuentas que no son deuda − la suma de las deudas.
- **Pantalla:** el neto grande, una línea de los últimos 12 meses (una serie, sin leyenda; los puntos marcan los meses con dato) y las cuentas agrupadas en "Tienes" y "Debes", cada una con "actualizado hace N días".
- **Si un saldo lleva más de 45 días sin actualizar,** se marca "puede estar desactualizado".
- **Inversiones:** su valor lo escribe la persona. La app no se conecta a nada.

### 8.9 Suscripciones y gastos hormiga

- **Clave de comercio:** la nota del movimiento en minúsculas, sin tildes, sin números y sin espacios repetidos. Si no hay nota, se usa la categoría.
- **Suscripción detectada:** la misma clave aparece en al menos 2 de los últimos 3 meses cerrados, una vez por mes, con montos dentro de ±10% entre sí. También son suscripciones los pagos fijos que la persona marque así.
- **Vista de suscripciones:** el costo mensual y el anual de cada una, el último cobro y si subió. Arriba, el total al mes y al año. Acciones: **La sigo usando** · **Quiero cancelarla** (queda un recordatorio hasta que deje de aparecer) · **No es suscripción**.
- **Gasto hormiga:** un gasto de clase día a día con monto ≤ 1% del ingreso base mensual. Si no hay ingreso, se usa el 1% del margen del día a día.
- **Vista de gastos hormiga:** se agrupan por clave en los últimos 30 días. Se muestran los grupos con 4 o más compras: cuántas veces, el total, y "a este ritmo son $X al año".

### 8.10 Cobros raros

| Regla | Condición | Mensaje |
|---|---|---|
| Posible duplicado | Mismo monto y misma clave en un máximo de 3 días | "¿Te cobraron dos veces?" |
| Suscripción que subió | Una suscripción detectada o un fijo cuyo monto subió más de 5% contra el mes anterior | "Subió de $A a $B" |
| Categoría disparada | En el mes en curso, la categoría va por encima de 1,5 veces su promedio de los 3 meses cerrados anteriores, y la diferencia es al menos el 10% de su límite | "Vas $X por encima de lo normal en [categoría]" |
| Gasto fuera de lo común | Más de 3 veces la mediana de esa categoría en 90 días, y más del 5% del ingreso mensual | "Este gasto es mucho más alto que lo usual" |

- **Acciones:** **Está bien** (no vuelve a salir) · **Lo voy a revisar** (queda en la lista).
- **Solo en duplicados:** **Borrar el repetido**, que usa la confirmación de borrado de siempre.
- **Dónde salen:** los nuevos aparecen en Hoy (máximo 2) y todos en Historial › Revisión.

### 8.11 Salud financiera (0–100)

| Parte | Puntos | Cómo se calcula |
|---|---|---|
| Ahorro | 25 | Tasa de ahorro de los últimos 3 meses cerrados, contando lo que fue a ahorro y a apartados: 20% o más da 25; de 0% a 20% sube en línea recta; negativa da 0 |
| Colchón | 25 | Meses de necesidades (`necesidadesMes`) que cubren las cuentas marcadas `paraEmergencias`, menos lo guardado en apartados, contra el objetivo (3 o 6 meses, según el método): proporcional, con tope en 25 |
| Deudas | 20 | Cuotas de deuda ÷ ingreso: 10% o menos da 20; 40% o más da 0; en medio, línea recta. Si hay deuda cara (abajo), máximo 10 |
| Presupuesto | 20 | De los últimos 3 meses cerrados: (meses con resultado ≥ 0 y el día a día dentro del límite) ÷ 3 × 20 |
| Gastos grandes | 10 | Apartados con el aporte del mes al día ÷ apartados activos × 10. Sin apartados y sin gastos del año: 10 |

- **Datos incompletos:** si falta una parte (sin cuentas, menos de 3 meses cerrados…), se muestra "sin datos" y el puntaje se calcula sobre las partes que sí hay, llevado a 100 y marcado **"parcial"**.
- **"Ver por qué":** explica cada parte en una línea y qué la subiría.
- **Deuda cara**, como la define el método:
  - siempre cara: el saldo pendiente de una `tarjeta` que no se paga completa cada mes, y las deudas de tipo `consumo` o `informal`;
  - las demás (vehículo, hipoteca, estudios, otra): cara si su tasa es de 15% anual o más. Es una aproximación a "la tasa de un depósito a plazo más unos 5 puntos", porque la app no tiene las tasas de cada país. El texto lo dice;
  - tasa desconocida: la etapa queda marcada "provisional" y la app pide la tasa.
- **Etapa:** debajo del puntaje va la etapa de ahorro del método, de 0 a 4, con su siguiente paso. Se recalcula al cerrar cada mes con los saldos nuevos y `necesidadesMes`.

### 8.12 Foto de recibo

- **Requisito:** usar `sample` con imágenes solo si `(await sample.limits()).images` es verdadero; si no, la opción no aparece.
- **La foto:** se reduce en el teléfono (lado mayor de 1600 px, JPEG) antes de enviarla. **No se guarda.**
- **Qué devuelve Claude:** `{monto, comercio, fecha, categoria, confianza}`. Si la confianza es baja o falta el monto, la revisión lo pide.
- **Fecha:** se valida como hoy. Una fecha imposible se cambia por la de hoy.

### 8.13 Cuestionario y método

- **Preguntas:** las de `plugins/asesor-financiero/skills/bienvenida/references/preguntas.md`, adaptadas a pantallas de toque:
  - País y moneda.
  - Ingreso: monto, frecuencia y fecha de un pago.
  - Ingresos extra del año.
  - Hogar.
  - Gastos fijos: nombre, monto y día.
  - Gastos variables por categoría.
  - Gastos del año.
  - Deudas: apodo, saldo, cuota y tasa si la sabe.
  - Ahorros: cuentas y si son para emergencias.
  - Metas.
  - Insistencia.
  - Opcional: el bloque D de perfil de inversión.
- **Cómo se ven:** una pregunta por pantalla, con "Atrás", "No sé" y barra de avance.
- **El método** se pasa a funciones puras en JavaScript, siguiendo `metodo.md` paso por paso: los 4 bloques, la situación según R, las etapas, el límite, lo comprometido, el margen, el reparto de ingresos extra y el plan de ajuste.
- **Prueba obligatoria:** el ejemplo resuelto de la sección 7 de `metodo.md` (Ana) da exactamente:
  - N = 2.010.000, A = 71.000, R = 35% (situación sana);
  - G = 480.000 (comida fuera 260.000 y salidas 175.000);
  - S = 639.000, límite = 2.561.000, margen = 1.085.000;
  - etapa 1.
- **Resultado:** la configuración completa. Las categorías con su clase, los fijos, los sueldos y los apartados a partir de los gastos del año; las cuentas a partir de ahorros y deudas; la etapa y el perfil.
- **Redondeo:** el método dice "a los miles en COP, a la unidad en USD". La regla general es:
  - `unidad` por moneda (por ejemplo, 1.000 en COP, CLP, ARS y PYG; 10 en MXN, DOP y UYU; 1 en USD, EUR, PEN, GTQ y CRC… la tabla de países la fija);
  - totales de bloque, A y cuotas: a la `unidad` más cercana;
  - límites por categoría: al múltiplo de 5 × `unidad` más cercano, y la diferencia que deje el redondeo va a la categoría más grande del mismo bloque para que la suma no cambie;
  - lo que sobre de todo el redondeo va al ahorro S, como en el ejemplo.
  - Con esto, el ejemplo de Ana da 260.000 y 175.000 a partir de 261.000 y 174.000.
- **Rehacerlo** desde Más reemplaza solo la configuración. Los movimientos y los meses no se tocan.

### 8.14 Extractos

- **Qué se sube:** PDF o capturas de los últimos meses, de todas las cuentas y tarjetas.
- **Lectura:**
  - PDF con texto: se extrae el texto en el teléfono con una librería incluida en la app (por ejemplo, pdf.js, con licencia Apache-2.0).
  - PDF escaneado o captura: va como imagen.
  - Claude recibe el material por partes y devuelve los movimientos.
- **Las reglas para no inflar el gasto** son las del plugin (`plugins/asesor-financiero/skills/extractos/`):
  - no se cuentan las transferencias entre cuentas propias;
  - el pago de una tarjeta no se cuenta si también llegó el extracto de esa tarjeta;
  - el dinero que no era de la persona se pregunta y se excluye;
  - los gastos de un viaje o los únicos se separan del mes normal.
- **Revisión:** "Esto no lo conté", con un interruptor por grupo, antes de guardar.
- **Días que ya tenían movimientos:**
  - un movimiento del extracto se empareja con uno que ya existía si tienen el mismo monto, la misma dirección (gasto o ingreso) y fechas a 3 días o menos; esto incluye los fijos automáticos y los sueldos confirmados;
  - una pareja queda **una sola vez**: con la fecha y la cuenta del extracto, y la categoría y la nota que la persona ya había puesto;
  - lo anotado a mano que no tiene pareja se queda (suele ser efectivo) y se muestra en la revisión: "Esto no aparece en el extracto: ¿lo dejo?";
  - un mes ya cerrado se reabre solo si la persona lo confirma ("Noviembre ya estaba cerrado; al agregar el extracto se vuelve a abrir") y hay que cerrarlo de nuevo.
- **Resultado:**
  - los movimientos se guardan con origen `'extracto'`;
  - los meses completos quedan cerrados con su resumen y una nota de qué falta;
  - los días cubiertos en todas las cuentas quedan listos;
  - se calculan los promedios para responder solas las preguntas que se pueda.
- **Antes de empezar,** un aviso de que leer muchos PDF gasta bastante del plan.
- **Los archivos no se guardan.**

### 8.15 País

- **Tabla:** sale de `plugins/asesor-financiero/skills/bienvenida/references/paises.md`. Para cada país: código, moneda, `locale`, frecuencia de pago típica, ingresos extra típicos con su mes, notas e instrumentos de inversión descritos de forma educativa.
- **Formato:** todo número de dinero se escribe con `Intl.NumberFormat(locale, {style:'currency', currency})`. Desaparece el formato fijo en dólares de hoy.
- **País que no está en la tabla:** la persona elige la moneda de una lista y la app usa un formato genérico.

### 8.16 El asesor del chat y la app

- El asesor del chat (el plugin) sigue con sus propios archivos. Juntar los dos registros queda para después.
- Mientras tanto, para quien usa la app, el recordatorio de las 9 p. m. del chat solo invita a cerrar el día en la app, para que no haya dos conteos de días pendientes. Ese cambio en la skill del chequeo diario va en la entrega 1.
- Como el chat puede leer el espacio privado de su dueño, el asesor puede consultar la app cuando la persona se lo pida.

## 9. Privacidad

- **Datos de cada persona:** solo en `data/users/<id>/`. Nada personal en rutas compartidas.
- **Qué no se guarda:** fotos, extractos, contraseñas, números de cuenta o tarjeta, documentos ni direcciones. Las cuentas llevan apodos.
- **Pantalla "Privacidad",** que dice con honestidad:
  - quién puede ver los datos: solo la persona;
  - que el dueño de la app publica el código y la persona confía en él;
  - que lo que se le manda a Claude pasa por su cuenta;
  - cómo descargar o borrar todo.
- **"Borrar todos mis datos"** elimina cada documento del espacio privado, con doble confirmación.

## 10. Entregas

Cada entrega se publica en el mismo enlace al terminar, con sus pruebas pasando, y se sube a GitHub.

1. **Base y Hoy:**
   - espacio privado por persona y paso de los datos existentes;
   - código repartido en archivos;
   - barra de navegación;
   - Hoy completo: puedes gastar hoy, avisos insistentes, días pendientes y racha, Mi día, sueldos previstos, próximos 14 días y calendario;
   - hoja "+";
   - en Más: presupuesto, fijos, sueldos e insistencia.
2. **Plan del dinero:** apartados, cuentas y patrimonio, cierre de mes guiado, y meses cerrados con su resumen.
3. **Detectives:** Historial › Revisión (suscripciones, gastos hormiga, cobros raros), cobros raros en Hoy y salud financiera en Plan.
4. **Para cualquier persona:**
   - bienvenida y cuestionario con el método en JavaScript;
   - extractos dentro de la app;
   - foto de recibo;
   - país y moneda;
   - pantalla de privacidad;
   - descargar y borrar datos;
   - skill "Instala tu app" en el plugin, para que cualquier persona publique su propia copia;
   - prueba con una segunda cuenta invitada y lista de pasos para compartir el enlace.

En cada entrega, además: publicar, avanzar la versión compartida en claude.ai (lo hace el dueño) y subir a GitHub.

## 11. Pruebas

- **Funciones puras** (cálculos, método, detección, salud, días, sueldos, apartados, país): pruebas con `node:test`, escritas antes del código. Incluye el ejemplo de Ana.
- **Pantallas:** Playwright con la simulación de `window.claude` que ya existe, ampliada con `user.id()` y con `sample` de imágenes. Cada entrega suma una prueba de su flujo principal y una revisión visual en celular (modo claro y oscuro) y computador.
- **Paso de datos:** una prueba con una copia simulada de las rutas viejas. Verifica que todo llega, que los totales por mes no cambian y que, si algo no cuadra, no se borra nada.
- **Datos reales:** se revisan solo en una copia local fuera del repositorio, nunca en pruebas que se suben.

## 12. Decisiones del constructor (para revisar)

1. Hacer crecer la página actual, con el mismo enlace y el código en varios archivos.
2. Datos privados por persona en `data/users/<id>/`. Llegan a otras personas por invitación al mismo enlace o con su propia copia creada por el plugin. Los datos que ya existen se pasan ahí con verificación antes de borrar nada.
3. "Puedes gastar hoy" se calcula con el margen del día a día, repartido en los días que quedan y fijo durante el día.
4. Insistencia en tres niveles. "Normal" es el nivel por defecto; cada persona elige el suyo.
5. Los sueldos no se anotan solos: se confirman con un toque. Los pagos fijos sí siguen anotándose solos.
6. Un día está listo con un movimiento propio, con "Mi día" o con un extracto de todas las cuentas. "No me acuerdo" sigue contando como pendiente.
7. Los aportes a apartados consumen el presupuesto del mes. Lo que se paga con un apartado cuenta en el historial, pero no en el día a día.
8. Los umbrales de detección (±10%, 5%, 1,5 veces, 1% del ingreso, 4 compras) y los pesos del puntaje (25, 25, 20, 20 y 10).
9. Las fotos y los extractos no se guardan.
10. Historial › Revisión reúne suscripciones, gastos hormiga y cobros raros, y la pestaña Plan reúne puntaje, apartados, patrimonio y cierres. Así la barra se queda en 4 pestañas.
11. Dos clases de apartados: gastos del año, con aporte igual cada mes salido de A, y metas con fecha, salidas del ahorro S. Lo guardado en apartados no cuenta como fondo de emergencia.
12. Un extracto se empareja con lo ya anotado para no duplicar; lo anotado sin pareja se queda; un mes cerrado solo se reabre si la persona lo confirma.
13. Un día queda cubierto por extractos cuando llegan los de todas las cuentas con extracto, más el total de efectivo de la semana si la persona usa efectivo.
14. Deuda cara: tarjetas con saldo pendiente, consumo e informales siempre; las demás desde 15% anual.
15. Redondeo: totales a la unidad de la moneda y límites a 5 unidades.
16. Al pasar los datos existentes: categorías con fijos son de clase fijo, e `inicio` es el día siguiente al último cubierto por extractos.
17. El primer mes de alguien nuevo cuenta desde el día en que empieza.
18. El recordatorio de las 9 p. m. del chat, para quien usa la app, solo invita a cerrar el día en ella.

## 13. Lo que queda al constructor

- Las rutas exactas en la base de datos y si el paso de datos lo hace la página o las herramientas de la base de datos.
- Cómo repartir el código en archivos y módulos.
- Textos finales, iconos y animaciones.
- Cómo pedirle a Claude cada lectura (instrucciones, partes, formato JSON).
- Cuál librería de PDF usar, si pdf.js resulta pesada o falla en el teléfono.

## 14. Por confirmar durante la construcción

- **Invitados:** que la base de datos, `sample` y el dictado funcionan para un invitado por nombre, y que `sample` gasta de su propio plan. Se prueba en la entrega 4 con una segunda cuenta.
- **Copia propia:** que la skill "Instala tu app" puede publicar la app con sus capacidades desde la cuenta de otra persona.
- **Imágenes en el teléfono:** que `sample` acepta imágenes desde la app de Claude del celular.
- **PDF en el teléfono:** que pdf.js carga y extrae texto con un tamaño razonable.
