# Asesor financiero personal

Un plugin para Claude que funciona como asesor financiero personal en español, para personas de cualquier país.

La primera vez que alguien abre una sesión con el plugin instalado, Claude le da la bienvenida y le ofrece dos caminos para conocer su situación (país, ingresos, hogar, gastos, deudas, ahorros y metas):

- **Compartir sus extractos** del banco y de sus tarjetas de crédito de los últimos 5 meses (PDF, Excel, CSV o fotos). Claude clasifica cada movimiento, calcula cuánto le entra y cuánto gasta al mes por categoría, y solo pregunta lo que los extractos no responden (unas 6 preguntas).
- **Responder un cuestionario corto**: 11 preguntas, entre 5 y 7 minutos, con números aproximados.

Con eso guarda un perfil y le entrega su presupuesto del mes:

- cómo repartir su ingreso en porcentajes (necesidades, gastos anuales, gustos, ahorro e inversión);
- cuánto puede gastar en el mes, cuánto le queda para el día a día y el límite de cada categoría;
- cuánto ahorrar o invertir cada mes y en qué orden: fondo de emergencia, deudas caras, metas y fondos indexados.

Después lleva el **seguimiento diario**: registra lo que gasta (leyendo las alertas que el banco manda al correo, con lo que la persona cuente en el chat o con capturas de las notificaciones) y le dice en cualquier momento cuánto lleva gastado en el mes y cuánto le queda, por semana y por categoría. Cuando se acerca al límite o se pasa, le avisa con la insistencia que ella eligió, desde un aviso suave hasta "no me dejes en paz". Si quiere, cada noche a la hora que elija (por ejemplo, a las 9) le hace el **chequeo diario**: qué gastó ese día y si le entró dinero.

En las sesiones siguientes no repite el cuestionario: carga el perfil, el presupuesto y cómo va el mes. Si el perfil tiene más de 90 días, ofrece actualizarlo.

## Qué incluye (versión 0.4)

| Pieza | Qué hace |
|---|---|
| Aviso de inicio de sesión | Revisa si la persona es nueva, si dejó el cuestionario a medias o si ya tiene perfil, y se lo dice a Claude para que actúe en consecuencia. Si ya tiene perfil, le pasa también cómo va el mes. |
| Aviso antes de cada mensaje | Si la persona va cerca o por encima de su presupuesto, le pide a Claude que abra su respuesta con un aviso, tantas veces como indique la insistencia que eligió. Si le faltan días por registrar en el chequeo diario, le recuerda cuántos son (una vez al día, y otra cuando pasa la hora del chequeo). |
| Permiso de las calculadoras | Antes de cada comando de terminal, revisa si es una de las tres calculadoras del plugin, escrita tal cual y sin nada encadenado (`;`, `&&`, `|`, redirecciones, sustituciones ni comodines). Si lo es, la aprueba sin preguntarle a la persona; con cualquier otro comando no hace nada y Claude Code pide permiso como siempre. Hace falta porque el permiso que da una skill solo vale en el turno en que se carga. Las calculadoras solo leen archivos. |
| Skill `bienvenida` | Ofrece los dos caminos, conduce las preguntas una a la vez, adapta los términos al país, guarda el avance y escribe el perfil. También sirve para actualizarlo. |
| Skill `extractos` | Lee los extractos, anota cada movimiento en `movimientos.csv`, los suma con una calculadora incluida (un script de `bash` y `awk`) y guarda el resumen por mes y por categoría. También sirve después, con extractos nuevos. |
| Skill `presupuesto` | Calcula el reparto, los límites y el plan de ahorro e inversión, y los guarda. |
| Skill `registro` | El seguimiento diario: anota gastos e ingresos (alertas del banco por correo, chat o capturas), calcula cuánto lleva y cuánto le queda con una calculadora incluida, da los avisos y cierra cada mes, cuadrándolo con el extracto. |
| Skill `app-celular` | Publica en la cuenta de Claude de la persona su propia app del celular, con su presupuesto ya cargado (categorías, pagos fijos, sueldo y avisos) y los datos de su pestaña Ayuda (ahorro, deudas, hogar y perfil de inversión), y le explica cómo dejarla en la pantalla de inicio. Necesita las herramientas de *artifacts* de Claude (app de escritorio o Claude Code). Lleva una copia de la app en `app/`. |
| Skill `chequeo-diario` | Una vez al día, a la hora que la persona elija y en la zona horaria de su ciudad, le pregunta qué gastó y si le entró dinero, lo anota y le dice cómo va. Lleva la cuenta de todos los días que faltan por registrar y se los sigue pidiendo hasta completarlos. Lo configura, lo programa como tarea diaria cuando la app lo permite, y lo cambia o lo pausa. |

**Sobre el "tiempo real":** el asesor no vigila la cuenta todo el tiempo. Actualiza el registro cuando la persona abre una sesión, cuando cuenta un gasto o comparte una captura, y en el chequeo diario.

