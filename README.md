# Asesor financiero para Claude

Un plugin de Claude, en español, que funciona como asesor financiero personal. Cualquier persona puede instalarlo: la primera vez que abre una sesión, Claude lee sus extractos o le hace un cuestionario corto, y con eso le arma el presupuesto del mes.

- **Con extractos:** la persona comparte los extractos del banco y de sus tarjetas de los últimos 5 meses. Claude calcula cuánto le entra y cuánto gasta al mes por categoría, con promedios reales, y solo pregunta lo que los extractos no responden.
- **O con preguntas:** 11 preguntas, una a la vez, entre 5 y 7 minutos. País, ingresos, hogar, gastos, deudas, ahorros y metas. Si la persona lo deja a medias, se retoma donde iba.
- **Presupuesto mensual:** reparte el ingreso en necesidades, gastos del año, gustos y ahorro, con porcentajes que dependen de cuánto le queda libre. Le da un límite de gasto para el mes y para cada semana.
- **Seguimiento diario:** registra lo que gastas leyendo las alertas que tu banco te manda al correo, con lo que le cuentes en el chat o con capturas, y te dice en cualquier momento cuánto llevas y cuánto te queda en el mes. Si te acercas al límite o te pasas, te avisa con la insistencia que elijas.
- **Chequeo diario:** cada noche, a la hora que elijas, te pregunta qué gastaste ese día y si te entró dinero, y te dice cómo vas. Si se te pasan días, no los olvida: te recuerda cuántos faltan hasta que los completes.
- **Ahorro e inversión por etapas:** primero un mini fondo de emergencia, luego las deudas caras, después el fondo completo y las metas, y al final la inversión en fondos indexados.
- **Cualquier país:** usa la moneda y las palabras de cada lugar (quincena, aguinaldo, PTU, pagas extra, prima).

Las recomendaciones de inversión son **orientación educativa** y no reemplazan a un asesor financiero certificado.

## Instalación

En una terminal, desde la carpeta donde quieras guardar tus finanzas:

```bash
claude plugin marketplace add stevenmurillo11/asesor-financiero-y-control-de-finnzas-
claude plugin install asesor-financiero@asesor-financiero --scope project
```

Después abre Claude Code en esa carpeta y escribe "hola". Más opciones, incluida la app de escritorio, en [el README del plugin](plugins/asesor-financiero/README.md).

## Qué hay en este repositorio

| Carpeta | Qué contiene |
|---|---|
| `plugins/asesor-financiero/` | El plugin: los avisos (al iniciar la sesión y antes de cada mensaje) y las skills `bienvenida`, `extractos`, `presupuesto`, `registro`, `chequeo-diario` y `app-celular` (publica tu app del celular en tu cuenta de Claude) |
| `ejemplos/luis/` | El perfil y el presupuesto que el plugin generó para Luis, una persona ficticia de prueba |
| `ejemplos/valeria/` | Extractos ficticios de 5 meses (de un banco inventado) y lo que el plugin generó con ellos: movimientos clasificados, resumen, perfil y presupuesto. Sirven para probar el camino de los extractos sin usar datos reales |
| `demo/` | La demo interactiva: la conversación de Luis paso a paso |
| [`app/`](app/README.md) | La app para el celular: cuánto puedes gastar hoy, días por anotar, gastos por voz o a mano, historial mes a mes, ayuda financiera (a dónde va tu ahorro, cuánto a fondos indexados y dónde recortar), avisos y ajustes |

## Tus datos

Tu perfil, tu presupuesto y tu registro se guardan en tu computador, en la carpeta `mis-finanzas/`, en archivos que puedes abrir o borrar. Lo que anotas en la app del celular se guarda aparte, en tu espacio privado dentro de tu cuenta de Claude: ni quien publicó la app puede verlo. Lo que compartes en la conversación, extractos incluidos, Claude lo procesa en la nube como cualquier mensaje, y la app guarda una copia de la conversación: por eso conviene tapar los números de cuenta antes de compartir, y borrar los extractos originales al terminar. El asesor nunca pide contraseñas ni claves, no copia números de cuenta o tarjeta a sus archivos aunque aparezcan en los extractos o en los correos, y nunca hace pagos ni transferencias. Del correo solo lee las alertas del banco.

No conviene usar una carpeta que se sincronice con iCloud, OneDrive, Dropbox o Google Drive (tus finanzas quedarían también en esa nube). Si la carpeta de trabajo es un repositorio git, `mis-finanzas/` lleva su propio `.gitignore` para que nunca se suba.

## Lo que viene

Seguimiento de la inversión.
