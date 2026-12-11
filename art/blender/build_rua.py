"""Gera por código a rua da introdução (cena 1: a calçada debaixo da marquise do bar).

Uso: blender -b -P art/blender/build_rua.py -- <pasta_saida>
Saída: <pasta>/rua.glb  (vai para public/models/cenario/rua.glb)

Referencial do jogo (Y para cima). O jogador fica PARADO em (0.7, 1.62, 0), debaixo da marquise,
olhando a rua em -Z. À direita (x = 2) fica a fachada do bar, com a porta; à esquerda, o meio-fio
(x = -1), a rua e, do outro lado, mais prédios (x = -11). A neblina fecha a ~25 m: só existe o
que se vê daqui (cenário de teatro).

Nós exportados (o Three.js procura pelo nome):
  rua_estatico      tudo o que não se mexe, juntado por material
  porta_bar         folha da porta do bar (origem na dobradiça; abre girando em Y)
  cartaz_novo       o cartaz PRECISA-SE (malha subdividida: a ponta solta é dobrada no Three.js)
  cartaz_velho_N    os cartazes antigos por baixo (textura feita no Three.js)
  taxi              táxi (anda pela rua)
  guarda_chuva      um guarda-chuva (copiado para cada pessoa da rua)
  luz_*, vapor_*, jogador, pessoa_* : marcadores (vazios) para luzes, vapor e caminhos
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import labels  # noqa: E402
import lib  # noqa: E402

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.abspath('out')
TEX = os.path.join(OUT, 'tex')
os.makedirs(TEX, exist_ok=True)
lib.reset()
print('CONSTRUINDO rua')

G = lib.game
P = lib.principled

# ------------------------------------------------------------------ medidas (jogo)
WALL_R = 2.0        # fachada do bar (lado do jogador)
CURB = -1.0         # meio-fio do lado do jogador
ROAD_L = -8.0       # meio-fio do outro lado
WALL_L = -11.0      # fachadas do outro lado
SIDE_Y = 0.15       # altura da calçada
# Z_NEAR era 9: atrás do jogador a cidade "acabava do nada" (Felipe, 08/12/2026). Agora segue
# 26 m e some aos poucos na neblina.
Z_NEAR, Z_FAR = 26.0, -32.0
CROSS = (-20.0, -27.0)  # rua transversal (esquina)

# ------------------------------------------------------------------ materiais procedurais assados


def _nodes(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    return m, nt, nt.nodes, nt.links, nt.nodes.get('Principled BSDF')


def brick_mat(name, c1, c2, mortar, scale_w=0.22, scale_h=0.075):
    m, nt, n, l, bsdf = _nodes(name)
    coord = n.new('ShaderNodeTexCoord')
    br = n.new('ShaderNodeTexBrick')
    br.offset = 0.5
    br.inputs['Scale'].default_value = 1.0
    br.inputs['Brick Width'].default_value = scale_w
    br.inputs['Row Height'].default_value = scale_h
    br.inputs['Mortar Size'].default_value = 0.008
    br.inputs['Mortar Smooth'].default_value = 0.3
    br.inputs['Color1'].default_value = (*c1, 1)
    br.inputs['Color2'].default_value = (*c2, 1)
    br.inputs['Mortar'].default_value = (*mortar, 1)
    l.new(coord.outputs['Object'], br.inputs['Vector'])
    noise = n.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 3.0
    noise.inputs['Detail'].default_value = 8.0
    l.new(coord.outputs['Object'], noise.inputs['Vector'])
    mix = n.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 0.45
    l.new(br.outputs['Color'], next(s for s in mix.inputs if s.name == 'A' and s.type == 'RGBA'))
    l.new(noise.outputs['Color'], next(s for s in mix.inputs if s.name == 'B' and s.type == 'RGBA'))
    l.new(next(s for s in mix.outputs if s.type == 'RGBA'), bsdf.inputs['Base Color'])
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.6
    l.new(br.outputs['Fac'], bump.inputs['Height'])
    l.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    bsdf.inputs['Roughness'].default_value = 0.8
    return m


def slab_mat(name, color, joint, size=0.9, wet=0.25):
    """Calçada de placas de concreto (ou asfalto quando size é grande e joint ~ color)."""
    m, nt, n, l, bsdf = _nodes(name)
    coord = n.new('ShaderNodeTexCoord')
    br = n.new('ShaderNodeTexBrick')
    br.offset = 0.0
    br.inputs['Scale'].default_value = 1.0
    br.inputs['Brick Width'].default_value = size
    br.inputs['Row Height'].default_value = size
    br.inputs['Mortar Size'].default_value = 0.006
    br.inputs['Color1'].default_value = (*color, 1)
    br.inputs['Color2'].default_value = tuple(c * 0.85 for c in color) + (1,)
    br.inputs['Mortar'].default_value = (*joint, 1)
    l.new(coord.outputs['Object'], br.inputs['Vector'])
    noise = n.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 6.0
    noise.inputs['Detail'].default_value = 10.0
    l.new(coord.outputs['Object'], noise.inputs['Vector'])
    mix = n.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 0.5
    l.new(br.outputs['Color'], next(s for s in mix.inputs if s.name == 'A' and s.type == 'RGBA'))
    l.new(noise.outputs['Color'], next(s for s in mix.inputs if s.name == 'B' and s.type == 'RGBA'))
    l.new(next(s for s in mix.outputs if s.type == 'RGBA'), bsdf.inputs['Base Color'])
    # molhado: rugosidade baixa com manchas mais secas
    rough = n.new('ShaderNodeMapRange')
    rough.inputs['To Min'].default_value = wet
    rough.inputs['To Max'].default_value = wet + 0.35
    l.new(noise.outputs['Fac'], rough.inputs['Value'])
    l.new(rough.outputs['Result'], bsdf.inputs['Roughness'])
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.25
    l.new(br.outputs['Fac'], bump.inputs['Height'])
    l.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def baked(name, proc, size=1024, tile=1.6):
    imgs = lib.bake_tile(name, proc, size, TEX, tile=tile)
    return lib.textured(name, imgs['cor'], imgs['rug'], imgs['normal'], normal_strength=0.8)


TILE = 2.0
brick_red = baked('tijolo', brick_mat('tijolo_proc', (0.24, 0.085, 0.05), (0.17, 0.06, 0.04), (0.10, 0.09, 0.08)), tile=TILE)
brick_dark = baked('tijolo_escuro', brick_mat('tijolo_escuro_proc', (0.10, 0.06, 0.05), (0.07, 0.045, 0.04), (0.06, 0.055, 0.05)), tile=TILE)
brick_brown = baked('tijolo_marrom', brick_mat('tijolo_marrom_proc', (0.19, 0.12, 0.07), (0.14, 0.09, 0.055), (0.11, 0.10, 0.09)), tile=TILE)
sidewalk = baked('calcada', slab_mat('calcada_proc', (0.20, 0.19, 0.18), (0.05, 0.05, 0.05), size=0.9, wet=0.18), tile=TILE)
asphalt = baked('asfalto', slab_mat('asfalto_proc', (0.035, 0.035, 0.038), (0.03, 0.03, 0.032), size=40.0, wet=0.08), tile=TILE)

stone = P('pedra_meio_fio', (0.22, 0.21, 0.2), roughness=0.5)
iron = P('ferro', (0.03, 0.03, 0.03), roughness=0.45, metallic=0.85)
iron_green = P('ferro_verde', (0.02, 0.05, 0.04), roughness=0.4, metallic=0.7)
paint_bar = P('madeira_pintada_bar', (0.018, 0.03, 0.025), roughness=0.35)
paint_shop = P('madeira_pintada', (0.05, 0.03, 0.025), roughness=0.5)
shutter = P('porta_de_aco', (0.12, 0.12, 0.13), roughness=0.4, metallic=0.8)
brass = P('latao', (0.62, 0.43, 0.20), roughness=0.28, metallic=1.0)
canvas = P('lona_marquise', (0.10, 0.02, 0.025), roughness=0.85)
win_dark = P('vidro_janela', (0.02, 0.03, 0.05), roughness=0.05)
win_warm = P('janela_acesa_quente', (0.9, 0.55, 0.25), roughness=0.6, emission=(1.0, 0.55, 0.22), strength=1.5)
win_cold = P('janela_acesa_fria', (0.5, 0.6, 0.75), roughness=0.6, emission=(0.45, 0.6, 0.9), strength=1.0)
shop_warm = P('vitrine_quente', (0.9, 0.55, 0.25), roughness=0.2, emission=(1.0, 0.55, 0.22), strength=1.0)
shop_cold = P('vitrine_fria', (0.5, 0.6, 0.75), roughness=0.2, emission=(0.45, 0.6, 0.9), strength=1.0)
win_bar = P('vidro_fosco_ambar', (1.0, 0.6, 0.25), roughness=0.6, emission=(1.0, 0.5, 0.16), strength=2.2)
interior = P('brilho_interior', (1.0, 0.55, 0.2), roughness=1.0, emission=(1.0, 0.48, 0.15), strength=3.0)
frame_mat = P('moldura_janela', (0.08, 0.07, 0.065), roughness=0.5)
lamp_glow = P('lampada_rua', (1.0, 0.75, 0.45), roughness=0.5, emission=(1.0, 0.72, 0.4), strength=8.0)
bulb_glow = P('lampada_marquise', (1.0, 0.7, 0.4), roughness=0.5, emission=(1.0, 0.62, 0.3), strength=6.0)
neon_red = P('neon_vermelho', (1.0, 0.1, 0.12), emission=(1.0, 0.08, 0.1), strength=10.0)
neon_green = P('neon_verde', (0.2, 1.0, 0.45), emission=(0.15, 1.0, 0.4), strength=10.0)
neon_amber = P('neon_ambar', (1.0, 0.6, 0.2), emission=(1.0, 0.55, 0.15), strength=10.0)
sign_board = P('placa_fundo', (0.03, 0.03, 0.035), roughness=0.6)
paint_white = P('faixa_branca', (0.55, 0.55, 0.52), roughness=0.4)
puddle = P('poca', (0.02, 0.02, 0.025), roughness=0.02)
grate = P('ferro_bueiro', (0.05, 0.045, 0.04), roughness=0.35, metallic=0.9)
red_paint = P('vermelho_hidrante', (0.35, 0.03, 0.02), roughness=0.4)
trash = P('saco_lixo', (0.012, 0.012, 0.014), roughness=0.15)
yellow = P('amarelo_taxi', (0.75, 0.48, 0.03), roughness=0.3, metallic=0.2)
black_car = P('preto_carro', (0.01, 0.01, 0.01), roughness=0.25)
glass_car = P('vidro_carro', (0.02, 0.025, 0.03), roughness=0.05)
tire = P('pneu', (0.015, 0.015, 0.015), roughness=0.8)
head_light = P('farol', (1.0, 0.9, 0.7), emission=(1.0, 0.9, 0.7), strength=6.0)
tail_light = P('lanterna', (0.8, 0.05, 0.03), emission=(1.0, 0.05, 0.03), strength=4.0)
umbrella = P('tecido_guarda_chuva', (0.02, 0.02, 0.022), roughness=0.4)
paper = P('papel_cartaz', (0.85, 0.79, 0.65), roughness=0.9)
paper_old = P('papel_cartaz_velho', (0.6, 0.55, 0.45), roughness=0.95)
clock_face = P('mostrador_relogio', (0.9, 0.86, 0.75), roughness=0.5, emission=(1.0, 0.85, 0.6), strength=0.6)

for _m in (paper, paper_old, clock_face, puddle, canvas, umbrella):
    _m.use_backface_culling = False


def apply_location(obj):
    """Leva a origem do objeto para a origem do mundo sem mexer na geometria."""
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


static = []  # objetos que serão juntados em rua_estatico


def gbox(name, center, size, mat, bevel=0.0, tile=None):
    """Caixa no referencial do jogo: center (x, y, z), size (sx, sy, sz)."""
    o = lib.box(name, (size[0], size[2], size[1]), G(*center), bevel=bevel)
    lib.link(o)
    lib.assign(o, mat)
    if bevel:
        o = lib.to_mesh(o)
    if tile:
        lib.box_uv(o, tile)
    static.append(o)
    return o


def empty(name, pos):
    e = bpy.data.objects.new(name, None)
    e.location = G(*pos)
    lib.link(e)
    return e


markers = []


def marker(name, pos):
    markers.append(empty(name, pos))


# ------------------------------------------------------------------ chão

zl = Z_NEAR - Z_FAR
zc = (Z_NEAR + Z_FAR) / 2
# calçada do jogador (com a esquina recortada pela transversal)
for z0, z1 in ((Z_NEAR, CROSS[0]), (CROSS[1], Z_FAR)):
    gbox('calcada_perto', ((CURB + WALL_R) / 2 + 0.5, SIDE_Y / 2, (z0 + z1) / 2), (WALL_R - CURB + 1.0, SIDE_Y, z0 - z1), sidewalk, tile=TILE)
    gbox('meio_fio_perto', (CURB + 0.06, SIDE_Y / 2 + 0.001, (z0 + z1) / 2), (0.14, SIDE_Y + 0.004, z0 - z1), stone, bevel=0.015)
    gbox('calcada_longe', ((ROAD_L + WALL_L) / 2 - 0.5, SIDE_Y / 2, (z0 + z1) / 2), ((ROAD_L - WALL_L) + 1.0, SIDE_Y, z0 - z1), sidewalk, tile=TILE)
    gbox('meio_fio_longe', (ROAD_L - 0.06, SIDE_Y / 2 + 0.001, (z0 + z1) / 2), (0.14, SIDE_Y + 0.004, z0 - z1), stone, bevel=0.015)
# asfalto (a rua e a transversal num só plano)
gbox('asfalto', ((CURB + ROAD_L) / 2, -0.05, zc), (CURB - ROAD_L, 0.1, zl), asphalt, tile=TILE)
gbox('asfalto_transversal_dir', (8.0, -0.05, (CROSS[0] + CROSS[1]) / 2), (18.0, 0.1, CROSS[0] - CROSS[1]), asphalt, tile=TILE)
gbox('asfalto_transversal_esq', (-15.0, -0.05, (CROSS[0] + CROSS[1]) / 2), (14.0, 0.1, CROSS[0] - CROSS[1]), asphalt, tile=TILE)
# faixa de pedestres e faixa do meio (2 mm acima do asfalto)
for i in range(9):
    x = CURB - 0.5 - i * 0.75
    gbox(f'faixa_pedestre_{i}', (x, 0.002, CROSS[0] + 1.6), (0.42, 0.004, 2.6), paint_white)
for i in range(18):
    gbox(f'faixa_meio_{i}', ((CURB + ROAD_L) / 2, 0.002, Z_NEAR - 1.5 - i * 3.2), (0.12, 0.004, 1.6), paint_white)

# poças (irregulares, 2 mm acima do chão)


def puddle_disc(name, cx, cy, cz, rx, rz, seed):
    bm = bmesh.new()
    pts = []
    for i in range(18):
        a = 2 * math.pi * i / 18
        k = 1 + 0.22 * math.sin(a * 3 + seed) + 0.12 * math.sin(a * 5 + seed * 2.1)
        pts.append(bm.verts.new(G(cx + math.cos(a) * rx * k, cy, cz + math.sin(a) * rz * k)))
    bm.faces.new(pts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    lib.link(o)
    lib.assign(o, puddle)
    static.append(o)


puddle_disc('poca_calcada_1', -0.3, SIDE_Y + 0.002, -2.6, 0.55, 0.9, 1.0)
puddle_disc('poca_calcada_2', 0.9, SIDE_Y + 0.002, -7.5, 0.4, 0.7, 2.0)
puddle_disc('poca_sarjeta_1', CURB - 0.45, 0.002, -1.2, 0.4, 2.2, 3.0)
puddle_disc('poca_sarjeta_2', CURB - 0.5, 0.002, -9.0, 0.45, 2.8, 4.0)
puddle_disc('poca_rua_1', -4.2, 0.002, -5.5, 1.3, 1.8, 5.0)
puddle_disc('poca_rua_2', -5.5, 0.002, -13.0, 1.0, 2.2, 6.0)
puddle_disc('poca_rua_3', -3.0, 0.002, 2.5, 0.9, 1.4, 7.0)

# bueiro com vapor
bueiro = lib.lathe('bueiro', [(0.0, 0.0), (0.34, 0.0), (0.36, 0.012), (0.0, 0.012)], segments=28)
bueiro.location = G(-4.6, 0.001, -3.2)
lib.link(bueiro)
lib.assign(bueiro, grate)
static.append(bueiro)
marker('vapor_bueiro', (-4.6, 0.02, -3.2))
bueiro2 = lib.lathe('bueiro_2', [(0.0, 0.0), (0.34, 0.0), (0.36, 0.012), (0.0, 0.012)], segments=28)
bueiro2.location = G(-3.4, 0.001, -15.5)
lib.link(bueiro2)
lib.assign(bueiro2, grate)
static.append(bueiro2)
marker('vapor_bueiro_2', (-3.4, 0.02, -15.5))

# ------------------------------------------------------------------ prédios


def window_column(side, x_wall, z, y0, w, h, lit):
    """Janela com moldura saliente; side = +1 (fachada voltada para +x) ou -1."""
    s = side
    gbox('janela_vidro', (x_wall + s * 0.012, y0 + h / 2, z), (0.01, h, w), lit)
    gbox('janela_peitoril', (x_wall + s * 0.06, y0 - 0.04, z), (0.12, 0.07, w + 0.16), frame_mat)
    gbox('janela_verga', (x_wall + s * 0.035, y0 + h + 0.05, z), (0.07, 0.1, w + 0.12), frame_mat)
    for dz in (-w / 2 - 0.03, w / 2 + 0.03):
        gbox('janela_ombreira', (x_wall + s * 0.03, y0 + h / 2, z + dz), (0.06, h, 0.06), frame_mat)
    gbox('janela_travessa', (x_wall + s * 0.025, y0 + h * 0.55, z), (0.04, 0.04, w), frame_mat)


def building(side, z0, z1, height, mat, seed, ground='loja'):
    """Prédio de tijolo de z0 a z1 (z0 > z1). side = -1: fachada do lado do bar (x = WALL_R, voltada para -x);
    side = +1: do outro lado (x = WALL_L, voltada para +x)."""
    x_wall = WALL_R if side == -1 else WALL_L
    depth = 6.0
    xc = x_wall + (depth / 2 if side == -1 else -depth / 2)
    w = z0 - z1
    zc = (z0 + z1) / 2
    y_base = 3.6 if ground == 'nenhum' else 0.0  # o térreo do bar é feito à parte (com o vão da porta)
    gbox('predio', (xc, (height + y_base) / 2, zc), (depth, height - y_base, w), mat, tile=TILE)
    # cornija e faixa entre térreo e andares
    gbox('cornija', (x_wall + side * 0.18, height - 0.25, zc), (0.36, 0.5, w + 0.1), frame_mat)
    gbox('faixa_terreo', (x_wall + side * 0.08, 3.6, zc), (0.16, 0.18, w), frame_mat)
    # janelas dos andares
    n = max(2, int(w / 1.9))
    floors = int((height - 4.2) / 3.1)
    for f in range(floors):
        y0 = 4.4 + f * 3.1
        for i in range(n):
            z = z0 - (i + 0.5) * w / n
            r = (math.sin(seed * 12.9898 + f * 78.233 + i * 37.719) * 43758.5453) % 1
            lit = win_warm if r > 0.72 else win_cold if r > 0.62 else win_dark
            window_column(side, x_wall, z, y0, 0.95, 1.6, lit)
    # térreo
    if ground == 'loja':
        gbox('loja_porta_aco', (x_wall + side * 0.05, 1.5, zc), (0.06, 2.9, w - 1.2), shutter)
    elif ground == 'vitrine':
        gbox('vitrine', (x_wall + side * 0.02, 1.7, zc), (0.02, 2.2, w - 1.4), shop_warm if seed % 3 else shop_cold, tile=2.4)
        gbox('vitrine_base', (x_wall + side * 0.08, 0.35, zc), (0.16, 0.5, w - 1.2), paint_shop)
    return x_wall


# lado do bar (x = 2): o bar fica entre z = 1.6 e z = -4.6
building(-1, Z_NEAR, 17.0, 14.0, brick_red, 41, ground='vitrine')
building(-1, 17.0, 9.0, 16.0, brick_dark, 43, ground='loja')
building(-1, 9.0, 1.6, 15.0, brick_brown, 3, ground='loja')
building(-1, 1.6, -4.6, 13.0, brick_dark, 5, ground='nenhum')  # prédio do bar (térreo feito abaixo)
building(-1, -4.6, -11.5, 16.5, brick_red, 7, ground='vitrine')
building(-1, -11.5, CROSS[0], 12.0, brick_brown, 11, ground='loja')
building(-1, CROSS[1], Z_FAR, 18.0, brick_red, 13, ground='vitrine')
# outro lado (x = -11)
building(1, Z_NEAR, 16.0, 15.5, brick_dark, 47, ground='loja')
building(1, 16.0, 8.0, 13.0, brick_brown, 53, ground='vitrine')
building(1, 8.0, 2.0, 14.0, brick_red, 17, ground='vitrine')
building(1, 2.0, -8.5, 17.0, brick_brown, 19, ground='vitrine')  # farmácia
building(1, -8.5, -14.0, 12.5, brick_dark, 23, ground='loja')
building(1, -14.0, CROSS[0], 15.0, brick_red, 29, ground='vitrine')  # hotel
building(1, CROSS[1], Z_FAR, 16.0, brick_brown, 31, ground='loja')
# fundo: prédios atrás da transversal, fechando a vista
gbox('predio_fundo', (-4.5, 9.0, Z_FAR - 3.0), (20.0, 18.0, 6.0), brick_dark, tile=TILE)
gbox('predio_fundo_atras', (-4.5, 9.0, Z_NEAR + 3.0), (20.0, 18.0, 6.0), brick_dark, tile=TILE)

# ------------------------------------------------------------------ o térreo do bar
BZ0, BZ1 = 1.6, -4.6       # trecho da fachada do bar
DOOR_Z, DOOR_W, DOOR_H = -1.6, 1.05, 2.3
WIN_Z, WIN_W, WIN_H = -3.45, 1.4, 1.25
x = WALL_R
# painéis de madeira pintada em volta da porta e da janela (fachada saliente 8 cm)
FX = x - 0.04
gbox('bar_fachada_a', (FX, 1.8, (BZ0 + DOOR_Z + DOOR_W / 2) / 2), (0.08, 3.6, BZ0 - (DOOR_Z + DOOR_W / 2)), paint_bar)
gbox('bar_fachada_b', (FX, 1.8 + DOOR_H / 2, DOOR_Z), (0.08, 3.6 - DOOR_H, DOOR_W), paint_bar)
mid0, mid1 = DOOR_Z - DOOR_W / 2, WIN_Z + WIN_W / 2
gbox('bar_fachada_c', (FX, 1.8, (mid0 + mid1) / 2), (0.08, 3.6, mid0 - mid1), paint_bar)
gbox('bar_fachada_d', (FX, 0.25 + 0.35, WIN_Z), (0.08, 1.2, WIN_W), paint_bar)
gbox('bar_fachada_e', (FX, (1.2 + WIN_H + 3.6) / 2, WIN_Z), (0.08, 3.6 - 1.2 - WIN_H, WIN_W), paint_bar)
gbox('bar_fachada_f', (FX, 1.8, (WIN_Z - WIN_W / 2 + BZ1) / 2), (0.08, 3.6, (WIN_Z - WIN_W / 2) - BZ1), paint_bar)
# janela fosca com luz âmbar
gbox('bar_janela', (x - 0.02, 1.2 + WIN_H / 2, WIN_Z), (0.02, WIN_H, WIN_W), win_bar)
for dy in (0.0, WIN_H):
    gbox('bar_janela_caixilho', (x - 0.09, 1.2 + dy, WIN_Z), (0.06, 0.06, WIN_W + 0.06), brass)
for dz in (-WIN_W / 2, 0.0, WIN_W / 2):
    gbox('bar_janela_caixilho', (x - 0.09, 1.2 + WIN_H / 2, WIN_Z + dz), (0.06, WIN_H, 0.05), brass)
# batentes e soleira da porta
for dz in (-DOOR_W / 2 - 0.05, DOOR_W / 2 + 0.05):
    gbox('bar_batente', (x - 0.1, DOOR_H / 2 + SIDE_Y, DOOR_Z + dz), (0.12, DOOR_H, 0.1), paint_bar, bevel=0.01)
gbox('bar_batente_topo', (x - 0.1, DOOR_H + SIDE_Y + 0.05, DOOR_Z), (0.12, 0.1, DOOR_W + 0.2), paint_bar, bevel=0.01)
gbox('bar_soleira', (x - 0.05, SIDE_Y + 0.02, DOOR_Z), (0.3, 0.04, DOOR_W + 0.1), brass)
# o vão: atrás da porta, a luz âmbar de dentro (uma caixa que brilha, vista pela fresta)
gbox('bar_interior', (x + 0.6, 1.4, DOOR_Z), (0.1, 2.6, DOOR_W + 0.4), interior)
gbox('bar_interior_chao', (x + 0.3, SIDE_Y + 0.01, DOOR_Z), (0.6, 0.02, DOOR_W), interior)
for dz in (-DOOR_W / 2 - 0.2, DOOR_W / 2 + 0.2):
    gbox('bar_vestibulo_lado', (x + 0.3, 1.4, DOOR_Z + dz), (0.6, 2.8, 0.04), paint_shop)
gbox('bar_vestibulo_teto', (x + 0.3, 2.8, DOOR_Z), (0.6, 0.04, DOOR_W + 0.4), paint_shop)
gbox('bar_fundo_terreo', (x + 3.0, 1.8, (BZ0 + BZ1) / 2), (0.1, 3.6, BZ0 - BZ1), paint_shop)
marker('luz_porta', (x + 0.3, 1.5, DOOR_Z))
# placa de latão ao lado da porta (o texto é posto no Three.js)
gbox('bar_placa', (x - 0.1, 1.55, DOOR_Z + DOOR_W / 2 + 0.32), (0.015, 0.14, 0.34), brass, bevel=0.004)
marker('placa_texto', (x - 0.109, 1.55, DOOR_Z + DOOR_W / 2 + 0.32))

# folha da porta (separada: abre para dentro girando na dobradiça do lado do jogador, +z,
# para quem está na calçada ver a luz de dentro pela abertura)
hinge = (x - 0.08, SIDE_Y, DOOR_Z + DOOR_W / 2)
leaf_parts = []
for name, center, size, mat in (
    ('folha', (0, DOOR_H / 2, -DOOR_W / 2), (0.05, DOOR_H - 0.02, DOOR_W - 0.02), paint_bar),
    ('folha_vidro', (-0.027, 1.55, -DOOR_W / 2), (0.006, 0.7, 0.5), win_bar),
    ('folha_puxador', (-0.07, 1.05, -(DOOR_W - 0.12)), (0.03, 0.3, 0.03), brass),
):
    o = lib.box(name, (size[0], size[2], size[1]), G(*center), bevel=0.005)
    lib.link(o)
    lib.assign(o, mat)
    leaf_parts.append(lib.to_mesh(o))
door = lib.join(leaf_parts, 'porta_bar')
apply_location(door)
door.location = G(*hinge)
marker('porta_dobradica', hinge)

# marquise (lona escura, armação de ferro), funda o bastante para a chuva não molhar o jogador
MQ_X0, MQ_X1, MQ_Z0, MQ_Z1, MQ_Y = WALL_R, -0.35, 1.3, -4.3, 2.85
mq_w = MQ_Z0 - MQ_Z1
mq_d = MQ_X0 - MQ_X1
bm = bmesh.new()
v = [bm.verts.new(G(*p)) for p in (
    (MQ_X0, MQ_Y + 0.45, MQ_Z0), (MQ_X1, MQ_Y, MQ_Z0), (MQ_X1, MQ_Y, MQ_Z1), (MQ_X0, MQ_Y + 0.45, MQ_Z1))]
bm.faces.new(v)
me = bpy.data.meshes.new('marquise_lona')
bm.to_mesh(me)
bm.free()
lona = bpy.data.objects.new('marquise_lona', me)
lib.link(lona)
lib.assign(lona, canvas)
static.append(lona)
# sanefa (a aba da frente)
gbox('marquise_sanefa', (MQ_X1 - 0.01, MQ_Y - 0.17, (MQ_Z0 + MQ_Z1) / 2), (0.012, 0.34, mq_w), canvas)
gbox('marquise_sanefa_lado1', ((MQ_X0 + MQ_X1) / 2, MQ_Y + 0.05, MQ_Z0 + 0.01), (mq_d, 0.3, 0.012), canvas)
gbox('marquise_sanefa_lado2', ((MQ_X0 + MQ_X1) / 2, MQ_Y + 0.05, MQ_Z1 - 0.01), (mq_d, 0.3, 0.012), canvas)
for z in (MQ_Z0 - 0.05, (MQ_Z0 + MQ_Z1) / 2, MQ_Z1 + 0.05):
    rod = lib.tube_along('marquise_braco', [G(MQ_X0, MQ_Y + 0.9, z), G(MQ_X1 + 0.05, MQ_Y - 0.02, z)], 0.012)
    lib.link(rod)
    rod.data.materials.append(iron)
    static.append(lib.to_mesh(rod))
# lâmpada nua debaixo da marquise
bulb = lib.lathe('marquise_lampada', [(0.0, -0.09), (0.035, -0.075), (0.04, -0.04), (0.018, 0.0), (0.0, 0.0)], segments=16)
bulb.location = G(1.2, MQ_Y + 0.22, -0.6)
lib.link(bulb)
lib.assign(bulb, bulb_glow)
static.append(bulb)
cord = lib.tube_along('marquise_fio', [G(1.2, MQ_Y + 0.22, -0.6), G(1.2, MQ_Y + 0.5, -0.6)], 0.004)
lib.link(cord)
cord.data.materials.append(iron)
static.append(lib.to_mesh(cord))
marker('luz_marquise', (1.2, MQ_Y + 0.08, -0.6))

# ------------------------------------------------------------------ postes de luz (ferro fundido)


def lamp_post(name, x, z, face=1, with_posters=False):
    parts = []
    base = lib.lathe(name + '_base', [(0.0, 0.0), (0.17, 0.0), (0.17, 0.08), (0.13, 0.12), (0.11, 0.45), (0.085, 0.55),
                                      (0.075, 0.62), (0.0, 0.62)], segments=20)
    shaft = lib.lathe(name + '_haste', [(0.0, 0.6), (0.075, 0.6), (0.06, 1.2), (0.055, 3.9), (0.07, 4.0), (0.0, 4.0)], segments=16)
    for o in (base, shaft):
        o.location = G(x, SIDE_Y, z)
        lib.link(o)
        lib.assign(o, iron_green)
        static.append(o)
    arm = lib.tube_along(name + '_braco', [G(x, SIDE_Y + 3.9, z), G(x + face * 0.4, SIDE_Y + 4.15, z),
                                           G(x + face * 0.95, SIDE_Y + 4.2, z)], 0.025)
    lib.link(arm)
    arm.data.materials.append(iron_green)
    static.append(lib.to_mesh(arm))
    head = lib.lathe(name + '_cupula', [(0.0, 0.18), (0.08, 0.17), (0.26, 0.02), (0.27, 0.0), (0.0, 0.0)], segments=20)
    head.location = G(x + face * 0.95, SIDE_Y + 4.05, z)
    lib.link(head)
    lib.assign(head, iron_green)
    static.append(head)
    glow = lib.lathe(name + '_luz', [(0.0, -0.06), (0.17, -0.04), (0.2, 0.0), (0.0, 0.0)], segments=20)
    glow.location = G(x + face * 0.95, SIDE_Y + 4.05, z)
    lib.link(glow)
    lib.assign(glow, lamp_glow)
    static.append(glow)
    marker('luz_' + name, (x + face * 0.95, SIDE_Y + 3.9, z))


# o poste do cartaz, no meio-fio, à frente e à esquerda do jogador
POLE = (-0.82, -1.5)
lamp_post('poste_cartaz', POLE[0], POLE[1], face=-1)
lamp_post('poste_2', -0.82, -13.0, face=-1)
lamp_post('poste_3', ROAD_L - 0.18, -6.0, face=1)
lamp_post('poste_4', -0.82, 6.5, face=-1)
lamp_post('poste_5', ROAD_L - 0.18, -24.0, face=1)
lamp_post('poste_6', ROAD_L - 0.18, 15.0, face=1)  # atrás do jogador, sumindo na neblina

# cartazes no poste do cartaz: a face voltada para o jogador
PLAYER = (0.7, 1.62, 0.0)
yaw = math.atan2(PLAYER[0] - POLE[0], PLAYER[2] - POLE[1])  # direção do poste para o jogador (no plano xz)
R = 0.058  # raio da haste na altura dos cartazes


def poster(name, w, h, y, shift, layer, mat, nx=10, ny=14, tilt=0.0, curl=0.35):
    """Folha colada na frente da haste (plana no meio, as bordas curvando de leve para trás).
    A malha é subdividida: a ponta solta é dobrada no Three.js. u cresce para a direita de quem olha."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    a = yaw
    d = (math.sin(a), math.cos(a))        # para fora da haste, na direção do jogador
    t = (math.cos(a), -math.sin(a))       # direita de quem olha
    rr = R + 0.004 + layer * 0.002        # cada camada 2 mm por cima da anterior
    grid = []
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            u = (i / nx - 0.5) * w
            vv = (j / ny - 0.5) * h
            back = curl * max(0.0, abs(u + shift) - 0.04) ** 2
            u += shift
            px = POLE[0] + d[0] * (rr - back) + t[0] * u
            pz = POLE[1] + d[1] * (rr - back) + t[1] * u
            row.append(bm.verts.new(G(px, y + vv + (u / w) * tilt, pz)))
        grid.append(row)
    for j in range(ny):
        for i in range(nx):
            f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            for loop, (ia, ib) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                loop[uv].uv = (ia / nx, ib / ny)
    bm.normal_update()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    lib.link(o)
    lib.assign(o, mat)
    return o


