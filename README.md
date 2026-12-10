# Asesor financiero para Claude

Un plugin de Claude, en español, que funciona como asesor financiero personal. Cualquier persona puede instalarlo: la primera vez que abre una sesión, Claude lee sus extractos o le hace un cuestionario corto, y con eso le arma el presupuesto del mes.

- **Con extractos:** la persona comparte los extractos del banco y de sus tarjetas de los últimos 5 meses. Claude calcula cuánto le entra y cuánto gasta al mes por categoría, con promedios reales, y solo pregunta lo que los extractos no responden.
- **O con preguntas:** 11 preguntas, una a la vez, entre 5 y 7 minutos. País, ingresos, hogar, gastos, deudas, ahorros y metas. Si la persona lo deja a medias, se retoma donde iba.
- **Presupuesto mensual:** reparte el ingreso en necesidades, gastos del año, gustos y ahorro, con porcentajes que dependen de cuánto le queda libre. Le da un límite de gasto para el mes y para cada semana.
- **Ahorro e inversión por etapas:** primero un mini fondo de emergencia, luego las deudas caras, después el fondo completo y las metas, y al final la inversión en fondos indexados.
- **Cualquier país:** usa la moneda y las palabras de cada lugar (quincena, aguinaldo, PTU, pagas extra, prima).

Las recomendaciones de inversión son **orientación educativa** y no reemplazan a un asesor financiero certificado.

## Instalación

En una terminal, desde la carpeta donde quieras guardar tus finanzas:

```bash
claude plugin marketplace add imWonder11/asesor-financiero
claude plugin install asesor-financiero@asesor-financiero --scope project
```

Después abre Claude Code en esa carpeta y escribe "hola". Más opciones, incluida la app de escritorio, en [el README del plugin](plugins/asesor-financiero/README.md).

## Qué hay en este repositorio

| Carpeta | Qué contiene |
|---|---|
| `plugins/asesor-financiero/` | El plugin: el aviso de inicio de sesión y las skills `bienvenida`, `extractos` y `presupuesto` |
| `ejemplos/luis/` | El perfil y el presupuesto que el plugin generó para Luis, una persona ficticia de prueba |
| `ejemplos/valeria/` | Extractos ficticios de 5 meses (de un banco inventado) y lo que el plugin generó con ellos: movimientos clasificados, resumen, perfil y presupuesto. Sirven para probar el camino de los extractos sin usar datos reales |
| `demo/` | La demo interactiva: la conversación de Luis paso a paso |

## Tus datos

Todo se guarda en tu computador, en la carpeta `mis-finanzas/`, en archivos que puedes abrir o borrar. El asesor nunca pide contraseñas ni claves, y no guarda números de cuenta o tarjeta aunque aparezcan en los extractos.

## Lo que viene

Registro de gastos del día a día, avisos insistentes cuando te pasas del presupuesto y seguimiento de la inversión.
