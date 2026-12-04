# Análise de desempenho no Quest (v1) · 04/12/2026

Pedido do Felipe: "estou testando o jogo e parece que ele ta mais travado, nao sei se foi por causa do modelo das garrafas. mas o fps ta caindo muito. quero que voce otimize. primeoir voce faz uma analise funda de como esta hoje em dia o que cada cosa ta pesando e depois sua sugestao de o que fazemos".

## Como foi medido

- Novo diagnóstico `station.perfReport()`: separa a cena por parte e mede desenhos (draw calls), triângulos, transparências, materiais caros (físico, clearcoat) e texturas na GPU. Ele também desenha um quadro e lê os contadores do renderizador.
- Perfil do Quest (`?quest`: luz assada, sem sombras, sem refração), olhando para o balcão (onde fica o cliente) e para a estante.
- `?garrafas=v1` carrega as garrafas antigas na mesma cena, para comparar.
- Limite: a medição foi no Mac. Ela mostra quanto cada parte pesa, mas não o fps do Quest. O fps real depende do chip do Quest, por isso a primeira sugestão é medir lá.

## Quanto custa um quadro hoje (por olho; no VR, ×2, porque o Three.js desenha cada olho separado)

| Vista | Desenhos | Triângulos |
|---|---|---|
| Olhando o balcão e o salão | **264** | **483 mil** |
| Olhando a estante | 202 | 127 mil |

Referência para o Quest 3 no navegador: algo como 100 a 150 desenhos e 300 a 500 mil triângulos por olho para manter 72 fps com folga. **Olhando para o salão, estamos acima nos dois.**

## O que cada parte pesa (vista do balcão)

| Parte | Desenhos | Triângulos | Observação |
|---|---|---|---|
| Pessoas das mesas (3) | 33 | **194 mil** | cerca de 65 mil triângulos por pessoa de porcelana, mesmo lá no fundo |
| Pianista e outros do bar | 21 | 72 mil | a maior parte é o pianista |
| Cliente no balcão (1) | 24 | 64 mil | |
| Bar juntado, sem luz assada | 87 | 117 mil | vidro, latão, cúpulas e garrafas da estante; **30 transparentes com material caro (físico, 15 com clearcoat)** |
| Bar com luz assada | 66 | 43 mil | barato: sem cálculo de luz |
| Objetos do balcão | **134** | 29 mil | utensílios, potes, placas, etiquetas: muitas peças pequenas, cada uma um desenho; 35 transparentes |
| Garrafas do jogo (15) | 64 | 24 mil | 28 transparentes com material físico (14 com clearcoat) |
| Resto da estação | 21 | 11 mil | |

**Pessoas: 330 mil dos 483 mil triângulos (68%)** em quatro pessoas paradas. **Desenhos: os objetos do balcão (134) e o bar juntado (87) somam 84%.**

## Garrafas novas × antigas

| | Desenhos | Triângulos | Transparentes |
|---|---|---|---|
| Garrafas antigas (v1) | 60 | 19 mil | 30 |
| Garrafas novas (v2) | 64 | 24 mil | 28 |

A diferença é +4 desenhos e +5 mil triângulos (1% do quadro). **Não foi a troca das garrafas que derrubou o fps.**

## Texturas: o maior desperdício

- **103 texturas, cerca de 510 MB na GPU** (contando os mipmaps).
- A mesma madeira de 2048 px (`nogueira`) está carregada **8 vezes**, uma por modelo (balcão, estante, mesa, cabine, piano...): **180 MB repetidos**.
- A luz assada tem 4096 px, cerca de 90 MB.
- Muitos materiais trazem mapas de rugosidade e de relevo que a luz assada não usa.
- Cada textura só vai para a GPU na primeira vez que aparece na tela. Por isso, ao virar a cabeça para um lado novo o Quest envia dezenas de MB de uma vez, e isso dá **travadas**, não uma queda constante.

## Outros custos