posters = []
# (largura, altura, centro y, deslocamento lateral, inclinação): uma pilha bagunçada atrás do novo
OLD = [(0.30, 0.42, 1.62, -0.09, -0.03), (0.28, 0.40, 1.98, 0.07, 0.02), (0.30, 0.42, 1.12, 0.06, 0.01),
       (0.27, 0.38, 2.12, -0.05, -0.015), (0.30, 0.42, 1.4, 0.11, 0.03), (0.26, 0.36, 0.82, -0.07, -0.02)]
for k, (w, h, y, off, tilt) in enumerate(OLD):
    posters.append(poster(f'cartaz_velho_{k}', w, h, y, off, k, paper_old, nx=6, ny=8, tilt=tilt))
new_poster = poster('cartaz_novo', 0.42, 0.6, 1.5, 0.0, len(OLD) + 1, paper, nx=12, ny=16, curl=0.35)
lib.smooth(new_poster)
marker('cartaz_centro', (POLE[0] + math.sin(yaw) * R, 1.5, POLE[1] + math.cos(yaw) * R))

# ------------------------------------------------------------------ letreiros de neon (português)


def neon(name, text, size, pos, face_deg, mat, tube=0.011, board=None):
    """Letras em tubo (contorno da fonte com chanfro redondo). face_deg: 0 = voltado para +z (para o jogador)."""
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = text
    font = labels._font('georgiab.ttf')
    if font:
        cu.font = font
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.fill_mode = 'NONE'
    cu.bevel_depth = tube
    cu.bevel_resolution = 1
    cu.resolution_u = 3
    o = bpy.data.objects.new(name, cu)
    o.location = G(*pos)
    o.rotation_euler = (math.pi / 2, 0, math.radians(face_deg))
    lib.link(o)
    o.data.materials.append(mat)
    o = lib.to_mesh(o)
    static.append(o)
    if board:
        bw, bh = board
        fx, fz = math.sin(math.radians(face_deg)), math.cos(math.radians(face_deg))
        b = gbox(name + '_placa', (pos[0] - fx * 0.05, pos[1], pos[2] - fz * 0.05),
                 (abs(fz) * bw + abs(fx) * 0.04, bh, abs(fx) * bw + abs(fz) * 0.04), sign_board)
    return o


