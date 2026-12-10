#!/usr/bin/env bash
# Suma los movimientos de mis-finanzas/movimientos.csv por mes, tipo y categoría.
# Uso: bash resumen-movimientos.sh ARCHIVO.csv [separador de miles: "," o "."] [símbolo de moneda, por defecto "$"; "" para ninguno]
# El archivo va separado por punto y coma, con encabezado. Columnas que usa
# (en cualquier orden): mes o fecha, monto, tipo, categoria.
#   monto: número sin separador de miles, punto para decimales; negativo = devolución.
#   tipo:  ingreso | gasto | cuota | ahorro | excluido
# Imprime tablas en Markdown. Solo lee el archivo; no escribe nada.

ARCHIVO="$1"
MILES="${2:-,}"
SIMBOLO="${3-\$}"
if [ -z "$ARCHIVO" ] || [ ! -f "$ARCHIVO" ]; then
  echo "Uso: bash resumen-movimientos.sh ARCHIVO.csv [separador de miles]" >&2
  exit 1
fi

awk -v MILES="$MILES" -v SIMBOLO="$SIMBOLO" '
function low(s) { return tolower(s) }
function trim(s) { gsub(/^[ \t"]+|[ \t"]+$/, "", s); return s }
function fmt(x,   s, neg, out) {
  s = sprintf("%.0f", x)
  if (s == "-0") s = "0"
  neg = ""
  if (substr(s, 1, 1) == "-") { neg = "-"; s = substr(s, 2) }
  out = ""
  while (length(s) > 3) { out = MILES substr(s, length(s) - 2) out; s = substr(s, 1, length(s) - 3) }
  return neg SIMBOLO s out
}
# Lecturas seguras: nunca crean elementos vacíos ni pasan elementos de arreglo a funciones,
# porque mawk y gawk pueden corromper esos valores.
function tot(tp, mm,   k) { k = tp SUBSEP mm; return (k in TOT) ? TOT[k] + 0 : 0 }
function suma(tp, c, mm,   k) { k = tp SUBSEP c SUBSEP mm; return (k in SUMA) ? SUMA[k] + 0 : 0 }
function totcat(tp, c,   k) { k = tp SUBSEP c; return (k in TOTCAT) ? TOTCAT[k] + 0 : 0 }
function ordenar(a, n,   i, j, t) {
  for (i = 2; i <= n; i++) { t = a[i]; j = i - 1; while (j > 0 && a[j] > t) { a[j + 1] = a[j]; j-- } a[j + 1] = t }
}
BEGIN { FS = ";"; nmes = 0; malas = 0; filas = 0
  ntipo = split("ingreso gasto cuota ahorro excluido", TIPOS, " ")
  TIT["ingreso"] = "Ingresos"; TIT["gasto"] = "Gastos"; TIT["cuota"] = "Cuotas de deudas"
  TIT["ahorro"] = "Ahorro e inversión"; TIT["excluido"] = "No contados (transferencias propias, pagos de tarjeta ya detallados)"
  for (i = 1; i <= ntipo; i++) VALIDO[TIPOS[i]] = 1
}
{ sub(/\r$/, "") }
NR == 1 {
  sub(/^\357\273\277/, "")
  for (i = 1; i <= NF; i++) COL[low(trim($i))] = i
  if (!("monto" in COL) || !("tipo" in COL) || !("categoria" in COL) || (!("mes" in COL) && !("fecha" in COL))) {
    print "ERROR: el encabezado debe tener las columnas mes (o fecha), monto, tipo y categoria." > "/dev/stderr"; err = 1; exit 1
  }
  next
}
/^[ \t;]*$/ { next }
{
  mes = ("mes" in COL) ? trim($(COL["mes"])) : ""
  if (mes == "" && ("fecha" in COL)) mes = substr(trim($(COL["fecha"])), 1, 7)
  monto = trim($(COL["monto"])); gsub(/[ $]/, "", monto)
  tipo = low(trim($(COL["tipo"])))
  cat = trim($(COL["categoria"])); if (cat == "") cat = "Sin categoría"
  if (mes !~ /^[0-9][0-9][0-9][0-9]-[0-9][0-9]$/) { MAL[++malas] = NR ": mes o fecha no válido (" mes ")"; next }
  if (monto !~ /^-?[0-9]+(\.[0-9]+)?$/) { MAL[++malas] = NR ": monto no válido (" monto "); usa solo dígitos y punto decimal"; next }
  if (!(tipo in VALIDO)) { MAL[++malas] = NR ": tipo no válido (" tipo ")"; next }
  filas++
  if (!(mes in VISTO)) { VISTO[mes] = 1; MESES[++nmes] = mes }
  k = tipo SUBSEP cat
  if (!(k in VISTOCAT)) { VISTOCAT[k] = 1; NCAT[tipo]++; CATS[tipo, NCAT[tipo]] = cat }
  SUMA[tipo, cat, mes] += monto
  TOT[tipo, mes] += monto
  TOTCAT[tipo, cat] += monto
}
END {
  if (err) exit 1
  ordenar(MESES, nmes)
  print "## Resumen de movimientos"
  print ""
  printf "- Meses: %d (%s a %s)\n", nmes, MESES[1], MESES[nmes]
  printf "- Movimientos contados: %d\n", filas
  if (malas > 0) {
    printf "- **Filas con problemas (no se sumaron): %d**\n", malas
    for (i = 1; i <= malas; i++) printf "  - línea %s\n", MAL[i]
  }
  if (nmes == 0) exit 0
  print ""
  print "### Por mes"
  print ""
  linea = "| Mes | Ingresos | Gastos | Cuotas de deudas | Ahorro e inversión | Queda (ingresos − gastos − cuotas − ahorro) |"
  print linea; print "|---|---|---|---|---|---|"
  pi = 0; pg = 0; pc = 0; pa = 0; pq = 0
  for (m = 1; m <= nmes; m++) {
    mm = MESES[m]
    vi = tot("ingreso", mm); vg = tot("gasto", mm); vc = tot("cuota", mm); va = tot("ahorro", mm)
    q = vi - vg - vc - va
    printf "| %s | %s | %s | %s | %s | %s |\n", mm, fmt(vi), fmt(vg), fmt(vc), fmt(va), fmt(q)
    pi += vi; pg += vg; pc += vc; pa += va; pq += q
  }
  printf "| **Promedio mensual** | **%s** | **%s** | **%s** | **%s** | **%s** |\n", fmt(pi / nmes), fmt(pg / nmes), fmt(pc / nmes), fmt(pa / nmes), fmt(pq / nmes)
  for (t = 1; t <= ntipo; t++) {
    tp = TIPOS[t]
    if (!(tp in NCAT)) continue
    n = NCAT[tp] + 0; delete L
    for (i = 1; i <= n; i++) L[i] = CATS[tp, i]
    ordenar(L, n)
    print ""
    printf "### %s por categoría\n\n", TIT[tp]
    cab = "| Categoría |"; sep = "|---|"
    for (m = 1; m <= nmes; m++) { cab = cab " " MESES[m] " |"; sep = sep "---|" }
    print cab " Promedio mensual | Total |"; print sep "---|---|"
    for (i = 1; i <= n; i++) {
      c = L[i]; fila = "| " c " |"
      for (m = 1; m <= nmes; m++) fila = fila " " fmt(suma(tp, c, MESES[m])) " |"
      v = totcat(tp, c); print fila " " fmt(v / nmes) " | " fmt(v) " |"
    }
    fila = "| **Total** |"; tt = 0
    for (m = 1; m <= nmes; m++) { v = tot(tp, MESES[m]); fila = fila " **" fmt(v) "** |"; tt += v }
    print fila " **" fmt(tt / nmes) "** | **" fmt(tt) "** |"
  }
}
' "$ARCHIVO"
