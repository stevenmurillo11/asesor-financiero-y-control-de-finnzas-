# Estilo "mar" para la app del celular — diseño

Fecha: 2026-12-10 · Estado: aprobado por la persona dueña en la conversación ("Sí al estilo") · Tamaño: cambio de estilo sobre `app/`

## Para qué

La persona quiere que su app se vea como la app de iPhone **Tides Near Me**. Lo que define ese estilo:
- un fondo azul océano profundo;
- tarjetas azules apiladas;
- cifras grandes, blancas y de trazo fino, con una etiqueta corta en mayúsculas encima y una línea pequeña debajo;
- títulos de sección centrados en mayúsculas con un ícono;
- tablas con filas alternas;
- barras finas;
- una curva blanca suave con puntos.

Se copia el estilo, no la marca: nada de su nombre, su logo ni sus íconos.

**Éxito:** al abrir la app en el teléfono se siente de la misma familia que Tides Near Me, y todo sigue igual de fácil de leer y usar.

**No es:** cambiar qué hace la app, sus textos o sus pantallas. Tampoco es agregar pantallas nuevas.

**Sería un fracaso aunque se vea bien:**
- que algo deje de leerse, por contraste bajo o cifras cortadas;
- que el rojo de "te pasaste" pierda fuerza;
- que la gráfica del Historial pierda lo que hoy dice: entró, salió y quedó por mes.

## Enfoques

- **A. Cambiar los tokens y dar forma de tarjeta con CSS (elegido).** Casi todo el CSS ya usa variables. Se cambian la paleta y la letra, se convierten en tarjetas las secciones que hoy no lo son y se agregan íconos a los títulos con CSS. El HTML casi no cambia, así que las pruebas siguen sirviendo.
- B. Rehacer el HTML de cada pantalla con la estructura de Tides. Se parece más, pero es más riesgo y rompe pruebas sin dar más valor. Descartado.

## Tokens

| Nombre | Valor | Uso |
|---|---|---|
| `--mar` | `#0b2c47` con degradado a `#0f3d63` y `#082338` | fondo de la página |
| `--tarjeta` | `#17537f` | tarjetas |
| `--viva` | `#1f679c` | la tarjeta de la cifra grande (Puedes gastar hoy, Te sobró); se vuelve `#c8363f` cuando la cifra va en rojo |
| `--hondo` | `#11446b` | bandas internas, filas alternas, campos |
| `--tinta` | `#ffffff` | texto |
| `--tinta-2` | `#b6d3ea` | texto secundario |
| `--linea` | `rgba(255,255,255,.14)` | divisores |
| `--sol` | `#f7c948` | "ojo" (alerta, ámbar) y acentos |
| `--agua` | `#5fe0c1` | ingresos, todo bien |
| `--coral` | `#ff6b6b` barras, `#ffb4ac` texto, `#c8363f` fondos | "te pasaste"; cada tono pasa el contraste donde se usa (texto ≥ 4.5:1 sobre tarjeta) |
| `--hoja` | `#134a73` | hojas y diálogos |
| Gráfica | entró `#3aa8dc`, salió `#ee6d4f` sobre `#17537f` | pasan el validador de dataviz; el contraste 2.7:1 de salió se compensa con los nombres directos, la leyenda, el tooltip y la lista Mes a mes |

**Letra:** la del sistema (`-apple-system, "SF Pro Text", system-ui…`), sin Google Fonts.
- Cifras grandes en peso 300 y números tabulares.
- Etiquetas en mayúsculas de 13px, peso 500.
- Títulos de sección en mayúsculas de 15px, peso 600, centrados.

## Pantallas

- **Encabezado:** compacto, con el título en 18px y peso 600 a la izquierda y la fecha a la derecha en `--tinta-2`.
- **Hoy:**
  - Puedes gastar hoy: tarjeta `--tarjeta-viva` centrada, con la etiqueta en mayúsculas, la cifra grande y fina, y la línea de ritmo debajo en `--tinta-2`.
  - Próximos 14 días, Por categoría y Movimientos: tarjetas `--tarjeta` con título centrado e ícono, y filas como tabla (fondo alterno `--hondo`).
  - Barras de categoría de 6px: celeste normal, `--sol` en alerta, `--coral` pasada.
- **Franja:** tarjeta oscura con borde y texto `--sol`. Pasada: fondo coral.
- **Historial:**
  - Los botones de período como las fichas de días de Tides: el elegido en caja clara.
  - El total en tarjeta viva.
  - Gráfica: se mantienen las barras de entró y salió, más finas y con los colores validados, y se agrega encima la **curva de lo que quedó**. Es una línea blanca suave de 2px con anillo del color de la tarjeta, que pasa por el resultado de cada mes en la misma escala (arriba de la línea del cero si sobró, abajo si faltó), con puntos de 8px. Es la curva de mareas de esta app.
  - Mes a mes: tarjeta con filas.
- **Más:** las tarjetas actuales con el mismo trato, y campos de fondo `--hondo` con borde `--linea`.
- **Hojas y diálogos:** fondo `--tarjeta`; botón principal blanco con texto azul profundo; botón secundario translúcido.
- **Barra de abajo:** azul muy profundo translúcido, íconos en `--tinta-2` y el activo en blanco. **Botón +:** blanco con el signo azul profundo.
- **Pantalla de "te pasaste":** coral profundo `#c8363f`, igual de fuerte que hoy.
- `theme-color` `#0b2c47` para que la barra del teléfono combine.

## Decisiones de quien construye

- La curva usa interpolación cúbica monótona (Fritsch–Carlson) para no inventar picos que los datos no tienen. Es una función pura en `logica/curva.js`, con pruebas.
- Siempre oscuro: se quita el modo claro, porque el estilo es el fondo azul.
