# Histórico da v2 · pedidos e mudanças

Cada fala do Felipe (com data), o que mudou e onde ficou. Nada se apaga; versões antigas de documentos vão para `docs/v2/historico/`.

## 26/11/2026

**Felipe:** "quero que voce clone esse repo e comecemos a melhorar MUITO esse projeto. entendeno o contexto de que estamos fazedno um jogo VR pra nossa turma de experiencias imersivas"
→ Repo clonado; diagnóstico: mecânica sólida, imersão ausente (luz, som, clientes estáticos, arco de terror não implementado, sem háptico).

**Felipe:** "temos total liberdade pra usar das melhores stacks pra fazer algo realmente imersivo e profissional e bom de jogar [...] vou querer desenhar o bar, criar um estilo de desenho bonito (redesesnhar TUDO) fazer os peresonagens, adicionar o piano la no fundo com musicas atmostfericas que com a noite vao ficando mudando"

**Felipe:** "vamos com isso, acho melhor [R3F + @react-three/xr + Rapier + Vite + TS] [...] adoro three js [...] noa mude a logica e a mecanica por enquanto, sem mudar demais. depois a gente vai mudando as coiasa. gosto da stack que seja 100% codigo, sem unnity."
→ Stack decidida. Registrado em [visao.md](visao.md), seções 1 e 2.

**Felipe (pianista):** "Vai ter um pianista no fundo que vai ficar lá, de costas, tocando um piano normal. Conforme as coisas estranhas vão acontecendo e vai piorando, a música vai mudando, vai acompanhando sempre. [...] O visual dele vai mudando ao longo da noite também."
→ Registrado em [visao.md](visao.md), seção 3.

**Felipe:** "me diga o que mais está e não está documentado sobre toda essa experiência de a noite ficando estranha"
→ Levantamento em [visao.md](visao.md), seção 5.

**Felipe:** "cria a nova branch sim como redesign visual"
→ Branch `feat/redesign-visual`.

**Felipe (consequências):** "basicamente tirou a orelha, para de ouvir do lado da orelha no fone; tirou o olho, para de ver daquele olho. entenda que tudo com um visual incrível e animação"
→ Regra nova em [visao.md](visao.md), seção 4. Substitui a versão suavizada do devlog 6.5.

**Felipe enviou o devlog e a conversa com o agente anterior** (curva de estranheza, 15 personagens; "gostei desses personagens").
→ Devlog original salvo em [DEVLOG_SPIRITS_AND_SPIRITS_CODEX.md](../../DEVLOG_SPIRITS_AND_SPIRITS_CODEX.md) (texto recuperado de erro de codificação, conteúdo intacto). Detalhes de personagens e curva em [personagens-e-curva.md](personagens-e-curva.md).

**Felipe:** "Sim, começa" (migrar o jogo para R3F com a mesma lógica e a cena atual)
→ Migração feita na branch `feat/redesign-visual`:
- Novo projeto Vite + TypeScript + React Three Fiber + @react-three/xr + Rapier (`src/`).
- Regras do jogo (`src/domain/`) e gestos (`src/interaction/motion.js`) copiados **sem mudança**; os 32 testes de regra passam.
- Cena, interações de mouse/teclado, controles e mãos do Quest e placas portadas 1:1 do A-Frame. Física de arremesso trocada de cannon-es para Rapier (as patas articuladas dos insetos ficaram para depois).
- Protótipo A-Frame preservado em `legacy/aframe/` (inclusive o README antigo). `npm run start:legacy` abre a versão antiga.
- Ensaios novos: `npm run test:browser` (9 pedidos, arremesso, reinício) e `npm run test:xr` (Quest 3 simulado pegando, soltando e despejando). `?xr-emulate` simula o Quest no navegador.
- `npm run dev:quest` serve HTTPS na rede local para abrir no headset.

**Felipe (26/11/2026):** "proponha 3 estilos. mas entenda que quero uma vibe meio eerie, 3d, quero que voce proponha alguns estilos ja tendo em mente e desenhando o bar como um todo, cena de bar realista, mesas no fundo pessoas convresando porta que abre la atras pianista tocando, tudo mais"
→ Laboratório de estilos (`estilos.html`, código em `src/lab/`): o bar inteiro em 3D, com salão, mesas, cabines, gente conversando, porta que abre com uma silhueta, pianista de costas, janelas, relógio e som 3D (piano, murmúrio, porta). Três estilos: Âmbar Noturno, Fita Perdida e Gravura.
→ Proposta, planta e imagens em [estilos_v1.md](estilos_v1.md) e [estilos/](estilos/). Recomendação: Âmbar Noturno como base, degradando para "fita" ao longo da noite.

**Felipe (26/11/2026), sobre a recomendação de "virar fita":** "isso podemos ir vendo ao longo, mas quero sempre manter o mesmo estilo"
**Felipe:** "eu com certeza preferi o âmbar noturno. ele se aproxima muito da vibe que eu quero de não descaradamente terror e sim super climatizado e ambientalizado. com certeza vamos com ele. mas entenda que eu ainda não gostei dos detalhes. tipo as pessoas, as garrafas, os objetos e os assets como um todo. mas sim, quero essa vibe âmbar noturno, seguindo com ela"
→ Decisão registrada em [visao.md](visao.md): Âmbar Noturno é o estilo do jogo inteiro, sem trocar de estilo ao longo da noite (a degradação por ato fica em aberto, "ir vendo ao longo"). Próximo foco: qualidade dos assets.
**Felipe:** "tem algum site interativo que você fez que eu posso abrir e ver com mais detalhes, tipo me mexendo?"
→ Laboratório ganhou andar livre (WASD/setas, Shift corre).

**Felipe (26/11/2026), com print da vista do bartender:** "entenda que o take que eu gosto é esse com a luz em cima assim. e mais ou menos assim com mais detalhes. e entenda nós NÃO VAMOS NOS MEXER, vamos ficar parados o JOGO INTEIRO"
→ Print salvo em [estilos/referencia_felipe_take_bartender_v1.webp](estilos/referencia_felipe_take_bartender_v1.webp). Decisão em [visao.md](visao.md): jogador fixo, esse enquadramento é a referência e recebe todo o detalhe. Laboratório: andar desligado (só com `?livre` para inspeção); olhar em volta continua.

**Felipe (26/11/2026):** "Blender por código + CC0" → depois: "sobre o cc0, vai de você, mas SIM quero SOMENTE código por blender"
→ Assets 100% gerados por código no Blender (modelos, texturas e rótulos), sem baixar nada de fora. Roda no Windows (simaonote).
**Felipe:** "quero que você já remova do localhost atual essa visão de teste de seleção e textos, quero apenas a ambientalização com o piano"
→ `estilos.html` mostra só o bar (Âmbar Noturno, vista do bartender); um clique liga o piano. Controles de teste só com `?debug`.
→ Primeiros assets por código ([art/README.md](../../art/README.md)): luminária (cúpula âmbar, lâmpada de filamento, latão), balcão (tampo de nogueira, apoio de couro, almofadas, trilho de latão, tapete), copos (highball, rocks, coupe, caneca de cobre) e 15 garrafas com rótulos fictícios. Gerados no Blender do Windows, em `public/models/`. Capturas em `estilos/assets_balcao_*_v1.jpg`. Ainda provisórios: pessoas, estante do fundo, salão.

**Felipe (26/11/2026), com prints:** "a estante de baixo ali tá bugada, quando a visão mexe, ela fica stuttering e travando. melhore isso. fora isso tá bom. além disso quero que você desça mais a lâmpada central pra aparecer melhor mesmo olhando reto [...] sim agora quero que você melhore a estante e salão e tudo mais de objeto e só depois fazemos as pessoas"
→ Prints salvos em `estilos/referencia_felipe_estante_bug_v1.webp` e `estilos/referencia_felipe_luminaria_v1.webp`.
→ Tremor da estante: era z-fighting (prateleira de baixo e tampo do armário na mesma altura). A estante virou um modelo único sem superfícies sobrepostas; a primeira fileira de garrafas pousa direto no tampo.
→ Luminária central desceu de 2,45 m para 2,05 m (cabo de 2 m atravessa o teto em qualquer altura).
→ Novo `art/blender/build_salao.py`: sala, estante, banquetas, mesas com abajur, cadeiras de madeira curvada, cabines de veludo capitonê com arandela, piano de cauda com banco, porta, janelas com cortinas e relógio com mostrador romano. Capturas em `estilos/assets_salao_*_v1.jpg`. Pessoas continuam provisórias (próximo passo).

**Felipe (26/11/2026):** "suba um pouco a luz, tá muito na cara. tá travando a parte de baixo da taça da mesa quando muda a câmera, igual na prateleira que tava. não deixe isso acontecer com nada. além disso quero que a visão pro pianista seja melhor e dê pra ver ele sem pessoas na frente. mas sim, agora vamos para as pessoas, tá muito bom"
→ Luminária central em 2,22 m (antes 2,05).
→ Tremor (z-fighting) evitado em tudo: objetos pousados ficam 2 mm acima da superfície; vidro desenhado só por fora (era dupla face, a base brigava com o tampo); câmera com near 0,05 m (mais precisão de profundidade).
→ Piano num palco de 26 cm no canto do fundo e mesas fora da linha de visão: o pianista aparece inteiro do posto do bartender (`estilos/assets_salao_pianista_v2.jpg`).
**Felipe:** "mas acalma, entenda que as pessoas vai ser sensível, preciso eu ver e ver se eu aprovo [...] quero ver diversos estilos [...] uma pessoa normal, uma pessoa estranha e algumas das pessoas reais do nosso manual. quero detalhes. [...] primeiro gere apenas 1 pessoa com detalhes pra cada estilo e depois vamos gerando mais."
→ Próximo: 1 pessoa (o Executivo) em 3 estilos, para aprovação antes de qualquer outra.
→ Rascunho v1 das pessoas (`art/blender/build_pessoas.py`): o Executivo em 3 estilos (realista pintado, cera de museu, marionete entalhada), lado a lado no balcão (`estilos.html?pessoas`). Imagens: `estilos/pessoas_executivo_3estilos_v1.jpg` e `estilos/pessoas_executivo_rostos_v1.jpg`. Aguardando escolha do Felipe antes de qualquer outra pessoa.

