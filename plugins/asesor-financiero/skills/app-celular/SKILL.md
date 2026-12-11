---
name: app-celular
description: Publica en la cuenta de Claude de la persona su propia app del celular ("Mi mes de gastos") con su presupuesto ya cargado, para anotar gastos, ver cuánto puede gastar hoy y cerrar sus días desde el teléfono. Úsala cuando la persona quiera la app en su celular ("quiero la app", "¿hay app?", "pásame la app", "instálame la app del celular"), cuando la skill presupuesto la ofrezca al terminar y la persona diga que sí, o cuando quiera actualizar la app que ya tiene.
allowed-tools:
  - Bash(python3 "${CLAUDE_SKILL_DIR}/scripts/presupuesto-a-app.py" *)
  - Bash(python3 ${CLAUDE_SKILL_DIR}/scripts/presupuesto-a-app.py *)
  - Bash(cp -R "${CLAUDE_SKILL_DIR}/../../app" *)
---

# La app del celular, propia

Cada persona tiene **su propia** app, publicada en **su** cuenta de Claude: sus gastos quedan en su cuenta y nadie más los ve. La app de otra persona no sirve: quien abre la de otro solo ve "Esta app es personal". Por eso este paso la publica de nuevo para cada quien, con su presupuesto.

La app no hace preguntas: las preguntas y el presupuesto salen de este chat. La app los recibe y desde ahí la persona anota y ajusta (en **Más**).

La **carpeta de datos** te la indica el bloque `<asesor-financiero>` del inicio de sesión. Si no lo tienes, usa `mis-finanzas/` dentro de la carpeta de trabajo.

## 1. Antes de empezar

1. **Presupuesto.** Tienen que existir `perfil.md` y `limites.csv` en la carpeta de datos. Si falta alguno, dile que primero armen el presupuesto y usa la skill `asesor-financiero:presupuesto` (o `asesor-financiero:bienvenida` si no hay perfil). Vuelve aquí al terminar.
2. **Herramientas de artefactos.** Necesitas `publish_files`, `declare_capabilities` y `db_write` (las herramientas de *artifacts* de Claude). Si no las tienes, dilo en dos líneas: la app se crea desde la app de escritorio de Claude o Claude Code con los *artifacts* activados; mientras tanto, todo lo de la app se puede hacer en este chat (anotar gastos, cuánto le queda, el chequeo diario). No sigas.
3. **¿Ya tiene app?** Si el perfil dice `App del celular: sí (<enlace>)`, pregunta si quiere actualizar esa misma app (sección 6) o crear otra. Si actualiza, no crees una nueva: sus gastos viven en la que ya tiene.

## 2. Una sola pregunta

Lee `limites.csv`. Para las filas de tipo `fijo` o `cuota`, pregunta en **un solo mensaje** qué día del mes paga cada una, para que la app las anote sola ese día:

> Para que la app anote sola tus pagos fijos, ¿qué día del mes pagas cada uno? Arriendo, Servicios, Internet y celular, Tarjeta de crédito, Streaming. Si no sabes alguno, déjalo; lo agregas después en Más.

## 3. Armar el presupuesto de la app

Corre el script con los datos del perfil:

```bash
python3 "${CLAUDE_SKILL_DIR}/scripts/presupuesto-a-app.py" "<carpeta de datos>/limites.csv" \
  --moneda COP --hoy AAAA-MM-DD --insistencia "alta" \
  --sueldo "3200000;quincenal;15,30" \
  --dias-fijos "Arriendo=5;Servicios=10;Internet y celular=12"
```

- `--moneda`: el código de "Moneda" en el perfil (de `COP ($)`, `COP`).
- `--hoy`: la fecha de hoy.
- `--insistencia`: "Insistencia de los avisos" del perfil, tal cual.
- `--sueldo`: "Ingreso neto mensual" (solo el número, sin puntos ni símbolos), "Frecuencia de pago" y "Días de pago" (separados por coma). Si el ingreso es variable o no tiene días de pago, no lo pases. Si le pagan cada dos semanas o cada semana, tampoco: dile que lo agregue en **Más → Sueldos** con la fecha de un pago real.
- `--dias-fijos`: lo que respondió en la sección 2, con el nombre exacto de cada categoría.

El script escribe el presupuesto en JSON. Guárdalo para la sección 5.

## 4. Publicar la app

1. Copia la app a la carpeta de datos, para publicarla desde la carpeta de trabajo:
   `cp -R "${CLAUDE_SKILL_DIR}/../../app" "<carpeta de datos>/app"` (si ya existe esa carpeta, bórrala antes).
2. **Lee cada archivo** de `<carpeta de datos>/app/` antes de publicarlo (lo exige la herramienta): `index.html`, `estilos.css`, todos los de `logica/` y todos los de `ui/`.
3. `publish_files` sin `slug` (una app nueva, privada para la persona): título `Mi mes de gastos`, icono `wallet`, y cada archivo con `as` igual a su ruta dentro de `app/` (`index.html`, `logica/calculos.js`, `ui/hoy.js`…) y `path` su ruta absoluta.
4. `declare_capabilities` con el `slug` y la versión que devolvió la publicación, y exactamente esta declaración:

```json
{"db":{"rules":[{"path":"config","read":"owner","write":"owner"}]},"dictation":{},"sample":{},"ui":{"claims":"all"},"user":{}}
```

## 5. Dejarle su presupuesto

`db_write` con el `slug` y una sola operación: `{"op": "set", "path": "config/presupuesto", "data": <el JSON del script>}`. Si el documento ya existía (la persona volvió a correr este paso antes de abrir la app), primero `db_get` de `config/presupuesto` para su versión y pásala como `ifVersion`.

La primera vez que abra la app verá **"Tu asesor te dejó tu presupuesto"** con sus categorías y el botón **Empezar**. Al tocarlo, la app lo guarda en su espacio privado y borra esa copia.

## 6. Actualizar una app que ya tiene

Con el `slug` de su enlace: `get_artifact` (versión y con quién está compartida), `list_files`, copia y lee los archivos como en la sección 4, y `publish_files` con `mode: "replace"`, la `base_version` y, si `read` no es `owner`, `shared_live`. No vuelvas a escribir `config/presupuesto`: sus datos están en la app y no cambian. Si quiere otro presupuesto, que lo ajuste en **Más**.

## 7. Entregarla

Dale el enlace y dile cómo tenerla en el teléfono, en pocas líneas:

- Abre el enlace en el celular (Safari en iPhone, Chrome en Android) con su cuenta de Claude iniciada.
- iPhone: **Compartir → Agregar a pantalla de inicio**. Android: **⋮ → Agregar a la pantalla principal**. Queda como un ícono más.
- La primera vez: **Empezar** con el presupuesto que le dejaste.
- Es personal: si otra persona la quiere, que instale el asesor y haga su propia app; un enlace a la suya no le sirve.

Después, en `perfil.md`, cambia la línea a `- App del celular: sí (<enlace>)` y anota en "Historial de cambios": `AAAA-MM-DD: app del celular publicada.`