# farmácia, do outro lado da rua (voltada para +x, para a calçada do jogador)
neon('neon_farmacia', 'FARMÁCIA', 0.62, (WALL_L + 0.12, 4.05, -4.2), 90, neon_red, board=(4.2, 0.9))
neon('neon_cruz', '+', 1.3, (WALL_L + 0.12, 4.1, -1.3), 90, neon_red, tube=0.02)
marker('luz_neon_farmacia', (WALL_L + 1.2, 4.0, -3.6))
# lavanderia: placa de bandeira saindo da fachada do lado do bar (voltada para o jogador)
gbox('lavanderia_braco', (WALL_R - 0.6, 4.6, -8.2), (1.2, 0.05, 0.05), iron)
neon('neon_lavanderia', 'LAVANDERIA', 0.24, (WALL_R - 0.75, 4.3, -8.2), 0, neon_green, tube=0.008, board=(1.3, 0.62))
neon('neon_24h', '24 HORAS', 0.2, (WALL_R - 0.75, 4.08, -8.2), 0, neon_green, tube=0.007)
marker('luz_neon_lavanderia', (WALL_R - 0.8, 3.8, -7.5))
# hotel: letreiro vertical do outro lado, lá no fundo
neon('neon_hotel', 'H\nO\nT\nE\nL', 0.7, (WALL_L + 0.6, 7.5, -17.0), 0, neon_amber, tube=0.016, board=(0.75, 3.9))
gbox('hotel_braco', (WALL_L + 0.3, 7.5, -17.0), (0.6, 0.08, 0.08), iron)
marker('luz_neon_hotel', (WALL_L + 1.4, 7.0, -16.0))

