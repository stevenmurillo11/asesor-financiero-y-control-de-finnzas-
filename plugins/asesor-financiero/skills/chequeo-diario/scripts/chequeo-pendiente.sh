#!/usr/bin/env bash
# chequeo-pendiente.sh: dice si a la persona le toca el chequeo diario.
#
# Uso: bash chequeo-pendiente.sh CARPETA_DE_DATOS
#
# Lee la línea "- Chequeo diario: 21:00 (America/Los_Angeles), todos los días"
# de perfil.md y lo ya registrado en registro/chequeos.md, y cuenta TODOS los
# días sin registrar desde que se activó el chequeo ("# desde="): ninguno se
# olvida. Hoy cuenta solo si ya pasó la hora. Imprime dos líneas:
#   1. Datos, para los hooks:
#      configurado=no
#      configurado=si app=si|no estado=activo|pausado pendiente=si|no faltan=N hoy_falta=si|no
#        ayer_falta=si|no esperan_datos=K dias=AAAA-MM-DD..AAAA-MM-DD,AAAA-MM-DD
#        hoy=AAAA-MM-DD ayer=AAAA-MM-DD hora=HH:MM zona=Zona/IANA zona_ok=si|no
#        ahora=AAAA-MM-DDTHH:MM dia=lunes
#      "faltan" incluye los días marcados "pendiente:" (no los recordaba y
#      esperan un extracto o capturas); "esperan_datos" dice cuántos son.
#   2. Una frase en español con lo mismo.
#
# En chequeos.md, un día queda cubierto con una línea "- AAAA-MM-DD: ..." o con
# un rango "- AAAA-MM-DD a AAAA-MM-DD: ...". Si el texto después de la fecha
# empieza con "pendiente", el día sigue contando como faltante.
#
# Solo usa bash (3.2 o más nuevo) y una llamada a date. Para pruebas,
# ASESOR_AHORA="AAAA-MM-DD HH:MM" fija la fecha y la hora de la persona.

set -u

DATA="${1:-}"
if [ -z "$DATA" ]; then
  echo "uso: bash chequeo-pendiente.sh CARPETA_DE_DATOS" >&2
  exit 1
fi
PERFIL="$DATA/perfil.md"
CHEQUEOS="$DATA/registro/chequeos.md"

# --- La línea del perfil -------------------------------------------------------
linea=""
APP=no
if [ -r "$PERFIL" ]; then
  while IFS= read -r l || [ -n "$l" ]; do
    t="${l//\*/}"                       # sin negritas de Markdown
    t="${t#"${t%%[![:space:]]*}"}"      # sin espacios al inicio
    case "$t" in
      "- Chequeo diario:"*|"- chequeo diario:"*|"- Chequeo Diario:"*)
        [ -z "$linea" ] && linea="${t#*:}" ;;
      "- App del celular:"*|"- app del celular:"*|"- App del Celular:"*)
        v="${t#*:}"; v="${v#"${v%%[![:space:]]*}"}"
        case "$v" in s[ií]*|S[IÍií]*) APP=si ;; esac ;;
    esac
  done < "$PERFIL"
fi
if [ -z "$linea" ]; then
  echo "configurado=no"
  echo "El chequeo diario no está configurado."
  exit 0
fi

# Hora: "21:00", "9:30" o "9 pm" / "9:30 p. m.".
H=21; M=0
re24='([0-2]?[0-9]):([0-5][0-9])'
re12='([0-1]?[0-9])(:([0-5][0-9]))?[[:space:]]*([aApP])\.?[[:space:]]*[mM]'
if [[ $linea =~ $re12 ]]; then
  H=$((10#${BASH_REMATCH[1]})); M=$((10#${BASH_REMATCH[3]:-0}))
  case "${BASH_REMATCH[4]}" in
    [pP]) [ "$H" -lt 12 ] && H=$((H + 12)) ;;
    [aA]) [ "$H" -eq 12 ] && H=0 ;;
  esac
