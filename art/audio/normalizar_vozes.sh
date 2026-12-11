#!/bin/sh
# Deixa as vozes em gibberish no mesmo volume (loudnorm -16 LUFS), em pastas novas (acervo: nada se sobrescreve).
# Felipe (11/12/2026): "a voz do gerente no inicio ta muito baixa nao ta pra ouvir nada".
# Uso: sh art/audio/normalizar_vozes.sh   (de dentro do repositório)
set -e
cd public/audio
norm() { mkdir -p "$2"; for f in "$1"/*.ogg; do
  ffmpeg -loglevel error -y -i "$f" -af "loudnorm=I=-16:TP=-1.5:LRA=11" -ar 48000 -ac 1 -c:a libopus -b:a 48k "$2/$(basename "$f")"
done; }
norm intro_v3 intro_v4
norm clientes clientes_v2
