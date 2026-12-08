#!/usr/bin/env bash
# Falas PROVISÓRIAS da introdução, com as vozes pt-BR do próprio Mac (say) + ffmpeg.
# Usado em 08/12/2026 porque o Windows (Kokoro) não respondia. A versão final deve ser
# gerada pelo Kokoro no Windows, como as conversas das mesas (art/audio/gerar_conversa.py).
# Saída: public/audio/intro/<id>.ogg
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=public/audio/intro
TMP=$(mktemp -d)
mkdir -p "$OUT"

# id | voz | velocidade (palavras/min) | efeito | texto
while IFS='|' read -r id voice rate fx text; do
  [ -z "$id" ] && continue
  say -v "$voice" -r "$rate" -o "$TMP/$id.aiff" "$text"
  case "$fx" in
    dono)     # grave, lento, perto do ouvido, com a sala por trás
      af="asetrate=22050*0.82,aresample=44100,atempo=1.0,lowpass=f=5200,aecho=0.8:0.6:45|90:0.22|0.12,volume=1.6" ;;
    sussurro) # perto do ouvido, sem corpo
      af="asetrate=22050*0.8,aresample=44100,highpass=f=700,lowpass=f=6500,aecho=0.6:0.5:30|70:0.3|0.2,volume=2.2" ;;
    cliente)
      af="asetrate=22050*0.95,aresample=44100,lowpass=f=6000,aecho=0.8:0.5:40:0.12,volume=1.4" ;;
  esac
  ffmpeg -loglevel error -y -i "$TMP/$id.aiff" -af "$af" -ac 1 -c:a libopus -b:a 64k "$OUT/$id.ogg"
  echo "▶ $id"
done <<'LINES'
dono_vaga|Reed|150|dono|Veio pela vaga?
dono_otimo|Reed|155|dono|Ótimo. A gente já começa. Só assina aqui.
dono_assina1|Reed|165|dono|Assina aqui.
dono_assina2|Reed|185|dono|Assina logo.
dono_assina3|Reed|230|dono|Assina logo, assina logo.
dono_assina4|Reed|120|dono|Assina.
dono_bemvindo|Reed|150|dono|Bem-vindo ao seu primeiro dia.
dono_posto|Reed|155|dono|Seu posto é aqui. Se pedirem alguma coisa que você nunca fez, está tudo neste livro.
dono_exigentes|Reed|140|dono|Os clientes desta casa são... exigentes.
dono_espera|Reed|150|dono|E não deixe ninguém esperando.
dono_aproveite|Reed|130|sussurro|Aproveite seu primeiro dia.
executivo_pedido|Eddy|175|cliente|Boa noite. Uma Cuba Libre, por favor.
LINES
rm -rf "$TMP"
