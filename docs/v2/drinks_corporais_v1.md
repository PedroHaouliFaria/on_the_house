# Drinks corporais no jogo · v1 (11/12/2026)

O João Guilherme fez os drinks corporais num **jogo de rascunho**: a bancada de testes `corporais.html` (`src/corporais/`, commit a8fb75e, 10/12/2026), com blocos, sem o bar e sem o resto do turno. Pedido do Felipe (11/12/2026): trazer tudo para o **jogo verdadeiro** (o bar Âmbar Noturno, `index.html`). Este documento diz o que veio de lá e onde está agora. A bancada do João continua no repositório, sem mudanças, em `/corporais.html`.

## Como ficou o turno

15 clientes (o 11, Desavisada, ainda não existe no jogo; ver "Pendências"):

| # | Cliente | Drink | Parte | Utensílio | Preparo |
|---|---|---|---|---|---|
| 9 | Dama Pálida | Bloody Mary com sangue | Sangue | Seringa | Montar (Highball) |
| 12 | Cego | Dry Martini com olho | Olho | Pinça | Mexer (Coupe) |
| 13 | Sem-Rosto | Old Fashioned com orelha | Orelha | Faca | Mexer (Rocks) |
| 14 | Colecionador | Black Russian com mão inteira | Mão inteira | Faca | Montar (Rocks) |
| 15 | Sorridente | Daiquiri com dentes | Dentes | Alicate | Agitar (Coupe) |
| 16 | Proprietário | Última Batida com coração | Coração | Faca | Montar (Rocks) |

Receitas iguais às da bancada do João (`rodada.js`). O livro tem uma página por receita (o Dry Martini do Cego usa a mesma página do Detetive).

## Mecânica por mecânica