# ------------------------------------------------------------------ escadas de incêndio


def fire_escape(side, z, y0, floors, width=2.6):
    x_wall = WALL_R if side == -1 else WALL_L
    s = 1 if side == 1 else -1
    for f in range(floors):
        y = y0 + f * 3.1
        gbox('escada_plataforma', (x_wall + s * 0.55, y, z), (1.0, 0.04, width), iron)
        gbox('escada_corrimao', (x_wall + s * 1.03, y + 0.9, z), (0.03, 0.03, width), iron)
        for dz in (-width / 2, -width / 4, 0, width / 4, width / 2):
            gbox('escada_pilar', (x_wall + s * 1.03, y + 0.45, z + dz), (0.025, 0.9, 0.025), iron)
        if f < floors - 1:
            rail = lib.tube_along('escada_degraus', [G(x_wall + s * 0.75, y, z - width / 2 + 0.3),
                                                     G(x_wall + s * 0.75, y + 3.1, z + width / 2 - 0.4)], 0.03)
            lib.link(rail)
            rail.data.materials.append(iron)
            static.append(lib.to_mesh(rail))


fire_escape(1, -4.5, 4.3, 4)
fire_escape(1, -17.5, 4.3, 3)
fire_escape(-1, -1.3, 4.3, 3, width=2.2)

