# Alertas del banco por correo

Muchos bancos mandan un correo por cada compra, transferencia o depósito. Si la persona los recibe y tiene un conector de correo, el registro se llena solo: cada sincronización trae todo lo que pasó desde la anterior. Es lo más cercano al tiempo real que hay sin conectarse al banco.

## Contenido
1. Configurar (una sola vez)
2. Sincronizar
3. Cómo leer cada alerta

---

## 1. Configurar (una sola vez)

**a. ¿Hay conector de correo?** Revisa si tienes herramientas para buscar y leer correos (de Gmail, Outlook u otro). Si no:
- Explícale que puede conectar su correo desde la app de Claude, en la sección de conectores, y que el asesor solo va a leer las alertas del banco.
- Mientras tanto, puede contar sus gastos en el chat o compartir capturas.

**b. ¿Es el correo correcto?** Pregúntale a qué correo le llegan las alertas del banco. Después búscalas en los últimos 30 días: el nombre del banco, más palabras de alerta en su idioma y en inglés (compra, transacción, cargo, transferencia, *purchase*, *transaction*, *charge*). En Gmail, por ejemplo: `("banco andino" OR condor) (compra OR transacción OR purchase) newer_than:30d`.

- **Si no aparece nada,** puede pasar por tres razones: las alertas llegan a otro correo, solo llegan como notificaciones del celular, o no están activadas. Díselo así, sin tecnicismos, y nunca revises otros correos que no sean del banco.
- **Cómo activarlas:** en la app o la página de su banco, en la sección de alertas o notificaciones, puede pedir un correo por cada compra o transacción, con el monto mínimo más bajo que permita. No le digas en qué menú está si no estás seguro: cada banco lo pone en un lugar distinto.
- **Si no puede activarlas,** el registro sigue funcionando con lo que cuente en el chat y con capturas de las notificaciones del celular.

**c. Reconocer las alertas.** Lee de tres a cinco correos de ejemplo y anota:
- de qué remitente llegan;
- qué asuntos o frases tienen las compras, transferencias, depósitos y pagos de tarjeta;
- de qué cuenta o tarjeta es cada una.

Muéstrale un ejemplo ya leído para confirmar: "Encontré tus alertas del Banco Andino: 'Compra aprobada por $48.500 en RAPPI', de tu tarjeta Cóndor. ¿Es así?"

**d. Revisar qué cubren.** Muchos bancos solo avisan desde cierto monto o solo de algunas tarjetas. Pregúntale con qué tarjetas y cuentas paga, y dile cuáles no tienen alertas: esas compras las tiene que contar en el chat o compartir en captura. El cierre del mes con el extracto corrige lo que se escape.

**e. Guardar la configuración.** En `perfil.md`, sección "Preferencias del asesor", y con la herramienta de editar archivos:

```
- Registro de gastos: alertas del banco por correo (y lo que cuente en el chat)
- Correos de alertas: remitentes alertas@bancoandino.com.co y avisos@tarjetacondor.com
- Cuentas con alertas: cuenta de ahorros Banco Andino, tarjeta Cóndor
- Cuentas sin alertas (anotar a mano): tarjeta de la tienda, efectivo
```

Crea también `registro/sincronizacion.md`:

```markdown
# Sincronización de alertas del banco
- Última sincronización: nunca
- Remitentes: alertas@bancoandino.com.co, avisos@tarjetacondor.com
- Correo más reciente leído: ninguno
```

(Los remitentes de estos ejemplos son inventados.) Copia los remitentes tal como aparecen en el campo de remitente de un correo que hayas leído completo, no de la vista previa de una búsqueda.

**f. Primera sincronización:** desde el primer día del periodo actual. Así el estado del mes arranca completo.

## 2. Sincronizar

1. **Desde cuándo:** lee `registro/sincronizacion.md`. Busca desde dos días antes de la "Última sincronización", porque los correos a veces llegan tarde; los repetidos se descartan por su `ref`. La primera vez, busca desde el inicio del periodo actual.
2. **Buscar:** los remitentes guardados más la fecha. En Gmail: `from:(remitente1 OR remitente2) after:AAAA/MM/DD`. Recorre todas las páginas de resultados.
3. **Leer cada correo** que todavía no esté en el registro (su `ref` es `correo:` más el id del mensaje). Léelo completo, porque la vista previa de la búsqueda puede cortar el monto. Clasifícalo con la sección 3.
4. **Anotar** las filas nuevas en `registro/AAAA-MM.csv` (el del mes de la fecha del movimiento), con fuente `correo`.
5. **Actualizar** `registro/sincronizacion.md`: fecha y hora de esta sincronización, cuántos movimientos nuevos anotaste y la fecha del correo más reciente.
6. **Calcular y contar** cómo va (sección 4 de la skill), y lo que no pudiste clasificar.

Si hay muchos correos, por ejemplo la primera vez, dile cuántos vas a leer y que puede tardar unos minutos.

## 3. Cómo leer cada alerta

| La alerta dice | Se anota como |
|---|---|
| Compra o cargo aprobado con tarjeta (crédito o débito) | `gasto`, con el comercio y la tarjeta |
| Devolución, reembolso o reverso | `gasto` en negativo, misma categoría de la compra |
| Transferencia enviada (Zelle, Bizum, SPEI, PIX, Nequi, transferencia) | `gasto`; la categoría según a quién va y el historial, o `Sin identificar` |
| Retiro de efectivo en cajero | `gasto`, categoría Efectivo |
| Pago de un préstamo | `cuota` |
| Depósito de nómina, transferencia recibida o depósito | `ingreso` |
| Pago de una tarjeta de crédito desde la cuenta | `excluido`: las compras de esa tarjeta se cuentan una por una, y las que no tengan alerta se corrigen con el extracto al cerrar el mes. Si la persona arrastra deuda en esa tarjeta (tiene una cuota de esa tarjeta en `limites.csv`), anótalo como `cuota` en esa categoría |
| Traslado entre sus propias cuentas o a su ahorro | `excluido`, o `ahorro` si va a su ahorro o inversión |

**No anotes:**
- compras rechazadas;
- avisos de seguridad o de inicio de sesión;
- saldos, extractos disponibles y recordatorios de pago;
- publicidad;
- autorizaciones duplicadas. Si llegan "pendiente" y "aplicada" del mismo monto y comercio, anota solo una.

**Casos especiales:**
- **Monto que cambia** (propinas, gasolina, hoteles): anota el monto de la alerta; el extracto lo corrige al cierre.
- **Otra moneda:** usa el monto convertido si la alerta lo trae. Si no, conviértelo de forma aproximada y escribe "(aprox.)" en la descripción.
- **Compras a cuotas:** anota la cuota del mes cuando llegue el cobro, no el total.
- **Alerta que no entiendes:** no la adivines. Júntalas y pregunta al final, en una sola lista, solo por las de montos importantes (más del 5% del margen del mes). Las pequeñas van a `Sin identificar`.

La categoría sale del historial del comercio (sección 3 de la skill). Del correo solo guardas la fila: nada de números de tarjeta (tampoco los últimos cuatro dígitos), códigos de autorización ni el texto del mensaje.
