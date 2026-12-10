#!/usr/bin/env bash
# Calcula cómo va el mes frente al presupuesto: cuánto se ha gastado del margen
# para el día a día, cuánto queda, a qué ritmo y qué categorías se pasaron.
#
# Uso: bash estado-mes.sh CARPETA_DE_DATOS [AAAA-MM-DD] [--corto]
#   CARPETA_DE_DATOS  la carpeta mis-finanzas (con limites.csv y registro/*.csv)
#   AAAA-MM-DD        el día de hoy (por defecto, la fecha del sistema)
#   --corto           dos líneas: una con los datos para los hooks y una frase
#
# limites.csv (punto y coma, con encabezado; las líneas con # son ajustes):
#   # simbolo=$   # miles=,   # inicio=1   # ingreso=5279
#   categoria;bloque;tipo;limite
#   tipo: variable (cuenta para el margen) | fijo | cuota | anual
# registro/AAAA-MM.csv: fecha;descripcion;monto;tipo;categoria;cuenta;fuente;ref
#   monto: sin separador de miles, punto decimal; negativo = devolución.
#   tipo:  gasto | ingreso | cuota | ahorro | excluido
# Solo lee archivos; no escribe nada.

CARPETA=""
HOY=""
CORTO=0
for arg in "$@"; do
  case "$arg" in
    --corto) CORTO=1 ;;
    [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]) HOY="$arg" ;;
    *) CARPETA="$arg" ;;
  esac
done

if [ -z "$CARPETA" ] || [ ! -d "$CARPETA" ]; then
  echo "Uso: bash estado-mes.sh CARPETA_DE_DATOS [AAAA-MM-DD] [--corto]" >&2
  exit 1
fi
LIMITES="$CARPETA/limites.csv"
if [ ! -f "$LIMITES" ]; then
  echo "No existe $LIMITES: primero hay que guardar los límites del presupuesto." >&2
  exit 2
fi
[ -n "$HOY" ] || HOY="$(date +%Y-%m-%d)"