# ------------------------------------------------------------------ detalhes da calçada

# hidrante
hyd = lib.lathe('hidrante', [(0.0, 0.0), (0.13, 0.0), (0.13, 0.05), (0.1, 0.08), (0.1, 0.55), (0.12, 0.6), (0.1, 0.66),
                             (0.07, 0.75), (0.0, 0.78)], segments=16)
hyd.location = G(-0.6, SIDE_Y, -5.6)
lib.link(hyd)
lib.assign(hyd, red_paint)
static.append(hyd)
# sacos de lixo encostados na parede
for k, (zz, sc) in enumerate(((-5.4, 1.0), (-5.9, 0.8), (-5.6, 0.7))):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.32 * sc, location=G(WALL_R - 0.35 - k * 0.1, SIDE_Y + 0.22 * sc, zz))
    sack = bpy.context.active_object
    sack.name = f'saco_{k}'
    sack.scale = (1.0, 0.9, 0.7)
    lib.assign(sack, trash)
    lib.smooth(sack)
    static.append(sack)
# relógio de rua na esquina, parado em 21h58
CLK = (-0.75, -18.4)
clk_post = lib.lathe('relogio_haste', [(0.0, 0.0), (0.16, 0.0), (0.14, 0.15), (0.07, 0.3), (0.06, 3.3), (0.0, 3.3)], segments=16)
clk_post.location = G(CLK[0], SIDE_Y, CLK[1])
lib.link(clk_post)
lib.assign(clk_post, iron_green)
static.append(clk_post)
for face in (1, -1):  # dois mostradores, voltados para +z e -z
    body = lib.lathe('relogio_caixa', [(0.0, -0.06), (0.34, -0.06), (0.36, 0.0), (0.34, 0.06), (0.0, 0.06)], segments=28)
    body.rotation_euler = (math.pi / 2, 0, 0)
    body.location = G(CLK[0], SIDE_Y + 3.65, CLK[1])
    lib.link(body)
    lib.assign(body, iron_green)
    static.append(lib.to_mesh(body))
    disc = lib.lathe('relogio_mostrador', [(0.0, 0.0), (0.3, 0.0)], segments=28)
    disc.rotation_euler = (-face * math.pi / 2, 0, 0)
    disc.location = G(CLK[0], SIDE_Y + 3.65, CLK[1] + face * 0.063)
    lib.link(disc)
    lib.assign(disc, clock_face)
    static.append(lib.to_mesh(disc))
    for h in range(12):  # marcas das horas
        a = h * math.pi / 6
        gbox('relogio_marca', (CLK[0] + math.sin(a) * 0.25 * face, SIDE_Y + 3.65 + math.cos(a) * 0.25, CLK[1] + face * 0.067),
             (0.018, 0.05, 0.004), iron)
    # ponteiros: 21h58 → horas quase nas 10, minutos no 58
    for length, width, deg in ((0.15, 0.022, (9 + 58 / 60) * 30), (0.24, 0.014, 58 * 6)):
        a = math.radians(deg)
        cx = CLK[0] + math.sin(a) * length / 2 * face
        cy = SIDE_Y + 3.65 + math.cos(a) * length / 2
        hand = lib.box('relogio_ponteiro', (width, 0.004, length), G(cx, cy, CLK[1] + face * 0.072))
        lib.link(hand)
        hand.rotation_euler = (0, a * face, 0)
        lib.assign(hand, iron)
        static.append(hand)
