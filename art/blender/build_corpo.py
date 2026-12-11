"""Corpo do bartender (o jogador) no VR, estilo Máscara (11/12/2026).

Pedido do Felipe: "faz com que dê pra ver a nossa mão, o nosso corpo" e, ao perder a mão,
"ver só tipo, o braço cortado". As mãos continuam sendo a mão de porcelana (mao_cliente, em
utensilios_v2.glb); aqui ficam o tronco, os braços e o coto.

Uso: blender -b -P art/blender/build_corpo.py -- <pasta_saida> [--folha]
Saída: corpo_bartender.glb com quatro nós (coordenadas do jogo, Y para cima, frente em -Z):
  corpo_tronco     origem no centro da cabeça; camisa, colete, gravata-borboleta e avental
  corpo_braco      origem no ombro, vai para -Y por 0,29 m (manga da camisa)
  corpo_antebraco  origem no cotovelo, vai para -Y por 0,26 m (manga dobrada e antebraço de porcelana)
  corpo_coto       origem no punho, ponta cortada virada para -Y (ferida, ossos, pingos)
O jogo estica cada segmento entre ombro, cotovelo e punho (IK de dois ossos em src/scene/body.ts).
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
from figura import chain_skin, lathe_at, lin, prism, sphere  # noqa: E402

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = next((a for a in ARGS if not a.startswith('--')), os.path.abspath('out'))
os.makedirs(OUT, exist_ok=True)
P = lib.principled

# mesmas cores do estilo Máscara (build_mascaras.py) e da mão de porcelana
porcelain = P('porcelana_bartender', lin((0.93, 0.89, 0.82)), roughness=0.25)
shirt = P('camisa_bartender', lin((0.9, 0.88, 0.83)), roughness=0.75)
vest = P('colete_bartender', lin((0.17, 0.11, 0.08)), roughness=0.55)
vest_back = P('colete_costas', lin((0.32, 0.2, 0.13)), roughness=0.4)
black = P('preto_bartender', lin((0.03, 0.028, 0.026)), roughness=0.6)
apron = P('avental_bartender', lin((0.06, 0.05, 0.045)), roughness=0.85)
brass = P('latao_botao', (0.62, 0.43, 0.20), roughness=0.3, metallic=1.0)
wound = P('ferida_carne', lin((0.42, 0.05, 0.06)), roughness=0.18)
flesh = P('ferida_borda', lin((0.62, 0.22, 0.2)), roughness=0.35)
bone = P('osso', lin((0.92, 0.88, 0.76)), roughness=0.45)


def B(x, y, z):
    """Ponto do jogo (x, y, z) -> Blender (x, -z, y)."""
    return Vector((x, -z, y))


def node(name, parts):
    obj = lib.join(parts, name)
    return obj


# ---------------------------------------------------------------- tronco (origem: centro da cabeça)
def torso():
    parts = []
    back = 0.075  # o tronco fica atrás dos olhos
    # camisa (tronco inteiro) e ombros
    parts.append(prism('camisa', -0.66, -0.225, (0.15, 0.095), (0.172, 0.1), shirt, center0=(0, -back), bevel=0.02))
    for x in (-0.165, 0.165):
        o = sphere('ombro', B(x, -0.235, back), (0.058, 0.07, 0.055), shirt, 24, 16)
        parts.append(o)
    # colete: mais largo que a camisa (2,5 mm acima em cada face) e abre em V no peito
    parts.append(prism('colete', -0.64, -0.205, (0.153, 0.0975), (0.178, 0.1025), vest, center0=(0, -back), bevel=0.018))
    front = -back + 0.1025  # face da frente do colete (Blender +Y = frente)
    parts.append(prism('colete_v', -0.37, -0.21, (0.012, 0.004), (0.06, 0.004), shirt, center0=(0, front + 0.002),
                       center1=(0, front + 0.004), bevel=0.0))
    for i, z in enumerate((-0.4, -0.46, -0.52, -0.58)):
        parts.append(lathe_at('botao', [(0, 0), (0.007, 0), (0.007, 0.003), (0, 0.005)],
                              (0, front + 0.004, z), brass, 16, rot=(-math.pi / 2, 0, 0)))
    # bolsinho do colete com a corrente do relógio (latão)
    parts.append(prism('bolso', -0.5, -0.485, (0.035, 0.002), (0.035, 0.002), black, center0=(0.085, front + 0.004)))
    chain = [B(0.06, -0.495, -front - 0.006), B(0.03, -0.53, -front - 0.008), B(0.0, -0.52, -front - 0.006)]
    parts.append(lib_tube('corrente', chain, 0.0025, brass))
    # colarinho e gravata-borboleta preta
    parts.append(lathe_at('colarinho', [(0.052, 0), (0.056, 0.02), (0.054, 0.045), (0.05, 0.05)],
                          (0, -back + 0.02, -0.205), shirt, 24))
    for s in (-1, 1):
        parts.append(prism('gravata', -0.235, -0.205, (0.004, 0.012), (0.004, 0.012), black,
                           center0=(s * 0.03, -back + 0.092), bevel=0.004))
    parts.append(sphere('gravata_no', B(0, -0.22, back - 0.093), (0.012, 0.014, 0.012), black, 16, 10))
    # avental preto da cintura para baixo (por cima da camisa, 4 mm à frente)
    parts.append(prism('avental', -1.05, -0.62, (0.2, 0.006), (0.17, 0.006), apron, center0=(0, -back + 0.105),
                       bevel=0.004))
    parts.append(prism('cordao_avental', -0.635, -0.615, (0.156, 0.0995), (0.156, 0.0995), apron, center0=(0, -back),
                       bevel=0.004))
    return node('corpo_tronco', parts)


def lib_tube(name, pts, radius, mat):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = 2
    spline = curve.splines.new('POLY')
    spline.points.add(len(pts) - 1)
    for p, v in zip(spline.points, pts):
        p.co = (v.x, v.y, v.z, 1)
    obj = lib.link(bpy.data.objects.new(name, curve))
    lib.assign(obj, mat)
    bpy.context.view_layer.update()
    return lib.to_mesh(obj)


# ---------------------------------------------------------------- braços
UPPER, FORE = 0.29, 0.26


def upper_arm():
    pts = [B(0, 0, 0), B(0, -0.15, 0), B(0, -UPPER, 0)]
    return node('corpo_braco', [chain_skin('manga', pts, [(0.05, 0.05), (0.047, 0.047), (0.043, 0.043)], 2, shirt)])


def forearm():
    parts = [
        # manga dobrada até logo abaixo do cotovelo: um rolo mais grosso
        chain_skin('manga_dobrada', [B(0, 0.01, 0), B(0, -0.05, 0)], [(0.045, 0.045), (0.046, 0.046)], 2, shirt),
        sphere('dobra', B(0, -0.06, 0), (0.05, 0.05, 0.022), shirt, 24, 10),
        # antebraço de porcelana até o punho (o raio do punho casa com a mão de porcelana)
        chain_skin('antebraco', [B(0, -0.06, 0), B(0, -0.16, 0), B(0, -FORE, 0)],
                   [(0.037, 0.034), (0.032, 0.028), (0.025, 0.02)], 2, porcelain),
    ]
    return node('corpo_antebraco', parts)


# v2 (11/12/2026). Felipe: "o braco ta extremamente ruim, corrija ele ta com bolas. antes tava bom so
# queria tirar aquilo preto. deixe um braco normal em que nos so mexemos a mao igual antes".
# A v1 (skin com a dobra da manga em esfera) fazia bolas no cotovelo. Aqui: tubos lisos por torno,
# a manga reta até o cotovelo e o antebraço de porcelana afinando até o pulso, com a ponta de cima
# arredondada para a junta do cotovelo não abrir. A v1 continua em corpo_bartender.glb.
def upper_arm_v2():
    prof = [(0.0, 0.034), (0.026, 0.028), (0.039, 0.012), (0.041, 0.0), (0.041, -0.15), (0.039, -UPPER),
            (0.0, -UPPER)]
    return node('corpo_braco', [lathe_at('manga', prof, B(0, 0, 0), shirt, 32)])


def forearm_v2():
    sleeve = [(0.0, 0.03), (0.026, 0.024), (0.037, 0.01), (0.038, 0.0), (0.037, -0.05), (0.0, -0.05)]
    arm = [(0.0, -0.045), (0.032, -0.045), (0.031, -0.12), (0.026, -0.2), (0.021, -FORE), (0.0, -FORE)]
    return node('corpo_antebraco', [lathe_at('manga_antebraco', sleeve, B(0, 0, 0), shirt, 32),
                                    lathe_at('antebraco', arm, B(0, 0, 0), porcelain, 32)])


def stump():
    """Punho cortado: a ponta do antebraço vira carne viva, com os dois ossos e pingos."""
    parts = [
        sphere('corte', B(0, -0.003, 0), (0.026, 0.009, 0.021), wound, 24, 12),
        sphere('corte_borda', B(0, 0.002, 0), (0.0272, 0.006, 0.0222), flesh, 24, 10),
    ]
    for x in (-0.009, 0.008):
        parts.append(sphere('osso', B(x, -0.009, 0.0), (0.0055, 0.004, 0.005), bone, 12, 8))
    for x, y, s in ((0.012, -0.018, 1.0), (-0.006, -0.026, 0.8)):
        parts.append(sphere('pingo', B(x, y, 0.004), (0.004 * s, 0.009 * s, 0.004 * s), wound, 12, 8))
    return node('corpo_coto', parts)


V2 = '--v2' in sys.argv
nodes = [torso(), upper_arm_v2(), forearm_v2(), stump()] if V2 else [torso(), upper_arm(), forearm(), stump()]
everything = []
for n in nodes:
    everything.append(n)
    everything += list(n.children)
lib.export(everything, os.path.join(OUT, 'corpo_bartender_v2.glb' if V2 else 'corpo_bartender.glb'))
bpy.context.view_layer.update()
for n in nodes:
    pts = [n.matrix_world @ Vector(c) for c in n.bound_box]
    lo = [min(p[i] for p in pts) for i in range(3)]
    hi = [max(p[i] for p in pts) for i in range(3)]
    print('NO', n.name, 'tris=%d' % sum(len(p.vertices) - 2 for p in n.data.polygons),
          'min=(%.3f, %.3f, %.3f)' % (lo[0], lo[2], -hi[1]), 'max=(%.3f, %.3f, %.3f)' % (hi[0], hi[2], -lo[1]))
print('PRONTO')
