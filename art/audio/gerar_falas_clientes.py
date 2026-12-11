#!/usr/bin/env python3
"""Falas dos 16 clientes em gibberish, cada um com uma voz estranha própria (11/12/2026).

Felipe (11/12/2026), depois de aprovar o gibberish da introdução: "Yes, customers too" (os clientes
também). Mesma língua inventada da introdução (art/audio/gerar_falas_gibberish.py: a mesma palavra
soa sempre igual, o número de sílabas e a pontuação ficam); o sentido vai pela legenda.

Por cliente (public/audio/clientes/<pedido>_<fala>.ogg):
  pedido    a fala do pedido (o que aparece na legenda quando ele chega)
  pergunta  só a Dama Pálida: o primeiro pedido, antes da resposta do bartender
  reclama1..3  uma reclamação por nível de irritação (o texto real muda com o erro; o tom, não)

Textos: node art/audio/textos_clientes.mjs > art/audio/falas_clientes.json
Chave (nunca no repositório):
  ELEVENLABS_API_KEY="$(grep '^ELEVENLABS_API_KEY=' ~/Documents/GitHub/cidadedasideias/.env | cut -d= -f2-)" \\
    python3 art/audio/gerar_falas_clientes.py [--so cuba_libre ...] [--mostrar]
"""
import argparse, json, os, subprocess, sys, tempfile, time, urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import gerar_falas_intro_elevenlabs as base  # noqa: E402
from gerar_falas_gibberish import gibberish  # noqa: E402  (já deixa a voz estável)

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'audio' / 'clientes'
TEXTOS = Path(__file__).parent / 'falas_clientes.json'

# Uma voz da biblioteca da ElevenLabs por cliente (o jeito de cada um em personagens_mascara_v1.md).
VOZES = {
    'Executivo': 'chQx45TGebwefgePtdqT',         # Matthew Schmitz: entidade liminar (o mesmo da introdução)
    'Turista': 'EkpXPRVw7LERkOks6f1W',           # Lucia: rouca, animada
    'Aposentado': 'S9V0fuqWOqX0i8Kb8ctu',        # Alden: velho cansado
    'Festeira': '9IHug8Bl51zNAM8JEBJI',          # Fuensanta: rouca, travessa
    'Cavalheiro': 'agL69Vji082CshT65Tcy',        # Lance Blackwood: aristocrata sinistro
    'Universitário': '36rVQA1AOIPwpA3Hg1tC',     # Matheus: jovem, enérgico
    'Detetive': 'kU0SNMyM92RlG0SDPUml',          # Sherlock: grave, misterioso
    'Homem Encharcado': '74huwT3oZdKjz0TWCzO8',  # Dongdong: afogado
    'Dama Pálida': 'Qbw4VpyUrHEG7NigKzty',       # Kristen: rainha fria
    'Homem Alongado': 'vfaqCOvlrKi4Zp7C2IAm',    # Malyx: demônio com eco
    'Desavisada': 'YLbVGkIB1qwI47brsSiF',        # Monica: brasileira, clara, simpática
    'Cego': 'qhH5VOAvpCwvNpmn2srO',              # Lex: goblin que sussurra
    'Sem-Rosto': 'D2jw4N9m4xePLTQ3IHjU',         # Ian: alienígena distorcido
    'Colecionador': 'UFO0Yv86wqRxAt1DmXUu',      # Mordred: vilão teatral
    'Sorridente': '6aO1exAR9bDruq155LzQ',        # Monika Sogam: sinistra, arrastada
    'Proprietário': 'NvHN9pLXN2C3JhUv7ZCi',      # Rannox: o mesmo da introdução
}
EFEITO = 'lowpass=f=7500,aecho=0.8:0.5:40:0.1,volume=1.3'


def falas(o):
    yield 'pedido', o['pedido']
    if o.get('pergunta'):
        yield 'pergunta', o['pergunta']
    for i, t in enumerate(o['reclama'], 1):
        yield f'reclama{i}', t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--so', nargs='*')
    ap.add_argument('--mostrar', action='store_true')
    args = ap.parse_args()
    pedidos = json.loads(TEXTOS.read_text())
    if args.mostrar:
        for o in pedidos:
            for k, t in falas(o):
                print(f"{o['id']:20} {k:9} {gibberish(t)}")
        return
    key = os.environ.get('ELEVENLABS_API_KEY', '').strip()
    if not key:
        sys.exit('Defina ELEVENLABS_API_KEY no ambiente (veja o topo deste arquivo).')
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for o in pedidos:
            if args.so and o['id'] not in args.so:
                continue
            for k, t in falas(o):
                mp3 = Path(tmp) / f"{o['id']}_{k}.mp3"
                for tentativa in range(3):  # a API às vezes recusa uma chamada (401/429) e aceita a seguinte
                    try:
                        base.tts(key, VOZES[o['customer']], gibberish(t), mp3)
                        break
                    except urllib.error.HTTPError as e:
                        print('  recusado', e.code, e.read()[:200], file=sys.stderr)
                        if tentativa == 2:
                            raise
                        time.sleep(5)
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(mp3), '-af', EFEITO, '-ac', '1',
                                '-c:a', 'libopus', '-b:a', '48k', str(OUT / f"{o['id']}_{k}.ogg")], check=True)
            print('▶', o['id'], o['customer'])


if __name__ == '__main__':
    main()
