# Conversas com escolhas · v1 (14/12/2026)

Pedido do Felipe (14/12/2026), com o roteiro "O Último Elixir — Drinks corporais":

> "a gente vai agora melhroar a interacao das coisas estrnhas, ao inves de a gente so fazer, vamos ter esas interacao [...] Pode mudar do jeito que voce achar que fica melhor, eu por exemplo nao gosto de so falarmos tudo bem."

Antes, só a Dama Pálida tinha uma conversa (uma plaqueta "Estamos sem suco de tomate" e pronto). Agora qualquer pedido pode ter uma **árvore de conversa**: o cliente fala, o bartender escolhe uma resposta numa plaqueta de latão (até duas, uma em cima da outra, sob a legenda), e a escolha leva a outra fala ou encerra a conversa. O preparo (e a parte do corpo) só fica liberado quando a conversa acaba.

## Onde fica

| O quê | Arquivo |
|---|---|
| Falas e respostas de cada pedido (`conversation`) | `src/domain/menu.js` |
| Regras da conversa (nó atual, responder, fala final) | `src/domain/conversation.js` |
| Estado: `talk` (nó atual), `replied`, `closing` (última fala do cliente) | `src/domain/game.js` |
| Plaquetas de resposta no bar (VR e mouse) | `src/scene/station.ts`, `choicePlate` em `src/ui/world-ui.ts` |
| Tempo e efeitos das cenas (luzes, Proprietário, salão) | `src/scene/talk-scene.ts` |
| Luz do bar inteiro falhando (`setPower`) | `src/scene/art-bar.ts` |
| Corte seco do piano (`silence`) | `src/audio/piano.ts` |
| Grave contínuo (sintetizado, sem arquivo) | `src/audio/dread.ts` |
| Piscada longa (troca o que o jogador vê sem mexer nele) | `blink()` em `src/scene/body-effects.ts` |
| Respostas no Caderno (computador) | `src/main.ts`, `#replies` em `index.html` |
| Testes | `tests/conversation.test.js` (TALK-01 a 05) |

## 1. Bloody Mary (Dama Pálida)

- **Dama Pálida:** "Um Bloody Mary, querido. Bem vermelho."
  - [Vou ficar te devendo: acabou o suco de tomate.]
- **Dama Pálida:** "Que pena… Então faz com sangue. O seu parece tão fresquinho."
  - [Se é o que a senhora quer… sai um Bloody Mary da casa.] → **Dama:** "Que cavalheiro. Tira do braço, sem medo. A casa cuida do resto." Preparo liberado.
  - [Como assim? Não.] →
- **Você:** "Como assim, com sangue? A senhora tá ficando maluca?"
  - **Dama Pálida** (já com as luzes falhando, em gibberish): "Maluca? Querido, maluco é quem diz não para esta casa. Olha as luzes."
  - Todas as luzes do bar falham (luminárias do salão, a luz sobre o balcão, a luz assada e a ambiente): um surto forte de 1,5 s e depois um tremor nervoso; o salão se cala. A resposta aparece depois de 2,6 s.
  - [Tá bom… tá bom. Vou fazer aqui.] → as luzes se estabilizam e as conversas voltam. **Dama:** "Assim é melhor. Esta casa não gosta de ouvir não."

## 2. Martini com aranha e gin-tônica

Sem mudança: o piano e as conversas do salão seguem enquanto ele trabalha.

## 3. O pedido do Cego

- **Cego:** "Um Dry Martini, bem seco. Bastante gelo. E põe o seu olho." (no tom de quem pede gelo)
  - [Um olho. Claro… o esquerdo ou o direito?] → **Cego:** "Tanto faz. Eu não vou ver mesmo." Preparo liberado.
  - [Meu olho? Você tá ficando maluco? Não vou fazer isso.] →
- **Cego:** "Como não? Você vai fazer. Agora."
  - [Não. Eu não vou fazer.] →
- **Você:** "Não vou. Procura outro bar. Pra mim já deu."
- **Cego:** "Então vai. Vai embora. Vamos ver até onde você chega."
  - [Tirar o avental e ir embora] →
- **A cena do contrato:**
  1. O bartender pisca (a vista escurece por ~1 s). Ao abrir os olhos, o **Proprietário** está no balcão, ao lado do Cego, de frente para ele: "Você assinou o contrato." (voz do dono na introdução)
  2. 1,6 s depois, **corte seco**: o piano para em 40 ms e as conversas das mesas também. Um **grave contínuo** sobe em 1,2 s (duas cordas graves que batem devagar, um sub que respira e ruído de sala; entra pelo ouvido que sobrou se a orelha já foi).
  3. Todas as luzes do salão começam a piscar, das luminárias do fundo à luz acima do balcão.
  4. **Todos no salão viram ao mesmo tempo** (0,35 s) e encaram o bartender: quem está às mesas, quem já foi servido e sentou, e o pianista. Os rostos ficam **quebrados**, o mesmo rosto do terceiro erro (`face-mood.ts`, nível 3), inclusive o do Cego.
  5. Ninguém fala. A única resposta aparece 7 s depois do começo: [Tá. Eu faço. Eu faço aqui.]
  6. Ao responder: nova piscada; o Proprietário some, as luzes param de piscar, os rostos voltam ao normal, cada um volta devagar para a posição de antes, o grave cessa, o piano recomeça a frase e as conversas voltam. **Cego:** "Eu sabia. A gente ouve quando alguém muda de ideia." Preparo liberado; o Cego continua esperando no balcão.

## O que mudou em relação ao roteiro do Felipe

- **Nenhuma resposta é só "Tudo bem".** Cada aceitação tem personalidade e cada cliente tem uma fala final diferente conforme a escolha.
- **"O barman vira o rosto em direção à saída":** o jogo não vira a cabeça do jogador (regra 1, e no VR girar a vista à força enjoa). No lugar, ele **pisca**: a vista escurece e, quando volta, o Proprietário já está ali na frente. A mesma piscada tira o Proprietário no fim.
- A Dama Pálida é mulher: "A senhora tá ficando maluca?".

## Pendências

1. Testar no **Quest de verdade**: legibilidade das plaquetas, força do piscar das luzes e se o grave fica bom no fone do óculos.
2. As vozes continuam em gibberish das gravações que já existiam (`pergunta`, `pedido`, `reclama2`; o Proprietário usa `intro_v4/dono_assina4`). Falas novas de voz precisam de créditos da ElevenLabs.
3. Os clientes viram o corpo inteiro (os modelos não têm cabeça separada); quem está sentado gira na cadeira.

## Ajustes do mesmo dia (teste do Felipe)

- **Conversa de verdade:** quando o bartender fala, a fala dele fica ~2 s na legenda e então o cliente responde (campo `then` do nó, com voz em gibberish). Em todas as falas, as respostas só aparecem quando o cliente termina de falar (`voices.speaking()`; no máximo 9 s).
- **Linha do controle:** volta só ao apontar para Altura, Pausar e as plaquetas de resposta.