**Sobre el chequeo diario:** para que el mensaje llegue solo a la hora elegida, la app tiene que poder programar tareas que corran aunque la conversación esté cerrada (la app de escritorio tiene tareas programadas). En Claude Code, lo programado solo dura mientras la sesión siga abierta. Siempre hay un respaldo: si a esa hora no hay nada abierto, el asesor hace el chequeo apenas la persona abre una sesión. Ningún día se olvida: el asesor lleva la cuenta de todos los días sin registrar y se los recuerda con el número exacto en cada sesión y una vez al día. Si faltan pocos, pregunta por ellos; si ya es una semana o más, pide lo mínimo para cubrirlos (capturas de movimientos o el extracto, y un total de efectivo). Para leer las alertas del banco hace falta que el banco las mande al correo y que ese correo esté conectado a Claude (Gmail, Outlook u otro conector).

Por venir: seguimiento de la inversión.

## Instalación

**Claude Code:** para probarlo en una sola sesión, desde la carpeta donde quieras guardar tus finanzas:

```bash
claude --plugin-dir ruta/a/asesor-financiero        # la carpeta del plugin
claude --plugin-dir ruta/a/asesor-financiero.zip    # o el .zip (Claude Code no reconoce la extensión .plugin)
```

Para instalarlo de forma permanente desde GitHub, abre una terminal en tu carpeta de finanzas y escribe:

```bash
claude plugin marketplace add stevenmurillo11/asesor-financiero-y-control-de-finnzas-
claude plugin install asesor-financiero@asesor-financiero --scope project
```

`--scope project` lo instala **solo en esa carpeta**. Si lo instalas para todas las carpetas, el cuestionario aparecería en cualquier proyecto que abras. Dentro de Claude Code también funciona `/plugin marketplace add stevenmurillo11/asesor-financiero-y-control-de-finnzas-` y luego `/plugin install asesor-financiero@asesor-financiero`: cuando pregunte dónde instalarlo, elige el proyecto, no tu usuario.

**App de Claude (Cowork):** sube el archivo `asesor-financiero.plugin` desde la configuración de plugins de la app. Ese archivo no está en el repositorio: se descarga de la sección *Releases* de GitHub, o se arma así: comprime en un `.zip` **el contenido** de la carpeta `plugins/asesor-financiero` (que `.claude-plugin`, `hooks` y `skills` queden en la raíz del zip, no dentro de otra carpeta) y cámbiale la extensión a `.plugin`.

**Requisitos:** los avisos y las calculadoras usan `bash` y `awk`, que ya vienen en macOS y Linux. En Windows los da Git for Windows, que Claude Code ya necesita. Sin ellos, las skills siguen funcionando: la persona solo tiene que escribir "empecemos el cuestionario" o "¿cómo voy?", y las cuentas se hacen sin la calculadora. Para leer las alertas del banco, un conector de correo.

## Dónde quedan los datos

El perfil, el presupuesto y el registro se guardan **en el computador de la persona**, en la carpeta `mis-finanzas/` dentro de la carpeta donde trabaja con Claude, en archivos de texto que puede abrir, revisar o borrar. Lo que comparte en la conversación (extractos y capturas incluidos) Claude lo procesa en la nube como cualquier mensaje, y la app guarda una copia de la conversación (Claude Code, en `~/.claude/projects/`). El asesor lo dice así en la bienvenida, sin prometer de más.

Archivos de `mis-finanzas/`:

- `perfil.md`: sus respuestas.
- `perfil-borrador.md`: el avance de un cuestionario a medias.
- `presupuesto.md`: su presupuesto vigente.
- `extractos/` y `capturas/`: los originales que comparta, si los guarda ahí. Traen números de cuenta y nombres completos: el asesor le recomienda borrarlos después del análisis.
- `.gitignore`: para que la carpeta nunca se suba a git por accidente.
- `movimientos.csv`: cada movimiento de los extractos, clasificado. Se abre con Excel.
- `resumen-extractos.md`: cuánto entró y salió cada mes, por categoría.
- `limites.csv`: los límites del presupuesto, para el seguimiento diario.
- `registro/`: un archivo por mes con lo que gastó y recibió (se abre con Excel), cuándo se leyeron las alertas del banco por última vez, los días en que se hizo el chequeo diario y el cierre de cada mes.

Lo ideal es tener una carpeta dedicada (por ejemplo, "Mis finanzas") que **no** se sincronice con iCloud, OneDrive, Dropbox o Google Drive, y abrir siempre ahí las sesiones del asesor. Si la carpeta de trabajo parece sincronizada, el asesor lo avisa en la bienvenida. Para empezar de cero basta con borrar la carpeta `mis-finanzas/`.

¿Por qué ahí y no en la carpeta interna de datos del plugin? Porque Claude Code trata todo lo que está dentro de `~/.claude` como sensible y pediría permiso con una advertencia cada vez que se guarda el perfil.

El plugin nunca pide contraseñas ni claves, y no guarda números de cuenta o tarjeta, documentos ni direcciones aunque aparezcan en los extractos o en los correos. Del correo solo lee las alertas del banco y guarda una fila por movimiento, no el texto del mensaje. Nunca hace pagos ni transferencias.

## Aviso

Las recomendaciones son orientación educativa general y no reemplazan a un asesor financiero certificado. En muchos países, la asesoría de inversión personalizada requiere licencia. Por eso el plugin explica principios (fondos indexados de bajo costo, diversificación, costos, horizonte) y no recomienda productos ni marcas concretas.
