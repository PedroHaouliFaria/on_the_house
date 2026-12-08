# Introdução · cena de abertura em primeira pessoa (proposta v1) · 08/12/2026

Pedido do Felipe (palavras dele em [HISTORICO.md](HISTORICO.md)): o jogador só assiste. Ele anda à noite por uma rua de uma cidade como Nova York, vê num poste um cartaz de HIRING que paga um absurdo por uma noite e manda entrar pela porta ao lado. Lá dentro está o dono, o **Proprietário** (máscara preta, o último cliente da noite). Ele pergunta se você veio pelo trabalho, você acena que sim com a cabeça, ele te contrata ("a papelada a gente resolve depois"), te leva ao balcão, mostra o livro de receitas e entra o primeiro cliente. O clima é de pressentimento ruim.

Esta é a proposta melhorada. Ainda não tem código: depende das decisões no fim.

## A ideia central

A introdução **planta tudo o que a noite vai cobrar**. Quem joga até o fim deve lembrar dela e entender: o cartaz, a papelada, "por conta da casa". Nada assusta de verdade aqui. É uma sucessão de coisas *quase* normais.

## Roteiro (cerca de 2 minutos)

### 1. A rua (≈ 50 s)
- **Abre no preto.** Primeiro só o som: chuva fina, sirene distante, um sax de algum bar longe, passos molhados. A imagem acende devagar.
- **Rua estreita entre prédios de tijolo**, de noite, chão molhado refletindo neon (vermelho de farmácia, verde de lavanderia 24 h) e a luz amarela dos postes. Vapor saindo de um bueiro, uma escada de incêndio, um táxi amarelo passando com o rádio abafado.
- **Gente na rua**, de guarda-chuva e casaco, andando nos dois sentidos. De longe parecem pessoas comuns. **De perto dá para ver que todos usam máscara de porcelana**, no mesmo estilo do bar. Ninguém comenta isso.
- **Sinais ruins, pequenos e sem explicação:**
  - Um passante para e se vira para te acompanhar com o rosto até você passar. Os outros seguem andando.
  - O sax distante toca a mesma frase que o pianista vai tocar no bar.
  - Num relógio de rua, os ponteiros marcam 21h58 e não andam.
- Você sempre anda devagar e em linha reta. A neblina fecha a rua a uns 25 m, para não pesar e para a cidade parecer que só existe ao seu redor.

### 2. O poste (≈ 20 s)
- Você para em frente a um poste coberto de cartazes. Um está novo, em papel creme e letra dourada:
  > **HIRING · BARTENDER TONIGHT**
  > **$1,000 · ONE NIGHT**
  > Urgent. No experience needed.
  > *Enter through the door next to this pole.*
- **Por baixo dele há o mesmo cartaz várias vezes**, mais velhos, desbotados, rasgados, cada um com uma data diferente. O bar contrata alguém toda noite.
- Em letra miúda, no pé do cartaz: *"Paid in full. Everything else is on the house."*
- Ao lado do poste, uma porta de madeira escura sem nome e sem número, só uma plaquinha de latão: **ON THE HOUSE**. Uma luz âmbar vaza pela fresta de baixo.

### 3. A porta (≈ 10 s)
- A porta abre sozinha antes de você encostar, com o sininho (o mesmo dos clientes no jogo).
- Você entra e a porta fecha atrás. **A chuva e a cidade param na hora, como se alguém desligasse.** Fica o silêncio da sala e, depois de um instante, o piano começa.

### 4. O dono (≈ 30 s)
- O bar está vazio e ainda na penumbra: cadeiras de cabeça para baixo sobre as mesas, o pianista de costas, parado, com as mãos sobre as teclas.
- **O Proprietário** está no fundo, sob a luminária do balcão. Ele é alto demais e se curva para caber embaixo da luz. Quando você chega, ele se endireita devagar.
- Ele diz, calmo: **"Veio pelo trabalho?"**
- **Você acena com a cabeça** (de verdade: o óculos detecta o movimento de "sim").
  - Se você acenar que **não**, ou ficar parado, ele espera e repete mais baixo: *"Veio pelo trabalho."* Dessa vez não é pergunta. A cena só segue com um "sim".
