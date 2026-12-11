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

## Mão e braço na introdução, caneta desde o começo
"a mao nao ta aparecendo e os bracos nao estao respondendo as movimentacoes do controle. e logo quando aparece a caneta, o player ja deve conseguir pega-la e assinar"
- Na introdução os controles ficavam em modo "assistindo": as mãos sumiam e a pose deixava de ser lida, então o braço congelava. Agora as mãos seguem os controles a introdução inteira (o braço junto); só os botões continuam bloqueados, sem laser nem cursor (`setWatching`/`frame` em `controls.ts`).
- A assinatura abre no instante em que a caneta pousa na folha (`SIGN_OPEN` 30,8 s → 26,3 s em `game-intro.ts`), antes mesmo do primeiro "Assina aqui".

## Mão do cliente, piano, porta e vulto
"quando o jogador pega o copo vazio, o cliente ja bota a mao para pegar. faca ele colocar a mao somente quando o copo ja estiver alguma coisa dentro. alem disso aumente um pouco o som do piano. alem disso, pare de abrir a porta quando ninguem vai entrar/sair, ela so deve abrir quando alguem efetivamente for passar por ela e somente quando ele estiver perto. tire tambem a silhueta preta que fica do lado de fora da porta"
- O cliente estende a mão só com o copo na mão do jogador e alguma coisa dentro (regra por quadro em `controls.ts`).
- Piano mais alto: volume de 0,9 para 1,2 (≈ +2,5 dB), e na pausa de 0,25 para 0,33 (`piano.ts`).
- A porta não abre mais sozinha a cada 22 s: abre só com alguém (entrando ou saindo) a menos de 1,8 m dela, e o sino toca nessa hora (`updateDoor` em `customer-flow.ts`; `autoDoor: false` no bar do jogo). Conferido no navegador: abre para o Executivo entrar e fica fechada quando o Turista levanta da mesa.
- O vulto preto lá fora saiu do jogo (só aparecia no ciclo automático; o laboratório de arte mantém).

## Gatilho e grip iguais, sem toggle (e a coqueteleira que escapava)
"ao mexer a coqueteleira, ao ficar batido ela sai da mao do jogador e fica travada no ar" e depois "entenda que e para ambos os triggers ele e o grip funcionem exatamente igual, enquanto segura segura sem nenhum toggle."
- Antes, o gatilho e o grip tinham regras diferentes: o grip segurava; o gatilho pegava algumas coisas e, com algo na mão, "usava" (agitava, operava). Pegar com um e soltar o outro derrubava o objeto: o provável motivo da coqueteleira escapar no meio da batida.
- Agora os dois são o mesmo botão (`setButton`/`grabOrUse` em `controls.ts`): apertar qualquer um pega (ou usa o que não se pega: página do livro, placas, gaveta); o objeto fica na mão enquanto algum dos dois estiver apertado e cai só quando os dois forem soltos. Apertar o outro com algo na mão não faz nada. A pinça do rastreamento de mãos continua como era.
- Ensaio no Quest simulado: gatilho apertado e solto com o grip segurando o livro não solta o livro; a coqueteleira continua na mão depois de batida.

## Começar direto num cliente
"e quero testar logo as estranhezas, coloque o primeiro cliente estranho na url me mostre aqui e mostre o mapa dos clientes"
- `?pedido=N` na URL começa o turno no N-ésimo cliente (1 = Executivo, 5 = Cavalheiro com a barata). Vale também com a introdução (`createGame(startAt)` em `game.js`).

