# Vozes dos clientes em gibberish (v1) · 11/12/2026

Felipe aprovou o gibberish da introdução ("fiqcou bom sim o gibberish") e pediu o mesmo para os clientes ("Yes, customers too").

## Como funciona no jogo

- Cada cliente tem uma voz estranha própria (biblioteca da ElevenLabs) falando a mesma língua inventada da introdução; a legenda continua com o texto real.
- Quando o cliente chega ao balcão, ele fala o pedido. A Dama Pálida fala primeiro a pergunta ("Um Bloody Mary, por favor") e, depois da resposta, o pedido de verdade.
- Copo devolvido: ele reclama com a fala do nível de irritação (1, 2 ou 3 erros). O texto da reclamação muda com o erro; a voz, só com a irritação.
- A voz sai de onde fica a cabeça de quem está no balcão (som 3D). Enquanto o cliente vem pela porta, as falas dele já são baixadas. O botão Som também cala as vozes.
- Código: `src/audio/voices.ts` e `updateVoice()` em `src/scene/station.ts`.

## Vozes

| Cliente | Voz | Jeito |
|---|---|---|
| Executivo | Matthew Schmitz | entidade estranha (o mesmo da introdução) |
| Turista | Lucia | rouca, animada |
| Aposentado | Alden | velho cansado |
| Festeira | Fuensanta | rouca, travessa |
| Cavalheiro | Lance Blackwood | aristocrata sinistro |
| Universitário | Matheus | jovem, enérgico |
| Detetive | Sherlock | grave, misterioso |
| Homem Encharcado | Dongdong | afogado |
| Dama Pálida | Kristen | rainha fria |
| Homem Alongado | Malyx | demônio com eco |
| Desavisada | Monica | brasileira, clara, simpática |
| Cego | Lex | goblin que sussurra |
| Sem-Rosto | Ian | alienígena distorcido |
| Colecionador | Mordred | vilão teatral |
| Sorridente | (falas da Turista; Monika Sogam se houver créditos) | |
| Proprietário | Rannox | o mesmo da introdução |

## Sem créditos: vozes reaproveitadas

A conta da ElevenLabs ficou com 0 créditos no meio da geração. Felipe (11/12/2026): "nao vou colcar a voz, apenas reutilize vozes existentes, ninguem vai notar. coloque espacado". Reaproveitadas de quem fica longe na noite:

- **Sorridente** (cliente 15) usa as falas da **Turista** (cliente 2).
- **Proprietário** no pedido final (16) usa as falas dele da introdução (mesma voz): o pedido é "Seu posto é aqui..." + "E não deixe ninguém esperando"; as reclamações são "E não deixe ninguém esperando", "Assina logo, assina logo!" e "Os clientes desta casa são... exigentes" (na língua inventada ninguém entende as palavras).
- **Colecionador**: a 3ª reclamação repete a 2ª.

Se um dia houver créditos, `gerar_falas_clientes.py --so daiquiri_teeth last_beat_heart black_russian_hand` gera as próprias.

Arquivos: `public/audio/clientes/<pedido>_<fala>.ogg` (`pedido`, `pergunta`, `reclama1..3`), gerados por `art/audio/gerar_falas_clientes.py` a partir de `art/audio/falas_clientes.json`.

## Volume igual para todos (11/12/2026)

Felipe: "a voz do gerente no inicio ta muito baixa". As vozes geradas vinham com volumes diferentes (de −25 a −41 dB de média). `art/audio/normalizar_vozes.sh` deixa todas em −16 LUFS: `intro_v3/` → `intro_v4/` e `clientes/` → `clientes_v2/`. O jogo toca as normalizadas.
