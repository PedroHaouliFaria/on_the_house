# Introdução no VR (v1) · 08/12/2026

Pedido do Felipe, depois de ver a v2 no computador ([introducao_cutscene_v2.md](introducao_cutscene_v2.md)):

> "ficou muito bom. mas ta tudo funcionanod redondod em VR tmabe? ta leve e funcionadno no  vr?"
>
> "sim logico que tem que ser feito em vr, e leve. com  a mesma leveza que fizemos para o jogo, nao pode bugar no VR. entneda que SO vai ser pra vr"

Até aqui a introdução era pulada no óculos. Agora ela é feita para o VR: no Quest, **Abrir o bar** entra no óculos e a introdução começa lá dentro; no fim dela o turno começa sem corte. A versão do computador continua existindo só para revisar (`npm run dev`, Abrir o bar).

## Como funciona no óculos

- **A cabeça é do jogador.** Nada de câmera dirigida nem zoom (no VR isso enjoa). Em cada piscada, com os olhos fechados, o **mundo** muda de lugar em volta da cabeça, do mesmo jeito que o medalhão Altura do jogo, e gira para que o que importa fique na frente de onde ele está olhando.
- **Os lugares no VR** (no computador eles continuam os da v2):
  - rua: a 1,4 m do poste do cartaz (no computador, 3,4 m com zoom), para ler PRECISA-SE DE BARMAN e R$ 10.000 sem zoom; a multidão e quem encara passam a meio metro;
  - entrada: uns passos para dentro do salão, no corredor entre as mesas, de frente para o Proprietário atrás do balcão (da porta, a 9 m, ele sumia sem o zoom);
  - contrato: do lado do cliente, o dono debruçado à frente e o contrato no balcão, logo abaixo do olhar;
  - posto: atrás do balcão, exatamente como o jogo espera (sem giro). É daqui que o turno começa.
- **Pálpebras** presas ao rosto, cobrindo todo o campo de visão do Quest.
- **Legenda** flutuando à frente, um pouco abaixo do olhar, e acompanhando a cabeça devagar (não fica grudada no rosto).
- **As mãos** aparecem e seguem os controles, mas não pegam nada durante a cena: é só assistir. Também não há o "Daqui você não passa" enquanto a cena leva o jogador para o lado do cliente.
- Se o jogador **sair do óculos** no meio, a introdução pula para o começo do turno.

## Leveza (o mesmo custo do jogo)

| O que pesava | O que foi feito |
|---|---|
| Multidão da rua: 8 pessoas completas (~65–85 mil triângulos cada) | Versões leves das 7 pessoas que passam (~15 mil cada, mesmas cores e máscaras), com as peças juntadas por material. Quem encara continua completo (passa a meio metro). |
| Rua com 13 luzes em tempo real | No Quest, 5: o poste do cartaz, um poste da frente, o neon da FARMÁCIA, a lâmpada da marquise e a luz da porta do bar. Os outros neons e postes continuam brilhando (são o próprio material). Lambert em vez de PBR em tudo, menos no chão molhado, que continua refletindo. |
| Táxi com farol que entrava e saía da cena | Os faróis acendem só pelo material; o táxi espera na neblina em vez de sumir (uma luz entrando e saindo faria o Three.js recompilar tudo). |
| Compilação de materiais nas trocas de lugar (engasgos) | Antes de a cena começar, de olhos fechados, tudo é compilado: a rua (com quem ainda vai aparecer), o bar com o dono, o contrato e o salão cheio, e o começo do turno com o Executivo andando. O bar também é desenhado uma vez fora da tela. Nenhum material é compilado durante a cena. |
| Da porta e do contrato se vê a estante inteira (as 15 garrafas do jogo, potes, utensílios) | Nesses dois planos os objetos do jogo aparecem por cópias juntadas por material, montadas de olhos fechados. No posto voltam os originais, intactos para o jogo. O Proprietário também tem as peças juntadas. |

### Medido no Quest 3 simulado (perfil Quest, os dois olhos)

| Trecho | Desenhos por quadro (mediana) | Triângulos |
|---|---|---|
| **Jogo** olhando para a frente (referência) | 510 a 562 | ~500 mil |
| Rua | 324 | ~374 mil |
| Entrada (dono) | 590 | ~488 mil |
| Contrato | 554 | ~412 mil |
| Posto | 392 | ~378 mil |
| Salão cheio | 468 | ~374 mil |

Nenhum quadro passou de 32 ms no simulador (Mac) e nenhum material foi compilado durante a cena. Antes das correções: entrada com 788 desenhos, um engasgo de 297 ms na piscada da porta e outro de 97 ms quando o turno começava.

## Testar

- Ensaio automático: `npm run test:xr-intro` (assiste a introdução inteira no Quest simulado com a GPU do computador e falha se der erro, se compilar material durante a cena, se algum quadro passar de 100 ms ou se algum trecho desenhar mais que o jogo).
- Ver no simulador: `npm run dev` → `http://localhost:5173/?xr-emulate&comintro&quest` → Entrar em VR (com o painel do simulador para mexer a cabeça).
- `?intro=50` começa em outro segundo; `?semintro` abre sem introdução.
- **No Quest de verdade:** `npm run dev:quest`, abrir o endereço HTTPS no navegador do óculos, Abrir o bar.

## Imagens

`estilos/introducao_vr_v1/`: o que o olho esquerdo vê no Quest simulado (rua com o cartaz de perto, entrada com o dono, contrato, assinatura, posto, salão cheio, começo do turno).

## Arquivos

| Arquivo | O que mudou |
|---|---|
| `src/intro/game-intro.ts` | Modo VR: lugares, giro e ancoragem em cada piscada, legenda flutuante, pré-compilação, cópias juntadas |
| `src/intro/street.ts` | Opção `light` (Quest): pessoas leves e juntadas, 5 luzes, Lambert, táxi sem luz |
| `src/intro/overlay.ts` | Pálpebra que cobre o campo de visão do óculos |
| `src/intro/intro-controller.ts` | Toca no óculos (espera ele começar a desenhar); `?xr-emulate&comintro` |
| `src/main.ts` | No Quest, Abrir o bar entra no VR; a introdução começa ao entrar com o bar fechado; sair do óculos pula |
| `src/scene/station.ts`, `src/interaction/controls.ts` | Durante a cena as mãos só acompanham (não pegam nada) e o "Daqui você não passa" fica desligado |
| `public/models/pessoas/*_leve.glb` | 7 pessoas leves para a rua |
| `scripts/xr-intro-check.js` | O ensaio `npm run test:xr-intro` |

## O que ainda falta

- **Testar no Quest de verdade** (quadros por segundo reais). O simulador mede o que é desenhado, não o chip do óculos.
- A luz assada do bar já vem juntada por material, mas tem 66 materiais (cada rótulo é um). Juntar os rótulos numa textura só deixaria o jogo inteiro mais leve. Isso é do jogo, não da introdução.
- Vozes provisórias (Mac); as boas saem no Windows quando ele voltar.
- Não há como pular a introdução pelo controle (só tirando o óculos ou com `?semintro`).
