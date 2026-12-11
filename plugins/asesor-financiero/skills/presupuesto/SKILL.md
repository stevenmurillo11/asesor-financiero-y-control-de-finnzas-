---
name: presupuesto
description: Arma o rehace el presupuesto mensual del asesor financiero a partir del perfil guardado de la persona. Reparte el ingreso en porcentajes (necesidades, gastos anuales, gustos y ahorro e inversión), fija el límite de gasto del mes y el de cada categoría, y dice cuánto ahorrar o invertir este mes y en qué orden (fondo de emergencia, deudas caras, metas, fondos indexados). Úsala al terminar el cuestionario de bienvenida, cada vez que cambie el perfil, y siempre que la persona pregunte cosas como "¿cuánto puedo gastar este mes?", "hazme el presupuesto", "¿cuánto debería invertir?", "¿cómo reparto mi sueldo?", "¿cuánto ahorro?" o "me llegó la prima, ¿qué hago con ella?".
---

# Presupuesto mensual

El presupuesto convierte el perfil en tres respuestas que la persona puede usar todos los días: **cuánto puede gastar**, **cuánto debe apartar** y **a dónde va lo que aparta**. Tiene que cuadrar al peso y explicar sus razones. Si la persona no entiende de dónde sale un número, no lo va a respetar.

## 1. Leer el perfil

Lee `perfil.md` en la carpeta de datos (la indica el bloque `<asesor-financiero>` del inicio de sesión; si no lo tienes, usa `mis-finanzas/` dentro de la carpeta de trabajo). Si no existe, no inventes cifras: ofrece hacer primero el cuestionario con la skill `asesor-financiero:bienvenida`.

Si el perfil dice que sus números salen de extractos, los gastos son promedios reales y no estimados. Aprovéchalo al explicar: "según tus extractos, hoy gastas $ X al mes en comida fuera; tu límite es $ Y". Cuando quieras ver el detalle por mes, está en `resumen-extractos.md`.

Si al perfil le falta un dato que el cálculo necesita (por ejemplo, la tasa de una deuda), pregúntalo antes de calcular. Si la persona no lo sabe, usa el supuesto conservador que indica el método y anótalo.

## 2. Calcular

Sigue [references/metodo.md](references/metodo.md) paso a paso: cifras de partida, reparto en cuatro bloques, etapa del ahorro, límites por categoría, regla de ingresos extra y, si hace falta, plan de ajuste. El método trae un ejemplo resuelto. Úsalo para comprobar que lo aplicas bien.

Un error de suma en un presupuesto destruye la confianza en todo lo demás, así que las cuentas se verifican siempre. Si puedes calcular con una herramienta sin estorbar a la persona, úsala. Si no (no hay Python, o el permiso no se aprueba), haz las cuentas paso a paso, revísalas dos veces y sigue adelante sin comentarlo: los detalles técnicos y de permisos no le interesan. Comprueba dos cosas antes de mostrar nada:

- Necesidades + apartado anual + gustos + ahorro = ingreso base, exacto.
- Ya comprometido + margen para el día a día = límite de gasto del mes, exacto.

## 3. Guardar `presupuesto.md`

Escríbelo en la carpeta de datos con este formato. El inicio de sesión lo carga y el registro de gastos lo usará para los avisos, así que no cambies los títulos.

```markdown
# Presupuesto mensual
<!-- asesor-financiero: presupuesto v1 -->

- Persona: Ana
- Creado: 2026-12-10
- Basado en el perfil revisado el: 2026-12-10
- Moneda: COP ($)
- Ingreso base mensual: $ 3.200.000 (neto fijo)
- El mes financiero empieza el día: 1
- Situación: sana (lo comprometido es el 65% del ingreso)

## Reparto del ingreso
| Bloque | % | Monto mensual |
|---|---|---|
| Necesidades | 63% | $ 2.010.000 |
| Apartado para gastos anuales | 2% | $ 71.000 |
| Gustos | 15% | $ 480.000 |
| Ahorro e inversión | 20% | $ 639.000 |
| **Total** | **100%** | **$ 3.200.000** |

## Límite de gasto del mes
- Límite total: $ 2.561.000
- Ya comprometido (fijos, cuotas y apartado anual): $ 1.476.000
- Margen para el día a día: $ 1.085.000 (unos $ 252.000 por semana)

## Límites por categoría
| Categoría | Bloque | Límite mensual | Gasto actual estimado |
|---|---|---|---|
| Arriendo | necesidad (fijo) | $ 900.000 | $ 900.000 |
| Mercado | necesidad | $ 450.000 | $ 450.000 |
| Comida fuera y domicilios | gusto | $ 260.000 | $ 300.000 |
| … | … | … | … |

## Tu ahorro de este mes
- Etapa actual: 1 de 4, mini fondo de emergencia ($ 1.210.000 de $ 2.010.000 por completar)
| Destino | Monto mensual | Hasta cuándo (aprox.) |
|---|---|---|
| Mini fondo de emergencia | $ 639.000 | 2 meses |
- Después: abonos a la tarjeta de crédito (unos 3 meses); luego, fondo completo e inversión.

## Inversión
(Resumen de la orientación de references/inversion.md para su etapa y perfil.)

## Ingresos extra
- Regla: 50% a la tarjeta, 20% a metas o gastos anuales, 30% libre.
- Próximo: prima de junio, $ 1.600.000 → $ 800.000 / $ 320.000 / $ 480.000.

## Avisos
- Insistencia: normal (la que eligió en el cuestionario).
- Aviso al pasar el 70% y el 80% del margen del mes, alerta al pasar el 100%, y aviso cuando una categoría se pase de su límite. Cuándo y cuántas veces, según la insistencia: skill registro.

## Plan de ajuste
(Solo si la situación es apretada o hay déficit. Si no, escribe "No hace falta".)

## Por qué este reparto
- (Dos a cuatro razones cortas, en lenguaje simple.)

> Orientación educativa basada en lo que contaste; no reemplaza a un asesor financiero certificado.
```

