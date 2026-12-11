# Introdução · a assinatura de verdade (v2) · 11/12/2026

v1 em [introducao_assinatura_v1.md](introducao_assinatura_v1.md). Pedido do Felipe depois de testar no Quest: "tá muito estranha a parte de assinar. Tá ruim segurar a caneta na mão. Faz com que seja muito melhor segurar a caneta na mão desde a primeira vez que ele fala "assina". Eu já posso pegar a caneta na mão, e não que eu chegue no fim esperando para assinar."

## O que mudou da v1

- A caneta fica em cima da folha desde que o contrato chega (26 s), e a linha acende no **primeiro** "Assina aqui" (30,8 s). Dali em diante já dá para pegar a caneta e assinar; assinou, a cena pula direto para o fim da assinatura (41,4 s) e as insistências que faltavam não tocam.
- O tempo só para no último "Assina." (38,4 s) se o jogador ainda não assinou; aí aparece a ajuda na legenda e o Proprietário insiste a cada 8 s. A desistência (rabisco automático) continua 45 s depois disso.
- Pegada mais natural: a ponta sai 5,5 cm à frente e 3,5 cm abaixo do punho (entre os dedos), o corpo da caneta sobe inclinado por cima da mão. A mão pega a caneta a 20 cm (antes 15 cm) e a ponta escreve até 3 cm acima do papel (antes 2 cm).
- O jogo lê o controle no quadro do próprio XR (`introFrame(delta, frame)`), igual aos controles do jogo.

Ensaio: `npm run test:xr-intro` pega a caneta no primeiro "Assina aqui", assina pela linha, e confere que a cena seguiu do fim da assinatura.
