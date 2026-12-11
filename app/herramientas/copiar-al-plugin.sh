#!/usr/bin/env bash
# Copia al plugin lo que se publica de la app (index.html, estilos.css, logica/, ui/), para que la skill
# app-celular pueda publicarla en la cuenta de cada persona. Correr después de cambiar la app.
# Uso: bash app/herramientas/copiar-al-plugin.sh
set -euo pipefail
APP="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$APP/../plugins/asesor-financiero/app"
rm -rf "$DEST"
mkdir -p "$DEST"
cp "$APP/index.html" "$APP/estilos.css" "$DEST/"
cp -R "$APP/logica" "$APP/ui" "$DEST/"
echo "Copiada a plugins/asesor-financiero/app/"