elif [[ $linea =~ $re24 ]]; then
  H=$((10#${BASH_REMATCH[1]})); M=$((10#${BASH_REMATCH[2]}))
fi
[ "$H" -le 23 ] || H=21
printf -v HORA '%02d:%02d' "$H" "$M"

# Zona horaria: el primer "Region/Ciudad" de la línea.
ZONA=""
rez='([A-Za-z_]+/[A-Za-z_]+(/[A-Za-z_]+)?)'
[[ $linea =~ $rez ]] && ZONA="${BASH_REMATCH[1]}"

ESTADO=activo
case "$linea" in *ausad*|*esactivad*) ESTADO=pausado ;; esac
# "pausado desde AAAA-MM-DD hasta AAAA-MM-DD": esos días no cuentan, y el día
# "hasta" vuelve solo (se revisa más abajo, con la fecha de hoy).
PAUSA_DESDE=""; PAUSA_HASTA=""
rph='hasta[[:space:]]+(el[[:space:]]+)?([0-9]{4}-[0-9]{2}-[0-9]{2})'
rpd='ausad[oa][[:space:]]+desde[[:space:]]+(el[[:space:]]+)?([0-9]{4}-[0-9]{2}-[0-9]{2})'
if [ "$ESTADO" = pausado ]; then
  [[ $linea =~ $rph ]] && PAUSA_HASTA="${BASH_REMATCH[2]}"
  [[ $linea =~ $rpd ]] && PAUSA_DESDE="${BASH_REMATCH[2]}"
fi
SOLO_SEMANA=no
case "$linea" in *unes\ a\ viernes*|*"días hábiles"*|*"dias habiles"*) SOLO_SEMANA=si ;; esac

# --- Fecha y hora de la persona ------------------------------------------------
ZONA_OK=no
if [ -n "${ASESOR_AHORA:-}" ]; then
  AHORA="$ASESOR_AHORA"; ZONA_OK=prueba
else
  if [ -n "$ZONA" ]; then
    for d in /usr/share/zoneinfo /usr/lib/zoneinfo /usr/share/lib/zoneinfo /var/db/timezone/zoneinfo; do
      if [ -f "$d/$ZONA" ]; then ZONA_OK=si; break; fi
    done
  fi
  if [ "$ZONA_OK" = si ]; then
    AHORA=$(TZ="$ZONA" date '+%Y-%m-%d %H:%M' 2>/dev/null)
  else
    AHORA=$(date '+%Y-%m-%d %H:%M' 2>/dev/null)   # la hora del computador
  fi
fi
ref='^([0-9]{4})-([0-9]{2})-([0-9]{2})[ T]([0-9]{2}):([0-9]{2})'
if ! [[ $AHORA =~ $ref ]]; then
  echo "No pude leer la fecha y la hora ('$AHORA')." >&2
  exit 3