- **Pós-processamento** (brilho/bloom, vinheta, grão, ACES): a cena é desenhada numa imagem intermediária HDR com MSAA 4x e depois passa por 6 níveis de bloom e uma composição. Esse custo não aparece nos números acima e pode ser o maior gasto da GPU no Quest. Só dá para saber medindo lá (`?semefeitos`).
- **Luzes em tempo real:** 7 (3 luminárias, refletor do piano, porta, ambiente, hemisfério). Elas só calculam nas pessoas e nos objetos (o bar é assado), mas pessoas e objetos ocupam boa parte da tela.
- **Materiais físicos com clearcoat** (vidro de garrafas e copos, porcelana): é o shader mais caro do Three.js, e as garrafas da estante ficam bem na frente dos olhos.
- **Processador:** o JavaScript gasta cerca de 1,5 a 2,5 ms por quadro no Mac. No Quest deve ficar entre 3x e 5x mais. Não parece ser o gargalo, mas é preciso conferir no aparelho.

## Sugestão, na ordem

| # | O que fazer | Ganho esperado | Risco para o visual |
|---|---|---|---|
| 1 | **Medidor de fps dentro do VR** (`?fps`) e testes A/B no Quest: `?semefeitos`, `?sempessoas`, `?garrafas=v1` | descobrir no aparelho o que derruba o fps | nenhum |
| 2 | **Texturas:** carregar cada imagem uma vez só, tirar os mapas que a luz assada não usa, usar 1024 px no Quest e enviar tudo à GPU durante o "Preparando o bar…" | de ~510 MB para ~120 MB; acabam as travadas ao virar a cabeça | nenhum no óculos |
| 3 | **Pessoas leves no Quest:** versão com ~12 mil triângulos (de 65 mil), gerada no Blender; as mesas do fundo usam a leve sempre | −250 mil triângulos (metade do quadro) | baixo de longe; **mostro a imagem antes**, porque pessoas são sensíveis |
| 4 | **Juntar as peças de cada objeto do balcão** por material | de 134 para ~50 desenhos | nenhum |
| 5 | **Vidro mais barato no Quest:** garrafas e copos sem clearcoat e sem material físico; rótulos das garrafas da estante na luz assada | shader bem mais leve onde a tela está cheia de vidro | vidro um pouco menos brilhante (você disse que objeto pode perder qualidade) |
| 6 | **Luzes em tempo real:** de 5 para 2 nas pessoas e objetos no Quest | menos cálculo por pixel | baixo |
| 7 | **Pós-processamento** (só se o A/B do item 1 mostrar que pesa): bloom a partir de 1/4 da resolução, ou MSAA 2x | pode ser o maior ganho de GPU | **mexe na atmosfera**; mostro antes |

Os itens 1, 2, 4 e 6 não mudam nada do que se vê e podem ir já. Os itens 3, 5 e 7 tocam no visual e passam pela sua aprovação por imagem.

## O que foi feito (04/12/2026, segunda rodada)

Felipe: "pode ser sim, todas estao assim alta? ta;vez fazer so com que as que aporximam do balcao em aparecerem mais qualidade, isso melhoraria? e pode mexer sim nas coisas que nao vao mudar o visual, se voce achar que relmanete nao vai"

| Feito | Resultado | Muda o visual? |
|---|---|---|
| Texturas iguais viram uma só (comparação pelo conteúdo, ao carregar) | de **~510 MB para ~281 MB** na GPU | não |
| Tudo para a GPU no "Preparando o bar…" (texturas + shaders, inclusive dos clientes que ainda vão entrar) | sem travadas ao virar a cabeça ou quando um cliente aparece pela primeira vez | não |
| Medidor `?fps` dentro do VR (fps e o pior quadro do último segundo) e `?sempessoas` para o teste A/B | medir no Quest de verdade | não (só com a opção) |
| **Pessoas leves para quem fica longe** (3 das mesas + pianista; `art/blender/build_mascaras_leves.py`), quem vem ao balcão continua completo | **de 483 mil para 245 mil triângulos** por olho | quase nada; comparação em `estilos/pessoas_leves/`. **Em teste com `?pessoasleves`**, vira padrão no Quest depois do "ok" do Felipe |

Ficaram de fora:
- **Juntar as peças dos objetos do balcão:** são 4 a 8 peças por objeto, quase todas de materiais diferentes. Juntar economizaria pouco sem mexer no visual.
- **Desligar a luz da porta quando está fechada:** mudar o número de luzes faz o Three.js recompilar os shaders, o que daria uma travada toda vez que a porta abre.
