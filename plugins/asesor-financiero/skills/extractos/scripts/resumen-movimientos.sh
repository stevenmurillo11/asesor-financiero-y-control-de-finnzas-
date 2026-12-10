#!/usr/bin/env bash
# Suma los movimientos de mis-finanzas/movimientos.csv por mes, tipo y categoría.
# Uso: bash resumen-movimientos.sh ARCHIVO.csv [separador de miles: "," o "."] [símbolo de moneda, por defecto "$"; "" para ninguno] [DESDE AAAA-MM] [HASTA AAAA-MM]
#   DESDE y HASTA (opcionales): solo suma y promedia los meses de ese rango, para
#   dejar fuera los meses incompletos (a los que les falta el extracto de alguna cuenta).
# El archivo va separado por punto y coma, con encabezado. Columnas que usa
# (en cualquier orden): mes o fecha, monto, tipo, categoria.
#   monto: número sin separador de miles, punto para decimales; negativo = devolución.
#   tipo:  ingreso | gasto | cuota | ahorro | excluido
# Imprime tablas en Markdown. Solo lee el archivo; no escribe nada.

ARCHIVO="$1"
MILES="${2:-,}"
SIMBOLO="${3-\$}"
DESDE="${4:-}"
HASTA="${5:-}"
if [ -z "$ARCHIVO" ] || [ ! -f "$ARCHIVO" ]; then
  echo "Uso: bash resumen-movimientos.sh ARCHIVO.csv [separador de miles] [símbolo] [DESDE AAAA-MM] [HASTA AAAA-MM]" >&2
  exit 1
fi
for m in "$DESDE" "$HASTA"; do
  case "$m" in
    ''|[0-9][0-9][0-9][0-9]-[0-1][0-9]) ;;
    *) echo "DESDE y HASTA van como AAAA-MM (por ejemplo 2026-08); recibí: $m" >&2; exit 1 ;;
  esac
done

awk -v MILES="$MILES" -v SIMBOLO="$SIMBOLO" -v DESDE="$DESDE" -v HASTA="$HASTA" '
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
# Copia los campos de la fila en F[1..NCOL]. Si la descripción trae ";" (la fila
# tiene más campos que el encabezado), los une de nuevo en la descripción con ","
# y anota la línea para avisar.
function campos(   i, extra, d) {
  delete F
  extra = NF - NCOL
  if (extra > 0 && ("descripcion" in COL)) {
    d = COL["descripcion"]
    for (i = 1; i < d; i++) F[i] = $i
    F[d] = $d
    for (i = 1; i <= extra; i++) F[d] = F[d] "," $(d + i)
    for (i = d + 1; i <= NCOL; i++) F[i] = $(i + extra)
    UNIDAS[++nunidas] = NR
  } else {
    for (i = 1; i <= NF; i++) F[i] = $i
  }
}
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
  NCOL = NF
  if (!("monto" in COL) || !("tipo" in COL) || !("categoria" in COL) || (!("mes" in COL) && !("fecha" in COL))) {
    print "ERROR: el encabezado debe tener las columnas mes (o fecha), monto, tipo y categoria." > "/dev/stderr"; err = 1; exit 1
  }
  next
}
/^[ \t;]*$/ { next }
{
  campos()
  mes = ("mes" in COL) ? trim(F[COL["mes"]]) : ""
  if (mes == "" && ("fecha" in COL)) mes = substr(trim(F[COL["fecha"]]), 1, 7)
  monto = trim(F[COL["monto"]]); gsub(/[ $]/, "", monto)
  tipo = low(trim(F[COL["tipo"]]))
  cat = trim(F[COL["categoria"]]); if (cat == "") cat = "Sin categoría"
  if (mes !~ /^[0-9][0-9][0-9][0-9]-[0-9][0-9]$/) { MAL[++malas] = NR ": mes o fecha no válido (" mes ")"; next }
  if (monto !~ /^-?[0-9]+(\.[0-9]+)?$/) { MAL[++malas] = NR ": monto no válido (" monto "); usa solo dígitos y punto decimal"; next }
  if (!(tipo in VALIDO)) { MAL[++malas] = NR ": tipo no válido (" tipo ")"; next }
  if ((DESDE != "" && mes < DESDE) || (HASTA != "" && mes > HASTA)) {
    nfuera++; if (!(mes in VFUERA)) { VFUERA[mes] = 1; FUERA[++nmfuera] = mes }
    next
  }
  filas++
  if ("cuenta" in COL) {
    cta = trim(F[COL["cuenta"]])
    if (cta != "" && !((mes, cta) in VCTA)) { VCTA[mes, cta] = 1; NCTA[mes]++; if (!(cta in VCTAG)) { VCTAG[cta] = 1; nctag++ } }
  }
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
  if (nfuera > 0) {
    ordenar(FUERA, nmfuera); lst = ""
    for (i = 1; i <= nmfuera; i++) lst = lst (i > 1 ? ", " : "") FUERA[i]
    rango = (DESDE != "" && HASTA != "") ? "de " DESDE " a " HASTA : (DESDE != "" ? "desde " DESDE : "hasta " HASTA)
    printf "- Fuera del rango (%s), no se sumaron: %d %s de %s\n", rango, nfuera, (nfuera == 1 ? "movimiento" : "movimientos"), lst
  }
  # Meses que quizá están incompletos: sin ingresos, o con menos cuentas que el resto.
  lst = ""
  for (m = 1; m <= nmes; m++) if (tot("ingreso", MESES[m]) == 0) lst = lst (lst == "" ? "" : ", ") MESES[m]
  if (lst != "") printf "- **Meses sin ingresos: %s.** Si les falta el extracto de alguna cuenta, déjalos fuera del promedio con DESDE y HASTA.\n", lst
  if (nctag > 1) {
    lst = ""
    for (m = 1; m <= nmes; m++) { c = NCTA[MESES[m]] + 0; if (c < nctag) lst = lst (lst == "" ? "" : ", ") MESES[m] " (" c " de " nctag ")" }
    if (lst != "") printf "- Meses con movimientos de menos cuentas: %s. Revisa si les falta un extracto; si es así, déjalos fuera del promedio con DESDE y HASTA.\n", lst
  }
  if (malas > 0) {
    printf "- **Filas con problemas (no se sumaron): %d**\n", malas
    for (i = 1; i <= malas; i++) printf "  - línea %s\n", MAL[i]
  }
  if (nunidas > 0) {
    printf "- Filas con \";\" dentro de la descripción (sí se sumaron; cambia ese \";\" por una coma en el archivo): %d (líneas", nunidas
    for (i = 1; i <= nunidas; i++) printf "%s %s", (i > 1 ? "," : ""), UNIDAS[i]
    print ")"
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
  # El gasto de un mes normal: sin lo que no se repite cada mes (viajes, seguros anuales, compras grandes).
  u = totcat("gasto", "Gastos del año o únicos")
  if (u != 0) {
    print ""
    printf "- **Gasto de un mes normal, sin «Gastos del año o únicos»: %s al mes.** Esos %s al mes (%s en total) van aparte, en el apartado para gastos del año.\n", fmt((pg - u) / nmes), fmt(u / nmes), fmt(u)
  }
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
