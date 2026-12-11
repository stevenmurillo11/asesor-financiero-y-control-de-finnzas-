#!/usr/bin/env bash
# Corre todas las pruebas de la app. Uso: bash pruebas/todas.sh [carpeta para capturas]
set -e
cd "$(dirname "$0")/.."
OUT="${1:-$(mktemp -d)}"
# La copia de la app que lleva el plugin tiene que ser igual a esta (la pone herramientas/copiar-al-plugin.sh).
for f in index.html estilos.css logica ui; do diff -r "$f" "../plugins/asesor-financiero/app/$f" >/dev/null || { echo "La copia del plugin está vieja: corre bash app/herramientas/copiar-al-plugin.sh"; exit 1; }; done
node --test pruebas/*.test.js
python3 -m unittest discover -s pruebas -p 'test_*.py'
for t in historial hoy avisos agregar mas carrera ajena; do node "pruebas/$t.js" "$PWD/index.html" "$OUT"; done
for t in fijos-y-ahorro confirmar-borrado vistazo; do node "pruebas/$t.js" datos-ejemplo.json "$PWD/index.html" "$OUT"; done
echo "TODAS OK"
