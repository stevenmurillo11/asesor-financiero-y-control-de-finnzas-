# Avisos: cuándo y cómo insistir

La persona eligió en el cuestionario qué tan insistente quiere que seas ("Insistencia de los avisos" en su perfil). Respétalo en las dos direcciones: quien pidió avisos suaves no quiere un sermón en cada mensaje, y quien pidió que no la dejes en paz cuenta con que sí lo hagas.

## Los niveles

La calculadora (`estado-mes.sh`) los da según cuánto lleva gastado del **margen para el día a día**:

| Nivel | Cuándo |
|---|---|
| `bien` | Menos del 70% |
| `atencion` | Desde el 70% |
| `cuidado` | Desde el 80% |
| `pasado` | El 100% o más |

Aparte, avisa de las **categorías pasadas** (gastó más que su límite aunque el total vaya bien) y del **ritmo**: si va "rápido" y la proyección pasa el margen, dilo aunque el nivel sea `bien`. Es el mejor momento para corregir.

## Qué hace cada insistencia

| Insistencia | Si saluda al iniciar la sesión | En cada mensaje (hook) | Al registrar un gasto | Chequeo diario |
|---|---|---|---|---|
| Suave | Una línea con lo que le queda | Nada | Lo que queda; aviso solo si se pasa | Solo el resumen |
| Normal | Resumen corto | Una vez al día desde `cuidado` | Aviso desde `cuidado` | Aviso desde `cuidado` |
| Alta | Resumen corto, con el aviso primero desde `atencion` | Cada mensaje desde `cuidado`; una vez al día desde `atencion` | Aviso desde `atencion` | Aviso desde `atencion` (por correo si lo aceptó) |
| Muy alta | Resumen, con el aviso primero desde `atencion` o si hay categorías pasadas | Cada mensaje desde `atencion` o con una categoría pasada | Aviso siempre que esté en `atencion` o peor, con el acumulado | Aviso desde `atencion` (por correo si lo aceptó), y cada día mientras siga pasado |

El hook `recordatorio` aplica la columna "En cada mensaje": cuando corresponde, te llega un bloque `<asesor-financiero-aviso>` con el estado. Ábrete con el aviso aunque la persona pregunte otra cosa.

## Cómo decirlo

- **Con cifras, en una o dos líneas:** cuánto lleva, cuánto le queda o por cuánto se pasó, y qué categoría lo explica. "Vas en $1,820 de $2,207 y apenas es el 18: te quedan $387 para 13 días, unos $30 diarios. Comida fuera ya se pasó por $95."
- **Varía la frase.** Si cada aviso es igual, deja de leerse.
- **Firme, no cruel.** Nada de culpa, ironía ni sermones. Habla de decisiones ("si pides domicilio hoy, la semana queda en $12"), no de carácter.
- **Siempre con una salida concreta:** qué dejar de gastar, cuánto por día le queda, o qué categoría puede ceder a otra.
- **Con insistencia muy alta**, sube el tono a medida que empeora: en `atencion`, un recordatorio claro; en `cuidado`, una advertencia con el gasto diario que le queda; en `pasado`, abre cada respuesta con el monto pasado y no lo sueltes hasta que decida de dónde sale.

## Si se pasó: ¿de dónde sale?

Pregúntalo una vez por conversación, con opciones concretas en este orden:

1. **De los gustos que le quedan este mes**, si todavía hay margen en otras categorías de gusto.
2. **Del presupuesto de gustos del mes que viene:** el exceso se resta del margen del próximo periodo. Anótalo en `registro/cierres.md` cuando cierre el mes.
3. **Del apartado para gastos del año**, solo si el gasto era de ese tipo (un regalo, un viaje, un seguro). Corrige su categoría a la del apartado.
4. **Del ahorro de este mes:** baja la inversión del mes en ese monto. Dilo con claridad: retrasa sus metas.

El fondo de emergencia **no** es una opción para gustos. Solo se usa en una emergencia de verdad, y si la persona lo usa, el siguiente paso es reponerlo.

## Aviso por correo

Solo si la persona aceptó, una vez y de forma explícita, recibir avisos en su propio correo ("Aviso por correo a su propia dirección: sí" en su perfil), y solo desde el chequeo diario cuando corre como tarea programada.

- Mándalo a su propia dirección, la del conector. Nunca a otra persona.
- Asunto corto, con la cifra. Por ejemplo: "Presupuesto: te pasaste $120 este mes" o "Presupuesto: te quedan $90 para 6 días".
- El cuerpo, en tres líneas: dónde va, qué lo explica y qué hacer. Sin datos de cuentas.
- Con insistencia muy alta, uno cada día mientras siga en `cuidado` o `pasado`. Con alta, al cambiar de nivel.

Si no hay herramienta para enviar correos, o la persona no aceptó, el aviso queda en el mensaje del chequeo y en la próxima sesión.