**Felipe (26/11/2026):** "não gostei de NENHUM deles. o olho tá ruim em todos, tá meio realista mal feito, a roupa não tá legal com detalhes. quero que você mude drasticamente seu approach e gere 3 realmente diferentes [...] o pescoço de todos tá muito ruim, o olho também. quero que você proponha novos estilos. lembre que não é pra ser realista, lembre que teremos criaturas e coisas eerie mais pra frente"
→ v2 (`art/blender/build_pessoas_v2.py`): Sombras (silhueta sem rosto, contorno de luz), Máscaras (boneco de cabeça grande, máscara de porcelana com olhos-buraco, gola alta) e Estatuetas Déco (bronze geométrico, rosto dourado de olhos fechados). Imagens: `estilos/pessoas_executivo_3estilos_v2.jpg`, `estilos/pessoas_executivo_rostos_v2.jpg`.
**Felipe:** "quero ver uma pessoa normal nesses estilos. entenda que eu já gostei muito desses que você me trouxe ESPECIFICAMENTE o da máscara. quero ver como seria a pessoa normal nesse estilo pois são elas que vão estar vindo no começo e sentados na mesa."
→ Direção: estilo Máscara. Normais = máscara com olhos pintados, bochechas e expressão; olhos-buraco ficam para os estranhos.
→ `art/blender/build_mascaras.py`: estilo Máscara com pessoas normais (olhos pintados à mão, sobrancelhas, bochechas, lábios e expressão por personagem). Executivo cansado de pé no balcão; Turista sorridente (coque, vestido, câmera) e Aposentado (grisalho, bigode, óculos, tweed) sentados à mesa. O estranho de olhos-buraco fica ao lado para contraste. Ver `estilos.html?pessoas=normais` e `estilos/mascara_normais_*_v1.jpg`.

**Felipe (26/11/2026), com print do Aposentado de lado:** "legal sim. e outra, a roupa não tá boa, tá descentralizada, a gravata tá ruim. e esse aqui parece que tem uma coisa atrás da cabeça dele, melhore isso. mas sim, eu adorei esse estilo de personagem, só entenda que eles precisam ser diferentes entre si, roupas diferentes e tudo mais, mas tá bem bom esse estilo. qual o próximo passo, e sim faça pequenas melhorias que você acha que ficariam boas"
→ **Estilo Máscara aprovado.** Regra: cada personagem com roupa e silhueta próprias.
→ Correções (`build_mascaras.py` v2): lapelas simétricas; gravata com nó e lâmina em bico, centralizada (torta só no Executivo cansado); normais com cabeça inteira de porcelana sem emenda e sem fitas (cabeça preta + fitas só nos estranhos); rosto pintado em textura 1024 px (fim do serrilhado); cabelo como faixa paramétrica de borda lisa. Imagens: `estilos/mascara_normais_*_v2.jpg`.

**Felipe (26/11/2026):** "ficou bom assim, e quero um personagem que tenha 2 rostos, atrás e na frente, chegando ele parece normal, mas quando ele vira revela a outra cara dele (faça só 1 assim). e sim tá tudo muito bom pode continuar, adorei o estilo, antes de gerar o guarda-roupa e tudo do ato 1, quero que você me relembre os personagens e os estilos deles antes de gerar pra gente aprofundar mais nos estilos deles."
→ Dois rostos: a **Detetive** (cliente 7). De frente desconfiada; na nuca um segundo rosto (olhos pretos, sorriso fino). Sobretudo, chapéu, chanel deixando a nuca livre. No laboratório ela vira de costas a cada 16 s. Imagens: `estilos/mascara_detetive_*_v1.jpg`.
→ Escultura agora respeita frente/costas (antes o relevo do rosto vazava para a nuca); costura da textura do rosto movida para a lateral.
→ Ficha dos 15 no estilo Máscara para aprofundar: [personagens_mascara_v1.md](personagens_mascara_v1.md).

**Felipe (26/11/2026):** "pode gerar TODOS do ato 1 sim"
→ Ato I completo no estilo Máscara (`build_mascaras.py`): Executivo (agora com maleta de couro), Turista, Aposentado (agora com colete e bengala) e a nova **Festeira** (vestido de franjas anos 20, faixa com pena e joia, colar longo de pérolas, luvas pretas longas, piteira com brasa, sombra nos olhos e pinta). Cena: `estilos.html?pessoas=ato1`. Imagens: `estilos/ato1_*_v1.jpg`.

**Felipe (26/11/2026):** "Sim, Ato II"
→ Ato II completo no estilo Máscara: **Cavalheiro** (fraque com abas, colete e gravata-borboleta brancos, cartola, monóculo com corrente, bengala de castão prateado; máscara pálida, simétrica, sem expressão), **Universitário** (suéter de losangos pintado por código, cachecol listrado, boina, livros, sardas, sorriso largo; sentado à mesa), **Detetive** (dois rostos) e **Homem Encharcado** (capa oleada brilhante, chapéu de pescador, botas, gotas, poça; a tinta dos olhos escorre pela máscara molhada). Cena: `estilos.html?pessoas=ato2`. Imagens: `estilos/ato2_*_v1.jpg`.

**Felipe (26/11/2026):** "pode fazer TODOS."
→ Atos III e IV e o pianista no estilo Máscara: **Dama Pálida** (vestido longo marfim com cauda, véu de renda, luvas longas; máscara pálida com rachaduras), **Homem Alongado** (2,3 m, chapéu-coco; máscara pequena demais numa cabeça preta), **Desavisada** (cardigã, blusa, saia plissada, bolsa; normal e alegre), **Cego** (venda com nó, bengala branca de ponta vermelha; máscara sem olhos), **Sem-Rosto** (sobretudo, cachecol até o queixo, fedora; porcelana em branco), **Sorridente** (colete listrado, ligas nas mangas, gravata-borboleta, cartola vermelha, corrente de relógio; sorriso esculpido de orelha a orelha), **Proprietário** (smoking, capa até o chão com forro vinho, anel com rubi; máscara preta, olhos-buraco com brilho fraco) e o **Pianista** (fraque, de costas, no piano). Cenas: `estilos.html?pessoas=ato3` e `ato4`. Imagens: `estilos/ato3_*`, `estilos/ato4_*`, `estilos/pianista_v1.jpg`.

**Felipe (26/11/2026):** "tá ótimo, depois qualquer coisa eu mudo. agora tendo isso quero que você organize TUDO que você fez muito bem organizado os assets e tudo mais e crie um outro agente agora pra cuidar de tudo da mecânica do jogo. fazer o jogo realmente ser jogável e testar as mecânicas atuais. já commite tudo e contextualize esse começo pra ele. faça esse agente sob a sua sessão"
→ Organização: modelos em `public/models/{cenario,props,pessoas,experimentos}`; `art/gerar_modelos.sh` gera tudo no Windows e copia para as pastas; catálogo [ASSETS.md](ASSETS.md); mapa [README.md](README.md); `CLAUDE.md` na raiz com stack, mapa e regras do Felipe para qualquer agente.
→ Nova sessão dedicada à mecânica do jogo (jogabilidade e testes), ligada a esta.

## 26/11/2026 · frente da mecânica (branch `feat/adicionar-mecanicas`)

**Felipe:** "entenda que precisamos ver o que foi recentemente commitado na main, pegue a versao mais recentea da main. e antes de comecar a codificar vamos conversando aqui. primeiro que o nome nao vai ser spirits e spirits. e primiero entenda qrelamnet quais sao as mecanicas exsitentes la."
→ Levantamento: a main recebeu o PR #1 da equipe (gaveta de utensílios com alicate, pinça e faca; copo pego na estante a cada cliente; avisos "Macerado/Mexido/Batido"; pousar objetos livremente), feito no protótipo A-Frame. Ainda não portado para a v2.

**Felipe:** "logico que a nossa versao ne, a mais avancada v2. o nome do jogo quero que voce sugira. algo relacionado a barman, e que HINTE a algo creepie e eerie. mas algo nessa vibe. E sobre a equipe, sim eels sabem"
→ Base do jogo: v2 (R3F). As funções do PR #1 serão refeitas na v2. Nome novo: sugestões em discussão (o nome "Spirits & Spirits" será substituído).

**Felipe:** "vamos de on the house mesmo. e pode comecar"
→ Nome do jogo: **On the House** ("por conta da casa": a Casa é o bar, que cobra no contrato do epílogo). Trocado no título, barra, créditos, placa da cena do jogo, README, CLAUDE.md, visao.md e package.json. Documentos antigos (devlog, ficha v1, moodboard, planta_v1) ficam como estavam (acervo). O laboratório de arte (`estilos.html`, `art/blender/labels.py`) é da frente da arte.
→ Começa o porte das funções do PR #1 da equipe para a v2.

**Felipe:** "so pra entender, voce ta fazendo o jogo no nosso novo estilo e grafico ne? digo isso pois as capturas de tela tao com os antigos"
**Felipe:** "cara, LOGICO que ue quero levar pro jogo novo. o antigo era so pra testar as mecanicas lee tudo. e essa e literalmetne a SUA task. pegar o jogo novo e colocar as mecanicas ja existentes NEEL. e deixar jogave"
→ A sessão da mecânica passa a integrar a arte nova (bar Âmbar Noturno, objetos e clientes Máscara) na cena do jogo, mantendo as mecânicas.

**Felipe (26/11/2026):** "aqui o relatorio de maecanicas que meu amigo preparou" (anexo `Relatorio de mecanicas.docx`)
→ Guardado em [equipe/relatorio_mecanicas_v0.1.0.docx](equipe/relatorio_mecanicas_v0.1.0.docx) (texto em `.txt` ao lado). Descreve o protótipo A-Frame no commit 827d239 e traz 36 fichas de validação humana. Serve de referência das mecânicas a manter na v2.

**Felipe (26/11/2026):** "precisamos fazer o deles, com basen o mesmo estilo." (modelos para coqueteleira, tampa, colher, macerador, potes, cuba, pia, bandeja, gaveta, utensílios, bichos e mão do cliente)
**Felipe:** "sim concordo, precisamos melhorar isso. entenda SUA FUNCCAO vai ser exatamente isso, aproveitar o estilo que ja ta linod e fazer ele ser relamnete jogavel, deixar mais perto as coisas, poder pegar as coisas e tudo mais. entendeu? voce precisa mudar e deixar TUDO jogavel de verdade pesqiuse e estudo boas praticas pra fazer isso. e tenha essa liberdade total pra fazer isso. lemrbadno apenas de mantaer todo estilo feito e crie novos estilos pra coisas assim que precisamso"
→ A sessão da mecânica integra o bar Âmbar Noturno e as pessoas Máscara no jogo, aproxima a estante (garrafas ao alcance em VR), cria por código no Blender os objetos de jogo que faltam no mesmo estilo e faz a passada de jogabilidade (boas práticas de interação em VR).

