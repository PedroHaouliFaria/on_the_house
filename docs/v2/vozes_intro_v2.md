# Vozes da introdução (v2: gibberish) · 11/12/2026

v1 (ElevenLabs falando português) em [vozes_intro_v1.md](vozes_intro_v1.md). Felipe, logo depois: "pensando bem acho que prefiro gibberish e nao voz real falando coisas reais. mas um gibberish bom, nao o atual que ta ruim."

## Como é o gibberish

- A voz continua humana e estranha (ElevenLabs: Rannox para o Proprietário, Matthew para o Executivo), com emoção e ritmo de verdade; as **palavras** é que são de uma língua inventada.
- Cada palavra vira uma pseudo-palavra com o **mesmo número de sílabas**, e a pontuação fica: a pergunta sobe, o "..." hesita, o "!" apressa. O sentido vai pela legenda.
- A língua é fixa: a mesma palavra soa sempre igual. "Assina" é sempre *Grovuhôr*: "Assina logo, assina logo!" vira "Grovuhôr mula, grovuhôr mula!", e o jogador reconhece a insistência sem entender a língua.
- Sílabas escuras e fechadas (v, r, k, g, sh, br, gr, dr, kh…), sem formar palavra em português.

| Fala | Gibberish |
|---|---|
| Veio pela vaga? | Geim kógrón khókei? |
| Ótimo. A gente já começa. Só assina aqui. | Neilôtrei. Hon shatraun trok brinatraush. Dran grovuhôr dômish. |
| Assina. | Grovuhôr. |
| Os clientes desta casa são... exigentes. | Tral dreikhei zeidrik leigãl lãl... vakudrutróm. |
| Boa noite. Uma Cuba Libre, por favor. | Hun zareim. Grãrau Trôtra Rãgãl, grôk mãdraun. |

Gerador: `art/audio/gerar_falas_gibberish.py` (`--mostrar` lista o texto sem gerar) → `public/audio/intro_v3/`. Na URL, `?vozes=v2` volta ao português da ElevenLabs e `?vozes=v1` às vozes do Mac.

## Tom constante (11/12/2026)

Felipe: "mas no fim ele muda o tom de voz fica mais fino". Com estabilidade 0,35 a voz derivava de tom nas falas do fim; agora estabilidade 0,62, estilo 0,25, e o sussurro sem corte de graves. Tom medido de cada fala (mediana, Hz): todas entre 63 e 96.
