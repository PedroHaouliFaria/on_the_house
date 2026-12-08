"""Versões leves das pessoas Máscara para quem fica longe do balcão (mesas e pianista).

Pedido do Felipe (04/12/2026): "talvez fazer so com que as que aporximam do balcao em aparecerem
mais qualidade". Cada pessoa tinha ~65 mil triângulos; quem está a 3-8 m do bartender não precisa
disso. Esta versão reduz a malha (Decimate) até ~ALVO triângulos, mantendo materiais, cores e
UVs (olhos pintados). Quem vem ao balcão continua com o modelo completo.

Uso: blender -b -P art/blender/build_mascaras_leves.py -- <pasta public/models/pessoas> <saída> [alvo] [--folha] [--pessoas=a,b]
(rua da introdução: --pessoas=cavalheiro,festeira,turista_em_pe,universitario_em_pe,desavisada,aposentado_em_pe,detetive)
Saída: mascara_<id>_leve.glb (e mascaras_leves_folha.png com --folha: completo × leve lado a lado).
"""
import math
import os
import sys

import bpy

args = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = args[0], args[1]
ALVO = int(args[2]) if len(args) > 2 and args[2].isdigit() else 12000
SHEET = '--folha' in args
PEOPLE = ['turista', 'aposentado', 'universitario', 'pianista']
# --pessoas a,b,c: outra lista (a multidão da rua da introdução, 08/12/2026)
for a in args:
    if a.startswith('--pessoas='):
        PEOPLE = a.split('=', 1)[1].split(',')
os.makedirs(OUT, exist_ok=True)


def tris(objs):
    total = 0
    for o in objs:
        for p in o.data.polygons:
            total += len(p.vertices) - 2
    return total


def load(path):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.context.scene.objects if o not in before]


bpy.ops.wm.read_factory_settings(use_empty=True)
pairs = []
for key in PEOPLE:
    src = os.path.join(SRC, f'mascara_{key}.glb')
    objs = load(src)
    meshes = [o for o in objs if o.type == 'MESH']
    full = tris(meshes)
    ratio = min(1.0, ALVO / max(full, 1))
    for o in meshes:
        n = tris([o])
        # peças pequenas (olhos, botões) ficam como estão: são poucos triângulos e dão a expressão
        if n < 600:
            continue
        mod = o.modifiers.new('leve', 'DECIMATE')
        mod.decimate_type = 'COLLAPSE'
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
    light = tris(meshes)
    print('LEVE', key, full, '->', light)
    roots = [o for o in objs if o.parent is None]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    out = os.path.join(OUT, f'mascara_{key}_leve.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True,
                              export_image_format='AUTO')
    print('EXPORTADO', out)
    pairs.append((key, src, roots))
    if not SHEET:
        for o in objs:
            bpy.data.objects.remove(o, do_unlink=True)

if SHEET:
    # completo (esquerda) × leve (direita) de cada pessoa, na luz âmbar do bar
    scene = bpy.context.scene
    for i, (key, src, roots) in enumerate(pairs):
        # desloca a pessoa inteira (cada peça mantém a sua posição)
        for r in roots:
            r.location.x += i * 1.3 + 0.32
        full = load(src)
        for o in full:
            if o.parent is None:
                o.location.x += i * 1.3 - 0.32
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = True
        scene.cycles.device = 'GPU'
    except Exception:
        pass
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 2400, 900
    scene.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('f')
    scene.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.012, 0.008, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.8
    for x, e in ((0.2, 400), (2.6, 400), (4.4, 300)):
        d = bpy.data.lights.new('l', 'POINT')
        d.energy = e
        d.color = (1, .72, .42)
        d.shadow_soft_size = .3
        o = bpy.data.objects.new('l', d)
        o.location = (x, 2.0, 2.4)
        scene.collection.objects.link(o)
    c = bpy.data.cameras.new('c')
    c.lens = 35
    co = bpy.data.objects.new('c', c)
    # os modelos olham para -Z no jogo = +Y no Blender: câmera na frente deles
    co.location = (1.95, 5.2, 0.95)
    co.rotation_euler = (math.radians(88), 0, math.radians(180))
    scene.collection.objects.link(co)
    scene.camera = co
    scene.render.filepath = os.path.join(OUT, 'mascaras_leves_folha.png')
    bpy.ops.render.render(write_still=True)
    print('FOLHA', scene.render.filepath)
print('PRONTO')