**Felipe (26/11/2026, vendo a primeira integração):** "ja vou dar um toque, ta MUITO RIUM isso aqui. voce ta reaproveitanod a UI deles. HORRIVEL NAO ERA PRA FAZER ISSO. nos estamos redeesnehadno TUDO de UI do ZERO. faca isso, nao quero repaorveitar nada UI do antigo."
→ A UI inteira (placas no mundo, barra, caderno, diálogos, etiquetas) será redesenhada do zero no estilo Âmbar Noturno; nada da UI do protótipo é reaproveitado.
→ Resultado (mecânica v1): bar Âmbar Noturno como cena do jogo, estante 60 cm mais perto, 26 objetos novos no Blender (`utensilios.glb`), UI nova do zero (comanda de papel, legendas, latão gravado, tela de abertura, caderno de couro), pouso assistido e correções de física. Os 9 pedidos passam pelo desktop (objetos 3D e Caderno) e pelo Quest simulado só com gestos. Relatório: [mecanica_v1.md](mecanica_v1.md); capturas em `estilos/jogo_v1/`.

**Felipe (26/11/2026):** "nao quero que nenhuma branch, nem commite, nem PR NEM NADA, tenha o nome claude. nem como co author nem nada. tudo no meu nome e no conventional commits. feat/redesign e feeat/ adicinoar mecanicas. faca isso e commite e abra o PR"
→ Histórico reescrito sem coautoria nem menções ao assistente, mensagens em conventional commits, autor Felipe. Branches: `feat/redesign` (migração para a v2, laboratório de arte e pessoas Máscara) e `feat/adicionar-mecanicas` (mecânicas no bar novo, UI nova, objetos de jogo), uma sobre a outra.

**Felipe (26/11/2026):** "pode aplicar TUDO isso [otimizações] e cade o piano, parei de ouvir ele. e que oque voce faca muiot bem feito isso do piano mas garantindo que nao fique feio, qual voce acha que tem risco de deixar o jogo pior e feio?"
→ Piano novo no jogo (síntese de cordas, sala, música que piora a cada ato) e murmúrio das mesas. Geometria fixa juntada por material (visual idêntico).

**Felipe (26/11/2026):** "entenda que a ambientalizacao e a atmosfere e o MAIS IMportante pra imersao. e isso vai vir justamente da ilumincao, por isso nao podemos economizar nisso e no audio tambem. sao o mais importante. vemdo o preview vi que ja ta HORRIVEL essa luz branca e a lampada ali. eu quero SIM aquela luz climatica bonita que tava no bar todo"
→ Regra: luz e áudio não entram em economia. Volta a iluminação completa do laboratório (todas as luzes, sombras, vidro âmbar, bloom, vinheta e grão no computador); sai a luz de trabalho branca e as "poças de luz" pintadas.
→ Registro completo em [otimizacao_v1.md](otimizacao_v1.md) (feito, recusado por ficar feio, adiado).

**Felipe (26/11/2026, vendo a captura do VR):** "se essa for a versao vr atual ta MUITO FEIO . melhore e deixe igual o do desktop" / "to dizendo da LUZ, ela e o segredo de parecer bom. uma ilumincao boa, deixe mais imersivo e melhor"
→ VR com a mesma atmosfera do computador: todas as luzes e sombras, halos e névoa âmbar nas luzes, cone de luz sob as luminárias, cúpula sem estourar em branco; mãos de porcelana. Capturas em `estilos/otimizacao_v1/`.

**Felipe (26/11/2026, comparando VR e computador):** "ta meio ruim isso do contorno escuro em volta da luz embaixo ali. alem disso NAO ta legal isso de vermos a lampada dentro. veja como esta a iluminacao no compuador e diexe exatamente igual no VR, mas otimizando mais. e se nao der pra otimizar TUDO BEM. eu qeur oque a iluminacao esteja boa igual. essa ambientalizacao e necessario. [...] como estava 100vezes mais bonito no PC. e literalmente outro jogo. quero que voce volte e va deixando uigual no PC"
→ Removidos os halos/névoa/cones falsos; pós-processamento próprio no VR com a mesma receita do computador (bloom, vinheta, grão, ACES), olho por olho. Capturas `estilos/otimizacao_v1/vr_luz_v3.png` e `jogo_bartender_v2.png`.

**Felipe (26/11/2026, com capturas):** "aqui um bug que eu percebi olha os personagems [...] antes de carregar tudo, voce mostra uma versao antiga nessa tela. EU NAO QUERO ISSO. carregue de verdade e so mostre a tela quando tudo relamente carregar [...] olhe a comparacao do PC e do VR O do PC ta infinitamnete mais bonito. sem esses pixelados exagerados e com um ponto preto muito melhor [...] EU QUERO que fique igual no PC esta muito lindo"
→ Cliente de blocos removido (aparecia junto do Máscara). O bar só aparece com todos os modelos carregados (botão "Preparando o bar…"). VR: grão aplicado no espaço de exibição (pretos voltam a ser pretos), vinheta certa em mono e estéreo, simulador na resolução real da tela, Quest em 1,25x da resolução recomendada, sem foveação e com sombras de 1024 px. Captura: `estilos/otimizacao_v1/vr_luz_v4.png`.

**Felipe (26/11/2026):** "ta muito bom assim! o piano ta no vr, ta tudo normal? s sim pode commitar e subir pra main, mas commitando na nossa branch ne"
→ Piano começa ao entrar no VR (o clique libera o som). Ensaios: 37 testes de regras, 9 pedidos pelo computador (objetos 3D e Caderno) e 9 pedidos no Quest simulado só com gestos, todos aprovados. Commit na `feat/adicionar-mecanicas` e merge do PR na `main`.

**Felipe (27/11/2026, testando o link no Quest 3 de verdade):** "teste aqui no quest, e ta IMPOSSIVEL de jogar. travadissimo, nao consigo nem mexer a mao direito, e so de estar com a aba aberta, ele como um todo ja trava. precisamos urgente otimizar. voce acha que isso acontece por ser no navegador, teria como manter isso sem bugar se levassemos pra outro lugar? ou tem que ser no navegador mesmo? e pra ver o que a pessoa ta vendo no oculos aqui no meu mac, tem como? em geral porque ta tao bugado assim"
→ Diagnóstico: não é o navegador, é o custo da luz em tempo real (4 luzes com sombra = ~14 desenhos extras do bar por quadro), vidro com refração (mais um desenho), 10+ luzes por pixel, 1,25x de resolução sem foveação, MSAA 4x e bloom de 8 níveis por olho.

**Felipe (27/11/2026, respondendo ponto a ponto):** sombras: "podemos remoevr ou abaixar bem a sombra nao acha? sempre mem oster como vai ficar antes de fazermos mesmo, mas esse pode ser o problema" / refração: "isso e desnecessario, nao preciamos" / luzes: "sim, isso pode estar impactando" / resolução: "absurdo isso, podemos reduzir" / assar a luz no Blender: "sim, vamos fazer isso pode ficar bom me mostre como fica antes, mas lembre o que u flaie nessa mensagem de o queueu gosto e me importa" / rodar no Windows e transmitir: "nao farei isso"
**Felipe:** "entenda que o que eu gosto e a atmosfera como um todo, o brihlo baixo e as luzes bonitas, mas nao me importa tando o copo qualidade, os objetos qualidade, o que eu quero e a atmosfera."
→ Regra nova: no Quest vale trocar qualidade dos objetos (vidro, sombras de objeto, detalhe) por desempenho; o que não pode perder é a atmosfera (penumbra, brilho baixo, luzes quentes bonitas). Caminho: luz do bar assada no Blender (Windows) + perfil Quest (sem refração, resolução nativa, menos luzes em tempo real). Mostrar imagens antes de trocar.
→ Feito (otimização Quest v1): luz do bar assada no Blender (Cycles, 4096 px), perfil Quest automático (sem sombras em tempo real, sem refração, resolução 1x com foveação, bloom mais barato, menu 2D leve) e peças das pessoas paradas juntadas. Detalhes em [otimizacao_quest_v1.md](otimizacao_quest_v1.md); comparações em `estilos/luz_assada_v1/`.

**Felipe (27/11/2026, jogando no Quest 3):** "a mao esta invertida (assets esqueda e a da direita e vice versa) - verifique como esta e mlhore. o status de "batido" "mexido" e "macerado" nao estao mais aparecendo. deve ser possivel pegar mais de um copo de uma vez. adicione audios de bar para ambientizar mais (audio de pessoas conversando, audio ao bater na coqueteleira, audio ao macerar, audio ao mexer) nao tem animacao do cliente andando ate o balcao, ele se teleporta e desaparece, melhore MUITOI essa interacao. quando o copo esta errado, o feedback deve ser relacionado ao copo. atualmente o cliente se refere ao gosto do drink apenas. Melhore muiot essa experiencia toda do usuário."

**Felipe (27/11/2026, ainda no Quest):** "nao deixe a pessoa ficar andando pelo jogo, ele fica preso no lugar que ele esta, e sobre a proximidade nao deixe ele pegar as coisas de muito longe, apenas de aproximidade e deixe claro um feedback quando tenta pegar uma coisa, fazendo ele precisar se abaixar por exempllo. pois sim, ele nao vai andar mas ele vai poder se abaixar. e outra, se por exmpelo um item que ele precisa do jogo ele arremessar pra fora do balcao assim impossibilidtando ele de jogar o jogo, faca com que o item teleporte pra base dele ou seja, saiu da base que ele consegue pegar do balcao, teleporte pra volta. e outra, no futuro vou querer melhorar isso, mas por enquanto assim os pra deixar o jogo jogavel"

**Felipe (27/11/2026, no Quest):** "estamos pegando a colher pela cabeca, e nao pelo cabo" / "e nao estamos consegindo macerar com o copo na mesa, somente com ele na mao"
→ Feito (experiência v1): mãos do lado certo, pegada no fim do cabo (colher e macerador), selo e anel de progresso das técnicas, avisos dentro do VR, reclamações pelo tipo de erro (copo, gosto, preparo), clientes entrando pela porta ou levantando da mesa e indo embora com o drink, sons de bar (conversa por voz sintética + foley por código), bartender preso ao lugar (só abaixar/inclinar), pegar só ao alcance da mão com aviso, item fora do alcance volta ao lugar. Detalhes em [experiencia_v1.md](experiencia_v1.md). Em aberto: o que é "pegar mais de um copo de uma vez".