# Archivos del registro (puede no haber ninguno todavía).
ARCHIVOS=()
if [ -d "$CARPETA/registro" ]; then
  for f in "$CARPETA"/registro/*.csv; do
    [ -f "$f" ] && ARCHIVOS+=("$f")
  done
fi

awk -v HOY="$HOY" -v CORTO="$CORTO" -v LIMFILE="$LIMITES" '
function low(s) { return tolower(s) }
function trim(s) { gsub(/^[ \t"]+|[ \t"]+$/, "", s); return s }
function fmt(x,   s, neg, out, ent, dec) {
  if (DECIMALES > 0) s = sprintf("%." DECIMALES "f", x); else s = sprintf("%.0f", x)
  if (s ~ /^-0(\.0*)?$/) s = substr(s, 2)
  neg = ""
  if (substr(s, 1, 1) == "-") { neg = "-"; s = substr(s, 2) }
  ent = s; dec = ""
  if (index(s, ".") > 0) { ent = substr(s, 1, index(s, ".") - 1); dec = substr(s, index(s, ".") + 1) }
  out = ""
  while (length(ent) > 3) { out = MILES substr(ent, length(ent) - 2) out; ent = substr(ent, 1, length(ent) - 3) }
  if (dec != "") dec = (MILES == "." ? "," : ".") dec
  return neg SIMBOLO ent out dec
}
function pct(a, b) { return (b > 0) ? int(a * 100 / b + 0.5) : 0 }
function bis(y) { return (y % 4 == 0 && y % 100 != 0) || (y % 400 == 0) }
function dim(y, m) { if (m == 2) return 28 + bis(y); if (m == 4 || m == 6 || m == 9 || m == 11) return 30; return 31 }
# Número de día (días desde una fecha fija), para restar fechas sin mktime.
function dn(y, m, d,   era, yoe, doy) {
  y -= (m <= 2)
  era = int((y >= 0 ? y : y - 399) / 400)
  yoe = y - era * 400
  doy = int((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1
  return era * 146097 + yoe * 365 + int(yoe / 4) - int(yoe / 100) + doy
}
function f2(y, m, d) { return sprintf("%04d-%02d-%02d", y, m, d) }
function min(a, b) { return a < b ? a : b }
function gastovar(c,   k) { return (c in GVAR) ? GVAR[c] + 0 : 0 }
function limite(c) { return (c in LIM) ? LIM[c] + 0 : 0 }
function ordenar_pct(a, n,   i, j, t) {
  for (i = 2; i <= n; i++) { t = a[i]; j = i - 1
    while (j > 0 && clave(a[j]) < clave(t)) { a[j + 1] = a[j]; j-- }
    a[j + 1] = t }
}
function clave(c,   l) { l = limite(c); return (l > 0) ? gastovar(c) / l : (gastovar(c) > 0 ? 1000 : -1) }

BEGIN {
  FS = ";"
  SIMBOLO = "$"; MILES = ","; INICIO = 1; INGRESO = 0; DECIMALES = 0
  split("enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre", MES, " ")

  # --- Límites del presupuesto ---
  encab = 0; ncat = 0
  while ((getline linea < LIMFILE) > 0) {
    sub(/\r$/, "", linea); sub(/^\357\273\277/, "", linea)
    if (linea ~ /^[ \t]*#/) {
      aj = linea; sub(/^[ \t]*#[ \t]*/, "", aj)
      if (aj ~ /^simbolo=/) { SIMBOLO = substr(aj, 9) }
      else if (aj ~ /^miles=/) { MILES = substr(aj, 7) }
      else if (aj ~ /^inicio=[0-9]+/) { INICIO = substr(aj, 8) + 0 }
      else if (aj ~ /^ingreso=[0-9.]+/) { INGRESO = substr(aj, 9) + 0 }
      else if (aj ~ /^decimales=[0-9]/) { DECIMALES = substr(aj, 11) + 0 }
      continue
    }
    if (linea ~ /^[ \t;]*$/) continue
    n = split(linea, C, ";")
    if (!encab) {
      for (i = 1; i <= n; i++) LC[low(trim(C[i]))] = i
      if (!("categoria" in LC) || !("tipo" in LC) || !("limite" in LC)) {
        print "ERROR: limites.csv debe tener las columnas categoria, tipo y limite." > "/dev/stderr"; ERR = 1; exit 1
      }
      encab = 1; continue
    }
    c = trim(C[LC["categoria"]]); t = low(trim(C[LC["tipo"]])); l = trim(C[LC["limite"]])
    if (c == "" || l !~ /^[0-9]+(\.[0-9]+)?$/) { LMAL[++nlmal] = linea; continue }
    if (t != "variable" && t != "fijo" && t != "cuota" && t != "anual") { LMAL[++nlmal] = linea; continue }
    if (!(c in LIM)) CATS[++ncat] = c
    LIM[c] = l + 0; LTIPO[c] = t
    if (t == "variable") MARGEN += l; else COMPROMETIDO += l
    if (t == "anual") APARTADO += l
  }
  close(LIMFILE)
  if (INICIO < 1) INICIO = 1
  if (MILES == "") MILES = ","

  # --- Periodo que contiene HOY ---
  hy = substr(HOY, 1, 4) + 0; hm = substr(HOY, 6, 2) + 0; hd = substr(HOY, 9, 2) + 0
  if (INICIO <= 1) {
    iy = hy; im = hm; id = 1; fy = hy; fm = hm; fd = dim(hy, hm)
  } else if (hd >= min(INICIO, dim(hy, hm))) {
    iy = hy; im = hm; id = min(INICIO, dim(hy, hm))
    fy = hy + (hm == 12); fm = (hm == 12) ? 1 : hm + 1; fd = min(INICIO, dim(fy, fm)) - 1
  } else {
    iy = hy - (hm == 1); im = (hm == 1) ? 12 : hm - 1; id = min(INICIO, dim(iy, im))
    fy = hy; fm = hm; fd = min(INICIO, dim(hy, hm)) - 1
  }
  INI = f2(iy, im, id); FIN = f2(fy, fm, fd)
  DIAS = dn(fy, fm, fd) - dn(iy, im, id) + 1
  DIA = dn(hy, hm, hd) - dn(iy, im, id) + 1
  RESTAN = DIAS - DIA + 1
  if (INICIO <= 1) NOMBRE = MES[im] " de " iy
  else NOMBRE = "del " id " de " MES[im] " al " fd " de " MES[fm]
  FINTXT = fd " de " MES[fm]
}

