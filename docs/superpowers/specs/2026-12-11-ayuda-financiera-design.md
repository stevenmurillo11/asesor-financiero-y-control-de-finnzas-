# Pestaña «Ayuda»: consejos con tus números — diseño

Fecha: 2026-12-11 · Estado: propuesto, falta la aprobación de Steven. La revisión «como constructor» la hizo Claude mismo, sin un revisor aparte.

## Intención

Steven quiere que la app no solo cuente lo que gastó, sino que le diga qué hacer con lo que le queda:

1. **a dónde mandar su dinero**, en orden;
2. **cuánto poner al mes en fondos indexados**;
3. **dónde recortar** para ahorrar más.

Todo con su ingreso real y sin tener que abrir el chat. El chat (el plugin) y la app tienen que decir lo mismo: hoy el plugin ya sabe hacer esto (`skills/presupuesto/references/metodo.md` e `inversion.md`), pero sus respuestas se quedan en el chat.

La pestaña es **educativa**: aplica reglas generales a sus números y muestra la cuenta. No recomienda productos, marcas ni plataformas, y lo dice. Es el mismo criterio de `inversion.md`.

## Metas

- Una pestaña nueva, **Ayuda** (título «Ayuda financiera»): la barra queda **Hoy · Historial · Ayuda · Más**.
- Cuatro tarjetas: **Tu mes normal**, **A dónde va tu ahorro**, **Dónde recortar** y **Para afinar tus consejos**. Cierra con el aviso educativo.
- Útil desde el primer día, aunque la persona no conteste nada: «Tu mes normal» y «Dónde recortar» salen solo de lo que la app ya tiene.
- Mismas reglas que el plugin. Donde la app aproxima, lo dice.
- Funciona para los amigos que no usan el plugin (enfoque C, abajo).
- El cuadre de **Más** pasa a usar el mes normal (hoy usa el promedio, que incluye los sueldos extra).

## No metas (por ahora)

- Puntaje de salud financiera, apartados con barra, patrimonio neto y cierres guiados. Ya están en el diseño original de la pestaña Plan (`2026-12-10-app-completa-design.md`, 6.5 y 8.11); vienen después y caben en esta misma pestaña.
- Metas de ahorro con fecha.
- Decidir sobre cada suscripción («la sigo usando», «quiero cancelarla»).
- Que el plugin lea lo que la persona cambió en la app (va con la tarea de pasar los extractos a la app).
- Impuestos, seguros y avisos en el celular.

## Lo que no puede pasar

- Decir «compra este fondo», «abre cuenta en tal plataforma» o prometer un rendimiento.
- Dar una cifra distinta de la que daría el plugin con los mismos datos, sin decir por qué.
- Llenar la pestaña de preguntas antes de mostrar algo útil.
- Regañar. Los recortes se dicen como opciones con su cifra, no como culpas.

## Enfoques

**De dónde salen los datos que la app no tiene** (ahorro disponible, deudas con su tasa, hogar y perfil de riesgo):

| Enfoque | Qué gana | Qué cuesta |
|---|---|---|
| A. La app los pregunta y hace las cuentas | Sirve a cualquiera, sin el plugin | Los datos quedan en dos lugares |
| B. El plugin arma el plan y lo manda | Un solo lugar de verdad | Solo cambia cuando habla con Claude; los amigos necesitan el plugin |
| **C. Las dos: la app pregunta y el plugin los llena cuando los tiene** | Sirve a todos y no obliga a contestar dos veces | Más trabajo |

**Steven eligió C.** Se construye en dos fases: primero la pestaña con sus preguntas (fase 1), después el plugin que se las llena (fase 2).

**Con qué ingreso se calcula.** Steven pidió «el promedio de los últimos 6 meses». A él le pagan cada 2 semanas: un mes normal trae 2 sueldos ($5,279.06) y dos meses al año traen 3, así que el promedio sale en $5,718.98. Si el plan usa el promedio, sus límites ($4,223) parecen dejarle $1,496 al mes, pero en un mes normal le dejan $1,056. El método del plugin ya resuelve esto: la base es el **mes normal** y el sueldo extra se reparte aparte (método, sección 5). **Propuesta:** el plan usa el mes normal y la pestaña muestra el promedio de 6 meses al lado, explicado. *Esto cambia lo que pidió Steven: lo confirma al aprobar.*

## Cómo funciona

### Ingreso del mes normal (I)

- Con sueldos en Más: la suma de `monto × pagos normales al mes`, con mensual 1, quincenal 2, cada 2 semanas 2 y semanal 4. Es `Plan.ingresoNormal(ingresos)`.
- Sin sueldos: el mes más bajo entre los últimos 6 meses cerrados que tuvieron ingresos. Es la regla del método para ingresos variables, y la pestaña lo dice así.
- Sin nada: la tarjeta pide agregar el sueldo en Más.
- Al lado va **el promedio real de los últimos 6 meses cerrados** y, si es mayor, la frase «La diferencia son sueldos extra y otros ingresos».