marker('relogio_rua', (CLK[0], SIDE_Y + 3.65, CLK[1]))

# ------------------------------------------------------------------ táxi (separado: anda pela rua)
taxi_parts = []


def tpart(name, center, size, mat, bevel=0.03):
    o = lib.box(name, (size[0], size[2], size[1]), G(*center), bevel=bevel, segments=3)
    lib.link(o)
    lib.assign(o, mat)
    taxi_parts.append(lib.to_mesh(o))


tpart('taxi_corpo', (0, 0.55, 0), (1.85, 0.6, 4.9), yellow, 0.08)
tpart('taxi_cabine', (0, 1.08, 0.25), (1.6, 0.5, 2.5), yellow, 0.1)
tpart('taxi_vidros', (0, 1.08, 0.25), (1.63, 0.38, 2.3), glass_car, 0.06)
tpart('taxi_paralama_d', (0, 0.32, -2.42), (1.9, 0.18, 0.1), black_car, 0.02)
tpart('taxi_paralama_t', (0, 0.32, 2.42), (1.9, 0.18, 0.1), black_car, 0.02)
tpart('taxi_placa_teto', (0, 1.42, 0.25), (0.55, 0.16, 0.18), yellow, 0.02)
for sx in (-0.62, 0.62):
    tpart('taxi_farol', (sx, 0.62, -2.46), (0.3, 0.12, 0.02), head_light, 0.01)
    tpart('taxi_lanterna', (sx, 0.65, 2.46), (0.3, 0.1, 0.02), tail_light, 0.01)
