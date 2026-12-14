# Documentação da v2 · mapa

| Documento | Para que serve |
|---|---|
| [visao.md](visao.md) | Decisões (stack, estilo, jogador fixo, pianista, consequências corporais) e o que está ou não documentado sobre a noite |
| [HISTORICO.md](HISTORICO.md) | Cada pedido do Felipe, com data, e o que mudou por causa dele |
| [estilos_v1.md](estilos_v1.md) | Proposta dos 3 estilos de ambiente; escolhido: **Âmbar Noturno** |
| [personagens-e-curva.md](personagens-e-curva.md) | Curva de estranheza e fichas originais dos 15 clientes |
| [personagens_mascara_v1.md](personagens_mascara_v1.md) | Os 15 clientes no estilo **Máscara** (aprovado): roupa, máscara, comportamento |
| [introducao_v2.md](introducao_v2.md) | Roteiro da cena de abertura: rua parada, contrato assinado, por que ele não recusa (v1 em [introducao_v1.md](introducao_v1.md)) |
| [introducao_rua_v1.md](introducao_rua_v1.md) | Cena 1 da introdução no laboratório (`/rua.html`): rua, cartaz, porta, quem encara |
| [introducao_cutscene_v1.md](introducao_cutscene_v1.md) | A introdução inteira como cutscene com som (`/introducao.html`): tempo a tempo, arquivos e o que é provisório |
| [introducao_cutscene_v2.md](introducao_cutscene_v2.md) | A introdução dentro do jogo (Abrir o bar): mais curta, bar já pronto, cidade pela porta, o turno começa sem corte |
| [introducao_vr_v1.md](introducao_vr_v1.md) | A introdução feita para o VR (o jogo é só VR): mundo que muda de lugar nas piscadas, leveza medida igual à do jogo, `npm run test:xr-intro` |
| [drinks_corporais_v2.md](drinks_corporais_v2.md) | v2: roteiro de 16 clientes (Desavisada e água tônica), corpo do bartender visível no VR, perdas realistas (olho, orelha, mão com coto, sangue) e o livro de receitas pegável com cordão |
| [drinks_corporais_v1.md](drinks_corporais_v1.md) | Os drinks corporais do João (sangue, olho, orelha, mão inteira, dentes, coração) trazidos do rascunho `/corporais.html` para o jogo: mecânica por mecânica, onde está, pendências |
| [otimizacao_quest_v2.md](otimizacao_quest_v2.md) | Por que a branch dos drinks corporais travava no Quest (luz assada recusada pela garrafa nova na estante) e a trava no `npm run test:xr` (v1 em [otimizacao_quest_v1.md](otimizacao_quest_v1.md)) |
| [introducao_assinatura_v2.md](introducao_assinatura_v2.md) | A assinatura de verdade na introdução: a caneta escreve desde o primeiro "Assina aqui"; o tempo só para no último "Assina." (v1 em [introducao_assinatura_v1.md](introducao_assinatura_v1.md)) |
| [vozes_intro_v2.md](vozes_intro_v2.md) | Vozes da introdução em gibberish (língua inventada) com vozes estranhas da ElevenLabs; v1 em português em [vozes_intro_v1.md](vozes_intro_v1.md) |
| [vozes_clientes_v1.md](vozes_clientes_v1.md) | Os 16 clientes falando em gibberish, cada um com uma voz estranha; o que ficou sem voz quando os créditos da ElevenLabs acabaram |
| [teste_quest_11dez_v1.md](teste_quest_11dez_v1.md) | Ajustes do teste no Quest de 11/12: coqueteleira, avisos, lesma, clientes sentando, piano que reage, aranhas, corpo e mão |
| [conversas_v1.md](conversas_v1.md) | Conversas com escolhas antes dos drinks estranhos: Bloody Mary (luzes falham se ele recusa) e o Cego (recusar até o fim chama o Proprietário, o salão encara com o rosto quebrado) |
| [ASSETS.md](ASSETS.md) | Catálogo de todos os modelos `.glb` e o script que gera cada um |
| [estilos/](estilos/) | Capturas de tela de cada rodada (nada é apagado; versões `_v1`, `_v2`…) e prints de referência do Felipe |
| [../../DEVLOG_SPIRITS_AND_SPIRITS_CODEX.md](../../DEVLOG_SPIRITS_AND_SPIRITS_CODEX.md) | Especificação original do jogo (roteiro, mecânicas, epílogo). A stack de lá (A-Frame) foi substituída |

Documentos da primeira entrega acadêmica (v1) continuam em `docs/` (ficha, planejamento, plano de testes, resultados).

## Duas frentes no código

- **Jogo** (`index.html`, `src/main.ts`, `src/domain`, `src/interaction`, `src/scene`): mecânica jogável com o cenário provisório de blocos. Frente da mecânica.
- **Laboratório de arte** (`estilos.html`, `src/lab`, `public/models`, `art/`): o bar final (Âmbar Noturno) e as pessoas (Máscara). Frente da arte. A integração da arte no jogo é um passo futuro.
