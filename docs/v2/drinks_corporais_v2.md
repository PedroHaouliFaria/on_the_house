# Drinks corporais no jogo · v2 (11/12/2026)

Continuação da [v1](drinks_corporais_v1.md), que descreve o porte das mecânicas do rascunho do João Guilherme (`/corporais.html`) para o bar de verdade. A v2 junta os pedidos do Felipe da tarde de 11/12/2026:

> "o jogo deve ser pensado 100% no VR. [...] tem que ser muito realista e muito bom. Isso de que quando tu tira um olho direito, por exemplo, a visão do olho direito some, no VR realmente fica pulsando meio que vermelho. [...] quando tira a orelha direita, ele só ouve o áudio espacial pela orelha esquerda. Quando tira uma mão, [...] a mão realmente deve sumir da tela, ele não deve conseguir mexer, deve ver só tipo, o braço cortado. [...] faz com que dê pra ver a nossa mão, o nosso corpo."
>
> "pode mudar o roteiro com base no que ele falou. Entenda que essas coisas que ele fez são corretas."

## Roteiro: 16 clientes

O roteiro do João (`personagens-e-curva.md`, `visao.md`) vale como está: 16 clientes, o Colecionador é personagem novo e o coração substitui o contrato no fim. A única peça que faltava no jogo era a **cliente 11, Desavisada (Gin-tônica)**, que entrou agora:

| # | Cliente | Drink | Parte | Utensílio | Preparo |
|---|---|---|---|---|---|
| 9 | Dama Pálida | Bloody Mary com sangue | Sangue | Seringa | Montar (Highball) |
| 10 | Homem Alongado | Martini com aranha | — | — | Mexer (Coupe) |
| **11** | **Desavisada** | **Gin-tônica** | — | — | **Montar (Highball)** |
| 12 | Cego | Dry Martini com olho | Olho | Pinça | Mexer (Coupe) |
| 13 | Sem-Rosto | Old Fashioned com orelha | Orelha | Faca | Mexer (Rocks) |
| 14 | Colecionador | Black Russian com mão inteira | Mão inteira | Faca | Montar (Rocks) |
| 15 | Sorridente | Daiquiri com dentes | Dentes | Alicate | Agitar (Coupe) |
| 16 | Proprietário | Última Batida com coração | Coração | Faca | Montar (Rocks) |

- Desavisada: modelo `mascara_desavisada` (já existia, da rua da introdução); pedido `gin_tonic` às 00h30 em `src/domain/menu.js`: gin, água tônica, limão e gelo.
- **Água tônica**: garrafa nova modelada no Blender (`b_tonic_water` em `art/blender/build_garrafas_v2.py`, saída `garrafas_v3.glb`; a v2 continua no repositório). Fica na prateleira, ao lado do gin; a fileira passou a ter 18 cm entre garrafas (`bottle-placement.js`).
- A fala dela é **provisória** ("Que lugar mais simpático! Uma gin-tônica, por favor. Com bastante gelo."), como a do Colecionador.

## Corpo do bartender (visível no VR)

- Modelo novo no Blender, estilo Máscara: `art/blender/build_corpo.py` → `public/models/props/corpo_bartender.glb` (cerca de 6 mil triângulos). Camisa creme, colete escuro com botões e corrente de latão, gravata-borboleta, avental preto, braços com a manga dobrada e antebraço de porcelana até a mão de porcelana que já existia.
- `src/scene/body.ts`: o tronco fica sob a cabeça (entre os dois olhos) e acompanha o giro do olhar com atraso, no máximo 35° (o pescoço gira primeiro). Cada braço tem dois segmentos (ombro, cotovelo, punho) resolvidos a cada quadro a partir do controle; o cotovelo cai para baixo e para fora.
- Fotos para aprovação: `docs/v2/imagens/corpo_v1_*.png`.

## Perdas realistas (como o Felipe descreveu)

