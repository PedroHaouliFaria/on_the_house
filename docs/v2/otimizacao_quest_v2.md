# Otimização para o Quest 3 (v2) · 11/12/2026

## O problema

O Felipe testou a branch `feat/mecanicas-no-jogo` no Quest pelo link público e escreveu: "ta extremamaneteb bugado no vr [...] talvez por estar pesado mesmo e muito mal otimizado. lembra que isso ja aconteceui anterioremnet o jogo tava pesado no vr dai nos otimizamos e emlhorou mas depois adicionamos mais coisas e nao sei se elas tambem forma otimizadas".

## A causa

A luz assada da [v1](otimizacao_quest_v1.md) tinha sido recusada em silêncio. No console do Quest aparecia só um aviso: `[luz assada] usando luz em tempo real: o bar mudou depois de assar (rode art/gerar_luz.sh)`.

A luz assada só vale se a lista de materiais do bar for exatamente a mesma do dia em que foi assada (`public/models/luz/bar_luz.json`). A estante decorativa sorteia garrafas do arquivo de garrafas (`ids[(i * 7) % ids.length]` em `src/lab/bar.ts`). Quando a água tônica entrou no `garrafas_v3.glb`, o sorteio mudou, a ordem dos rótulos mudou (e um rótulo novo entrou), e o jogo caiu na luz em tempo real.

| Medida (Quest simulado, `?xr-emulate&quest`) | main | branch, antes | branch, depois |
|---|---|---|---|
| Luz assada | sim | **não** | sim |
| Luzes em tempo real | 7 | 14 | 7 |
| Tempo por quadro (SwiftShader, sem GPU) | 177 ms | 806 ms | 173 ms |
| Bar juntado | 87 malhas, 97 mil tri | 141 malhas, 146 mil tri | 87 malhas, 97 mil tri |

O resto do que entrou (corpo do bartender, cordão do livro, clientes 11 a 16, efeitos das perdas) não pesou: com a luz assada de volta, o quadro ficou igual ao da `main`.

## O que mudou

- A estante decorativa ignora as garrafas novas (`DECOR_SKIP` em `src/lab/bar.ts`): a tônica existe só como garrafa jogável. A estante voltou a ser idêntica à que foi assada, sem precisar assar de novo.
- Trava no ensaio do VR (`npm run test:xr`): abre o perfil do Quest e falha se a luz assada for recusada. Uma mudança no bar que invalide a luz assada não passa mais despercebida.

## Regra para o que vier

Mudou algo fixo do bar (sala, estante, mesas, rótulos)? Rode `art/gerar_luz.sh` no Windows para assar de novo, ou mantenha a lista de materiais igual. O `npm run test:xr` avisa.
