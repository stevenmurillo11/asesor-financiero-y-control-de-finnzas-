# Asesor financiero personal

Un plugin para Claude que funciona como asesor financiero personal en español, para personas de cualquier país.

La primera vez que alguien abre una sesión con el plugin instalado, Claude le da la bienvenida y le ofrece dos caminos para conocer su situación (país, ingresos, hogar, gastos, deudas, ahorros y metas):

- **Compartir sus extractos** del banco y de sus tarjetas de crédito de los últimos 5 meses (PDF, Excel, CSV o fotos). Claude clasifica cada movimiento, calcula cuánto le entra y cuánto gasta al mes por categoría, y solo pregunta lo que los extractos no responden (unas 6 preguntas).
- **Responder un cuestionario corto**: 11 preguntas, entre 5 y 7 minutos, con números aproximados.

Con eso guarda un perfil y le entrega su presupuesto del mes:

- cómo repartir su ingreso en porcentajes (necesidades, gastos anuales, gustos, ahorro e inversión);
- cuánto puede gastar en el mes, cuánto le queda para el día a día y el límite de cada categoría;
- cuánto ahorrar o invertir cada mes y en qué orden: fondo de emergencia, deudas caras, metas y fondos indexados.

En las sesiones siguientes no repite el cuestionario: carga el perfil y el presupuesto y, si el perfil tiene más de 90 días, ofrece actualizarlo.

## Qué incluye (versión 0.2)

| Pieza | Qué hace |
|---|---|
| Aviso de inicio de sesión | Revisa si la persona es nueva, si dejó el cuestionario a medias o si ya tiene perfil, y se lo dice a Claude para que actúe en consecuencia. |
| Skill `bienvenida` | Ofrece los dos caminos, conduce las preguntas una a la vez, adapta los términos al país, guarda el avance y escribe el perfil. También sirve para actualizarlo. |
| Skill `extractos` | Lee los extractos, anota cada movimiento en `movimientos.csv`, los suma con una calculadora incluida (un script de `bash` y `awk`) y guarda el resumen por mes y por categoría. También sirve después, con extractos nuevos. |
| Skill `presupuesto` | Calcula el reparto, los límites y el plan de ahorro e inversión, y los guarda. |

Por venir: registro de gastos del día a día (con los correos del banco o anotándolos a mano), avisos insistentes al pasarse del presupuesto y seguimiento de la inversión.

## Instalación

**Claude Code:** para probarlo en una sola sesión, desde la carpeta donde quieras guardar tus finanzas:

```bash
claude --plugin-dir ruta/a/asesor-financiero        # la carpeta del plugin
claude --plugin-dir ruta/a/asesor-financiero.zip    # o el .zip (Claude Code no reconoce la extensión .plugin)
```

Para instalarlo de forma permanente desde GitHub, abre una terminal en tu carpeta de finanzas y escribe:

```bash
claude plugin marketplace add imWonder11/asesor-financiero
claude plugin install asesor-financiero@asesor-financiero --scope project
```

`--scope project` lo instala **solo en esa carpeta**. Si lo instalas para todas las carpetas, el cuestionario aparecería en cualquier proyecto que abras. Dentro de Claude Code también funciona `/plugin marketplace add imWonder11/asesor-financiero` y luego `/plugin install asesor-financiero@asesor-financiero`.

**App de Claude (Cowork):** sube el archivo `asesor-financiero.plugin` desde la configuración de plugins de la app.

**Requisitos:** el aviso de inicio de sesión usa `bash`, que ya viene en macOS y Linux. En Windows lo da Git for Windows, que Claude Code ya necesita. Sin `bash`, las skills siguen funcionando: la persona solo tiene que escribir "empecemos el cuestionario".

## Dónde quedan los datos

Todo se guarda **en el computador de la persona**, en la carpeta `mis-finanzas/` dentro de la carpeta donde trabaja con Claude, en archivos de texto que puede abrir, revisar o borrar:

- `perfil.md`: sus respuestas.
- `perfil-borrador.md`: el avance de un cuestionario a medias.
- `presupuesto.md`: su presupuesto vigente.
- `extractos/`: los extractos que comparta, si los guarda ahí. Puede borrarlos después del análisis.
- `movimientos.csv`: cada movimiento de los extractos, clasificado. Se abre con Excel.
- `resumen-extractos.md`: cuánto entró y salió cada mes, por categoría.

Lo ideal es tener una carpeta dedicada (por ejemplo, "Mis finanzas") y abrir siempre ahí las sesiones del asesor. Para empezar de cero basta con borrar la carpeta `mis-finanzas/`.

¿Por qué ahí y no en la carpeta interna de datos del plugin? Porque Claude Code trata todo lo que está dentro de `~/.claude` como sensible y pediría permiso con una advertencia cada vez que se guarda el perfil.

El plugin nunca pide contraseñas ni claves, y no guarda números de cuenta o tarjeta, documentos ni direcciones aunque aparezcan en los extractos.

## Aviso

Las recomendaciones son orientación educativa general y no reemplazan a un asesor financiero certificado. En muchos países, la asesoría de inversión personalizada requiere licencia. Por eso el plugin explica principios (fondos indexados de bajo costo, diversificación, costos, horizonte) y no recomienda productos ni marcas concretas.