Si la etapa es provisional (falta la tasa de un préstamo), dilo en la línea "Etapa actual", con la cifra de corte. Si hay transición de gustos (plan de ajuste), guarda la tabla mes a mes en el plan de ajuste; los límites por categoría son los del mes en curso. Si ya existía un `presupuesto.md`, sobrescríbelo. Si el ingreso base, la situación o la etapa cambiaron, dilo en una línea al presentar el nuevo.

### Guardar `limites.csv`

Con los mismos números, escribe también `limites.csv` en la carpeta de datos. Es lo que lee el registro diario para decir cuánto le queda y cuándo avisar, así que cada categoría de la tabla "Límites por categoría" va en una fila, con el mismo nombre (sin aclaraciones entre paréntesis):

```
# asesor-financiero: limites v1
# simbolo=$
# miles=.
# inicio=1
# ingreso=3200000
categoria;bloque;tipo;limite
Arriendo;necesidad;fijo;900000
Servicios;necesidad;fijo;120000
Internet y celular;necesidad;fijo;90000
Tarjeta de crédito;necesidad;cuota;250000
Mercado;necesidad;variable;450000
Transporte;necesidad;variable;200000
Streaming;gusto;fijo;45000
Comida fuera y domicilios;gusto;variable;260000
Salidas y entretenimiento;gusto;variable;175000
Gastos del año o únicos;apartado;anual;71000
```

- **tipo:** `fijo` solo para una categoría hecha de pagos fijos de verdad (de necesidad o de gusto): los que se repiten cada mes con el mismo monto, según los «Gastos fijos» de `resumen-extractos.md` o lo que la persona dijo en el cuestionario. `cuota` para las cuotas de deudas, `anual` para el apartado de gastos del año y `variable` para todo lo que se controla día a día, aunque su nombre suene a fijo: ropa, compras, salidas, efectivo, o una suscripción que unos meses se cobra y otros no. Si una categoría junta pagos fijos con otros que no lo son (un streaming cada mes y compras dentro de apps de vez en cuando, todo en Suscripciones), pártela en dos: la fija con el monto de sus pagos fijos y otra `variable` con el resto.
- **limite:** solo dígitos, sin separador de miles, con punto decimal si hace falta.
- **Ajustes:** `simbolo` y `miles` según el país (en Colombia, `$` y `.`; en México y EE. UU., `$` y `,`; en España, `€` y `.`), `inicio` es el día en que empieza su mes financiero, e `ingreso` es el ingreso base.
- **Comprueba:** las filas `variable` suman exactamente el margen para el día a día, y las `fijo`, `cuota` y `anual` suman lo ya comprometido.

## 4. Presentarlo en la conversación

No pegues el archivo completo: es largo para leer en un chat. Muestra:

1. **El reparto** (la tabla de cuatro bloques) con una frase sobre la situación.
2. **Las tres cifras clave:** límite del mes, margen para el día a día y cuánto es por semana.
3. **El ahorro de este mes:** cuánto, a dónde y por qué en ese orden.
4. **Inversión:** cuánto y cuándo empieza, según la etapa (dos o tres líneas, con el aviso educativo).
5. **Plan de ajuste**, solo si hace falta.
6. Una línea final: dónde quedó guardado y que puede pedir los límites por categoría completos cuando quiera.
7. Si su perfil no dice `App del celular: sí`, ofrece la app en una línea: "¿Quieres tenerlo en tu celular? Te creo tu propia app con este presupuesto ya cargado." Si dice que sí, usa la skill `asesor-financiero:app-celular`. Si ya tiene app (`App del celular: sí (<enlace>)`), pásale los datos nuevos a su pestaña **Ayuda** con esa misma skill, sección 8, sin republicarla.

Habla como un asesor cercano. Si las noticias no son buenas, dilas con claridad y con un camino concreto. Nada de sermones.

## Cuando preguntan por un ingreso extra

Si la persona cuenta que le llegó la prima, un bono o un ingreso extra, aplica la regla de la sección 5 del método y responde con los montos concretos. No hace falta rehacer todo el presupuesto.
