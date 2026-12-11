# Gráfico de gastos en 5 grupos — diseño corto

Aprobado en el chat el 2026-12-10 ("Sí, ármalo").

## Para qué

Ver de un vistazo en qué se va la plata, sin leer 16 categorías. La persona pidió 5 grupos "que tengan sentido" y dejó la elección en nuestras manos.

## Los 5 grupos (orden fijo)

| id | nombre | color | palabras que lo adivinan (en id o nombre de la categoría) |
|---|---|---|---|
| `transporte` | Carro y transporte | `#c282d0` | carro, auto, moto, transporte, gasolina, combustible, uber, taxi, bus, metro, parqueadero, parqueo, parking, peaje, vehículo |
| `comida` | Comida | `#8cac4b` | mercado, comida, supermercado, restaurante, domicilio, almuerzo, café, víveres, despensa |
| `casa` | Casa y familia | `#ba6826` | casa, hogar, arriendo, alquiler, renta, hipoteca, vivienda, servicios, luz, agua, internet, celular, teléfono, colegio, escuela, estudio, universidad, educación, salud, médico, medicina, farmacia, cuidado, mascota, compartido, familia, hijo, hermano, seguro |
| `gustos` | Gustos | `#9e8fe9` | compras, ropa, salidas, entretenimiento, suscripción, streaming, gustos, ocio, cuotas, gimnasio, juegos, viajes |
| `otros` | Gastos del año y otros | `#0fb89a` | todo lo demás (gastos del año, efectivo, tarjetas, otros…) |

- Si una categoría tiene `grupo` válido guardado, manda ese. Si no, se adivina por las palabras, en el orden comida → transporte → casa → gustos; sin coincidencia, `otros`.
- Gastos en una categoría que ya no está en el presupuesto se adivinan por su id.
- Con las categorías de Steven queda: Carro y transporte = Préstamo del carro, Transporte; Comida = Mercado, Comida fuera y domicilios; Casa y familia = Internet y celular, Compartidos con Maria, Colegio del hermano, Cuidado personal/mascotas/salud; Gustos = Ropa y compras, Salidas, Suscripciones, Cuotas Apple Store; Otros = Gastos del año, Efectivo, Otros sin identificar, Tarjetas sin detalle.

## Dónde y cómo

- **Hoy**: tarjeta "En qué se te va" antes de "Por categoría", con lo de este mes (montos del mes).
- **Historial**: tarjeta "En qué se te fue" junto a la gráfica; sigue el período elegido con la misma regla del total (sin el mes en curso si hay otros) y muestra el **promedio al mes**.
- Forma: una barra horizontal partida (100 %), segmentos en el orden fijo de la tabla, 2 px de separación, extremos redondeados; un grupo en 0 no aparece en la barra. Debajo, una fila por grupo en el mismo orden: muestra de color, nombre, categorías que tiene (pequeño), monto y porcentaje. Los grupos en 0 se ven atenuados.
- Pasar el dedo o el mouse por un segmento o una fila resalta ese grupo en los dos lados.
- Montos negativos (reembolsos) cuentan en el monto del grupo; el porcentaje usa solo grupos con monto positivo.
- Sin gastos: "Todavía no hay gastos en este período."
- **Más**: cada categoría tiene un selector "Grupo" que guarda `grupo` en la categoría.

## Colores

Validados con el validador de dataviz sobre la tarjeta `#17537f`, modo oscuro, en el orden fijo: banda de luz, croma, CVD vecinos ΔE ≥ 9.4, visión normal ≥ 17.9. También los vecinos a dos pasos (cuando un grupo está en 0): CVD ≥ 14.1. Contraste bajo 3:1 en tres colores: lo alivian las filas con nombre y monto (vista de tabla). Ninguno es rojo ni amarillo, que la app reserva para "te pasaste" y "cerca del límite". Con todos los pares a la vez ninguna combinación de 5 pasa, por eso el orden es fijo.

## Fuera de alcance

El asesor del chat no escribe `grupo` todavía; la app lo adivina. Sin gráfico por grupo mes a mes.

## Lo que decide quien construye

Markup y nombres de clases, el icono, textos de apoyo cortos.
