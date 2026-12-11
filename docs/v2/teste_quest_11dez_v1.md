# Ajustes depois do teste no Quest · 11/12/2026 (v1)

Pedidos do Felipe testando no Quest, com as palavras dele, e o que mudou.

## Coqueteleira
"Só faça com que, pegando e jogando, mexendo pra cima, pra baixo, ou mexendo em qualquer direção, ou seja, quando faz o barulho de mexer, essas três vezes já contam como batida e mostra isso claramente"
- Cada barulho do gelo é uma batida, em qualquer direção e posição (não precisa mais ficar em pé nem seguir um eixo). Na terceira, está batido.
- A cada batida: vibração e o anel dourado enche um terço. Na terceira: vibração forte, tinido de metal e a palavra "Batido" fica sobre a coqueteleira. A tampa encaixa sozinha na primeira.
- Livro: "Chacoalhe a coqueteleira e despeje na taça Coupe." ("tirar a instrução ruim [...] diga apenas para mexer a coqueteleira").
- Código: `shakeBeat` em `src/interaction/controls.ts`.

## Avisos na tela
"aqueles textos que aparecem na tela, tipo "drink aceito", estão muito ruins [...] Deixa o diálogo como texto que aparece na tela."
- No VR saíram todos os avisos do sistema; fica só a fala do cliente (`VR_TOASTS = false` em `station.ts`).

## Lesma
"Está impossível a gente pegar a lezma [...] não consegue abaixar tanto"
- Ela saiu do chão: rasteja na lateral do armário da esquerda, na altura da cintura, com o rastro de gosma (`event-paths.js`, `environment.ts`).

## Clientes
"Ele deve sentar na mesa e, de lá, ficar [...] todos que entrarem sentam nas mesas" e "na mesa da esquerda do fundo, tem uns clientes [...] nem são o modelo certo"
- Servido, quem entrou pela porta anda até o lugar livre mais perto do balcão (cadeiras das mesas e bancos das cabines), senta e deixa o drink na mesa. Fica lá até o fim da noite.
- O casal de bonecos do protótipo na cabine do fundo saiu do jogo (continua no laboratório de arte).
- Versões sentadas das 11 pessoas, geradas no Blender do Windows pelo mesmo `build_mascaras.py` (só a pose muda): `public/models/pessoas/mascara_<id>_sentado.glb` e `_leve`. Folha: [imagens/clientes_sentados_v1_folha.png](imagens/clientes_sentados_v1_folha.png).
- A luz assada foi refeita sem o casal (`art/gerar_luz.sh`); a anterior está no git.

## Piano
"atualmente, a música do piano só está ambiente, não está respondendo [...] quando aparece um pedido estranho [...] a música fique estranha" e "quando o detetive vira e tem a cara no verso dele, deve ter [...] um bram no piano"
- Pedido estranho no balcão (barata, gosma, sangue, aranha, partes do corpo): a balada vira outra música enquanto o cliente está ali (bordão grave em trítono, acordes presos, melodia torta e esparsa, notas agudas soltas).
- Quando o cliente estranho chega: notas agudas que se arrastam. O Proprietário chega com um "bram".
- "Bram" (acorde grave dissonante, e o pianista para um compasso): o Detetive dando as costas e cada parte do corpo arrancada.
- Reclamação: acorde azedo. Drink aceito: a frase resolve.
- Código: `setStrange` e `sting` em `src/audio/piano.ts`; `updateMusic` em `station.ts`.

## Aranha
"achei que está muito natural o cara pedindo uma aranha. Acho que deve ter alguma coisa mais estranha"
- Enquanto o Homem Alongado está no balcão, aranhas aparecem uma a uma andando de cabeça para baixo no teto sobre o balcão, e sete descem em fios em volta do bartender (dos lados e atrás, nunca na frente do rosto). Quando ele sai, elas somem (`src/scene/spider-swarm.ts`).
- "A mesma coisa com o palezo": não ficou claro de quem é; a Dama Pálida ganhou a música estranha (o pedido de sangue é estranho), mas nada visual próprio ainda.

## Corpo e mão
"olha pra baixo da o corpo inteiro nao da pra ver nada direito. e faca com que o corpo exista desde o comeco [...] a mao so tire isso do preto tipo punho [...] o modelo da mao ta meio quebrado"
- O tronco pende do pescoço (antes pendia dos olhos e vinha para a frente ao baixar a cabeça) e fica 10 cm mais para trás; os braços ficaram mais finos. Olhando para baixo se vê o balcão: [imagens/corpo_v2_olhando_baixo.png](imagens/corpo_v2_olhando_baixo.png).
- No VR o corpo aparece sempre, desde a introdução.
- Mão nova do jogador (`mao_jogador` em `utensilios_v3.glb`): porcelana fechada em volta do controle, pulso claro, sem a manga preta. A mão aberta do cliente continua para os clientes. Folha: [imagens/mao_jogador_v1_folha.png](imagens/mao_jogador_v1_folha.png).

## Pires
"tire aquilo da mesa redondo estranho que eu nao sei o que e"
- Era o pires onde as partes do corpo pousavam; saiu (a parte pousa na madeira).

## Braço liso (v2 do modelo)
"e o braco ta extremamente ruim, corrija ele ta com bolas. antes tava bom so queria tirar aquilo preto. deixe um braco normal em que nos so mexemos a mao igual antes"
- As bolas vinham da dobra da manga (uma esfera) e do afinamento por escala. O braço novo é feito de tubos lisos no torno: a manga reta até o cotovelo e a porcelana afinando até o pulso. O afinamento por escala saiu (`corpo_bartender_v2.glb`, `build_corpo.py --v2`; a v1 continua no arquivo antigo). O braço segue a mão como antes: [imagens/corpo_v3_braco_liso.png](imagens/corpo_v3_braco_liso.png).