**Felipe (27/11/2026, sobre "pegar mais de um copo"):** "esqueca isso que eu disse, eu so quer que a pessoa entenda que ele precisa lavar o copo e que ele nao pode descartar e jogar fora o copo, e sim lavar o copo."
→ Copo devolvido mostra o selo "Devolvido · lave na pia"; a pia ganha moldura dourada pulsando e "Lave o copo aqui" (`estilos/experiencia_v1/pia_lave_o_copo.jpg`). Tentar pegar outro copo com o sujo na bancada avisa "Esse copo ainda está sujo. Leve-o até a pia para lavar antes de pegar outro."; copo jogado para fora volta à bancada com "O copo não se joga fora [...] lave-o na pia". O resultado de cada ação agora também aparece dentro do VR.

**Felipe (28/11/2026):** "Eu quero que você pegue a apresentação que a gente fez e você coloque no GitHub e faça commit, tá bom? https://docs.google.com/presentation/d/1F9hq1nqg_cNvW8c4sHo6x4wCZDbjS9DJe_zpIIFbIxY/edit?usp=sharing aqio a apresentacao"
→ Apresentação exportada do Google Slides (PDF e PPTX) para `docs/v2/apresentacao/` como `_v1`, com o link do original em [apresentacao/README.md](apresentacao/README.md).

**Felipe (04/12/2026, com o zip `assets garrafas.zip` de referências da equipe):** "agora vamos mexer mais no jogo. primeior que quermeos melhorar os modelso de todas as garrafsa. atualmente tao todas genericas e ruins. alem disso tem que corrigir issoL os copos estão muito longes (o player nao consegue pegar) e a área do player está muito limitada, qualquer movimento o ambiente se move com ele, ao invés dele se aproximar do que ele quer [...] e aqui exemplso de garrafas que a gente trouxe pra voce usar como nispiracao rpa fazer as nossas"
→ Garrafas v2 (`art/blender/build_garrafas_v2.py` → `public/models/props/garrafas_v2.glb`): cada bebida com o seu formato, inspirado nas referências (guardadas em `referencias/garrafas/`), marcas fictícias e rótulos por código; + Angostura e licor de café como decoração. Folha: `estilos/garrafas_v2/folha_v1.png`; no jogo: `estilos/garrafas_v2/estante_no_jogo_v1.jpg`. O `garrafas.glb` antigo continua no repositório.
→ Suporte dos copos 18 cm mais perto (z -1,08 → -0,90). Área do bartender: em vez de 30 cm em volta do lugar, todo o espaço atrás do balcão (x de -1,05 a 1,05 m, z de -0,5 a 0,35 m); só fora dele o bar acompanha a cabeça.

**Felipe (04/12/2026, testando no Quest):** "estou testando o jogo e parece que ele ta mais travado, nao sei se foi por causa do modelo das garrafas. mas o fps ta caindo muito. quero que voce otimize. primeoir voce faz uma analise funda de como esta hoje em dia o que cada cosa ta pesando e depois sua sugestao de o que fazemos"
→ Análise em [desempenho_v1.md](desempenho_v1.md): as garrafas novas custam quase o mesmo que as antigas (+4 desenhos, +5 mil triângulos). O peso está nas pessoas (68% dos triângulos), nos objetos do balcão e no bar juntado (84% dos desenhos) e nas texturas (510 MB, a mesma madeira carregada 8 vezes). Diagnóstico novo: `station.perfReport()`; `?garrafas=v1` para comparar.

**Felipe (04/12/2026):** "pode ser sim, todas estao assim alta? ta;vez fazer so com que as que aporximam do balcao em aparecerem mais qualidade, isso melhoraria? e pode mexer sim nas coisas que nao vao mudar o visual, se voce achar que relmanete nao vai"
→ Texturas repetidas juntadas (510 → 281 MB), tudo enviado à GPU no carregamento (fim das travadas), medidor `?fps` no VR, `?sempessoas`. Pessoas leves para as mesas e o pianista (~14 mil triângulos em vez de ~70 mil; quadro de 483 mil → 245 mil triângulos), comparação em `estilos/pessoas_leves/leve_x_completa_v1.png`; em teste com `?pessoasleves` até o Felipe aprovar.

**Felipe (04/12/2026):** "ta orimo as leves, pode deixar como padrao"
→ Pessoas leves (mesas e pianista) são o padrão; `?pessoascompletas` volta as completas.

**Felipe (04/12/2026, respondendo às ideias):** sons da coqueteleira pelo conteúdo e força: "perfeito, faca isso"; contato por material e impacto: "perfeio"; sons que faltam: "boa beleza"; eco da sala: "me explique melhor isso"; copo mostrando gelo, frutas, açúcar e bichos: "perfeito"; marcas do preparo: "perfeito"; fala com personalidade + máscara rachando: "vamos fazer esses dois. e acada erro ele fica mais irritiado a cara. adoeri isso de ser do jeito dele e com personalidade, vamos assim"; comanda anotada: "sim, pode ter um pouco da um tambem se achar que fica bom"; fps no Quest: "depois a gente faz".
→ Reclamações com personalidade (`src/domain/complaints.js`): cada um dos 9 clientes diz o erro de verdade (copo certo, o que faltou/sobrou, o preparo) no seu jeito, em 3 níveis de irritação; a comanda recebe as anotações. Testes DOM-03/05/13/14 atualizados para a regra nova (antes o cliente não podia revelar o erro) e DOM-15 novo.
→ Rosto do cliente reage aos erros (`src/scene/face-mood.ts`, decalque projetado na porcelana): 1º erro sobrancelhas franzidas + trinca; 2º mais trincas, olheiras, boca para baixo; 3º olhos viram buracos pretos que escorrem, a porcelana parte, o cliente se inclina para o bartender e as luzes falham. Imagens: `estilos/rosto_irritado/erros_1_2_3_v1.jpg`. Comanda devolvida com anotações em tinta vermelha ("copo errado → Highball", "faltou Cola", "sobrou Rum", "não foi batido").
→ Copo por dentro (`src/scene/glass-contents.ts`): nível sobe por dose, cor da mistura, camadas quando não mexido, gelo, rodelas de limão, folhas de hortelã, açúcar no fundo até dissolver, pedacinhos amassados quando macerado, espuma quando batido, bichos dentro do drink. Imagens: `estilos/copo_por_dentro/cuba_caipirinha_v1.jpg` (Cuba Libre; Caipirinha antes e depois de macerar).
→ Sons (`src/audio/foley.ts`): coqueteleira soa sempre pelo movimento, pelo conteúdo e pela força (gelo / líquido / vazia); copo com gelo tilinta; pegar e pousar pelo material; batidas da física; gaveta, página, medalhões e garrafa voltando. Resumo da rodada em [experiencia_v2.md](experiencia_v2.md).

**Felipe (04/12/2026, sobre o eco da sala):** "pode fazer, mas depois eu testo e digo se queremos manter"
→ Sons do balcão passam pela mesma sala do piano (`src/audio/foley.ts`); `?semeco` desliga para comparar.

**Felipe (04/12/2026):** "e abaixe o som da conversa, achei que esta muito altas as conversas, abaixe um pouco"
→ Volume das conversas das mesas de 0,55 para 0,3 (`src/audio/room.ts`).

**Felipe (04/12/2026):** "ficou ruim o modo que o copo ficou com o conteudo dentro, ta feio. o conteudo fica so com 1/3 do cpoo mais ou mneos, nao parece que ele ta todo preenchido. faca com que por exepmlo se um drink so tem 1 dose de liquido, ao colocar essa 1 dose de liquido o copo aparece cheio. se tem duas doses, 1 dose deixa metade e 2 doses deixa cheio. e se colocar uma terceirea (uma a mais) transborda."
→ O copo enche pela receita do pedido (doses colocadas ÷ doses da receita, cheio = 90% da altura); uma dose a mais transborda: líquido na boca do copo, escorrendo por fora e poça na bancada. Imagem: `estilos/copo_por_dentro/enchimento_1_2_3_doses_v1.jpg` (Cuba Libre com 1, 2 e 3 doses).

**Felipe (04/12/2026):** "nao deixe assim noa, claro que se colocar 2 liquidos diferente de cores difernetes, o conteudo final deve ser homogenio e nao 1 em cada metade"
→ O líquido do copo é sempre uma mistura homogênea (a cor é a média das doses); as camadas saíram.

**Felipe (04/12/2026):** "agora queroq eu voce me ajude a afazer slides pra apresentacao: coloque imagem(ns) nos slides 1 a 5 / slide 1: assets dos personagens / slide 2: bebidas antes e depois / slide 3: mecanica dos liquidos dos copos / slide 4: mapa (fotos) / slide 5: mapa de som / slide 6: principais sons de interação / slide 7: mecânicas de som"
→ Deck de 7 slides no Claude (link em `apresentacao/README.md`), no visual da apresentação (fundo escuro, serifa creme, dourado). Imagens novas em `apresentacao/slides_novos_v1/`.

**Felipe (04/12/2026, no deck):** "tire a aprte do aduio de tudo com coeigo e colque fotos atualziadss de como estao sos drinks, eles homogeneos"
→ Slide 7: o cartão "Tudo feito por código" virou "Cada material, um som"; tirada a menção nas notas e "notas sintetizadas" no mapa de som (`mapa_som_v2`). Slide 3 com fotos novas dos drinks homogêneos (`enchimento_v2.jpg`, `caipirinha_v2.jpg`).