fi
Y=$((10#${BASH_REMATCH[1]})); MES=$((10#${BASH_REMATCH[2]})); D=$((10#${BASH_REMATCH[3]}))
AH=$((10#${BASH_REMATCH[4]})); AM=$((10#${BASH_REMATCH[5]}))

# Días desde 1970-01-01 y vuelta (algoritmo de calendario civil, sin date -d).
a_dias() {
  local y=$1 m=$2 d=$3
  [ "$m" -le 2 ] && y=$((y - 1))
  local era=$((y / 400)); local yoe=$((y - era * 400))
  local mp=$(((m + 9) % 12)); local doy=$(((153 * mp + 2) / 5 + d - 1))
  local doe=$((yoe * 365 + yoe / 4 - yoe / 100 + doy))
  DIAS=$((era * 146097 + doe - 719468))
}
a_fecha() {
  local z=$(($1 + 719468)); local era=$((z / 146097)); local doe=$((z - era * 146097))
  local yoe=$(((doe - doe / 1460 + doe / 36524 - doe / 146096) / 365))
  local y=$((yoe + era * 400)); local doy=$((doe - (365 * yoe + yoe / 4 - yoe / 100)))
  local mp=$(((5 * doy + 2) / 153)); local d=$((doy - (153 * mp + 2) / 5 + 1))
  local m; if [ "$mp" -lt 10 ]; then m=$((mp + 3)); else m=$((mp - 9)); fi
  [ "$m" -le 2 ] && y=$((y + 1))
  printf -v FECHA '%04d-%02d-%02d' "$y" "$m" "$d"
}

a_dias "$Y" "$MES" "$D"; N_HOY=$DIAS
a_fecha "$N_HOY"; HOY=$FECHA
a_fecha $((N_HOY - 1)); AYER=$FECHA
NOMBRES=(domingo lunes martes miércoles jueves viernes sábado)
W_HOY=$(((N_HOY + 4) % 7)); W_AYER=$(((N_HOY + 3) % 7))
DIA="${NOMBRES[$W_HOY]}"
printf -v AHORA_ISO '%sT%02d:%02d' "$HOY" "$AH" "$AM"

# Si la pausa tenía fecha de regreso y ya llegó, el chequeo vuelve a estar activo.
if [ "$ESTADO" = pausado ] && [ -n "$PAUSA_HASTA" ] && ! [[ $PAUSA_HASTA > $HOY ]]; then
  ESTADO=activo
fi

toca() {   # toca DIA_SEMANA -> 0 si ese día hay chequeo
  [ "$SOLO_SEMANA" = no ] && return 0
  [ "$1" -ge 1 ] && [ "$1" -le 5 ]
}

a_num() {  # a_num AAAA-MM-DD -> NUM (días desde 1970); 1 si la fecha no sirve
  local rf='^([0-9]{4})-([0-9]{2})-([0-9]{2})'
  [[ $1 =~ $rf ]] || return 1
  a_dias $((10#${BASH_REMATCH[1]})) $((10#${BASH_REMATCH[2]})) $((10#${BASH_REMATCH[3]}))
  NUM=$DIAS
}

# --- Lo que ya se registró -------------------------------------------------------
# CUB[n]=1 si el día n está cubierto; ESP[n]=1 si quedó "pendiente" (espera datos).
# Arreglos indexados (bash 3.2 no tiene asociativos); los índices son días desde 1970.
CUB=(); ESP=(); DESDE=""
rr='^-[[:space:]]+([0-9]{4}-[0-9]{2}-[0-9]{2})([[:space:]]+(a|al|hasta)[[:space:]]+([0-9]{4}-[0-9]{2}-[0-9]{2}))?[[:space:]]*:?[[:space:]]*(.*)$'
if [ -r "$CHEQUEOS" ]; then
  while IFS= read -r l || [ -n "$l" ]; do
    t="${l#"${l%%[![:space:]]*}"}"
    case "$t" in
      "# desde="*) DESDE="${t#\# desde=}"; DESDE="${DESDE:0:10}"; continue ;;
    esac
    [[ $t =~ $rr ]] || continue
    d1="${BASH_REMATCH[1]}"; d2="${BASH_REMATCH[4]:-$d1}"; resto="${BASH_REMATCH[5]}"
    a_num "$d1" || continue; n1=$NUM
    a_num "$d2" || continue; n2=$NUM
    [ "$n2" -ge "$n1" ] || continue
    [ $((n2 - n1)) -le 400 ] || n2=$((n1 + 400))
    espera=no
    case "$resto" in [Pp]endiente*) espera=si ;; esac
    n=$n1
    while [ "$n" -le "$n2" ]; do
      if [ "$espera" = si ]; then
        [ -n "${CUB[$n]:-}" ] || ESP[$n]=1
      else
        CUB[$n]=1; unset 'ESP[$n]'
      fi
      n=$((n + 1))
    done
  done < "$CHEQUEOS"
fi

# --- Días que faltan -------------------------------------------------------------
N_PD=-1; N_PH=-1
[ -n "$PAUSA_DESDE" ] && a_num "$PAUSA_DESDE" && N_PD=$NUM
[ -n "$PAUSA_HASTA" ] && a_num "$PAUSA_HASTA" && N_PH=$NUM

en_pausa() {  # en_pausa NUM -> 0 si ese día estaba pausado
  [ "$N_PH" -ge 0 ] || return 1
  [ "$1" -lt "$N_PH" ] || return 1
  [ "$N_PD" -lt 0 ] || [ "$1" -ge "$N_PD" ]
}

FALTAN=0; ESPERAN=0; HOY_FALTA=no; AYER_FALTA=no; DIAS_TXT=""; RANGOS=0
ini=-1; fin=-1
cerrar_rango() {
  [ "$ini" -ge 0 ] || return 0
  RANGOS=$((RANGOS + 1))
  if [ "$RANGOS" -le 12 ]; then
    a_fecha "$ini"; local f1=$FECHA
    if [ "$fin" -gt "$ini" ]; then a_fecha "$fin"; f1="$f1..$FECHA"; fi
    DIAS_TXT="${DIAS_TXT:+$DIAS_TXT,}$f1"
  elif [ "$RANGOS" -eq 13 ]; then
    DIAS_TXT="$DIAS_TXT,…"
  fi
  ini=-1; fin=-1
}

if [ "$ESTADO" = activo ] && [ -n "$DESDE" ] && a_num "$DESDE"; then
  n=$NUM
  ultimo=$N_HOY
  [ $((AH * 60 + AM)) -ge $((H * 60 + M)) ] || ultimo=$((N_HOY - 1))
  [ $((ultimo - n)) -le 3660 ] || n=$((ultimo - 3660))   # tope de diez años
  while [ "$n" -le "$ultimo" ]; do
    falta=no
    if toca $(((n + 4) % 7)) && ! en_pausa "$n" && [ -z "${CUB[$n]:-}" ]; then
      falta=si
      FALTAN=$((FALTAN + 1))
      [ -n "${ESP[$n]:-}" ] && ESPERAN=$((ESPERAN + 1))
      [ "$n" -eq "$N_HOY" ] && HOY_FALTA=si
      [ "$n" -eq $((N_HOY - 1)) ] && AYER_FALTA=si
    fi
    if [ "$falta" = si ]; then
      if [ "$fin" -eq $((n - 1)) ]; then fin=$n; else cerrar_rango; ini=$n; fin=$n; fi
    fi
    n=$((n + 1))
  done
  cerrar_rango
fi
# Con la app del celular, los días se cierran en la app («Mi día») y la app lleva
# la cuenta: aquí no se cuenta ninguno, para no llevar dos cuentas distintas.
if [ "$APP" = si ]; then
  FALTAN=0; HOY_FALTA=no; AYER_FALTA=no; ESPERAN=0; DIAS_TXT=""
fi
PEND=no; [ "$FALTAN" -gt 0 ] && PEND=si

echo "configurado=si app=$APP estado=$ESTADO pendiente=$PEND faltan=$FALTAN hoy_falta=$HOY_FALTA ayer_falta=$AYER_FALTA esperan_datos=$ESPERAN dias=${DIAS_TXT:-ninguno} hoy=$HOY ayer=$AYER hora=$HORA zona=${ZONA:-local} zona_ok=$ZONA_OK ahora=$AHORA_ISO dia=$DIA"

lugar="hora de ${ZONA:-este computador}"
[ "$ZONA_OK" = no ] && [ -n "$ZONA" ] && lugar="hora de este computador (no encontré la zona $ZONA)"
inicio="Son las ${AHORA_ISO#*T} del $DIA $HOY ($lugar)"
if [ "$ESTADO" = pausado ]; then
  if [ -n "$PAUSA_HASTA" ]; then echo "El chequeo diario está pausado hasta el $PAUSA_HASTA."; else echo "El chequeo diario está pausado."; fi
elif [ "$APP" = si ]; then
  echo "$inicio. Cierra sus días en su app del celular («Mi día»), que lleva la cuenta de días pendientes; el chat no la lleva (el chequeo es a las $HORA)."
elif [ -z "$DESDE" ]; then
  echo "$inicio. El chequeo es a las $HORA; todavía no hay registro de chequeos (falta registro/chequeos.md con su línea \"# desde=\")."
elif [ "$FALTAN" -eq 0 ]; then
  echo "$inicio. No falta ningún día por registrar (el chequeo es a las $HORA)."
else
  if [ "$FALTAN" -eq 1 ]; then cuantos="falta 1 día"; else cuantos="faltan $FALTAN días"; fi
  extra=""
  if [ "$ESPERAN" -eq 1 ]; then extra=" Uno de ellos no lo recordaba y espera un extracto o capturas."
  elif [ "$ESPERAN" -gt 1 ]; then extra=" De esos, $ESPERAN no los recordaba y esperan un extracto o capturas."; fi
  legible="${DIAS_TXT//../ a }"; legible="${legible//,/, }"
  echo "$inicio. Por registrar $cuantos: $legible.$extra"
fi
exit 0
