# Desglose de gastos y mejoras de la auditoría: plan

> Ejecución inline (Steven aprobó con «Sí, constrúyelo»). Pasos con `- [ ]`.

**Goal:** Tocar un grupo o una categoría muestra los gastos reales; corregir movimientos; arreglar los errores y fricciones de la auditoría.

**Spec:** `docs/superpowers/specs/2026-12-10-auditoria-y-desglose-design.md`

## Global Constraints

- Sin dependencias; lógica en `app/logica/*.js` con pruebas `node --test`.
- Textos en español, voz de la app; sin datos reales en el repo ni en el banco.
- Los colores y el orden de los 5 grupos no cambian.
- `bash app/herramientas/copiar-al-plugin.sh` deja la copia del plugin igual; plugin 0.8.0.

## Review Focus

1. Un movimiento corregido a otra fecha de otro mes debe cambiar también `mes`.
2. Un ingreso no debe confirmar dos fechas de sueldo a la vez (semanal).
3. Repintar por datos nuevos no debe cerrar los grupos abiertos ni la hoja abierta.
4. Descripciones vacías, solo códigos o en minúsculas no deben quedar vacías ni romperse.
5. Montos con coma decimal (COP) al corregir.

### Task 1: Lógica

**Files:** Create `app/logica/desglose.js`, `app/pruebas/desglose.test.js`. Modify `app/logica/grupos.js`, `calendario.js`, `dias.js`, `calculos.js` y sus pruebas.

**Interfaces (produce):**
- `Desglose.limpiar(nota) → string`; `Desglose.clave(nota) → string`; `Desglose.filtrar({movimientos, meses?, categorias?, texto?, tipos = ['gasto']}) → movs[]`; `Desglose.porComercio(movs) → [{clave, nombre, n, total, ultima, movs}]`; `Desglose.porFecha(movs) → movs[]`; `Desglose.total(movs) → number`.
- `Grupos.resumir(...)` filas con `detalle: [{id, nombre, monto}]`.
- `Calendario.sueldosPorConfirmar` cuenta ingresos ±4 días y ±20 % del monto, uno por fecha.
- `Dias.diasPendientes` y `Dias.racha` reciben `mesesDocs`; un mes confirmado no deja días pendientes.
- `Calculos.cuadre({categorias, ingresos, resumenes}) → {limites, entra, fuente, queda}` y `Calculos.ingresoMensual(ingresos)`.

- [ ] Pruebas que fallan → código → `node --test app/pruebas/*.test.js` en verde → commit.

### Task 2: Pantallas

**Files:** Create `app/ui/movs.js`. Modify `index.html`, `estilos.css`, `ui/grupos.js`, `ui/hoy.js`, `ui/historial.js`, `ui/agregar.js`, `ui/datos.js`, `ui/mas.js`, `ui/nav.js`, pruebas de UI que tocan `#cats`, `#lista [data-del]` y `#navPlan`.

- Grupos como botones que se abren con sus categorías; categoría → hoja de movimientos (Por comercio / Por fecha); movimiento → hoja para corregir con Borrar.
- Hoy sin «Por categoría» aparte; Movimientos del mes muestra 8 y «Ver todos».
- Historial: buscador; detalle del mes con categorías tocables; el mes en curso dice «va +$X».
- Más: cuadre del presupuesto; nombre de categoría a lo ancho.
- Sin pestaña Plan.
- Fecha futura: «programado».

- [ ] Banco a 390 px con el caso realista: Hoy, Historial, detalle, buscador, corrección, Más → commit.

### Task 3: Plugin, publicar

- [ ] Copia al plugin, 0.8.0, README de la app, publicar el artifact, commit.