### Lo que deja el presupuesto (S) y lo que quedó de verdad

- **S = I − la suma de todos los límites.** Es el bloque de ahorro e inversión del método, porque los límites ya cubren necesidades, gustos y el apartado anual.
- Si S ≤ 0, la tarjeta lo dice con la cifra que falta («Tu presupuesto usa $X más de lo que entra en un mes normal») y pone **Dónde recortar** primero.
- **Lo que quedó de verdad:** el promedio de (entró − salió) en los últimos 3 meses cerrados, y su porcentaje del ingreso (la tasa de ahorro real).

### Necesidades del mes (N)

N sirve para el fondo de emergencia. Es la suma de los límites de las categorías de bloque **necesidad**:

- Si la categoría trae `bloque` (fase 2: el plugin lo manda), se usa ese.
- Si no, se aproxima: las del grupo Gustos son **gusto**; las de nombre con «año», «anual» o «únicos» son **apartado**; el resto es **necesidad**. La tarjeta dice «aprox.» y cómo corregirlo: mover la categoría de grupo en Más.

Con los datos de hoy de Steven da N ≈ $2,899. Cuenta «Comida fuera y domicilios» como necesidad; el plugin la marcaría como gusto, y con eso N bajaría a $2,572.

### Para afinar tus consejos (lo que la app pregunta)

Todo es opcional y cada pregunta se contesta por separado. Se guarda en la configuración privada: `config.plan`.

```
plan: {
  ahorro: número | null,           // "¿Cuánto tienes ahorrado que podrías sacar en una semana?"
  ahorroFecha: 'AAAA-MM-DD',
  deudas: [{id, nombre, tipo: 'tarjeta'|'consumo'|'informal'|'vehiculo'|'estudio'|'vivienda'|'otra',
            saldo, cuota, tasa: número|null, pagaTotal: bool|null /* solo tarjetas */, fecha}],
  otroIngreso: bool | null,        // "¿Alguien más en tu hogar tiene ingresos?"
  dependientes: bool | null,       // "¿Alguien depende de tu dinero (hijos, un familiar)?"
  perfil: 'conservador'|'moderado'|'arriesgado'|null,
  fuente: 'app'|'asesor', actualizado: 'AAAA-MM-DD'
}
```

- **Deudas:** debajo de la lista salen los pagos fijos que parecen préstamos (en categorías o con nombres como carro, préstamo, crédito, cuota, tarjeta), por ejemplo «¿Ally (carro) es un préstamo? Agrega su saldo y su tasa». La cuota se llena con el monto del pago fijo.
- **Hogar:** debajo va la pista «Si pagas el colegio o los gastos de alguien, cuenta como dependiente».
- **Perfil:** es la pregunta D2 del cuestionario del plugin: «Si tu inversión baja un 20 % en un mes, ¿qué harías?».
  - Vendería → conservador.
  - Esperaría → moderado.
  - Compraría más → arriesgado. Solo vale con el fondo de emergencia completo; si no, cuenta como moderado y la pestaña lo explica.
- **El ahorro sigue vivo:** el ahorro actual es lo que contestó más los movimientos «a mi ahorro» desde `ahorroFecha`. Así la etapa avanza sola cuando la persona anota lo que ahorra.
- **Saldos viejos:** las deudas no bajan solas. Si un saldo tiene más de 30 días, sale «¿Actualizas el saldo de Ally?».

### La etapa (método, sección 3) — `Plan.etapa(...)`

1. **Mini fondo:** el ahorro es menor que 1 × N.
2. **Deudas caras:** hay alguna deuda cara.
   - Siempre son caras: una tarjeta que no se paga completa, un crédito de consumo o una deuda informal.
   - Las demás son caras si su tasa es del 15 % anual o más. Es la misma aproximación del diseño original (8.11), y el texto lo dice.
   - Una deuda sin tasa deja la etapa **provisional** y la app pide la tasa.
3. **Fondo completo:** el ahorro es menor que el objetivo × N.
   - El objetivo es **6 meses** si el ingreso no es fijo, si hay dependientes o si nadie más en el hogar tiene ingresos. Si no lo sabe, también son 6, con la frase «si alguien más en tu hogar tiene ingresos, bastan 3».
   - Si no, el objetivo es **3 meses**.
4. **Invertir:** todo lo demás.

Sin el dato del ahorro, no hay etapa: la tarjeta muestra el orden general en cuatro líneas y la pregunta del ahorro ahí mismo.

