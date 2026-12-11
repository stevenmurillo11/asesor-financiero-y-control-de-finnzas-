# Una app propia para cada persona, y avisos rojos solo cuando importa — diseño

Fecha: 2026-12-10 · Estado: aprobado por la persona dueña en la conversación · Tamaño: cambio mediano sobre `app/` y el plugin

## Para qué

La persona dueña compartió su app con alguien y no le funcionó: no le hizo preguntas, no dejaba hacer nada y se veía rota. La causa es que la app vive en la cuenta de Claude de la dueña: quien la abre con el enlace público no tiene usuario (`user` es `null`) y quien recibe una invitación solo tiene nivel `view`, que no deja escribir ni en su propio espacio privado. Las preguntas viven en el plugin del chat, no en la app.

Además, la pantalla roja salta por centavos: un préstamo de $943.02 contra un límite de $943 la dispara.

**Éxito:**
- Cualquier persona que instale el plugin termina con su propia app en su cuenta, con su presupuesto cargado, y la abre en el celular.
- Quien abre la app de otra persona ve un aviso claro, no una pantalla rota.
- El rojo (pantalla, franja, número grande, barra) solo aparece si el exceso pasa de $25 (o su equivalente en la moneda).

**No es:** que la app haga las preguntas por su cuenta (las sigue haciendo el plugin en el chat); ni cambiar el aviso del chat; ni compartir una sola app entre varias personas.

**Sería un fracaso aunque funcione:** que los datos de la dueña queden a la vista de otro; que la app de la dueña pierda datos al actualizarse; que el presupuesto que dejó el asesor se cargue dos veces o pise uno que la persona ya ajustó.

## Enfoques

- **A. Cada persona con su copia (elegido):** el plugin publica la app en la cuenta de la persona y le deja su presupuesto. Sus datos quedan en su cuenta.
- B. Una sola app compartida: no funciona en un plan personal (las personas de fuera solo leen) y mezclaría a varias personas en la app de la dueña. Descartado.
- C. Explicar cómo copiar la app a mano: frágil y largo para alguien que no programa. Descartado.

## 1. Tolerancia del aviso rojo

- `tolerancia = config.toleranciaAviso` si es un número ≥ 0; si no, `25 × unidad` de la moneda (`Dinero.infoMoneda`): USD/EUR/PEN 25, MXN/DOP/UYU 250, COP/ARS/CLP 25.000. Sin pantalla para cambiarla.
- `Ritmo.avisos({..., tolerancia})`: una fila pasada de su límite por **más** de la tolerancia es `pasado`. Pasada por la tolerancia o menos: si es de día a día, `alerta` (franja ámbar "Vas en el 100%…"); si es fija, nada. Sin `tolerancia`, vale 0 (como hoy).
- Lo mismo para el resto del rojo de Hoy: el número grande solo se pinta rojo si lo que se pasó el día a día supera la tolerancia (el texto sigue diciendo la verdad: "Te pasaste este mes −$0,20"); la barra de una categoría es roja solo si su exceso supera la tolerancia (si no, ámbar). La hoja "+" ya usa `Ritmo.avisos`, así que la sigue.
- El Historial no cambia: cuenta meses cerrados, no avisa.

## 2. Pantalla "Esta app es personal"

Se muestra en lugar de toda la app (se esconden Hoy, Historial, Más, la barra de abajo y el botón +) cuando:
- no hay `db` o no hay usuario (`user` nulo o sin `id()`), o
- quien la abre no es la dueña (`isOwner()` falso) y `can("data.write") === false`.

Texto: "Esta app es personal. Guarda el presupuesto y los gastos de quien la creó, y solo esa persona puede usarla. Para tener la tuya, instala el Asesor financiero en Claude (en el computador): te hace unas preguntas, arma tu presupuesto y te deja tu propia app." Con el enlace al repositorio de GitHub. `null` (no sabe) no la muestra: deciden las escrituras.

Los mensajes de "sin conexión" que ya existen (tardan en llegar, sin permiso de lectura) siguen igual.

## 3. Presupuesto que deja el asesor

- El plugin escribe un documento compartido `config/presupuesto` (regla `config`: solo la dueña lee y escribe) con `{moneda, categorias, fijos, ingresos, insistencia, inicio, origen: "asesor"}`.
- Al abrir, si no hay configuración privada y existe `config/presupuesto`, Hoy muestra: "Tu asesor te dejó tu presupuesto" con las categorías y sus límites, y el botón **Empezar**. Empezar normaliza con `Migracion.configNueva` (clase, país, unidad, versión 2), lo guarda en el espacio privado y borra el compartido. Si guardar falla, no borra nada y lo dice.
- Si ya hay configuración privada, el compartido se ignora (no pisa ajustes).
- Sin configuración privada ni compartida, queda lo de hoy (presupuesto de ejemplo).

## 4. Paso nuevo del plugin: `app-celular`

- Una copia de la app vive en `plugins/asesor-financiero/app/` (solo lo que se publica: `index.html`, `estilos.css`, `logica/`, `ui/`). La pone ahí `app/herramientas/copiar-al-plugin.sh`; `pruebas/todas.sh` falla si la copia no es igual.
- `skills/app-celular/scripts/presupuesto-a-app.py` arma el documento desde `limites.csv` y los datos del perfil que la skill le pasa (moneda, insistencia, sueldo, días de los fijos, fecha de hoy). Reglas: `variable` → día a día; `fijo`, `cuota` y `anual` → fijo; ids sin tildes; montos según `# miles=`; insistencia `suave`/`normal`/`alta`/`muy alta` → `suave`/`normal`/`normal`/`muy`; sueldo mensual o quincenal (en quincenal, la mitad en cada día); cada dos semanas o semanal no se cargan (se agregan en Más con la fecha de un pago real). Un fijo sin día no se carga como pago fijo (su categoría sí).
- La skill: comprueba que hay presupuesto (si no, lo hace primero); comprueba que tiene las herramientas de artefactos (si no, explica que la app necesita la app de escritorio de Claude o Claude Code con artefactos y sigue en el chat); pregunta en un solo mensaje el día de cada pago fijo; lee y publica los archivos; declara las capacidades (`db` con la regla `config`, `dictation`, `sample`, `ui` con `claims: "all"`, `user`); escribe `config/presupuesto`; da el enlace y cómo abrirlo en el celular; marca `App del celular: sí` en el perfil.
- La skill `presupuesto` ofrece este paso al terminar.

## 5. La app de la dueña

Se vuelve a publicar con 1, 2 y 3. Sus datos privados no cambian; su `config/presupuesto` viejo (si existe) no se toca porque ya tiene configuración privada.

## Decisiones de quien construye

- La tolerancia es "más de 25", no "25 o más": $25,00 justos no son rojo.
- La pantalla de "app personal" no se basa en errores de escritura, solo en lo que dice `user` al abrir.
- `migracion.js` se carga en la página para usar `configNueva`.