**Felipe (08/12/2026):** "agora a gente vai fazer a introducao do jogo a cena cinematica em primeira pessoa que a pessoa apenas assiste a historia. a historia vai ser ele andandno na rua em uma cidade tipo nova iorque, com varias pessoas na rua ate que ele ve um poste com um HIRING colado mostrando um salario absurdo tipo 1000 dolaers por 1 nointe de trabalho. precisamos urgente um barman pra hoje. ai esssa cutscene mudei de ideia vai ser assim ele andandno a noite na rua (vamos pensar como vai ser o visual disso, pesno em visao de distancia baixa pra nao pesar muito e veja como voce vai deixar bem climatizado isso tudo) e na placa vai sestar tipo hiring entre na porta ao lado e ele vai entrar na porta oa lado e ali vai ter o dono dentro do bar (o ultimo personagem, o alto) e ali ele pergunta veio pelo trabalho? a gente mexe a cabeca sim (lembre, tudo em primeira pessoa), e ele fala otimo esta contratado, a papelada a gente resolve depsoi. Ai ele nos leva ate o balcao fala do manual de drinks ali e entra o primeiro cliente. algo assim, o que acha dessa introducao e quero que voce melhroe ela pra ficar muito boa e imersinva e meio creepy com sinais de coisas ruins. tipo um pressentimento ruim e sketchy."
**Felipe (08/12/2026):** "o proprietario e o dono o de mascara preta que pede o ultimo drink"
→ Proposta da introdução em [introducao_v1.md](introducao_v1.md): rua noturna com neblina curta, multidão de máscara, cartaz HIRING sobre cartazes antigos com outras datas, porta ON THE HOUSE, cidade que silencia quando a porta fecha, o Proprietário perguntando "Veio pelo trabalho?" com resposta pelo aceno da cabeça, livro de receitas, sumiço do dono quando não se olha e entrada do Executivo. Esperando as decisões do Felipe (chuva, pessoas da rua, língua do cartaz, o "não") antes de codar.

**Felipe (08/12/2026, respondendo à proposta da introdução):** sobre a cidade sumir ao fechar a porta: "isso aqui nao sei isso da cidade sumi, mas vamos ver" / "pios deve ser uma ambietnacao mesmo nao isso de ele entrar e a cidade sumir"; sobre andar: "entao mas entenda que nos NAO vamos nadar em momento nenhum, vao ficar parados, pensar em como vamos fazer isso"; chuva: "com chuva sim"; pessoas da rua: "com masacara"; língua: "tudo em portugues" / "mas pode ser em portugues as coisas, noa em ingles."
**Felipe (08/12/2026):** "faca com que ele precuse assinar coisas e o dono faladno com uma hurry tipo assina logo assina logo com escrito mcoisas em letra super miudas. e em foco escrito nunca recuse um drink. e esse mesmo contarto vai ser aquilo de ele que nao p-doe recusar drink, ele e propriedade do bar a alma e o corpo dele. e la pra frente no primeiro drink estranho que pede o sangue e nos recusamos mostra ele meio que preso no chao com uma marca de ritual que ele nao pode reduar. pois pesnadnomo num buraco no roteiro de tipo, porque ele so nao recusa? entao pensar em como fazer isso."
**Felipe (08/12/2026):** "E eu gostei muito de tudo que voce trouxe, auiq as recomendacoaes de uma migo, vamos analsiar tudo e ver como deixamos:" (roteiro de abertura de um amigo, guardado em [referencias/roteiro_abertura_amigo_v1.md](referencias/roteiro_abertura_amigo_v1.md))
→ [introducao_v2.md](introducao_v2.md): o jogador nunca anda; são quatro lugares fixos (marquise, porta, balcão do cliente, posto) ligados por piscadas com som. A rua continua abafada lá dentro. Tudo em português, com chuva e máscaras. O contrato é assinado pelo jogador com a caneta, com o dono apressando ("assina logo, assina logo"), letra miúda legível de perto (corpo e alma, cláusula 7) e NUNCA RECUSE UM DRINK em destaque. Do roteiro do amigo entram a folha batendo no poste, "É na porta ao lado →", o copo, o relógio, a prancheta, o livro deslizado e "Aproveite seu primeiro dia". A marca de ritual que prende o jogador ao recusar foi desenhada para o Ato III.

**Felipe (08/12/2026):** sobre o valor do cartaz: "deixe 10mil reais" / "podemos comecar"
→ Cartaz com R$ 10.000. Cena 1 da introdução (a rua) feita no laboratório `/rua.html`: rua de tijolo molhada com neblina curta, neon em português (FARMÁCIA, LAVANDERIA 24 HORAS, HOTEL), multidão de máscara com guarda-chuva, o Executivo que encara ao passar, táxi, vapor, relógio parado em 21h58, poste com o cartaz novo sobre cartazes velhos com datas, porta entreaberta com a luz âmbar e a plaquinha ON THE HOUSE. Modelo por código (`art/blender/build_rua.py` → `rua.glb`), rodado no Blender do Mac porque o Windows não respondeu. Detalhes em [introducao_rua_v1.md](introducao_rua_v1.md); imagens em `estilos/introducao_v1/`.

**Felipe (08/12/2026):** "consigo ver como ficou a animaacao ou por enquanto so fez o cenario"
→ Até ali só o cenário da rua (com a chuva, a folha batendo, a multidão e quem encara animados); a sequência inteira ainda não existia.

**Felipe (08/12/2026):** "agora faça o som e a sequência inteira. e vai ser uma cutscene entenda isso, apenas assisitrn ao vamos jogar"
→ A introdução inteira virou uma cutscene em `/introducao.html` (cerca de 1 min 55 s): o jogador só assiste, do botão Assistir até Vamos jogar; o aceno e a assinatura acontecem sozinhos. Rua → porta → contrato → posto, ligados por piscadas; a rua continua abafada lá dentro; o dono apressa a assinatura ("Assina logo, assina logo") com o coração acelerando e parando junto com a caneta; a tinta seca vermelha; o salão enche numa piscada e o dono some nela; o Executivo entra e pede Cuba Libre. Todos os sons por código + falas provisórias com as vozes do Mac (o Windows não respondeu). Detalhes em [introducao_cutscene_v1.md](introducao_cutscene_v1.md); imagens em `estilos/introducao_cutscene_v1/`.

**Felipe (08/12/2026):** "como eu vejo como ficou"
→ Abrir `npm run dev` → `/introducao.html` e clicar em Assistir; `?t=` pula para um segundo.

**Felipe (08/12/2026, depois de assistir a v1):** "ficou legl olhar ora pessoa passano dpo re le, mas atras dele da pra vr qeu a cidade "acaba" do nada deve ser igual a etne que a ciadde vai gradualmetne sumindo" / "ficou ruim isso de ele ficar olhando muito tempo pro on the ohuse depois voltar p ro banner e depois sumir. ta miuto lomnog 30 segundos nesse inicio. encurte" / "muito tepo nas pausas enrte as cenass" / "depiso qunado a parece a gente na nossa perspectiva de barman atras do balcao ela ainda ta vazio, acho que a gente precsia ja mostrar os itens, pois vai ser semanlsss o fim da cutscene opro comeco do turno. faca uma animaca oe um jeito legal de mostrar as o cisas aparecndo na mesa, nao apenas do nada. ou simplesmente fazer com que quando ele entra no bar ja tava la com o don on o fundo." / "ficou legal o paorvietes seu priemiro dia e o cara chegando mas ao ele chega o jogo deve comecar, e nao fechar a cena entendeu. ede ve ser como se fosse o jogo mesmo. sem isso de repetir 2x a animacao desse cara entrando e sim ele so andar ate o balcao 1 vez. e ao a porta abrir, agora que temos o ambietnbe la fora, sera que consegumos mostrar um pouco da cidade? de modo que mostre apenas o necessario e que noa pese durante o jogo"
→ Introdução v2, dentro do próprio jogo ([introducao_cutscene_v2.md](introducao_cutscene_v2.md)): o botão Abrir o bar toca a cutscene no bar do jogo, que já tem todos os itens no balcão desde a entrada (o dono atrás). A rua caiu de ~30 s para 17,5 s (cartaz uma vez só), as piscadas ficaram mais curtas, a cidade continua 26 m para trás e some na neblina (`rua.glb` novo; o v1 fica no commit f82a505). No fim, o turno começa sem corte: o Executivo do jogo entra uma vez, a porta abre mostrando a rua com chuva (uma foto da própria rua, `textures/rua_pela_porta_v1.jpg`, sem custo para o jogo), o olhar aproxima da porta e o jogador assume. `Esc` pula; `?semintro` abre sem introdução. No Quest a introdução ainda é pulada. Blender rodou no Mac (Windows fora do ar). Imagens em `estilos/introducao_cutscene_v2/`.

**Felipe (08/12/2026):** "como eu vejo como ficou" (a v2)
→ Agora pelo próprio jogo: `npm run dev` → `/`, Abrir o bar; `?intro=` pula para um segundo, `Esc` pula, `?semintro` abre sem.

**Felipe (08/12/2026):** "ficou muito bom. mas ta tudo funcionanod redondod em VR tmabe? ta leve e funcionadno no  vr?"
→ Resposta honesta: ainda não. No óculos a introdução era pulada, o Quest baixava a rua sem usar, e nada tinha sido medido no VR.

**Felipe (08/12/2026):** "sim logico que tem que ser feito em vr, e leve. com  a mesma leveza que fizemos para o jogo, nao pode bugar no VR. entneda que SO vai ser pra vr"
→ Introdução no VR ([introducao_vr_v1.md](introducao_vr_v1.md)): no Quest, Abrir o bar entra no óculos e a introdução começa lá; a cabeça é livre e em cada piscada o mundo muda de lugar em volta dela (como o Altura), virado para onde o jogador olha; na rua ele fica a 1,4 m do cartaz; na entrada, uns passos para dentro, de frente para o dono; legenda flutuante; as mãos aparecem mas não pegam nada. Leveza medida no Quest simulado: rua com pessoas leves (7 modelos `_leve` novos), 5 luzes e Lambert; tudo compilado de olhos fechados antes da cena (nenhum engasgo; antes havia um de 297 ms); cópias juntadas dos objetos do jogo nos planos do lado do cliente. Todos os trechos desenham no máximo o que o jogo desenha (entrada 590 × jogo até 562; antes 788). Ensaio novo: `npm run test:xr-intro`. Falta testar no Quest de verdade. Imagens em `estilos/introducao_vr_v1/`.

**08/12/2026:** "estamos com problemas para macerar no vr. faz o som, mas não conta como macerado"
→ Cada batida válida soa uma vez. A primeira fica associada ao preparo e a segunda conclui a maceração, mesmo depois de afastar a mão.

**08/12/2026:** "faça para que possamos bater somente uma vez e caso ele bata mais, o cliente continua aceitando. somente uma vez já deve funcionar"
→ Limão e açúcar ficam macerados na primeira batida. Batidas extras tocam o som e preservam o preparo.

**08/12/2026:** "porque que ta sem som?" / "faça isso"
→ No computador, o botão Abrir o bar não liberava o áudio da cutscene. O clique agora chama `unlockIntroAudio()` (`src/main.ts`).

