#!/usr/bin/env bash
# chequeo-pendiente.sh: dice si a la persona le toca el chequeo diario.
#
# Uso: bash chequeo-pendiente.sh CARPETA_DE_DATOS
#
# Lee la línea "- Chequeo diario: 21:00 (America/Los_Angeles), todos los días"
# de perfil.md y los días ya hechos de registro/chequeos.md. Imprime dos líneas:
#   1. Datos, para los hooks:
#      configurado=no
#      configurado=si estado=activo|pausado pendiente=hoy|ayer|ambos|no hoy=AAAA-MM-DD
#        ayer=AAAA-MM-DD hora=HH:MM zona=Zona/IANA zona_ok=si|no ahora=AAAA-MM-DDTHH:MM dia=lunes
#   2. Una frase en español con lo mismo.
#
# "pendiente=ayer" solo sale si el chequeo ya estaba activo ayer ("# desde=" en
# chequeos.md): nunca pregunta por días de antes de configurarlo, ni por los de
# hace más de un día (esos se cuadran con el extracto del mes).
#
# Solo usa bash y una llamada a date. Para pruebas, ASESOR_AHORA="AAAA-MM-DD HH:MM"
# fija la fecha y la hora de la persona.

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
if [ -r "$PERFIL" ]; then
  while IFS= read -r l || [ -n "$l" ]; do
    t="${l//\*/}"                       # sin negritas de Markdown
    t="${t#"${t%%[![:space:]]*}"}"      # sin espacios al inicio
    case "$t" in
      "- Chequeo diario:"*|"- chequeo diario:"*|"- Chequeo Diario:"*)
        linea="${t#*:}"; break ;;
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
# "pausado hasta AAAA-MM-DD": vuelve solo ese día (se revisa más abajo, con la fecha de hoy).
PAUSA_HASTA=""
rph='ausad[oa][[:space:]]+hasta[[:space:]]+(el[[:space:]]+)?([0-9]{4}-[0-9]{2}-[0-9]{2})'
[[ $linea =~ $rph ]] && PAUSA_HASTA="${BASH_REMATCH[2]}"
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

# --- Lo que ya se hizo -----------------------------------------------------------
HECHO_HOY=no; HECHO_AYER=no; DESDE=""
if [ -r "$CHEQUEOS" ]; then
  while IFS= read -r l || [ -n "$l" ]; do
    t="${l#"${l%%[![:space:]]*}"}"
    case "$t" in
      "# desde="*) DESDE="${t#\# desde=}"; DESDE="${DESDE:0:10}" ;;
      "- $HOY"*) HECHO_HOY=si ;;
      "- $AYER"*) HECHO_AYER=si ;;
    esac
  done < "$CHEQUEOS"
fi

PEND_HOY=no; PEND_AYER=no
if [ "$ESTADO" = activo ]; then
  if toca "$W_HOY" && [ "$HECHO_HOY" = no ] && [ $((AH * 60 + AM)) -ge $((H * 60 + M)) ]; then
    PEND_HOY=si
  fi
  # Ayer, solo si el chequeo ya estaba activo ayer (las fechas ISO se comparan como texto).
  if toca "$W_AYER" && [ "$HECHO_AYER" = no ] && [ -n "$DESDE" ] && ! [[ $DESDE > $AYER ]] \
     && { [ -z "$PAUSA_HASTA" ] || ! [[ $PAUSA_HASTA > $AYER ]]; }; then
    PEND_AYER=si
  fi
fi
case "$PEND_HOY$PEND_AYER" in
  sisi) PEND=ambos ;; sino) PEND=hoy ;; nosi) PEND=ayer ;; *) PEND=no ;;
esac

echo "configurado=si estado=$ESTADO pendiente=$PEND hoy=$HOY ayer=$AYER hora=$HORA zona=${ZONA:-local} zona_ok=$ZONA_OK ahora=$AHORA_ISO dia=$DIA"

lugar="hora de ${ZONA:-este computador}"
[ "$ZONA_OK" = no ] && [ -n "$ZONA" ] && lugar="hora de este computador (no encontré la zona $ZONA)"
case "$ESTADO/$PEND" in
  pausado/*) if [ -n "$PAUSA_HASTA" ]; then echo "El chequeo diario está pausado hasta el $PAUSA_HASTA."; else echo "El chequeo diario está pausado."; fi ;;
  */hoy)   echo "Son las ${AHORA_ISO#*T} del $DIA $HOY ($lugar): ya pasó la hora del chequeo ($HORA) y el de hoy no se ha hecho." ;;
  */ayer)  echo "Son las ${AHORA_ISO#*T} del $DIA $HOY ($lugar): el chequeo de ayer ($AYER) quedó sin hacer." ;;
  */ambos) echo "Son las ${AHORA_ISO#*T} del $DIA $HOY ($lugar): faltan el chequeo de ayer ($AYER) y el de hoy." ;;
  *)       echo "Son las ${AHORA_ISO#*T} del $DIA $HOY ($lugar): no hay chequeo pendiente (es a las $HORA)." ;;
esac
exit 0