for sx in (-0.9, 0.9):
    for sz in (-1.5, 1.5):
        wheel = lib.lathe('taxi_roda', [(0.0, -0.12), (0.33, -0.12), (0.34, 0.0), (0.33, 0.12), (0.0, 0.12)], segments=18)
        wheel.rotation_euler = (0, math.pi / 2, 0)
        wheel.location = G(sx, 0.34, sz)
        lib.link(wheel)
        lib.assign(wheel, tire)
        taxi_parts.append(lib.to_mesh(wheel))
taxi = lib.join(taxi_parts, 'taxi')
neon_taxi = neon('taxi_letreiro', 'TÁXI', 0.11, (0, 1.42, 0.25 - 0.095), 180, neon_amber, tube=0.004)
static.remove(neon_taxi)
taxi_full = lib.join([taxi, neon_taxi], 'taxi')
apply_location(taxi_full)  # origem no chão, no centro do carro; o Three.js põe na rua

# ------------------------------------------------------------------ guarda-chuva (copiado para as pessoas)
canopy = lib.lathe('guarda_chuva_lona', [(0.0, 0.32), (0.18, 0.29), (0.38, 0.2), (0.52, 0.08), (0.55, 0.05)], segments=8)
lib.link(canopy)
lib.assign(canopy, umbrella)
for p in canopy.data.polygons:
    p.use_smooth = False
