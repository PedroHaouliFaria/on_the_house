# Introdução, cutscene inteira com som (v1)

Pedido do Felipe (08/12/2026): "agora faça o som e a sequência inteira. e vai ser uma cutscene entenda isso, apenas assisitrn ao vamos jogar".

A introdução é uma **cutscene**: o jogador só assiste, do começo até a tela **Vamos jogar**. Não há aceno de verdade nem assinatura feita pelo jogador: o aceno e a assinatura acontecem sozinhos, em primeira pessoa. O jogador nunca anda; troca de lugar piscando.

- Abrir: `npm run dev` → `http://localhost:5173/introducao.html`, clique em **Assistir** (use fones).
- Revisar um trecho: `?t=52` começa nesse segundo.
- Imagem parada de um instante, sem som: `?t=52&congela`.
- Roteiro de base: [introducao_v2.md](introducao_v2.md). A rua: [introducao_rua_v1.md](introducao_rua_v1.md).
- Imagens desta versão: `estilos/introducao_cutscene_v1/` (15 instantes, do acordar na chuva à Cuba Libre).

## A sequência (cerca de 1 min 55 s)

| Tempo | Onde o jogador está | O que acontece | Sons |
|---|---|---|---|
| 0–30 s | Na calçada, sob a marquise do bar | Abre os olhos na chuva e olha a rua. A ponta do cartaz bate no poste e puxa o olhar: PRECISA-SE DE BARMAN, R$ 10.000, "É na porta ao lado" (aproxima para ler). O Executivo passa e encara. A folha bate de novo. A porta do bar abre sozinha, com rangido e sininho. O táxi passa. Trovão, piscada. | chuva, chuva na lona, cidade, sirene ao longe, folha batendo, passos, um batimento, rangido e sino, pneus no molhado, trovão, piano abafado lá dentro |
| 30–41 s | Logo depois da porta | A porta bate atrás. Salão vazio, pianista tocando. O Proprietário, atrás do balcão e com a única luz no rosto, pergunta "Veio pela vaga?". A cabeça acena sozinha. Ele olha para o relógio. Trovão abafado, piscada. | porta batendo, a rua continua abafada (não some), piano, voz |
| 41–67 s | Do lado do cliente, no balcão | "Ótimo. A gente já começa. Só assina aqui." A prancheta desliza até o jogador. O olhar lê: o título, a letra miúda (corpo e alma; olhos, ouvidos, dentes, dedos e sangue; cláusula 7) e **NUNCA RECUSE UM DRINK.** O dono se debruça a cada "Assina aqui. / Assina logo. / Assina logo, assina logo. / Assina." A caneta assina sozinha. A tinta seca de preto para vermelho. "Bem-vindo ao seu primeiro dia." Badalada, piscada. | papel, coração acelerando, batida no balcão, caneta raspando, o coração para junto com a caneta, badalada |
| 67 s–fim | Atrás do balcão (o posto do jogo) | Batida no balcão. "Seu posto é aqui. Se pedirem alguma coisa que você nunca fez, está tudo neste livro." O olhar vai ao livro (RECEITAS DA CASA / CUBA LIBRE). "Os clientes desta casa são... exigentes." (ele vira para o salão vazio). "E não deixe ninguém esperando." O relógio bate 10 vezes. Piscada: o salão está cheio e o dono sumiu. O piano para. Sino, a porta abre, entra a chuva. Sussurro atrás da orelha: "Aproveite seu primeiro dia." O Executivo entra, anda até o balcão e pede: "Boa noite. Uma Cuba Libre, por favor." O piano volta. Os olhos fecham devagar. | batida, voz, 10 badaladas, conversa das mesas, sino e rangido, passos, sussurro, voz do cliente |
| Fim | — | Tela **ON THE HOUSE**: "Primeira noite. O primeiro pedido já está esperando." Botão **Vamos jogar** abre o jogo. | — |

## Arquivos

| Arquivo | O que faz |
|---|---|
| `introducao.html` + `src/intro/intro-page.tsx` | Página: tela de início (Assistir), a cena e a tela final (Vamos jogar) |
| `src/intro/cutscene.ts` | O diretor: os quatro lugares, o olhar dirigido (chaves de tempo, olhar e zoom), o aceno, as piscadas, o Proprietário, o contrato, o livro, o salão enchendo, a caminhada do Executivo e todos os sons como eventos no tempo |
| `src/intro/overlay.ts` | Pálpebras (fecham de cima e de baixo, com a borda curva) e legenda presa à visão (acompanha o zoom) |
| `src/intro/contract.ts` | Prancheta, folha com letra miúda legível de perto, selo vermelho da casa, assinatura cursiva traço a traço que seca vermelha, caneta-tinteiro |
| `src/intro/intro-audio.ts` | Sons da introdução feitos por código (chuva, lona, cidade, sirene, pneus, folha, passos, trovão, sino, rangido, porta, badalada, papel, caneta, coração, batida) e as falas |
| `public/audio/intro/*.ogg` | Falas **provisórias** (vozes do Mac), geradas por `art/audio/gerar_falas_intro_mac.sh` |
| `src/lab/bar.ts` | Opção nova `autoDoor: false`: a porta do salão só abre quando pedem (na introdução não há o ciclo sozinho com o vulto lá fora; o jogo continua igual) |

Reaproveitado do jogo: o bar Âmbar Noturno (`buildBar` + modelos do Blender), as pessoas Máscara, o pianista e o piano (`src/audio/piano.ts`), a conversa das mesas (`src/audio/room.ts`), o andar dos clientes (`src/scene/walkers.ts`, com o mesmo caminho da porta ao balcão), o livro e o atril (`utensilios.glb`).

## O que é provisório ou ainda falta

- **Vozes:** feitas com as vozes pt-BR do próprio Mac porque o Windows estava fora do ar. A troca pelas vozes boas (Kokoro, no Windows) só regera os `.ogg` com os mesmos nomes.
- **Mão:** na assinatura aparece só a caneta (a mão fica fora do quadro). Uma mão de porcelana do jogador pode entrar depois.
- **VR:** a cutscene está pronta no computador, com a câmera dirigida. No Quest a cabeça é livre: a cena muda só a posição do jogador e as piscadas. Falta ligar a introdução ao começo do jogo na mesma sessão XR.
- **Desempenho no Quest:** a rua usa luzes dinâmicas e reflexo; para o Quest falta assar a luz e usar as pessoas leves (como no salão).
- **Ato III:** a marca de ritual ao recusar o drink de sangue está desenhada em [introducao_v2.md](introducao_v2.md), ainda não feita.
