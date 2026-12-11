#!/usr/bin/env python3
"""Falas da introdução com vozes da ElevenLabs (v2, 11/12/2026).

Pedido do Felipe (11/12/2026): "a voz tá muito ruim [...] procura vozes estranhas no Eleven Labs
[...] ele tá falando muito devagar no momento inteiro [...] Tem que falar mais rápido."
A v1 (art/audio/gerar_falas_intro_mac.sh, voz do Mac desacelerada) continua em public/audio/intro/.

Saída: public/audio/intro_v2/<id>.ogg (mono, Opus 64 kb/s).

A chave NUNCA fica no repositório. Passe pelo ambiente, lendo do .env da Cidade das Ideias:
  ELEVENLABS_API_KEY="$(grep '^ELEVENLABS_API_KEY=' ~/Documents/GitHub/cidadedasideias/.env | cut -d= -f2-)" \\
    python3 art/audio/gerar_falas_intro_elevenlabs.py [--voz-dono ID]
"""
import argparse, json, os, subprocess, sys, tempfile, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'audio' / 'intro_v2'

# Vozes da biblioteca da ElevenLabs (escolhidas em 11/12/2026; amostras em docs/v2/vozes_intro_v1.md)
VOZES = {
    'rannox': 'NvHN9pLXN2C3JhUv7ZCi',   # Rannox Elion: vilão sombrio, sotaque brasileiro (o Proprietário)
    'matthew': 'chQx45TGebwefgePtdqT',  # Matthew Schmitz: entidade liminar, simpatia falsa (o Executivo)
    'mordred': 'UFO0Yv86wqRxAt1DmXUu',  # Mordred: vilão teatral (alternativa)
    'alvaro': 'I5Mp8yDo0fn7upNW3DzQ',   # Álvaro: contador de terror, brasileiro (alternativa)
}
RAPIDO = {'stability': 0.35, 'similarity_boost': 0.8, 'style': 0.45, 'use_speaker_boost': True, 'speed': 1.12}

# id | quem | efeito | texto   (efeito: dono = sala do bar; sussurro = perto do ouvido; cliente)
FALAS = [
    ('dono_vaga', 'dono', 'dono', 'Veio pela vaga?'),
    ('dono_otimo', 'dono', 'dono', 'Ótimo. A gente já começa. Só assina aqui.'),
    ('dono_assina1', 'dono', 'dono', 'Assina aqui.'),
    ('dono_assina2', 'dono', 'dono', 'Assina logo.'),
    ('dono_assina3', 'dono', 'dono', 'Assina logo, assina logo!'),
    ('dono_assina4', 'dono', 'dono', 'Assina.'),
    ('dono_bemvindo', 'dono', 'dono', 'Bem-vindo ao seu primeiro dia.'),
    ('dono_posto', 'dono', 'dono', 'Seu posto é aqui. Se pedirem alguma coisa que você nunca fez, está tudo neste livro.'),
    ('dono_exigentes', 'dono', 'dono', 'Os clientes desta casa são... exigentes.'),
    ('dono_espera', 'dono', 'dono', 'E não deixe ninguém esperando.'),
    ('dono_aproveite', 'dono', 'sussurro', 'Aproveite seu primeiro dia.'),
    ('executivo_pedido', 'executivo', 'cliente', 'Boa noite. Uma Cuba Libre, por favor.'),
]
EFEITOS = {
    'dono': 'lowpass=f=7000,aecho=0.8:0.6:45|90:0.18|0.09,volume=1.4',
    'sussurro': 'highpass=f=500,lowpass=f=7000,aecho=0.6:0.5:30|70:0.3|0.2,volume=2.0',
    'cliente': 'lowpass=f=7000,aecho=0.8:0.5:40:0.1,volume=1.3',
}


def tts(key, voice, text, out):
    body = json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2', 'voice_settings': RAPIDO}).encode()
    req = urllib.request.Request(
        f'https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128',
        data=body, headers={'xi-api-key': key, 'Content-Type': 'application/json'})
    out.write_bytes(urllib.request.urlopen(req, timeout=120).read())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voz-dono', default='rannox', choices=VOZES)
    ap.add_argument('--voz-executivo', default='matthew', choices=VOZES)
    ap.add_argument('--so', nargs='*', help='gera só estes ids')
    args = ap.parse_args()
    key = os.environ.get('ELEVENLABS_API_KEY', '').strip()
    if not key:
        sys.exit('Defina ELEVENLABS_API_KEY no ambiente (veja o topo deste arquivo).')
    OUT.mkdir(parents=True, exist_ok=True)
    quem = {'dono': VOZES[args.voz_dono], 'executivo': VOZES[args.voz_executivo]}
    with tempfile.TemporaryDirectory() as tmp:
        for fid, who, fx, text in FALAS:
            if args.so and fid not in args.so:
                continue
            mp3 = Path(tmp) / (fid + '.mp3')
            tts(key, quem[who], text, mp3)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(mp3), '-af', EFEITOS[fx],
                            '-ac', '1', '-c:a', 'libopus', '-b:a', '64k', str(OUT / (fid + '.ogg'))], check=True)
            print('▶', fid)


if __name__ == '__main__':
    main()
