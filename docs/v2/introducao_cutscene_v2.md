# Introdução, cutscene dentro do jogo (v2)

Pedido do Felipe (08/12/2026), depois de assistir a v1 ([introducao_cutscene_v1.md](introducao_cutscene_v1.md)):

1. "atras dele da pra vr qeu a cidade "acaba" do nada deve ser igual a etne que a ciadde vai gradualmetne sumindo"
2. "ficou ruim isso de ele ficar olhando muito tempo pro on the ohuse depois voltar p ro banner e depois sumir. ta miuto lomnog 30 segundos nesse inicio. encurte"
3. "muito tepo nas pausas enrte as cenass"
4. "qunado a parece a gente na nossa perspectiva de barman atras do balcao ela ainda ta vazio [...] ou simplesmente fazer com que quando ele entra no bar ja tava la com o don on o fundo."
5. "ao ele chega o jogo deve comecar, e nao fechar a cena [...] sem isso de repetir 2x a animacao desse cara entrando [...] ao a porta abrir [...] mostrar um pouco da cidade [...] que noa pese durante o jogo"

## O que mudou

- **A introdução agora roda dentro do jogo.** Clicar em **Abrir o bar** (`/`) toca a cutscene no próprio bar do jogo, já com todos os itens no balcão. Quando o relógio bate e o salão enche, o turno começa ali mesmo: o Executivo do jogo entra pela porta **uma vez só**, anda até o balcão, e o jogador assume (o olhar volta ao mouse, a interface aparece). Não existe mais a tela "Vamos jogar".
- **Início mais curto:** a rua dura 17,5 s (antes ~30 s). O olhar vai ao cartaz uma vez só (aproxima para ler), o Executivo passa e encara, a porta abre, piscada.
- **Pausas mais curtas:** cada piscada entre lugares dura menos de 2 s, e as falas e olhares de cada lugar ficaram mais juntos.
- **A cidade não acaba mais:** a rua foi esticada para trás (`build_rua.py`, `Z_NEAR` 26 m, prédios divididos em blocos, prédio de fundo, mais faixas e um poste) e some aos poucos na neblina, igual à frente.
- **O bar já está pronto:** quando o jogador entra, o balcão já tem os copos, garrafas, livro, comanda e tudo do jogo; o dono está atrás do balcão. Só no plano do contrato o que fica em cima da prancheta (suporte de copos, comanda) sai da frente e volta depois.
- **A cidade pela porta:** a porta do salão mostra uma foto da própria rua (`public/textures/rua_pela_porta_v1.jpg`, tirada da calçada em frente, com o poste do cartaz e o neon FARMÁCIA) e a chuva caindo. É uma imagem só, sem cena extra, então não pesa no jogo. No começo do turno o olhar aproxima da porta enquanto ela abre e o Executivo entra, e depois devolve o controle.

## A sequência (cerca de 1 min 20 s)

| Tempo | Onde | O que acontece |
|---|---|---|
| 0–17,5 s | Calçada, sob a marquise | Acorda na chuva, cartaz (R$ 10.000, "É na porta ao lado"), o Executivo passa e encara, a porta do bar abre, táxi, piscada |
| 17,5–23,9 s | Logo depois da porta | O salão vazio, o Proprietário atrás do balcão: "Veio pela vaga?". A cabeça acena. Piscada |
| 23,9–47,9 s | Do lado do cliente | "Ótimo. A gente já começa. Só assina aqui." Leitura do contrato, "Assina logo, assina logo", a assinatura, a tinta seca vermelha, "Bem-vindo ao seu primeiro dia." Piscada |
| 47,9–75,2 s | Atrás do balcão (o posto) | "Seu posto é aqui…" (olha o livro), "…exigentes." (olha as mesas), "E não deixe ninguém esperando." Dez badaladas. Piscada em 71,8 s: o salão cheio, o dono sumiu. Sussurro: "Aproveite seu primeiro dia." |
| 75,2–79,4 s | O posto | O turno começa: a porta abre (cidade e chuva lá fora), o Executivo entra e vai ao balcão. Em 79,4 s o jogador assume |

## Como ver e testar

- `npm run dev` → `http://localhost:5173/`, clique em **Abrir o bar**.
- `Esc` pula direto para o começo do turno.
- `?intro=50` começa a introdução nesse segundo; `?semintro` abre o jogo sem a introdução.
- Os ensaios automáticos (`?leve`, `?xr-emulate`) pulam a introdução.
- A v1 continua guardada em `/introducao.html` (acervo).

## Arquivos

| Arquivo | O que faz |
|---|---|
| `src/intro/game-intro.ts` | O diretor da v2: mesma cena da v1, mas usando o bar, as pessoas, o pianista e o Executivo do próprio jogo |
| `src/intro/intro-controller.ts` | Liga a introdução ao jogo: prepara, toca, pula (`Esc`), `?intro=`, `?semintro` |
| `src/scene/station.ts` | `introHooks()`: piano, conversa das mesas, modo cutscene (interface do mundo escondida, porta sem ciclo sozinha) |
| `src/app/App.tsx`, `src/main.ts`, `src/style.css` | Câmera dirigida durante a cena; o botão Abrir o bar toca a introdução; a interface some enquanto ela passa |
| `src/lab/bar.ts` | A porta mostra a rua (foto + chuva) com brilho conforme abre |
| `art/blender/build_rua.py` → `public/models/cenario/rua.glb` | Rua esticada para trás, sumindo na neblina |
| `public/textures/rua_pela_porta_v1.jpg` | A rua vista pela porta |

## O que ainda falta

- **VR:** no Quest a introdução ainda é pulada (o jogo abre direto). Falta a versão com a cabeça livre.
- **Vozes:** ainda as provisórias do Mac; as boas (Kokoro) saem no Windows, que estava fora do ar.
- **Blender:** a rua nova foi gerada no Mac pelo mesmo motivo.
- Quem está sentado na mesa do meio tapa parte da porta; a cidade aparece acima das cabeças.
