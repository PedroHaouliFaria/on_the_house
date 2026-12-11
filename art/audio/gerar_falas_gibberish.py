#!/usr/bin/env python3
"""Falas em gibberish (língua inventada) com vozes estranhas da ElevenLabs (v3 das falas, 11/12/2026).

Felipe (11/12/2026): "pensando bem acho que prefiro gibberish e nao voz real falando coisas reais.
mas um gibberish bom, nao o atual que ta ruim."

Como fica bom: a voz é humana (timbre, emoção e ritmo de verdade), mas as palavras são de uma língua
inventada. Cada palavra da fala vira uma pseudo-palavra com o MESMO número de sílabas, e a pontuação
fica (pergunta sobe, "..." hesita, "!" apressa). O sentido vai pela legenda. A língua é fixa (mesma
palavra → mesma pseudo-palavra), então "Assina" soa sempre igual e o jogador reconhece a insistência.

Saída: public/audio/intro_v3/<id>.ogg. As versões anteriores continuam (intro/ = Mac, intro_v2/ =
ElevenLabs falando português).

A chave NUNCA fica no repositório:
  ELEVENLABS_API_KEY="$(grep '^ELEVENLABS_API_KEY=' ~/Documents/GitHub/cidadedasideias/.env | cut -d= -f2-)" \\
    python3 art/audio/gerar_falas_gibberish.py [--so dono_vaga ...] [--mostrar]
"""
import argparse, hashlib, os, re, subprocess, sys, tempfile, unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import gerar_falas_intro_elevenlabs as base  # noqa: E402
from gerar_falas_intro_elevenlabs import EFEITOS, FALAS, VOZES, tts  # noqa: E402

# Felipe (11/12/2026): "mas no fim ele muda o tom de voz fica mais fino". Com estabilidade baixa a
# voz subia de tom nas falas do fim (até ~270 Hz contra ~90 Hz). Mais estável, mesma velocidade, e
# o sussurro do fim sem o corte de graves (era ele que afinava a voz).
base.RAPIDO.update({'stability': 0.62, 'style': 0.25})
EFEITOS['sussurro'] = 'lowpass=f=6500,aecho=0.6:0.5:30|70:0.3|0.2,volume=1.8'

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'audio' / 'intro_v3'

# Sílabas da língua da casa: sons escuros e fechados, nada que forme palavra em português.
ATAQUES = ['v', 'r', 'm', 'n', 'k', 'g', 'd', 'z', 'sh', 'l', 'br', 'gr', 'dr', 'tr', 'kh', 'h', 'b']
VOGAIS = ['a', 'o', 'u', 'e', 'i', 'ó', 'ô', 'ã', 'au', 'ei']
CODAS = ['', '', '', 'n', 'r', 'sh', 'l', 'm', 'k']
EVITAR = {'bunda', 'merda', 'porra', 'caga', 'puta', 'mama', 'cu', 'pau', 'vai', 'mau', 'nu'}


def silabas(palavra):
    sem = unicodedata.normalize('NFD', palavra.lower())
    sem = ''.join(c for c in sem if unicodedata.category(c) != 'Mn')
    grupos = re.findall(r'[aeiouy]+', sem)
    return max(1, len(grupos))


def pseudo(palavra):
    """Mesma palavra → mesma pseudo-palavra (hash da palavra)."""
    n = silabas(palavra)
    h = hashlib.sha256(palavra.lower().encode()).digest()
    k = 0
    while True:
        partes = []
        for i in range(n):
            a = ATAQUES[h[(3 * i + k) % len(h)] % len(ATAQUES)]
            v = VOGAIS[h[(3 * i + 1 + k) % len(h)] % len(VOGAIS)]
            c = CODAS[h[(3 * i + 2 + k) % len(h)] % len(CODAS)] if i == n - 1 else ''
            partes.append(a + v + c)
        p = ''.join(partes)
        if p not in EVITAR and not any(x in p for x in ('cu', 'puta', 'merd')):
            return p
        k += 1


def gibberish(texto):
    def troca(m):
        w = m.group(0)
        g = pseudo(w)
        return g.capitalize() if w[0].isupper() else g
    return re.sub(r"[A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)*", troca, texto)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voz-dono', default='rannox', choices=VOZES)
    ap.add_argument('--voz-executivo', default='matthew', choices=VOZES)
    ap.add_argument('--so', nargs='*')
    ap.add_argument('--mostrar', action='store_true', help='só mostra o texto em gibberish, sem gerar')
    args = ap.parse_args()
    if args.mostrar:
        for fid, _, _, text in FALAS:
            print(f'{fid:18} {text}  →  {gibberish(text)}')
        return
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
            tts(key, quem[who], gibberish(text), mp3)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(mp3), '-af', EFEITOS[fx],
                            '-ac', '1', '-c:a', 'libopus', '-b:a', '64k', str(OUT / (fid + '.ogg'))], check=True)
            print('▶', fid, '·', gibberish(text))


if __name__ == '__main__':
    main()