**08/12/2026:** "testei sim, mas está MUITO travado, deve ser porque está pesado. tente arrumar isso, sem impactar no visual"
→ No computador, os 4 mapas de sombra eram redesenhados em todo quadro (cerca de 1.540 de 2.000 desenhos). Agora é um mapa por quadro, em rodízio, com as mesmas luzes e sombras. A multidão da rua teve as peças juntadas por material também no computador. A fluidez ainda precisa ser confirmada por quem joga.

**09/12/2026:** "no vr, deve ser a animação igual ao no notebook, sem o usuário interagir"
→ No Quest, a abertura usa os mesmos alvos de câmera e a mesma duração da versão de notebook. O enquadramento é automático, a pose do headset continua rastreada e os controles são liberados depois da entrada do primeiro cliente.

**09/12/2026:** "esta demorando muito na tela de preparando jogo. o que pode ser?" / "corrija isso"
→ No Quest, só o cliente da abertura precisa estar pronto antes de abrir o bar. O próximo é baixado em segundo plano e a chegada espera o modelo se for preciso.

**09/12/2026:** "volte para a animação de como era antes no vr. agora esta dando tontura, pois a camera se move com o usurário parado"
→ Restaurada a abertura original do Quest. O headset controla o olhar e a posição muda apenas nas transições de olhos fechados.

**09/12/2026:** "na parte que o dono do bar pergunta se ele veio pela vaga, adicione uma caixa de texto falando Sim"
→ A resposta do jogador aparece automaticamente como texto depois da pergunta do Proprietário.

**09/12/2026:** "na parte da cutscene, tire as mãos do player. alem disso, ta tendo um bug que ele aparece no bar antes do começo da cutscene. e ao iniciar cada uma das cenas da cutscene, o player aparece com uma coisa preta na visão que sai rapidinho, mas nao deixa de incomodar"
→ As mãos ficam ocultas até o fim. O bar fica encoberto enquanto a abertura é preparada e as piscadas no Quest passam a usar um fade uniforme e curto, sem a forma de pálpebras no campo de visão.

**09/12/2026:** "voltou a demorar muito em preparando o bar"
→ O build passa a compartilhar texturas idênticas que vinham repetidas dentro dos modelos. Os arquivos-fonte e o conteúdo visual são preservados.

## 11/12/2026 · mecânicas do João no jogo (branch `feat/mecanicas-no-jogo`)

**Felipe (11/12/2026):** "o meu colega fez alterações de mecânicas. Ele adicionou novas mecânicas, todas no jogo do rascunho, e agora nossa função vai ser pegar. Ele ainda não fez o merge. Tem dois PRs abertos, pelo que eu vi, cada um com o outro. Tem que trazer todos para main, aí depois criar uma branch nossa a partir dessa dele, pegar todas as mecânicas que ele fez pro jogo do rascunho e trazer pro jogo verdadeiro."
→ Os "dois PRs" eram duas branches do João Guilherme sem PR: `fix/abertura-e-desempenho-quest` (09/12, abertura e desempenho no Quest) e `feat/prototipo-drinks-corporais` (10/12, a bancada `/corporais.html`). Viraram os PRs #10 e #11, ambos mesclados na `main` (o único conflito, a lista de páginas do `vite.config.ts`, ficou com as quatro páginas; a introdução do PR #8 continua igual). A branch do João não foi alterada: o PR #11 saiu de `chore/integrar-drinks-corporais`.
→ Branch `feat/mecanicas-no-jogo` a partir da `main` mesclada. O "jogo do rascunho" é a bancada dos drinks corporais; todas as mecânicas dela foram para o jogo verdadeiro: pedidos 9, 12, 13, 14, 15 e 16, conversa da Dama Pálida, seringa, corpo virtual com marcadores, extração por gesto, as seis consequências (véu de sangue, olho escuro, ouvido mudo, mão perdida, bordas com os dentes, morte na Última Batida). Lista completa e onde está cada uma em [drinks_corporais_v1.md](drinks_corporais_v1.md).

**Felipe (11/12/2026):** "Aí, antes de você fazer qualquer adição, depois desses merges que você fizer, eu quero que você me dê um contexto geral de tudo que ele fez e tudo que falta fazer para ficar redondinho tudo isso no jogo novo. [...] Outra coisa que eu quero que você faça é fazer com que o manual de receitas fique mais próximo do jogador. [...] trazer para perto dele o manual e que quando ele solte, o livro volte automaticamente para a estação dele, talvez por um cordão que mostre, mas para ser algo real, não tipo ele só volta, e sim mostra ele indo e voltando até a base dele [...] o jogo deve ser pensado 100% no VR. Tipo, a versão do computador ninguém nunca vai jogar [...] tem que ser muito realista e muito bom. Isso de que quando tu tira um olho direito, por exemplo, a visão do olho direito some, no VR realmente fica pulsando meio que vermelho. [...] quando tira a orelha direita, ele só ouve o áudio espacial pela orelha esquerda. Quando tira uma mão, a outra mão, a mão realmente deve sumir da tela, ele não deve conseguir mexer, deve ver só tipo, o braço cortado. [...] faz com que dê pra ver a nossa mão, o nosso corpo."
→ Contexto entregue antes de qualquer mudança (o rascunho do João tinha só a bancada de blocos; os clientes do jogo de verdade ainda não pediam os drinks corporais; os efeitos eram simples).

**Felipe (11/12/2026):** "Sim, pode mudar o roteiro com base no que ele falou. Entenda que essas coisas que ele fez são corretas. E sim, pode começar tudo que você planejou aí."
→ Roteiro do João adotado (16 clientes): entrou a cliente 11, Desavisada (Gin-tônica), com a garrafa nova de água tônica (`garrafas_v3.glb`). Corpo do bartender visível no VR (`corpo_bartender.glb`, estilo Máscara, braços com cotovelo), mão perdida vira coto que pinga, olho perdido escuro pulsando vermelho só naquele visor, orelha perdida tira aquele lado de todo o áudio espacial (com zumbido no outro), clarão e coração disparado a cada perda. Livro de receitas na ponta do balcão, pegável pela alça, volta ao atril puxado por um cordão (`utensilios_v2.glb`). Tudo em [drinks_corporais_v2.md](drinks_corporais_v2.md); fotos para aprovar em `imagens/`. Modelos gerados no Blender do Mac (Windows inacessível).

**Felipe (11/12/2026):** "eu tenho o meu oculso vr aqui, posso testar nele?" / "coloque um url que nao dependa de estar na mesma rede"
→ Build da branch servido por um túnel público temporário (Cloudflare), para abrir no navegador do Quest de qualquer rede.

**Felipe (11/12/2026):** "ta extremamaneteb bugado no vr, nao sei se por estar no cloudflare ou poruqe, mas ta bugado. talvez por estar pesado mesmo e muito mal otimizado. lembra que isso ja aconteceui anterioremnet o jogo tava pesado no vr dai nos otimizamos e emlhorou mas depois adicionamos mais coisas e nao sei se elas tambem forma otimizadas. por isso ainda noa consegui testar o jogo direito. alem disso, no tutorial nao da pra entender o que nos precisamos fazer, no assina, seria legal se nos realmetne assinassemos, mas entenda que nao consegiue testar nada."
→ Peso: a garrafa de água tônica entrou na estante decorativa, mudou a lista de materiais do bar e a luz assada foi recusada em silêncio (14 luzes em tempo real em vez de 7; no simulador, 806 ms por quadro contra 177 ms da `main`). A estante voltou a ser a assada (a tônica só existe como garrafa jogável) e o quadro voltou ao da `main` (173 ms). O `npm run test:xr` agora falha se a luz assada for recusada. Detalhes em [otimizacao_quest_v2.md](otimizacao_quest_v2.md).
→ Assinatura: no "Assina." o tempo para até o jogador assinar de verdade, com a caneta na mão do controle (ou arrastando o mouse), na linha acesa. Detalhes em [introducao_assinatura_v1.md](introducao_assinatura_v1.md).

**Felipe (11/12/2026), testando no Quest:** "ta muito melhor. eu nao entendi como mexer a coqueteleira [...] no livro, diz para fechar a coqueteira, mas eu não descobri como fecha. Então, eu só pego, mexo ela. Não tem nenhum efeito de o que tá certo, o que tá errado. Não mostra quando chocalhou. Quando entrego, eu só falo que eu não mexi, sendo que eu botei a coqueteira toda, mexi, mas não tem feedback nenhum. Outra coisa: para pegar o livro, eu quero que seja no mesmo trigger e não no trigger de baixo. As pessoas só vão usar o trigger de cima. [...] desde o começo, a voz tá muito ruim, a voz que a pessoa usa. Se consegue, procura vozes estranhas no Eleven Labs para usar e use o token que eu já tenho salvo aí do Eleven Labs. Acho que, no projeto Cidade das Ideias, eu já tenho salvo um token, então use esse token. Outra coisa: tá muito estranha a parte de assinar. Tá ruim segurar a caneta na mão. Faz com que seja muito melhor segurar a caneta na mão desde a primeira vez que ele fala "assina". Eu já posso pegar a caneta na mão, e não que eu chegue no fim esperando para assinar. Outra: [...] ele tá falando muito devagar no momento inteiro, então tá muito ruim. Tem que falar mais rápido. Outra: antes mesmo do primeiro cliente chegar, já mostra o que ele vai querer na frente. Isso tá ruim. Deve mostrar só quando ele chegar o que ele quer, isso para todos os clientes. Fora isso, tá legal, mas precisa mexer em tudo isso."
→ Comanda: fica em branco ("Alguém chegando") até o cliente chegar ao balcão; vale para todos os clientes.
→ Livro: o gatilho de cima pega o livro (pela alça ou pelas páginas); com o livro numa mão, o gatilho da outra vira a página.
→ Coqueteleira: a tampa encaixa sozinha quando se começa a chacoalhar e sai sozinha para pôr ingrediente ou despejar. Cada chacoalhada vibra o controle e soa o gelo; ao terminar, vibração forte, tinido de metal e o aviso "Batido! Agora despeje no copo." As receitas do livro dizem "chacoalhe com força até vibrar e aparecer Batido!".
→ Assinatura v2: caneta pegável desde o primeiro "Assina aqui", pegada mais natural; o tempo só para no último "Assina." ([introducao_assinatura_v2.md](introducao_assinatura_v2.md)).
→ Vozes: falas da introdução refeitas na ElevenLabs (chave da Cidade das Ideias, lida pelo ambiente), Proprietário com voz de vilão sombrio brasileiro, Executivo com voz de entidade estranha; 30% a 50% mais rápidas, e os silêncios entre as falas andam mais rápido. Quatro amostras para o Felipe escolher ([vozes_intro_v1.md](vozes_intro_v1.md)).

