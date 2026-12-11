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
| Sorridente | Monika Sogam | sinistra, arrastada |
| Proprietário | Rannox | o mesmo da introdução |

## Pendente: os créditos da ElevenLabs acabaram

A conta ficou com 0 créditos no meio da geração. Ficaram **sem voz** (só legenda): a 3ª reclamação do Colecionador (usa a 2ª no lugar), a Sorridente inteira e o Proprietário no pedido final (Última Batida). Quando houver créditos:

```sh
node art/audio/textos_clientes.mjs > art/audio/falas_clientes.json
ELEVENLABS_API_KEY="$(grep '^ELEVENLABS_API_KEY=' ~/Documents/GitHub/cidadedasideias/.env | cut -d= -f2-)" \
  python3 art/audio/gerar_falas_clientes.py --so black_russian_hand daiquiri_teeth last_beat_heart
```

Arquivos: `public/audio/clientes/<pedido>_<fala>.ogg` (`pedido`, `pergunta`, `reclama1..3`), gerados por `art/audio/gerar_falas_clientes.py` a partir de `art/audio/falas_clientes.json`.
