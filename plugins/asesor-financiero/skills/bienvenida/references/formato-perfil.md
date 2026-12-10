# Formato del perfil (`perfil.md`)

Usa siempre esta plantilla, con los mismos títulos y nombres de campo. Otras partes del plugin (el inicio de sesión, el presupuesto, el registro diario y el aviso antes de cada mensaje) leen el archivo buscando estos campos.

Reglas:

- Montos en la moneda de la persona, con el formato de su país (por ejemplo, `$ 1.500.000` en Colombia o `$15,000` en México).
- Un dato que no se sabe se escribe `desconocido`; uno que no aplica, `no aplica`. Nunca dejes un campo vacío: un campo vacío no dice si se olvidó o si no aplica.
- Todo lo que fue estimado o supuesto va en la sección "Supuestos".
- Fechas en formato AAAA-MM-DD.
- "Insistencia de los avisos" es una de estas cuatro palabras: `suave`, `normal`, `alta` o `muy alta`. El aviso antes de cada mensaje la lee tal cual.
- "App del celular" es `sí` si la persona usa la app del asesor en su celular para anotar y cerrar sus días; si no, `no`. Con `sí`, el chequeo diario del chat no lleva su propia cuenta de días pendientes: la lleva la app.
- "Fuente de los números" dice de dónde salen las cifras: `respuestas de la persona (estimados)`, o `extractos de AAAA-MM a AAAA-MM (cuentas y tarjetas, sin números) y respuestas de la persona` si compartió extractos. Con extractos, los gastos fijos y variables son promedios mensuales reales y los gastos del año o únicos que aparecieron van en "Gastos anuales o irregulares".

```markdown
# Perfil financiero
<!-- asesor-financiero: perfil v1 -->

- Nombre: Ana
- Creado: 2026-12-10
- Última revisión: 2026-12-10
- Fuente de los números: respuestas de la persona (estimados)

## Ubicación y moneda
- País: Colombia
- Moneda: COP ($)
- Formato de números: punto para miles, coma para decimales

## Ingresos
- Ingreso neto mensual: $ 3.200.000
- Tipo: fijo
- Promedio últimos meses: no aplica
- Mes más bajo: no aplica
- Frecuencia de pago: quincenal
- Días de pago: 15 y 30
- Inicio del mes financiero: día 1
- Otros ingresos mensuales: ninguno

### Ingresos extra del año
| Concepto | Mes | Monto aproximado |
|---|---|---|
| Prima de servicios | junio | $ 1.600.000 |
| Prima de servicios | diciembre | $ 1.600.000 |

## Hogar
- Vive: comparte arriendo con su pareja, mitad y mitad
- Dependientes: ninguno
- Otros ingresos en el hogar: sí (la pareja trabaja)
- Otros aportes al hogar: la pareja paga la mitad de arriendo y servicios

## Gastos fijos mensuales (su parte)
| Concepto | Monto | Tipo |
|---|---|---|
| Arriendo | $ 900.000 | necesidad |
| Servicios | $ 120.000 | necesidad |
| Celular e internet | $ 90.000 | necesidad |
| Streaming | $ 45.000 | gusto |
| **Total fijos** | **$ 1.155.000** | |

## Gastos variables mensuales
| Concepto | Monto | Tipo |
|---|---|---|
| Mercado | $ 450.000 | necesidad |
| Transporte | $ 200.000 | necesidad |
| Comida fuera y domicilios | $ 300.000 | gusto |
| Salidas | $ 200.000 | gusto |
| **Total variables** | **$ 1.150.000** | |

## Gastos anuales o irregulares
| Concepto | Mes | Monto anual |
|---|---|---|
| Regalos de diciembre | diciembre | $ 600.000 |
| SOAT de la moto | marzo | $ 250.000 |
| **Total anual** | | **$ 850.000** |
- Apartado mensual (total ÷ 12): $ 70.833

## Deudas
| Tipo | Saldo | Cuota mensual | Tasa anual | ¿Cara? |
|---|---|---|---|---|
| Tarjeta de crédito (no paga el total) | $ 2.400.000 | $ 250.000 | 28% | sí |
- Total cuotas mensuales: $ 250.000
- Tarjetas que paga completas cada mes: ninguna

## Ahorros e inversiones actuales
| Dónde | Monto | ¿Disponible en una semana? |
|---|---|---|
| Cuenta de ahorros | $ 800.000 | sí |
- Total disponible para emergencias: $ 800.000

## Metas
| Meta | Monto | Plazo | Prioridad |
|---|---|---|---|
| Fondo de emergencia | por calcular | 12 meses | 1 |
| Viaje a Cartagena | $ 2.500.000 | diciembre 2027 | 2 |

## Perfil de inversión
- Experiencia: poca (un CDT hace años)
- Reacción ante caída del 20%: esperaría
- Perfil: moderado
- Plataformas que usa o usaría: la app de su banco
(Si no respondió el bloque D, pon `Perfil: pendiente` y `desconocido` en los demás campos.)

## Preferencias del asesor
- Registro de gastos: alertas del banco por correo (Bancolombia) y lo que cuente en el chat
- Insistencia de los avisos: alta
- Canal preferido: aviso en la sesión
- Aviso por correo a su propia dirección: no
- Chequeo diario: 21:00 (America/Bogota), todos los días
- App del celular: no

## Supuestos
- Comida fuera y salidas estimados a partir de una semana típica (× 4,3).

## Historial de cambios
- 2026-12-10: perfil creado.
```
