# La app en dos idiomas (español e inglés)

**Estado:** propuesto, 2026-12-11.

## Por qué

El dueño de la app habla con su asesor (el plugin) en español, pero quiere usar su app en inglés. Hoy todo el texto de la app está escrito directamente en español en el código. Y esta misma app es la que el plugin le instala a cualquiera que lo use, normalmente en español.

## Metas

- La app se puede ver completa en español o en inglés: pantallas, botones, avisos, mensajes, fechas y los textos que arma la lógica, como «gasta máximo $X por día».
- Cada persona elige su idioma en **Más**, y el cambio se ve al instante.
- El español sigue siendo el idioma por defecto, así que quien instale el plugin no nota ningún cambio.
- Hay una sola app que mantener.

## Lo que no es

- No se traducen los datos de la persona: nombres de categorías, de pagos fijos o de ingresos, ni las notas de cada movimiento. Cada quien los nombra como quiere. (Al dueño se le cambian a mano y aparte, con una lista que él aprueba. Esa lista no va en el repositorio, porque es público.)
- El plugin sigue hablando en español. Sus skills no se traducen.
- No se agregan más idiomas. El diseño lo permite, pero no se construye.

## Lo que no puede pasar

- Que quede texto en español mezclado en la app en inglés, o al revés.
- Que una categoría con nombre en inglés pierda su grupo o su papel. Por ejemplo, «Cards, no detail» debe seguir fuera de «Dónde recortar», igual que «Tarjetas sin detalle».
- Que cambie el formato del dinero o se pierdan datos al cambiar de idioma.

## Enfoques considerados

1. **Una app con dos idiomas** (elegido por el dueño). Un archivo con todos los textos en los dos idiomas, y un selector en Más. Cuesta más ahora, pero queda una sola app.
2. **Pasar toda la app a inglés.** Más rápido, pero el plugin les entregaría una app en inglés a personas que hablan español, y sus instrucciones nombrarían pantallas que ya no existen.
3. **Una copia en inglés solo para el dueño.** Descartado: dos apps que mantener, y cada arreglo habría que hacerlo dos veces.

## Diseño

### El idioma de cada persona

- Se guarda en la configuración de la persona como `idioma`, con valor `'es'` o `'en'`. Viaja con sus datos a cualquier dispositivo.
- Si no hay `idioma`, se usa español.
- Antes de que lleguen los datos (pantalla de carga, «sin conexión», la app de otra persona), se usa el último idioma que vio ese navegador, guardado en `localStorage`. Si no hay ninguno, el idioma del navegador (`en…` → inglés). Si no, español.
- En **Más** hay una fila «Idioma · Language» con dos opciones: «Español» y «English». Cada opción está escrita en su propio idioma. Al tocar una, se guarda en la configuración y la app se repinta.

### Los textos

- Archivo nuevo `app/logica/textos.js`, con el mismo estilo que los demás módulos de lógica (se carga en el navegador y en las pruebas de Node). Contiene:
  - `TEXTOS = {es: {...}, en: {...}}`, con las mismas claves en los dos idiomas.
  - Cada texto es una cadena con huecos `{nombre}`, o una función cuando depende de un número (plurales como «1 mes» y «3 meses»).
  - `t(clave, datos)`, en el idioma actual. Si a un idioma le faltara una clave, usa la española.
  - `idioma()` y `ponerIdioma(l)`.
  - Los nombres de los meses y de los días de la semana de cada idioma.
- Las fechas (`fechaCorta`, `mesLargo`, los nombres de mes en Ayuda y en Historial) salen de ahí. En inglés se escribe «Dec 11» y «December 2026».
- El texto fijo de `index.html` queda en español, como hoy, y cada elemento lleva `data-t="clave"`. Una función `aplicar()` llena esos elementos en el idioma actual. Lo mismo aplica a `placeholder`, `aria-label` y `title`, con `data-t-placeholder`, `data-t-aria` y `data-t-title`.
- Los textos que arma la lógica salen de `textos.js` y no de cadenas sueltas:
  - los mensajes de ritmo
  - lo que falta en recortes
  - los nombres de los 5 grupos
  - «Día a día»
  - «Sin descripción»

  Las pruebas actuales en español no cambian.
- Las palabras clave que adivinan el grupo o el papel de una categoría por su nombre también reconocen palabras en inglés:
  - los grupos (`grocer`, `restaurant`, `rent`, `school`, `game`, etc.)
  - los gastos del año (`year`, `yearly`, `annual`)
  - las suscripciones (`subscription`)
  - las tarjetas sin detalle (`no detail`, `without detail`)
- El dinero se sigue escribiendo según la moneda, como hoy. Para USD es igual en los dos idiomas.
- `<html lang>` cambia con el idioma (`es` o `en`), para que el lector de pantalla y el corrector usen el idioma correcto.
- El presupuesto de ejemplo, que se ofrece cuando no hay ninguno, es texto de la app y no dato de la persona: sus nombres de categoría salen en el idioma actual.
- La pestaña Ayuda en inglés cumple las mismas reglas que en español: es educativa, no recomienda productos, marcas ni plataformas, no promete rendimientos y siempre termina con el aviso de que no es asesoría financiera profesional.

### Agregar con la voz y con Claude

- El dictado no tiene opción de idioma: escribe lo que la persona diga, en el idioma que hable.
- El pedido a Claude se escribe en el idioma de la app y pide la nota del movimiento en ese idioma. Claude entiende lo que se le diga en español o en inglés.

### El plugin

- La skill `app-celular` cuenta que la app tiene español e inglés (en Más). También dice el nombre en inglés de las pestañas (Today, History, Help, More) para guiar a quien la use en inglés.
- La versión sube a 0.11.0, con la app copiada al plugin.

### Lo que se cambia solo para el dueño (fuera del repositorio)

- Su configuración pasa a `idioma: 'en'`.
- Sus categorías, pagos fijos e ingreso se renombran al inglés con la lista que él apruebe. Los `id` no cambian, así que su historial, sus límites y lo que el plugin le manda siguen conectados.
- Se le propone cambiar el título de su página a uno en inglés.

## Cómo se prueba

- **`textos.js`:**
  - los dos idiomas tienen las mismas claves
  - cada clave usa los mismos huecos `{...}` en los dos idiomas
  - los plurales funcionan
  - una clave que falte en inglés cae al español
- **La lógica en inglés:** el mensaje de ritmo, los nombres de grupo, «Day to day».
- **Las palabras clave en inglés:**
  - «Groceries» va a comida
  - «Cards, no detail» queda fuera de recortes
  - «Yearly expenses» es gasto del año
- **Que no quede español sin marcar en `index.html`:** una prueba recorre el HTML y falla si encuentra texto visible que no está dentro de un elemento con `data-t`. La lista de excepciones es explícita: números, símbolos y nombres propios.
- **Las pruebas de siempre en Node y Python.** Las de pantalla (Playwright) no corren en este computador. En su lugar se revisa la app publicada en los dos idiomas, a tamaño de celular, con capturas.

## Lo que queda a criterio de quien lo construye

- Los nombres exactos de las claves y cómo se agrupan.
- Las palabras exactas en inglés. Deben sonar naturales y en el mismo tono directo que el español, no a traducción literal.
- Cómo llega el idioma a los textos de la lógica, ya sea leyéndolo de `textos.js` o pasándolo como dato, siempre que las pruebas en Node puedan fijarlo.
