# Vozes da introdução (v1 da ElevenLabs) · 11/12/2026

Pedido do Felipe (11/12/2026): "a voz tá muito ruim, a voz que a pessoa usa. Se consegue, procura vozes estranhas no Eleven Labs para usar [...] ele tá falando muito devagar no momento inteiro [...] Tem que falar mais rápido."

Antes: voz do Mac (`say`, "Reed"), desacelerada e grave (`art/audio/gerar_falas_intro_mac.sh`, arquivos em `public/audio/intro/`, mantidos).

## Agora

- Gerador: `art/audio/gerar_falas_intro_elevenlabs.py` → `public/audio/intro_v2/`. A chave da ElevenLabs vem do `.env` da Cidade das Ideias pelo ambiente; não fica no repositório.
- Modelo `eleven_multilingual_v2`, velocidade 1,12, estabilidade baixa (mais estranha), sala do bar por cima (eco curto).
- **Proprietário:** Rannox Elion (vilão sombrio, sotaque brasileiro). **Executivo:** Matthew Schmitz (entidade liminar, simpatia falsa).
- As falas ficaram de 30% a 50% mais curtas (ex.: "Seu posto é aqui..." de 10,5 s para 7,1 s). Nos silêncios que sobraram entre as falas, o relógio da cena anda mais rápido (`FAST` em `src/intro/game-intro.ts`); piscadas, VR e roteiro continuam nos mesmos tempos.
- `?vozes=v1` na URL volta às vozes e ao ritmo antigos, para comparar.

## Amostras para escolher

A mesma frase ("Veio pela vaga? Ótimo. A gente já começa. Só assina aqui. Assina logo.") em quatro vozes, em [vozes/](vozes/):

| Arquivo | Voz | Como é |
|---|---|---|
| `amostra_rannox_vilao_br.mp3` | Rannox Elion | vilão sombrio, brasileiro (**em uso**) |
| `amostra_matthew_entidade.mp3` | Matthew Schmitz | entidade estranha, falsa simpatia (sotaque de fora) |
| `amostra_mordred_vilao.mp3` | Mordred | vilão teatral, sarcástico |
| `amostra_alvaro_terror_br.mp3` | Álvaro | contador de histórias de terror, brasileiro |

Para trocar: `--voz-dono matthew` (ou `mordred`, `alvaro`) no gerador.