stick = lib.tube_along('guarda_chuva_cabo', [(0, 0, -0.55), (0, 0, 0.38)], 0.009)
lib.link(stick)
stick.data.materials.append(iron)
stick = lib.to_mesh(stick)
hook = lib.tube_along('guarda_chuva_alca', [(0, 0, -0.55), (0, 0, -0.62), (0.03, 0, -0.66), (0.06, 0, -0.62)], 0.012)
lib.link(hook)
hook.data.materials.append(paint_shop)
hook = lib.to_mesh(hook)
umb = lib.join([canopy, stick, hook], 'guarda_chuva')
apply_location(umb)  # origem no cabo, na altura da mão (o Three.js põe na mão de cada pessoa)
bpy.ops.object.select_all(action='DESELECT')
umb.select_set(True)
bpy.context.view_layer.objects.active = umb
bpy.ops.object.shade_flat()

# ------------------------------------------------------------------ marcadores de cena
marker('jogador', PLAYER)
# caminhos da multidão (x fixo, andando em z) e a pessoa que para e encara
marker('pessoa_faixa_perto', (-0.2, SIDE_Y, 0.0))
marker('pessoa_faixa_longe', (ROAD_L - 1.4, SIDE_Y, 0.0))

# ------------------------------------------------------------------ juntar e exportar
statics = [o for o in static if o.name in bpy.context.scene.objects]
rua = lib.join(statics, 'rua_estatico')
nodes = [rua, door, taxi_full, umb, new_poster, *posters, *markers]
lib.export(nodes, os.path.join(OUT, 'rua.glb'))
tris = sum(len(p.vertices) - 2 for o in nodes if o.type == 'MESH' for p in o.data.polygons)
print('PRONTO rua.glb', 'triângulos:', tris)
