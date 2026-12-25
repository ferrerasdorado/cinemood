#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
app=/Applications/Ollama.app
cli="$app/Contents/Resources/ollama"
open -g -a "$app"
for i in {1..30}; do
  curl -fsS http://127.0.0.1:11434/api/version >/dev/null 2>&1 && break
  sleep 1
done
"$cli" show translategemma:12b >/dev/null 2>&1 || "$cli" pull translategemma:12b
if curl -fsS http://127.0.0.1:8765/ | grep -q 'LIBROMOOD'; then
  echo 'Ya hay un traductor abierto. Si es la versión anterior, ciérralo con Ctrl+C y vuelve a abrir este lanzador.'
else
  echo 'Deja esta ventana abierta mientras traduces. Pulsa Ctrl+C para cerrar.'
  exec caffeinate -i python3 traducir.py
fi