- **"Ótimo. Está contratado. A papelada a gente resolve depois."**
- Ele estende a mão enluvada e o anel de ouro brilha. Ao lado dele, no balcão, há um avental dobrado com um crachá cujo nome foi riscado várias vezes.

### 5. O balcão (≈ 20 s)
- A imagem escurece num piscar e você já está no seu lugar, atrás do balcão. Daqui em diante você não sai mais desse lugar.
- O Proprietário, do outro lado, bate dois dedos no livro de receitas: **"Tudo o que você precisa está aqui. Siga as receitas. Os clientes desta casa são... exigentes."**
- **"E não deixe ninguém esperando."**
- Quando você olha para o livro e depois para a frente, **ele não está mais lá**. Isso usa o VR: ele some enquanto você não está olhando.
- O relógio da parede bate 22h. As cadeiras já estão no chão e as mesas, ocupadas, sem que você tenha visto ninguém entrar. O sininho toca, entra o **Executivo** e o jogo começa.

## Como fica bonito e leve no Quest

| Ideia | Como |
|---|---|
| **Visão curta** | Neblina âmbar e azulada fechando a rua a ~25 m. Para além dela não existe nada, então quase nada é desenhado. |
| **Rua como cenário de teatro** | Uns 40 m de rua: fachadas com janelas acesas pintadas na textura (sem interiores), escada de incêndio, poste, bueiro. Tudo gerado por código no Blender, com a luz assada como no bar. |
| **Chão molhado** | O reflexo do neon é falso: manchas brilhantes pintadas na luz assada, mais um brilho que acompanha o olhar. Não precisa de reflexo de verdade, que pesa muito. |
| **Chuva e vapor** | Partículas simples (riscos e sprites), poucas e perto do rosto, onde fazem efeito. |
| **Multidão** | 8 a 12 pessoas usando as **pessoas leves** (~14 mil triângulos), recicladas: quem sai da neblina atrás volta pela frente com outro casaco. |
| **Luz** | 2 ou 3 luzes em tempo real nas pessoas; o resto é luz assada e neon emissivo. Mesmo bloom, vinheta e grão do bar, para a rua e o bar parecerem o mesmo mundo. |
| **Uma cena só por vez** | A rua carrega enquanto o bar ainda está em "Preparando o bar…" e é descartada quando a porta fecha. O bar nunca divide memória com a rua. |

## Conforto (andar no VR enjoa)

Mexer a câmera sem o jogador andar de verdade é a principal causa de enjoo no VR. Para a rua:
- velocidade **constante e lenta** (~1 m/s), sem acelerar nem frear de repente, sem balanço de passos, sempre em linha reta e sem virar o corpo (a cabeça fica livre);
- leve escurecimento nas bordas da visão só enquanto anda (vinheta de conforto);
- entre a rua e o balcão, **cortes com piscar** em vez de caminhar por dentro do bar;
- botão para **pular a introdução** (medalhão de latão) depois da primeira vez.

## Som

Vozes novas em português pelo Kokoro no Windows, como as conversas das mesas. O Proprietário fica com voz grave e lenta, um pouco mais grave que o normal, e muito perto do ouvido quando ele se curva. A chuva e a cidade cortam seco quando a porta fecha. O piano entra depois de um silêncio.

## O que eu preciso que você decida

1. **Chuva:** com chuva fina (mais clima, mais reflexos) ou noite seca com vapor dos bueiros?
2. **Pessoas da rua de máscara de porcelana**, como proposto, ou gente "normal" em silhueta escura (sem rosto visível)?
3. **Texto do cartaz em inglês** (cidade tipo Nova York, como você falou) **e as falas do dono em português**, que é a língua do jogo?
4. **O "não" com a cabeça:** gosta da ideia de ele repetir "Veio pelo trabalho." sem ser pergunta?
5. **Ordem:** primeiro eu faço a rua e o poste no laboratório e te mando imagens; só depois de você aprovar eu monto a cena inteira e as falas.
