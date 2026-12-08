# Introdução · cena 1, a rua (v1) · 08/12/2026

Primeiro passo do roteiro [introducao_v2.md](introducao_v2.md): a calçada debaixo da marquise do bar, à noite e com chuva. Só o laboratório; ainda não está no jogo.

**Abrir:** `npm run dev` e `/rua.html`. Arraste com o mouse para olhar em volta; o jogador não anda.
Opções: `?vista=rua|cartaz|porta|encara|cima|atras`, `?t=<segundos>` (começa o relógio da cena nesse instante), `?fov=<graus>` (aproxima, como quem chega o rosto perto), `?semfx` (sem pós-processamento).

## O que tem

| O que | Como |
|---|---|
| Rua | Prédios de tijolo (3 tons) com janelas acesas e apagadas, cornijas, escadas de incêndio, vitrines de loja fechando com prateleiras na penumbra, portas de aço. Calçada de placas e asfalto **molhados**, com poças, faixa de pedestres e bueiros. Rua transversal na esquina. Tudo em `art/blender/build_rua.py` → `public/models/cenario/rua.glb` (~53 mil triângulos, 2 MB) |
| Neon em português | FARMÁCIA com a cruz (vermelho, do outro lado), LAVANDERIA 24 HORAS (verde, placa de bandeira), HOTEL (âmbar, vertical, lá no fundo) |
| O bar | Fachada de madeira verde-escura, janela fosca âmbar, **porta entreaberta com a luz de dentro vazando**, plaquinha de latão ON THE HOUSE, marquise de lona vinho com uma lâmpada nua que tremula |
| O poste | Ferro fundido verde. **O cartaz novo** (PRECISA-SE DE BARMAN · Para hoje. · R$ 10.000 por uma noite · Não precisa de experiência · "É na porta ao lado →" à mão) sobre **uma pilha de cartazes velhos iguais, com datas** (7 de dezembro, 6 de dezembro, 30 de novembro...). A ponta de cima do novo se soltou e bate duas vezes a cada 13 s |
| Gente | Pessoas Máscara andando nas duas calçadas, com guarda-chuva. **O Executivo** (o primeiro cliente da noite) vem pela calçada em direção ao jogador, vira o rosto para ele ao passar e continua olhando enquanto se afasta |
| Movimento | Chuva (um só desenho, animado na GPU; não cai debaixo da marquise), vapor saindo dos bueiros, táxi amarelo passando com o farol iluminando o asfalto |
| Relógio da esquina | Parado em 21h58 |
| Luz | Postes de sódio, neon, a luz da porta e a lâmpada da marquise em tempo real; neblina azul-escura fechando a ~25 m; o chão molhado reflete a própria rua (cubemap renderizado uma vez); bloom, vinheta e grão como no bar |

Imagens: `estilos/introducao_v1/` (`rua_v1`, `cartaz_no_poste_v1`, `cartaz_de_perto_v1`, `porta_entreaberta_v1`, `o_que_encara_v1`, `o_que_encara_de_perto_v1`).

## O que ainda falta nesta cena

- **Som:** chuva na lona, carros na poça, sirene, o piano abafado vindo da porta, a folha batendo, passos molhados.
- **Quest:** a multidão usa as pessoas completas (~65 mil triângulos cada); para o Quest precisa das versões leves em pé (`build_mascaras_leves.py`). As luzes da rua vão para a luz assada no Blender, como no bar.
- **Respingos** da chuva nas poças e o espirro do táxi.
- Esta rodada rodou no Blender do Mac (o Windows não respondeu: o Tailscale do Mac estava desligado). O bake das texturas ficou com 16 amostras; no Windows sai mais limpo.
