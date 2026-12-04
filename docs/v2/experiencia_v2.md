# Experiência do jogador (v2) · 04/12/2026

Pedidos do Felipe depois de jogar (palavras dele em [HISTORICO.md](HISTORICO.md)): melhorar os sons, mostrar o drink por dentro do copo e dar um feedback claro, com personalidade, do que veio errado.

## Feedback do erro

| O que | Como | Onde |
|---|---|---|
| **Fala com personalidade** | Cada um dos 9 clientes reclama do seu jeito e diz o erro de verdade: o copo certo, o que faltou, o que sobrou ou o erro de preparo. São 3 níveis de irritação por pedido. Exemplos: o Aposentado ("Com todo o respeito, meu jovem... faltou a dose de suco de limão"), o Cavalheiro ("Inaceitável. Ninguém mexeu com a colher. Perfeição não é opcional. Eu sei onde você mora."), o Homem Alongado ("NÃO. Sobra a dose de gin. Você vai ficar aqui comigo."). | `src/domain/complaints.js` |
| **Rosto que irrita e racha** | 1º erro: sobrancelhas franzidas e uma trinca na testa. 2º erro: mais trincas, olheiras e boca para baixo. 3º erro: os olhos viram buracos pretos que escorrem e a porcelana parte; o cliente se inclina para o bartender, as luzes falham e o salão se cala. É um decalque projetado no rosto; os modelos não mudam. | `src/scene/face-mood.ts`; imagens em `estilos/rosto_irritado/` |
| **Comanda anotada** | A comanda volta com o carimbo "DEVOLVIDO" e anotações em tinta vermelha: "✕ copo errado → Highball", "✕ faltou Cola", "✕ sobrou Rum", "✕ não foi batido na coqueteleira". | `ticket` em `src/ui/world-ui.ts` |

A regra antiga (o cliente não podia revelar o erro) foi trocada pela regra nova do Felipe; os testes DOM-03, 05, 13 e 14 foram atualizados e o DOM-15 testa a irritação crescente.

## O drink por dentro do copo

| O que entra | O que se vê |
|---|---|
| Bebidas | O nível sobe a cada dose; a cor é a mistura. Sem mexer ou bater, as bebidas ficam em camadas, na ordem em que entraram. Destilado claro é quase transparente. |
| Gelo | 3 cubos translúcidos por porção, boiando |
| Limão / hortelã | Rodelas e folhas; macerados, viram pedacinhos amassados no fundo |
| Açúcar | Camada branca no fundo até dissolver (mexer, macerar ou bater) |
| Batido | Espuma no topo |
| Barata, aranha, gosma | Dentro do drink |

O cliente leva o drink com esse conteúdo quando vai embora. Código em `src/scene/glass-contents.ts`; imagens em `estilos/copo_por_dentro/`.

## Sons

| Momento | Antes | Agora |
|---|---|---|
| Chacoalhar a coqueteleira | Só com a tampa fechada e só até contar como batido | **Sempre**, pelo movimento da mão (cada troca brusca de direção), pelo conteúdo e com o volume da força. Com gelo: chocalho; com líquido: chacoalho úmido; vazia: metal oco. |
| Chacoalhar o copo | Mudo | O gelo tilinta, ou o líquido mexe |
| Pegar e pousar | O mesmo "tim" para tudo | Pelo material: vidro, metal (coqueteleira, tampa, colher, alicate, bandeja, lata), madeira (pilão), cerâmica (potes), macio (fruta, folha, garrafinha de plástico) |
| Objeto arremessado batendo | Mudo | A física detecta a batida e o som sai pelo material, mais forte quanto maior a batida |
| Gaveta, página do livro, medalhões, garrafa voltando para a estante | Mudos | Gaveta de madeira deslizando, folha virando, clique de latão, vidro pousando |

Todos sintetizados por código em `src/audio/foley.ts`.

## Proposto e ainda não feito

- **Eco da sala** (reverberação comum a todos os sons, a mesma do piano): explicado ao Felipe, esperando o "sim".
- **Medir o fps no Quest de verdade** com `?fps`: o Felipe pediu para deixar para depois.