| Perda | O que o jogador sente agora | Onde |
|---|---|---|
| Toda perda | Clarão vermelho na hora do corte e o coração dispara por ~8 s (o vermelho pulsa mais rápido) | `body-effects.ts` (`hurt`, `panic`) |
| Sangue | Véu vermelho que pulsa com o batimento (tum-tum), mais forte nas bordas; mancha no colete | `body-effects.ts`, `body.ts` |
| Olho | O visor daquele olho escurece em 0,6 s e fica escuro de vez, só com um vermelho fundo pulsando com o coração. O outro olho vê normal. | `body-effects.ts` (desenhado olho por olho no VR) |
| Orelha | Todo o áudio do bar (piano, salão, balcão, vozes, que já é espacial) passa só pelo ouvido que sobrou; um zumbido agudo nesse ouvido some em 4 s | `body-effects.ts` (divisor de canais depois do listener) |
| Mão | A mão some da tela e não age mais (nem gatilho nem grip). O braço continua seguindo o controle e termina num **coto** (carne viva, os dois ossos, pingos); um pingo de sangue cai do coto de tempos em tempos | `controls.ts` (`setLostHand`, `trackedHand`), `body.ts`, modelo `corpo_coto` |
| Dentes | Bordas escuras quando a cabeça gira rápido | `body-effects.ts` |
| Coração | O Proprietário bebe, a vista apaga em 3 s; fim do turno com a morte | `body-effects.ts`, `game.js` |

O ensaio do Quest simulado (`npm run test:xr`) confere que o olho perdido escurece, que o ouvido do lado perdido fica mudo e que o braço sem mão continua com o coto.

## Livro de receitas perto e pegável

Pedido: "fazer com que o manual de receitas fique mais próximo do jogador [...] trazer para perto dele o manual e que quando ele solte, o livro volte automaticamente para a estação dele, talvez por um cordão [...] mostra ele indo e voltando até a base dele".

- O atril foi para a ponta do balcão à direita, de frente para o jogador (antes ficava de lado, virado para a parede), sem tapar o pote de açúcar (`MANUAL_AT` em `src/scene/recipe-book.ts`).
- O livro tem uma **alça de latão** sob a lombada (é por ela que se segura) e o atril tem um **carretel** de latão (`utensilios_v2.glb`; a v1 continua no repositório). Do carretel sai um **cordão** marrom, um tubo fino que o jogo redesenha seguindo o livro (como o fio de líquido do despejo).
- No VR: encostar a mão na alça e apertar o grip pega o livro; ele fica de frente para o rosto, inclinado para ler. A outra mão vira as páginas com o gatilho. Ao soltar, o carretel recolhe o cordão e o livro **volta deslizando** pelo caminho, pendurado no cordão, balança e assenta no atril (`tetheredBook`). Dá para pegar de novo no meio da volta.
- O livro se lê a qualquer hora, sem começar o turno.
- Ensaio: `npm run test:xr` pega pela alça, traz a menos de 50 cm do rosto, solta e espera ele voltar.

## Desempenho no Quest

- Corpo: 4 malhas do Blender, cerca de 6 mil triângulos, sem textura (só cores).
- Cordão: uma malha de 28 × 6 segmentos, reescrita só quando o livro se move.
- Efeitos: continuam numa camada só, que não é desenhada sem efeito ativo.

## Pendências

1. **Aprovar o corpo do bartender** pelas fotos (regra 7: pessoas e estilo).
2. Colecionador ainda usa o modelo do Executivo; falas do Colecionador e da Desavisada são provisórias.
3. Seringa e partes do corpo ainda em blocos (sem modelo no Blender).
4. Os modelos novos (`corpo_bartender.glb`, `utensilios_v2.glb`, `garrafas_v3.glb`) foram gerados no **Blender do Mac**, porque o Windows estava inacessível; a madeira do atril reaproveita a textura assada da v1.
5. Falta testar tudo no **Quest de verdade**.