Cada etapa dice su siguiente paso y un tiempo aproximado (lo que falta ÷ el aporte del mes). El tiempo no cuenta intereses, y la tarjeta aclara que es aproximado.

### Cuánto va a cada lado este mes — `Plan.reparto(...)`

| Etapa | Fondo de emergencia | Deuda | Inversión |
|---|---|---|---|
| 1 | todo S | — | 0 |
| 2 | — | todo S, como abono extra a la deuda cara de tasa más alta | 0 |
| 3 | 70 % de S | — | 30 % de S |
| 4 | — | — | todo S |

- **La inversión se parte según el perfil:** fondos indexados de acciones / renta fija.
  - Conservador: 35 / 65.
  - Moderado: 60 / 40.
  - Arriesgado: 85 / 15.
  - Sin perfil se usa la moderada, y la pestaña lo dice.
- La cifra que pidió Steven se muestra tal cual: «**$X al mes en fondos indexados** de acciones y $Y en renta fija».
- **Sueldos extra de los próximos 12 meses** (usa `Calendario.esPagoExtra`): cada uno se reparte así:
  - 50 % a la etapa en que esté;
  - 20 % a gastos del año o metas;
  - 30 % libre.

  Por ejemplo: «Abril 2027: sueldo extra de $2,639.53 → $1,319.77 a tu fondo · $527.91 a gastos del año · $791.85 libre».
- **«Cómo invertir»** (desplegable) resume `inversion.md`:
  - índices amplios y de bajo costo;
  - comisión anual por debajo del 0,5 %, ideal 0,3 %;
  - aporte automático el día de pago;
  - no vender en las caídas;
  - las metas a menos de 3 años no van a acciones;
  - cómo evaluar una plataforma, sin nombrar ninguna.
- **Si el país es EE. UU.**, se agrega una nota: «Dónde invertir pesa tanto como cuánto. En EE. UU., el orden general es aprovechar primero la parte del 401(k) que iguala tu empleador y usar cuentas con ventajas de impuestos (como una IRA) antes de una cuenta normal. Confírmalo con un profesional».

### Dónde recortar — `Recortes.sugerencias(...)`

Usa los últimos 3 meses cerrados (o los que haya). Las reglas son las del diseño original (8.9 y 8.10) y los comercios se juntan con `Desglose.clave`.

| Tipo | Cuándo sale | Qué dice | Ahorro al año |
|---|---|---|---|
| Se pasa del límite | El promedio de la categoría supera su límite | «Comida fuera: $82 al mes por encima de tu límite» | exceso × 12 |
| Suscripciones | El mismo comercio cobra en al menos 2 de los últimos 3 meses, una vez al mes, con montos a ±10 %. También cuentan los pagos fijos de la categoría Suscripciones | «5 suscripciones: $106 al mes» y la lista | el total al año (cuáles quitar lo decide la persona) |
| Gastos hormiga | Un comercio con 4 o más compras en los últimos 30 días | «Uber Eats: 9 veces en 30 días, $142» | la mitad de su ritmo anual («si lo bajas a la mitad») |
| Se disparó | El último mes cerrado supera 1,5 veces el promedio de los 3 anteriores, y la diferencia es de al menos el 10 % del límite | «Transporte subió de $300 a $480» | diferencia × 12 |

- Se ordenan por ahorro al año y se muestran las 5 primeras. Cada una abre la hoja de movimientos de esa categoría o ese comercio.
- Arriba va una línea: «Si haces las 3 primeras: +$X al año. Invertido 10 años a un 5 % anual (es un supuesto, no una promesa): unos $Y».
- Sin datos suficientes (menos de 1 mes cerrado), la tarjeta dice qué falta.

### Fase 2: el plugin llena los datos

- **Categorías:** `presupuesto-a-app.py` guarda el `bloque` de `limites.csv` (necesidad, gusto o apartado) en cada categoría. Con eso, N sale exacto.
- **El plan:** las skills `presupuesto` y `app-celular` escriben `config/plan` con la misma forma de `config.plan` y `fuente: 'asesor'`. Los datos salen de `perfil.md`: ahorros disponibles, la tabla de deudas, el hogar y el perfil de inversión. Es el mismo camino que ya usa `config/presupuesto`.
- **En la app:** si existe `config/plan` y no coincide con lo que la persona tiene, la pestaña muestra «Tu asesor actualizó tus datos: ahorro $X, 2 deudas, perfil moderado», con dos botones:
  - **Usar estos:** copia los datos a su espacio privado y borra la copia.
  - **Dejar los míos:** solo borra la copia.

  Funciona igual que «Tu asesor te dejó tu presupuesto».
