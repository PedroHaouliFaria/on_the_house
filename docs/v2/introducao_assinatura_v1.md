# Introdução · a assinatura de verdade (v1) · 11/12/2026

Pedido do Felipe (11/12/2026): "no tutorial nao da pra entender o que nos precisamos fazer, no assina, seria legal se nos realmetne assinassemos".

Antes, o Proprietário dizia "Assina." e a caneta escrevia sozinha (rabisco automático de 38,4 s a 41,4 s). O jogador não sabia se devia fazer algo.

## Como ficou

- No "Assina." (38,4 s) **o tempo da introdução para**. A linha do CONTRATADO acende em âmbar, pulsando, com um "x" no começo. A legenda diz o que fazer: no VR "Pegue a caneta e assine na linha acesa."; no computador "Clique e arraste sobre a linha acesa para assinar."
- **VR:** a caneta passa para a mão (qualquer uma) que chegar a 15 cm dela, sem botão. A ponta fica 8,5 cm à frente do punho do controle. Encostar a ponta no papel (2 cm de folga, já que no VR o papel não segura a mão) escreve; o traço é o do próprio jogador. A caneta não atravessa a folha, o controle vibra de leve enquanto a ponta raspa e o som da caneta segue o movimento.
- **Computador:** clicar e arrastar sobre a linha.
- Vale quando o jogador escreveu pelo menos 1,1 largura da linha e tirou a caneta do papel. A introdução continua de onde a v1 terminava (41,4 s): o coração para, a tinta seca de preto para vermelho-escuro, "Bem-vindo ao seu primeiro dia".
- Enquanto ninguém escreve, o Proprietário insiste a cada 8 s ("Assina logo." / "Assina."), com o coração batendo.
- Ninguém fica preso: sem nenhum traço em 45 s, o rabisco automático da v1 assina sozinho. Esc continua pulando a introdução.

Imagens: [esperando](imagens/intro_assinatura_v1_esperando.jpg) e [assinado](imagens/intro_assinatura_v1_assinado.jpg) (computador).

## Arquivos

- `src/intro/contract.ts`: traços livres (`ink`, `toLine`, `fromLine`, `setHint`); o rabisco automático continua como reserva.
- `src/intro/game-intro.ts`: o tempo parado, a caneta na mão (`nibsInWorld`), o mouse, as insistências, a desistência em 45 s; `signing`, `signPath` e `penWorld` para os ensaios.
- `scripts/xr-intro-check.js`: o ensaio do Quest simulado pega a caneta com o controle direito e assina pela linha; falha se o tempo não parar no "Assina." ou se a assinatura não for a do jogador.
