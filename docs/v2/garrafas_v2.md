# Garrafas v2 · 04/12/2026

Pedido do Felipe: as garrafas estavam "todas genericas e ruins". A equipe trouxe 17 fotos de referência (em [referencias/garrafas/](referencias/garrafas/)). Cada bebida ganhou um formato próprio inspirado nelas, com **marca fictícia** e rótulo desenhado por código (nada baixado).

| Bebida no jogo | Inspiração | Formato | Marca fictícia |
|---|---|---|---|
| Rum | rum dourado de ombro alto | âmbar, ombro caído, rótulo no gargalo e no corpo, tampa dourada | Porto Escuro |
| Cachaça | cachaça de tampa amarela | alta e clara, medalhão redondo no peito, faixa embaixo | Engenho 47 |
| Whisky | escocês de garrafa quadrada | quadrada, rótulo inclinado a 24° | Carvalho Negro |
| Tequila | tequila prata | alta e clara, ombro marcado, faixa azul | Sol de Pedra |
| Gin | gin verde em gomos | vidro verde em quatro gomos, selo vermelho | Jardim Pálido |
| Vodka | frasco de boticário | corpo largo, ombro curto e redondo | Neve Funda |
| Licor de laranja | licor quadrado âmbar | quadrada, tampa de cobre | Âmbar de Sevilha |
| Campari | bitter italiano | alta e fina, anéis em relevo no ombro | Rubro |
| Vermute tinto / seco | vermute de Turim | gargalo longo, rótulo largo, faixa no gargalo; vidro vinho / verde | Noturno / Branco |
| Cola | refrigerante de vidro | cintura e caneluras, tampinha de metal | Cola Negra |
| Água com gás | garrafinha PET | plástico azulado com anéis, tampa preta | Água |
| Ginger beer | lata | lata de 350 ml | Gengibre |
| Suco de limão | garrafinha de suco | vidro verde-claro, suco verde | Limão |
| Xarope de açúcar | xarope para coquetel | fina, tampa branca com bico | Xarope |
| (decoração) Angostura | amargo aromático | frasquinho com rótulo de papel maior que a garrafa | Amargo |
| (decoração) Licor de café | licor de café | escura, rótulo amarelo | Café da Serra |

- Gerar: `blender -b -P art/blender/build_garrafas_v2.py -- <saída> [--folha]` (no Windows pelo `art/gerar_modelos.sh`; quando o Windows não responde, roda no Mac em ~20 s, a folha em ~20 s).
- No jogo: `src/lab/assets.ts` carrega `garrafas_v2` e gira cada garrafa para o rótulo olhar para o bartender. Líquido claro (vodka, gin, cachaça, água) fica transparente.
- Folha de conferência: [estilos/garrafas_v2/folha_v1.png](estilos/garrafas_v2/folha_v1.png). No jogo: [estilos/garrafas_v2/estante_no_jogo_v1.jpg](estilos/garrafas_v2/estante_no_jogo_v1.jpg).
- A luz assada do Quest foi refeita (as garrafas decorativas da estante entram nela).