# --- Registro de movimientos ---
# Si la descripción trae ";" (más campos que el encabezado), se une de nuevo.
function campos(   i, extra, d) {
  delete F
  extra = NF - NCOL
  if (extra > 0 && ("descripcion" in COL)) {
    d = COL["descripcion"]
    for (i = 1; i < d; i++) F[i] = $i
    F[d] = $d
    for (i = 1; i <= extra; i++) F[d] = F[d] "," $(d + i)
    for (i = d + 1; i <= NCOL; i++) F[i] = $(i + extra)
    UNIDAS++
  } else {
    for (i = 1; i <= NF; i++) F[i] = $i
  }
}
FNR == 1 {
  sub(/\r$/, ""); sub(/^\357\273\277/, "")
  delete COL
  for (i = 1; i <= NF; i++) COL[low(trim($i))] = i
  NCOL = NF
  OK = ("fecha" in COL) && ("monto" in COL) && ("tipo" in COL) && ("categoria" in COL)
  if (!OK) MAL[++malas] = FILENAME ": falta alguna columna (fecha, monto, tipo, categoria)"
  next
}
{ sub(/\r$/, "") }
!OK { next }
/^[ \t;]*$/ { next }
{
  campos()
  fecha = trim(F[COL["fecha"]]); monto = trim(F[COL["monto"]]); gsub(/[ $]/, "", monto)
  tipo = low(trim(F[COL["tipo"]])); cat = trim(F[COL["categoria"]]); if (cat == "") cat = "Sin categoría"
  ref = ("ref" in COL) ? trim(F[COL["ref"]]) : ""
  if (fecha !~ /^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]$/) { MAL[++malas] = FILENAME " línea " FNR ": fecha no válida (" fecha ")"; next }
  if (monto !~ /^-?[0-9]+(\.[0-9]+)?$/) { MAL[++malas] = FILENAME " línea " FNR ": monto no válido (" monto ")"; next }
  if (tipo != "gasto" && tipo != "ingreso" && tipo != "cuota" && tipo != "ahorro" && tipo != "excluido") { MAL[++malas] = FILENAME " línea " FNR ": tipo no válido (" tipo ")"; next }
  if (fecha > ULTIMO_TOTAL) ULTIMO_TOTAL = fecha
  if (fecha < INI || fecha > FIN) next
  if (ref != "") { if (ref in REFS) DUP[++ndup] = ref; REFS[ref] = 1 }
  if (tipo == "excluido") next
  MOVS++
  if (fecha > ULTIMO) ULTIMO = fecha
  monto += 0
  if (tipo == "ingreso") { ING += monto; next }
  if (tipo == "ahorro") { AHO += monto; next }
  lt = (cat in LTIPO) ? LTIPO[cat] : "variable"
  if (tipo == "cuota" || lt == "fijo" || lt == "cuota") { PAGCOMP += monto; next }
  if (lt == "anual") { PAGANUAL += monto; next }
  if (!(cat in GVAR)) { if (!(cat in LIM)) SINLIM[++nsinlim] = cat }
  GVAR[cat] += monto; GASTADO += monto
}