## Estranhezas: URL direta, sangue, aranhas, olho, partes no chão
"quando colocamos a url tipo pedido=8 era pra ir direto pro cliente entrando, sem nada da cutscene. o sangue que entrou nao apareceu no copo, deve mostrar o vermelho enchendo o volume. As aranhas do lado nao ta dando pra pegar, apenas 1, faca com que todas sejam pegaveis e elas tao se mexendo muito muito freneticas, melhore isso. E nao ficou legal o jeito que apareceram os olhos na camera, essas bolas brancas, eles nao devem aparecer. ao arrancar o olho, nao da para ver nada na transmissao. ao arrancar a orelha, o olho e os dentes, eles nao devem aparecer na mesa e sim cair no chao com sangue caindo uma vez e deve dar pra gente pegar, entao se nao alcancar fazer vir ate a mao. Alem disso o olho e a orelha ao colocar no copo nao estao aparecendo, eles devem aparecer no copo."
- `?pedido=N` pula a introdução: ao entrar no óculos o turno já abre com o cliente N entrando (`INTRO_ENABLED` e `main.ts`).
- Sangue é líquido no copo: enche o volume e tinge a mistura de vermelho-escuro (pesa 20× na cor). [imagens/copo_sangue_v1.jpg](imagens/copo_sangue_v1.jpg)
- Aranhas: qualquer aranha de fio pode ser pega (a mão a 30 cm de uma delas e a do pedido passa a ser ela); andam devagar, com pausas, e os fios quase não balançam (`spider-swarm.ts`, `environment.ts`).
- As bolas brancas eram os marcadores de onde encostar a pinça e o alicate; no olho e nos dentes o ponto existe, mas não aparece (`body.ts`).
- Olho perdido: tentei um véu translúcido para a transmissão ver o bar, mas o Felipe preferiu como era ("volte para como estava a visao antes [...] tava bem melhor antes"): o olho perdido apaga de vez; se a transmissão espelhar esse olho, ela fica escura.
- Olho, orelha e dentes arrancados caem da ponta do utensílio até o chão atrás do balcão, com gotas de sangue caindo junto e uma poça (2 mm acima do chão). Ao descer a mão na direção da parte, ela sobe até a mão livre e fica nela (`station.ts`, `pickInto` em `controls.ts`). A poça some com o próximo cliente.
- Olho, orelha, dentes, mão e coração aparecem dentro do copo, boiando, do tamanho que cabe (o olho com a pupila para cima). [imagens/copo_olho_v1.jpg](imagens/copo_olho_v1.jpg)

## Mãos sem linha, brilho de pegar, copo → coqueteleira, seringa, gaveta e colher
"remover a linha das maos, parece que ta pra pegar de longe mas so da pra pegar com a mao, e deve ficar mais claro quando chega perto do item e vai pegar ele, mostra um glow ou alguma coisa indicando que da pra segurar aquilo. faca tambem com que o conteudo liquido seja possivel passar do copo pra coqueteleira, do copo pra outro copo e esse tipo de coisa entendeu, um toque de ux bom pra facilitar. nao ta muito claro quando a seringa ta com sangue dentro, faca isso. a seringa e a unica que nao deve teletransportar pro chao, apenas os outros, pois agora ela pegou com a seringa e ela foi pro chao ta ruim isso. Gaveta nao ta fechando corrija pra dar pra fechar ela, pra mexer com a colher deve melhorar ta muito dificil. e as vezes ta dificil de pegar a colher"
- A linha das mãos sumiu (o raio continua por baixo, só para placas e páginas).
- O que está ao alcance da mão vazia ganha um contorno âmbar que pulsa: é o sinal de "dá para pegar". Placas e páginas continuam com o anel (`glow` em `controls.ts`).
- Copo com bebida inclinado sobre a coqueteleira despeja tudo nela (ação `pourIntoShaker`). A coqueteleira já despejava no copo. Copo para outro copo não existe, porque o jogo tem um copo em preparo por vez.
- Seringa cheia: sangue vermelho vivo que brilha através do vidro, êmbolo puxado e uma gota na agulha. Solta fora do copo, ela deita na bancada (onde foi solta ou no lugar das partes), nunca no chão. Olho, orelha e dentes continuam caindo no chão.
- Gaveta: fechar não é mais recusado quando algo fica para fora. O que sobra volta ao compartimento ou para casa. Com a mão vazia no puxador, apertar fecha a gaveta em vez de pegar a ferramenta mais perto.
- Colher: o alcance conta o cabo inteiro. Mexer vale qualquer movimento da ponta em volta do copo, indo e voltando; sair do copo não zera, e bastam três quartos de volta somados.
- Vermute seco: soltar a garrafa rente à parede de trás também a assenta em pé (tampo do armário até z 0,96).

## Olho com a pinça e copos infinitos
"poder pegar infinitos copos, nao so recuperar aquele. ta bugando tirar o olho, a gente coloca com a pinca e nao ta dando pra tirar ele, entenda porque e corrija"
- **Por que o olho não saía:** o ponto de encostar a pinça ficava 32 cm à frente do rosto e 13 cm para o lado, no ar. A bola branca mostrava esse ponto; quando ela foi escondida a pedido, ninguém o achava mais. Os dentes tinham o mesmo problema. Agora basta levar a ponta da pinça até o próprio olho (ou o alicate até a boca): é uma zona logo à frente do rosto, e o lado é o lado da cabeça onde está a ponta (`body.ts`).
- Copos: cada pega na estante dá um copo novo e vazio, mesmo com o anterior cheio ou na outra mão. O copo anterior fica largado onde estava (no máximo 8), e os largados somem com o próximo cliente. O preparo recomeça no copo novo (`selectGlass` com `fresh`).