**Felipe (11/12/2026):** "pensadno bem acho que prefiro gibberish e nao voz real faando coissas reias. mas um gibberish bom, nao o atual que ta ruim."
→ Falas da introdução em gibberish: as mesmas vozes estranhas da ElevenLabs lendo uma língua inventada (mesmo número de sílabas e a mesma pontuação de cada fala; a mesma palavra soa sempre igual, "Assina" é sempre *Grovuhôr*). O sentido fica na legenda. Detalhes em [vozes_intro_v2.md](vozes_intro_v2.md); as versões em português e do Mac continuam (`?vozes=v2`, `?vozes=v1`).

**Felipe (11/12/2026):** "fiqcou bom sim o gibberish"
→ Gibberish das falas aprovado (`public/audio/intro_v3/`).

**Felipe (11/12/2026):** "mas no fim ele muda o tom de voz fica mais fino"
→ Medido: com a voz pouco estável, "Aproveite seu primeiro dia" e "Assina logo" subiam muito de tom (a última fala chegava a ~440 Hz contra ~70 Hz das outras), e o filtro de sussurro cortava os graves. Gibberish regerado com a voz mais estável e o sussurro sem o corte: agora todas as falas do Proprietário ficam entre 63 e 96 Hz. A versão aprovada antes está no git (commit 58c4506).

**Felipe (11/12/2026), sobre dar gibberish aos clientes também:** "Yes, customers too"
→ Os clientes falam em gibberish, cada um com uma voz estranha da ElevenLabs: o pedido quando chegam ao balcão (a Dama Pálida, a pergunta e depois o pedido) e a reclamação de cada nível de irritação. Os créditos da ElevenLabs acabaram no meio: a Sorridente, o Proprietário no pedido final e a 3ª reclamação do Colecionador ficaram só com legenda até haver créditos. Detalhes em [vozes_clientes_v1.md](vozes_clientes_v1.md).

**Felipe (11/12/2026):** "nao vou colcar a voz, apenas reutilize vozes existentes, ninguem vai notar. coloque espacado"
→ Sem gerar vozes novas: a Sorridente (cliente 15) usa as falas da Turista (cliente 2); o Proprietário no pedido final usa as falas dele da introdução; a 3ª reclamação do Colecionador repete a 2ª. Detalhes em [vozes_clientes_v1.md](vozes_clientes_v1.md).

**Felipe (11/12/2026), testando no Quest:** "alguns bugs, primeiro que a voz do gerente no inicio ta muiot baixa noa ta pra oubir nada. segundo que quando eu tento mudar a apgina do livro eu seguro ele na mao, dem odo que so consigo mudar de pagina ao segunrar com uma mao e usar a outra pra pular a pgina tarhorruivel isso. entenda que ao tocar pra mudar de pagina muda de pagina, so segura se tocar embaixo ali no lugar de segurar"
→ Voz: o gibberish tinha saído uns 9 dB mais baixo que as vozes antigas, e os clientes variavam de -25 a -41 dB. Todas normalizadas no mesmo volume (−16 LUFS) em pastas novas: `public/audio/intro_v4/` e `public/audio/clientes_v2/` (`art/audio/normalizar_vozes.sh`); as anteriores continuam lá (`?vozes=v3` toca a v3).
→ Livro: o gatilho nas páginas só vira a página (com o livro no atril ou na mão); só o gatilho na alça de baixo segura o livro. Conferido no Quest simulado e no ensaio `test:xr`.

**Felipe (11/12/2026), depois de testar no Quest:** "alguams coisas ainda precisamos mudar." e, ditado:
"Primeiro, mexer na coquetelaria ainda não tá muito legal. Não dá pra entender o que conta como mexer, o que não, o que fecha o círculo, o que não fecha. Tá muito ruim. Só faça com que, pegando e jogando, mexendo pra cima, pra baixo, ou mexendo em qualquer direção, ou seja, quando faz o barulho de mexer, essas três vezes já contam como batida e mostra isso claramente, entendeu? Outra coisa: atualmente, a música do piano só está ambiente, não está respondendo melhor ao que os clientes pedem. Eu quero que, por exemplo, quando aparece um pedido estranho, tipo quando pede aranha, tem um tronco, um pão no piano, tipo de estranho, e a música fique estranha. Não fique essa música mais estranha nesse período. É assim, como eu achei que está muito natural o cara pedindo uma aranha. Acho que deve ter alguma coisa mais estranha, mostrando de aranha, que estranho. A mesma coisa com o palezo. É outro problema. Está impossível a gente pegar a lezma hoje em dia, porque a gente não consegue abaixar tanto, porque tem o chão embaixo. Faça de modo que seja possível pegar a lezma, talvez fazendo com que, não sei, de algum jeito. Pense como fazer a gente alcançar a lezma e pegar ela. Talvez mudá-la de lugar, não sei, mas atualmente não dá para pegar a lezma. Outra coisa: está ruim essa imersão de quando o cliente que entrou pela porta vai pegar o drink. Ele simplesmente pega o drink e vai embora pela porta. Ele deve sentar na mesa e, de lá, ficar. Assim como eu vi que, na mesa da esquerda do fundo, tem uns clientes, e eles não devem estar lá, porque eles nem são o modelo certo. Eles são um que não existe. Só faça com que todos os clientes sejam clientes que realmente peçam drinks. No começo, tem aqueles dois nas mesas, e depois todos que entrarem sentam nas mesas. Faça isso. Melhore tudo isso do piano, porque atualmente parece estar só repetitivo. Ele não está reagindo ao que realmente acontece. Entenda que, por exemplo, quando o detetive vira e tem a cara no verso dele, deve ter uma música no piano para ser um bram no piano. Deve realmente reagir ao que está acontecendo. É outra coisa: aqueles textos que aparecem na tela, tipo "drink aceito", estão muito ruins. Tu não faças isso. Deixa o diálogo como texto que aparece na tela. Não quero essas coisinhas."

**Felipe (11/12/2026):** "tirar a insterucoa rium da coqueteleria que diz para mexer ate aparecer pronto, diga apenas para mexer a coqueteleira. O corpo e a mao ta muito ruim, olha pra biaxo da o corpo inteiro nao da pra ver nada direito. e faca com que o corpo exista desde o comeco, nao so quando comeca o jogo. e a mao so tire isso do preto tipo punho que ta ruim, melhore isso. e o modelo da mao ta meio quebrado, corrija."

**Felipe (11/12/2026):** "e tire aquilo da mesa redondo estranho que eu nao sei o que e"
→ Tudo isso em [teste_quest_11dez_v1.md](teste_quest_11dez_v1.md): coqueteleira por barulho (3 batidas), livro simplificado, sem avisos no VR, lesma na lateral do armário, clientes servidos sentam e ficam (versões sentadas geradas no Blender do Windows), casal falso tirado, piano que reage (música estranha, "bram", azedo, resolução), aranhas no teto e nos fios no pedido da aranha, corpo pendurado no pescoço e braços finos, corpo desde a introdução, mão nova sem punho preto, pires tirado.

**Felipe (11/12/2026):** "e o braco ta extremamente ruim, corrija ele ta com bolas. antes tava bom so queria tirar aquilo preto. deixe um braco normal em que nos so mexemos a mao igual antes"
→ Braço liso novo (`corpo_bartender_v2.glb`), sem a esfera da manga nem o afinamento por escala. Ver [teste_quest_11dez_v1.md](teste_quest_11dez_v1.md).

**Felipe (11/12/2026):** "a mao nao ta aparecendo e os bracos nao estao respondendo as movimentacoes do controle. e logo quando aparece a caneta, o player ja deve conseguir pega-la e assinar"
→ Mãos e braços seguem os controles na introdução; a caneta pode ser pega e usada assim que pousa na folha. Ver [teste_quest_11dez_v1.md](teste_quest_11dez_v1.md).

**Felipe (11/12/2026):** "quando o jogador pega o copo vazio, o cliente ja bota a mao para pegar. faca ele colocar a mao somente quando o copo ja estiver alguma coisa dentro. alem disso aumente um pouco o som do piano. alem disso, pare de abrir a porta quando ninguem vai entrar/sair, ela so deve abrir quando alguem efetivamente for passar por ela e somente quando ele estiver perto. tire tambem a silhueta preta que fica do lado de fora da porta"
→ Mão do cliente só com bebida no copo, piano ≈ +2,5 dB, porta só com alguém a 1,8 m, vulto tirado. Ver [teste_quest_11dez_v1.md](teste_quest_11dez_v1.md).

**Felipe (11/12/2026):** "ao mexer a coqueteleira, ao ficar batido ela sai da mao do jogador e fica travada no ar"
→ Em investigação: no simulador (1 quadro por segundo) não dá para chacoalhar de verdade, e batendo pelo código ela continua na mão.

**Felipe (11/12/2026):** "entenda que e para ambos os triggers ele e o grip funcionem exatamente igual, enquanto segura segura sem nenhum toggle."
→ Gatilho e grip viraram o mesmo botão: segura enquanto algum estiver apertado, solta quando os dois forem soltos. Ver [teste_quest_11dez_v1.md](teste_quest_11dez_v1.md).

**Felipe (11/12/2026):** "e quero testar logo as estranhezas, coloque o primeiro cliente estranho na url me mostre aqui e mostre o mapa dos clientes"
→ `?pedido=N` na URL começa no cliente N (5 = Cavalheiro, o primeiro estranho). Ver [teste_quest_11dez_v1.md](teste_quest_11dez_v1.md).

**Felipe (11/12/2026):** "quando colocamos a url tipo pedido=8 era pra ir direto pro cliente entrando, sem nada da cutscene. o sangue que entrou nao apareceu no copo, deve mostrar o vermelho enchendo o volume. As aranhas do lado nao ta dando pra pegar, apenas 1, faca com que todas sejam pegaveis e elas tao se mexendo muito muito freneticas, melhore isso. E nao ficou legal o jeito que apareceram os olhos na camera, essas bolas brancas, eles nao devem aparecer. ao arrancar o olho, nao da para ver nada na transmissao (anexo). ao arrancar a orelha, o olho e os dentes, eles nao devem aparecer na mesa e sim cair no chao com sangue caindo uma vez e deve dar pra gente pegar, entao se nao alcancar fazer vir ate a mao. Alem disso o olho e a orelha ao colocar no copo nao estao aparecendo, eles devem aparecer no copo."
→ Tudo em [teste_quest_11dez_v1.md](teste_quest_11dez_v1.md) (seção "Estranhezas").