END {
  if (ERR) exit 1
  QUEDA = MARGEN - GASTADO
  P = pct(GASTADO, MARGEN)
  ESPERADO = pct(DIA, DIAS)
  if (MARGEN <= 0) NIVEL = "sin-limites"
  else if (P >= 100) NIVEL = "pasado"
  else if (P >= 80) NIVEL = "cuidado"
  else if (P >= 70) NIVEL = "atencion"
  else NIVEL = "bien"
  PROY = (DIA >= 3) ? GASTADO / DIA * DIAS : -1
  SINREG = (ULTIMO_TOTAL == "") ? -1 : dn(hy, hm, hd) - dn(substr(ULTIMO_TOTAL, 1, 4) + 0, substr(ULTIMO_TOTAL, 6, 2) + 0, substr(ULTIMO_TOTAL, 9, 2) + 0)
  if (P > ESPERADO + 10) RITMO = "rápido"
  else if (P < ESPERADO - 10) RITMO = "holgado"
  else RITMO = "en línea"

  # Categorías del día a día: pasadas y cerca del límite.
  n = 0
  for (i = 1; i <= ncat; i++) if (LTIPO[CATS[i]] == "variable") L[++n] = CATS[i]
  for (i = 1; i <= nsinlim; i++) L[++n] = SINLIM[i]
  ordenar_pct(L, n)
  pasadas = ""; npas = 0; cerca = ""
  for (i = 1; i <= n; i++) {
    c = L[i]; g = gastovar(c); l = limite(c)
    if (g > l && g > 0) { npas++; pasadas = pasadas (pasadas == "" ? "" : ", ") c " (+" fmt(g - l) ")" }
    else if (l > 0 && pct(g, l) >= 80) cerca = cerca (cerca == "" ? "" : ", ") c " (" pct(g, l) "%)"
  }

  NOMNIVEL["bien"] = "bien"; NOMNIVEL["atencion"] = "atención: pasaste el 70% del margen"
  NOMNIVEL["cuidado"] = "cuidado: pasaste el 80% del margen"; NOMNIVEL["pasado"] = "te pasaste del margen del mes"
  NOMNIVEL["sin-limites"] = "sin límites del día a día en el presupuesto"

  if (QUEDA > 0 && RESTAN > 0) {
    pordia = QUEDA / RESTAN
    if (RESTAN >= 7) resto = ", unos " fmt(pordia * 7) " por semana hasta el " FINTXT
    else if (RESTAN > 1) resto = " para los " RESTAN " días que quedan (hasta el " FINTXT ")"
    else resto = " para hoy, el último día del periodo"
  }

  if (CORTO) {
    printf "nivel=%s pct=%d esperado=%d queda=%.2f pasadas=%d movimientos=%d ultimo=%s dias_sin_registro=%d dia=%d dias=%d\n", NIVEL, P, ESPERADO, QUEDA, npas, MOVS + 0, (ULTIMO == "" ? "ninguno" : ULTIMO), SINREG, DIA, DIAS
    frase = toupper(substr(NOMBRE, 1, 1)) substr(NOMBRE, 2) ", día " DIA " de " DIAS ": "
    if (MOVS == 0) frase = frase "todavía no hay movimientos registrados en este periodo; "
    if (QUEDA >= 0) frase = frase "llevas " fmt(GASTADO) " de " fmt(MARGEN) " del margen para el día a día (" P "%); te quedan " fmt(QUEDA) resto "."
    else frase = frase "llevas " fmt(GASTADO) " de " fmt(MARGEN) " del margen para el día a día (" P "%): te pasaste por " fmt(-QUEDA) "."
    frase = frase " Ritmo: " RITMO " (va el " ESPERADO "% del mes)."
    if (PROY > MARGEN * 1.05 && QUEDA >= 0 && DIA < DIAS) frase = frase " A este ritmo terminarías el periodo en " fmt(PROY) "."
    if (pasadas != "") frase = frase " Categorías pasadas: " pasadas "."
    if (cerca != "") frase = frase " Cerca del límite: " cerca "."
    print frase
    exit 0
  }

  printf "## Cómo vas: %s\n\n", NOMBRE
  printf "Periodo: %s a %s (hoy es el día %d de %d)\n\n", INI, FIN, DIA, DIAS
  printf "- **Margen para el día a día:** %s\n", fmt(MARGEN)
  printf "- **Llevas gastado:** %s (%d%%)\n", fmt(GASTADO), P
  if (QUEDA >= 0) printf "- **Te queda:** %s%s\n", fmt(QUEDA), resto
  else printf "- **Te pasaste por:** %s\n", fmt(-QUEDA)
  printf "- **Ritmo:** va el %d%% del mes y llevas el %d%% del margen: %s\n", ESPERADO, P, RITMO
  if (PROY > MARGEN * 1.05 && QUEDA >= 0 && DIA < DIAS) printf "- **A este ritmo** terminarías el periodo en %s (%s por encima del margen)\n", fmt(PROY), fmt(PROY - MARGEN)
  printf "- **Nivel:** %s (nivel=%s)\n", NOMNIVEL[NIVEL], NIVEL
  if (pasadas != "") printf "- **Categorías pasadas:** %s\n", pasadas
  if (cerca != "") printf "- **Cerca del límite:** %s\n", cerca

  if (n > 0) {
    print ""
    print "### Día a día por categoría"
    print ""
    print "| Categoría | Límite | Gastado | Queda | % |"
    print "|---|---|---|---|---|"
    for (i = 1; i <= n; i++) {
      c = L[i]; g = gastovar(c); l = limite(c)
      if (l == 0 && g == 0) continue
      marca = (g > l) ? " ⚠" : ""
      etiqueta = (c in LIM) ? c : c " (sin límite en el presupuesto)"
      printf "| %s | %s | %s | %s | %s%s |\n", etiqueta, fmt(l), fmt(g), fmt(l - g), (l > 0 ? pct(g, l) "%" : "—"), marca
    }
  }

  print ""
  print "### Compromisos e ingresos del periodo"
  print ""
  printf "- Fijos y cuotas pagados: %s de %s\n", fmt(PAGCOMP), fmt(COMPROMETIDO - APARTADO)
  printf "- Pagado con el apartado para gastos del año: %s (el apartado es de %s al mes)\n", fmt(PAGANUAL), fmt(APARTADO)
  if (INGRESO > 0) printf "- Ingresos registrados: %s de %s esperados\n", fmt(ING), fmt(INGRESO)
  else printf "- Ingresos registrados: %s\n", fmt(ING)
  if (AHO > 0) printf "- Ahorro o inversión registrado: %s\n", fmt(AHO)
  printf "- Movimientos registrados en el periodo: %d (último: %s)\n", MOVS + 0, (ULTIMO == "" ? "ninguno" : ULTIMO)
  if (SINREG >= 3) printf "- **Hace %d días que no se registra ningún movimiento.**\n", SINREG
  if (ndup > 0) {
    printf "- **Posibles duplicados (misma ref):** "
    for (i = 1; i <= ndup; i++) printf "%s%s", (i > 1 ? ", " : ""), DUP[i]
    print ""
  }
  if (malas > 0 || nlmal > 0) {
    print ""
    printf "**Filas con problemas (no se sumaron): %d**\n", malas + nlmal
    for (i = 1; i <= malas; i++) printf "- %s\n", MAL[i]
    for (i = 1; i <= nlmal; i++) printf "- limites.csv: %s\n", LMAL[i]
  }
  if (UNIDAS > 0) printf "- %d filas con \";\" dentro de la descripción: sí se sumaron, pero cambia ese \";\" por una coma.\n", UNIDAS
}
' "${ARCHIVOS[@]}" /dev/null