- `inversion.md` suma la misma nota de EE. UU., para que el chat y la app digan lo mismo.

### Más

El cuadre usa I: «Tus límites suman $4,223 y un mes normal te deja $5,279.06: quedan $1,056 para ahorrar. Dos meses al año te llega un sueldo extra». Se reemplaza `Calculos.ingresoMensual` por el mes normal; queda con su prueba.

### Aviso

Al final de la pestaña, siempre:

> Esto es orientación educativa general con tus números. No es una recomendación personalizada de inversión ni reemplaza a un asesor financiero certificado. Antes de invertir, revisa costos, regulación e impuestos.

## Pantalla (390 px)

```
Ayuda financiera
┌ Tu mes normal ────────────────────────┐
│ Entra $5,279 · tu presupuesto usa      │
│ $4,223 · te deja $1,056 (20 %)         │
│ De verdad te quedó $X al mes (Y %)     │
│ Promedio de 6 meses: $5,6xx (incluye   │
│ sueldos extra)                         │
└───────────────────────────────────────┘
┌ A dónde va tu ahorro ─────────────────┐
│ Paso 3 de 4: completar tu fondo        │
│ ▓▓▓▓░░░░ $6,000 de $17,394 (6 meses)   │
│ Este mes: $739 al fondo · $317 a       │
│ invertir: $190 en fondos indexados y   │
│ $127 en renta fija (moderado)          │
│ Fondo completo en unos 15 meses        │
│ Abril 2027: sueldo extra → $1,320 al   │
│ fondo · $528 año · $792 libre          │
│ › Cómo invertir   › Nota de EE. UU.    │
└───────────────────────────────────────┘
┌ Dónde recortar ───────────────────────┐
│ Las 3 primeras: +$2,900 al año         │
│ 1 Comida fuera   $82/mes de más     ›  │
│ 2 Suscripciones  $1,272 al año      ›  │
│ 3 Uber Eats      9 veces en 30 días ›  │
└───────────────────────────────────────┘
┌ Para afinar tus consejos ─────────────┐
│ Ahorro disponible   [ $______ ]        │
│ Deudas: ¿Ally (carro) es un préstamo?  │
│ Hogar: ¿otro ingreso? Sí / No          │
│ Si tu inversión baja 20 %… ○ ○ ○       │
└───────────────────────────────────────┘
Aviso educativo
```

Si la persona no ha contestado nada, «Para afinar» sube al segundo lugar y «A dónde va tu ahorro» muestra el orden general.

## Construcción

- **Lógica nueva** (UMD con pruebas en `node --test` y datos ficticios):
  - `logica/plan.js`: `ingresoNormal`, `baseIngreso`, `necesidades`, `etapa`, `reparto`, `mezcla`, `sueldosExtra`, `proyeccion`.
  - `logica/recortes.js`: `sugerencias`, `suscripciones`, `hormiga`.
- **Pantalla:** `ui/ayuda.js`, la sección en `index.html`, el botón en `ui/nav.js` y un icono.
- **Datos:** `config.plan` se guarda con `App.datos.guardarConfig({plan})`. Si existe, `config/plan` se lee y se borra como `config/presupuesto`.
- **Fase 2:** `presupuesto-a-app.py` (con su prueba en Python), las skills `presupuesto` y `app-celular`, e `inversion.md`.
- Se prueba en el banco con el caso realista y con uno vacío, y se publica en el artefacto.

## Decisiones que tomé (revisar al aprobar)

1. Plan con el mes normal, no con el promedio, que se muestra al lado. Es lo que cambia el pedido original.
2. Etiqueta «Ayuda» en la barra, como la pidió Steven. Título: «Ayuda financiera».
3. N aproximado por grupos mientras el plugin no mande el `bloque`.
4. Deuda cara: 15 % o más, como en el diseño original.
5. El ahorro avanza con los movimientos «a mi ahorro»; las deudas no bajan solas.
6. La proyección a 10 años usa un 5 % anual, dicho como supuesto.
7. Nota de 401(k) e IRA solo si el país es EE. UU., y también en el plugin.

## Para revisar con cuidado

- Meses incompletos. Por ejemplo, a noviembre le faltan del 24 al 30. Bajan el gasto real y suben la tasa de ahorro real. La tarjeta nombra los meses que usó.
- Un ingreso extra que no es sueldo (un Zelle) sube el promedio pero no el mes normal. Está bien así, pero hay que explicarlo.
- Una categoría con límite 0 o sin límite no debe dar «se pasa del límite».
- Las devoluciones (montos negativos o ingresos del mismo comercio) no deben crear suscripciones falsas.
- Sin sueldos configurados y con un solo mes cerrado, el «mes más bajo» es ese mes: hay que decirlo.