**Felipe (11/12/2026):** "volte para como estava a visao antes, aquilo de nao conseguir ver por um olho, tava bem melhor antes. o unico problema de antes era na transmissao, que tudo bem manter o problema se for o unico jeito"
→ Desfeito: o olho perdido volta a apagar de vez. A transmissão espelha um olho do óculos, então fica escura se for esse.

**Felipe (11/12/2026):** "remover a linha das maos, parece que ta pra pegar de longe mas so da pra pegar com a mao, e deve ficar mais claro quando chega perto do item e vai pegar ele, mostra um glow ou alguma coisa indicando que da pra segurar aquilo. faca tambem com que o conteudo liquido seja possivel passar do copo pra coqueteleira, do copo pra outro copo e esse tipo de coisa entendeu, um toque de ux bom pra facilitar. nao ta muito claro quando a seringa ta com sangue dentro, faca isso. a seringa e a unica que nao deve teletransportar pro chao, apenas os outros, pois agora ela pegou com a seringa e ela foi pro chao ta ruim isso. Gaveta nao ta fechando corrija pra dar pra fechar ela, pra mexer com a colher deve melhorar ta muito dificil. e as vezes ta dificil de pegar a colher"

**Felipe (11/12/2026):** "poder pegar infinitos copos, nao so recuperar aquele. ta bugando tirar o olho, a gente coloca com a pinca e nao ta dando pra tirar ele, entenda porque e corrija"
→ Os dois em [teste_quest_11dez_v1.md](teste_quest_11dez_v1.md) (seções "Mãos sem linha…" e "Olho com a pinça e copos infinitos").

## 14/12/2026 · conversas com escolhas (branch `claude/project-thread-rc9fql`)

**Felipe (14/12/2026):** "pronto agora quero mais mudancas asinda (verifique se ja tamo na versao mais recebte) agora v oce vai fazer o segfuinte. a gente vai agora melhroar a interacao das coisas estrnhas, ao inves de a gente so fazer, vamos ter esas interacao, segeu aqui uma idiea: # O Último Elixir — Drinks corporais [roteiro do Bloody Mary com sangue, do martini com aranha e gin-tônica e do pedido do cego com o olho e a cena do proprietário] Pode mudar do jeito que voce achar que fica melhor, eu por exemplo nao gosto de so falarmos tudo bem. mas enfim quero que voce faca isso e deixe muirto bom"
→ Branch criada a partir da main mais recente (commit `4c6dcc7`, de 11/12). Conversas com escolhas na Dama Pálida e no Cego, falas novas sem "Tudo bem", luzes que falham, a cena do contrato (Proprietário, corte do piano e do salão, grave contínuo, todos encarando com o rosto quebrado). Tudo em [conversas_v1.md](conversas_v1.md).

**Felipe (14/12/2026):** "faca com aquela linha que sai do controle que a gente tiroui pra nao pegar a distancia as coisas, apareca praa clicar no altura e no pausar e no chat"
→ A linha do controle volta só ao apontar para Altura, Pausar e as respostas da conversa (`showLine` em `controls.ts`). Para pegar objetos continua sem linha.

**Felipe (14/12/2026):** "e ta ruim como ficou a interaca ocom a pesssoa a gente fala que ela ta maluca e depois ela sem falar nada ja pede para a gente responder. deve ter a conversa dela faladno giberish deve parecer conversa mesmo."
→ Depois de uma fala do bartender o cliente responde (campo `then`, com voz em gibberish), e as respostas só aparecem quando ele termina de falar. Ver [conversas_v1.md](conversas_v1.md).

## 16/12/2026 · conversas na main, água tônica e caneta (branch `feat/conversas-tonica-caneta`)

**Felipe (16/12/2026):** "agua tonica nao ta subindo / escrever no contato ta estranho caneta ta ruim / e verifique se voce ta na main mesom pois nao ta dando pra escolhe r opcao de resposta parece estar bugado [...] ela so ta fladno do suco de tomare que nao tem e do sangue mas ta sem toda aquela expeirencia que a gente moontou. corrija"
→ Confirmado: as conversas de 14/12 nunca tinham entrado na main. Os dois commits delas (`a657015`, `b5d1bf1`) entraram sem mudança neste branch, feito da main `4c6dcc7`.
→ Água tônica: faltava na tabela de cores do copo (`src/scene/glass-contents.ts`), então a dose não subia o nível. Entraram também licor de café, angostura e suco de tomate, que tinham o mesmo buraco.
→ Caneta (`src/intro/game-intro.ts`, `src/intro/contract.ts`): a tinta saía com a ponta flutuando até 3 cm acima da folha; agora encosta a 1,2 cm e só solta a 2,2 cm; segurar o gatilho também escreve; a ponta é suavizada (sem tremor) e pousa na folha enquanto escreve; vibração firme ao encostar; a área de tinta é maior que a linha (nada some cortado) e o traço sai em curvas.

**Felipe (16/12/2026):** "remover as bolas de onde cortar no corporais e ao cortar o coracao ele deve continuar dentor do corpo e pegar o coraca de dentro nao na frente"
→ `src/scene/body.ts`: nenhum marcador (bola de latão) aparece mais; os pontos de corte continuam valendo. O corte do coração é no próprio peito (antes 26 cm à frente) e o coração fica dentro, saindo pela ferida aberta (mais larga); a mão entra no peito para pegá-lo (`heartPosition`).

**Felipe (16/12/2026):** "me de todo o roteiro escrito de como sao as falas a aprtir do dama tudo que eles falam e o que a gente respodne so pra eu ler avalair melhorar e te voltar aqiu com o roteiro novo"
→ Roteiro devolvido reescrito por ele, guardado como veio em [roteiro_falas_v1.md](roteiro_falas_v1.md) e aplicado ao pé da letra: falas e plaquetas da Dama Pálida e do Cego (`src/domain/menu.js`), pedidos dos clientes 10 a 16 e as reclamações de cada um, da 1ª à 3ª falha (`src/domain/complaints.js`, com o artigo do copo concordando: "essa taça", "esse copo alto"). A mecânica das cenas (luzes, piscada, Proprietário, salão encarando) não mudou.

## 17/12/2026 · rota /demo com seis clientes (branch `feat/rota-demo-seis-clientes`)

**Felipe (17/12/2026):** "Eu quero que fique assim, sim, e faça com que a ordem não fique travada. O jogo funciona exatamente igual. A única diferença é no que ele precisa do /demo e quando tem o /demo, seja normal, tutorial, tudo mais. [...] 1. Whiskey Sour 2. [...] o cara do Negroni aparece 3. Bloody Mary 4. Dry Martini 5. Black Russian 6. A Audição, o cara do ouvido. Tudo isso como se fosse o mesmo fluxo: ele levanta, senta na cadeira, sem travar."

**Felipe (17/12/2026), logo depois:** "Na real, mudando um pouco a ordem, eu quero que seja na real: Whiskey Sour, Bloody Mary com sangue, óleo [olho], mão, orelha e dente. Entendeu? Esses seis, tirando o Negroni com a barata lá de trás e trazendo a orelha para antes dos dentes."
→ `/demo` (ex.: `http://127.0.0.1:5180/demo`) é o mesmo jogo, com introdução e tutorial, e o turno tem seis clientes: Whiskey Sour (Aposentado), Bloody Mary com sangue (Dama Pálida), Dry Martini com olho (Cego), Black Russian com mão inteira (Colecionador), Old Fashioned com orelha (Sem-Rosto, "a Audição") e Daiquiri com dentes (Sorridente). A ordem está em `src/domain/demo.js` (`DEMO_SEQUENCE`; a v1 com o Negroni ficou no histórico do git).
→ Sem travar: a demo não pula clientes, ela troca a lista inteira. `ORDERS` e os modelos dos clientes (`CUSTOMER_MODELS`) passam a ter só os seis, na ordem, então o fluxo é o de sempre: o anterior levanta e sai com o drink, o próximo entra e senta no balcão. O relógio anda para a frente (22h30 a 01h30) e a comanda numera de 1 a 6. O livro de receitas fica completo.
→ Sem `/demo` nada muda (16 clientes). Ensaio: os seis pedidos jogados pelo Caderno no Chrome, cada cliente chegando ao balcão depois do anterior, sem erros; `tests/demo.test.js`. Produção (Caddy): `/demo` serve o mesmo `index.html`.

## 18/12/2026 · gaveta que brilha, plaquetas legíveis e fim da demo (branch `feat/demo-gaveta-placas-fim`)

**Felipe (18/12/2026), testando o /demo no Quest:** "deixar claro que quando ela pedir o sangue a gente concordar, a gaveta deve meio que brilhar e mostrar que precisa abrir ela. deixe as placas de drink mais legiveis pra ficar mais facil de achar, me mande print pra ver como ficou. e no fim apos servir o sorridente, mostre um texto com fim da demo, mas mantendo tudo acontecendo atras o bar vivo ainda."
→ Gaveta (`src/scene/tool-drawer.ts`, `updateDrawerHint` em `station.ts`): quando o pedido pede uma parte do corpo, a conversa acabou, o cliente está no balcão e o utensílio está guardado, a frente da gaveta pulsa em dourado até ser aberta, e o aviso diz "Abra a gaveta: a seringa está lá dentro." Vale para todos os drinks corporais (sangue, olho, mão, orelha, dentes, coração), no jogo e na demo.
→ Plaquetas das garrafas (`namePlaque` em `src/ui/world-ui.ts`): latão claro com o nome em tinta escura, letra maior e mais luz própria. A fileira do meio ficava escondida atrás das garrafas da frente: a plaqueta do tampo agora fica inclinada para o bartender, e cada garrafa dessa fileira ganhou uma plaqueta com o nome no ombro, que aparece por cima da fileira da frente.
→ Fim da demo (só na /demo): depois do Sorridente, "Fim da demo · Obrigado por jogar On the House" aparece no ar à frente do bartender, e o bar segue vivo: o cliente sai e senta, o piano continua tocando (sem o acorde final), o salão conversa. A comanda e o caderno também dizem "Fim da demo".

**Felipe (18/12/2026), depois dos prints:** "remova apenas esse nome duplicado que voce fez das garrafas, tire o de cima, o que ta escrito na garrafa. de resto ta perfeito"
→ Saiu a plaqueta do ombro das garrafas da fileira do meio; ficam as plaquetas do tampo (a do meio continua inclinada para o bartender).