| Mecânica do rascunho (onde estava) | No jogo verdadeiro (onde está) |
|---|---|
| **Regras da rodada**: ferramenta certa por parte, uma extração por pedido, a peça só entra no copo depois de tirada, preparo e entrega (`rodada.js`, `agir`) | `src/domain/body.js` (`extract`) + `src/domain/game.js` e `preparation.js`. As partes são ingredientes especiais como a barata (`special`, `body`, `tool` em `menu.js`), então copo errado, reclamação, pia e devolução funcionam igual aos outros pedidos. Testes: `tests/body.test.js` (os casos de `tests/corporais.test.js` + lavar o copo, perda que fica, reinício). |
| **Conversa da Dama Pálida**: ela pede "Um Bloody Mary, por favor."; o bartender responde "Estamos sem suco de tomate."; ela pede o sangue no lugar (`avisar-falta`) | Pedido 9 com `conversation` em `menu.js`. No VR, uma placa de latão "Estamos sem suco de tomate" aparece sob a legenda dela quando ela chega (gatilho ou clique); no Caderno, um botão na página Pedido. Antes da resposta a comanda diz só "Bloody Mary", não dá para tirar sangue nem servir. O livro mostra o Bloody Mary clássico, com o suco de tomate que acabou (`bookIngredients`). |
| **Seringa** (utensílio novo, só no pedido do sangue) | Na gaveta de utensílios, entre a pinça e a faca (`src/scene/tool-drawer.ts`). Fica sempre na gaveta. Ainda em blocos (sem modelo no Blender). |
| **Corpo virtual do jogador no VR** (tronco e braços pela cabeça e pelas mãos, `corpoVR` em `corpo.ts`) | `src/scene/body.ts` (`playerBody`), com as mesmas medidas. Cores do Âmbar (camisa creme, colete escuro). Só aparece no VR, depois da introdução. |
| **Marcadores no corpo** (onde encostar o utensílio) e **tempo parado** (0,22 s; 0,10 s na orelha) | Iguais, em `body.ts`. O marcador virou latão aceso (a cor da mira das mãos). A ponta do utensílio é medida 9 cm à frente do controle. |
| **Sangue**: seringa no tronco ou num braço; a seringa sai cheia na mão | Igual. A seringa vazia volta para a gaveta e a mão fica com a seringa cheia (`controls.holdInHand`); soltar sobre o copo põe o sangue. |
| **Olho** (pinça), **dentes** (alicate): marcador à frente do rosto, de um lado | Igual. A peça cai do lugar do gesto até um pires na bancada (`BODY_SPOT` em `station.ts`), de onde se pega como a barata. |
| **Orelha** (faca): levar a mão ao lado da cabeça | Igual (região lateral da cabeça, como na bancada). |
| **Mão inteira** (faca): a faca numa mão corta a outra | Igual. A mão cortada some e não age mais até o fim do turno (`controls.setLostHand`). |
| **Coração** (faca no peito): o peito abre, o coração fica no peito e se pega de lá | Igual: o coração aparece no peito aberto e acompanha o corpo. |
| **Efeito do sangue**: véu vermelho leve + mancha no tronco | `src/scene/body-effects.ts` + `body.ts` |
| **Efeito do olho**: um olho do headset fica escuro (no computador, a borda daquele lado) | `body-effects.ts`, desenhado olho por olho. |
| **Efeito da orelha**: o som some daquele lado | `body-effects.ts`: o mix inteiro do bar (piano, salão, balcão) passa por um divisor de canais. |
| **Efeito dos dentes**: bordas escuras quando a cabeça gira rápido | `body-effects.ts`, no VR e no computador. (A bancada também deixava a câmera do computador lenta; isso não veio, ver Pendências.) |
| **Efeito do coração**: o Proprietário bebe e o bartender morre; fim do turno | A entrega da Última Batida encerra o turno com `dead`: a vista apaga em 3 s e volta a meia-luz, a comanda diz "Você morreu" e o medalhão reabre o bar. |
| **Modo computador** (botões de lado, "Usar a faca no peito") | Caderno, página Bancada: botões "Pinça · Olho do lado esquerdo/direito", "Faca no peito · Coração". O gesto no corpo é do VR. |
| Clientes novos | `CUSTOMER_MODELS` em `src/scene/art-bar.ts`: Dama, Cego, Sem-Rosto, Sorridente e Proprietário com os modelos Máscara que já existiam. |
| Bebidas novas: Angostura e licor de café | Já existiam como garrafas no `garrafas_v2.glb` (decoração); agora são jogáveis, na ponta das duas fileiras de baixo. Com seis por fileira o espaço entre elas caiu de 20 para 18 cm para as das pontas continuarem a menos de 0,97 m da cabeça (`bottle-placement.js`). |

## Desempenho no Quest

- Os efeitos são uma camada só por cima da cena, que **não é desenhada** enquanto nenhum efeito está ativo.
- O corpo são 8 blocos simples (sem textura); as peças, poucas esferas.
- Os modelos dos 6 clientes novos são carregados um de cada vez, conforme o turno avança (o mesmo carregamento do PR #10 no Quest).

## Pendências (para o Felipe decidir)

1. **Colecionador sem visual**: é personagem novo do João e não tem máscara aprovada. Provisório: usa o modelo do Executivo. Precisa de ficha e aprovação por imagem antes de gerar no Blender.
2. **Fala do Colecionador** é provisória ("Eu coleciono mãos de bons bartenders. Um Black Russian. Com uma das suas, inteira."); o devlog não tem.
3. **Modelos no Blender** para a seringa, as partes do corpo e o corpo do bartender (hoje blocos com cores do Âmbar).
4. **Cliente 11 (Desavisada, Gin-tônica)** não estava no rascunho do João e ainda não está no jogo; o modelo dela já existe.
5. **Câmera lenta no computador com os dentes** (a bancada fazia isso) não veio: o jogo é só VR.
6. Falta testar tudo no **Quest de verdade** (os ensaios usam o Quest simulado).
