#!/usr/bin/env bash
# Corre todas las pruebas de la app. Uso: bash pruebas/todas.sh [carpeta para capturas]
set -e
cd "$(dirname "$0")/.."
OUT="${1:-$(mktemp -d)}"
node --test pruebas/*.test.js
python3 -m unittest discover -s pruebas -p 'test_*.py'
for t in historial hoy avisos agregar mas carrera ajena; do node "pruebas/$t.js" "$PWD/index.html" "$OUT"; done
for t in fijos-y-ahorro confirmar-borrado vistazo; do node "pruebas/$t.js" datos-ejemplo.json "$PWD/index.html" "$OUT"; done
echo "TODAS OK"
