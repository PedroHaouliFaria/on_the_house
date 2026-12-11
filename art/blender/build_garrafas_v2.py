"""Garrafas v2: cada bebida com o seu formato, inspirado nas referências que a equipe trouxe
(`docs/v2/referencias/garrafas/`), com marcas fictícias e rótulos desenhados por código.

Pedido do Felipe (04/12/2026): "quermeos melhorar os modelso de todas as garrafsa. atualmente
tao todas genericas e ruins".

Uso (no Windows):
  blender -b -P art/blender/build_garrafas_v2.py -- <pasta_saida> [--folha]

Saída: garrafas_v2.glb (nós `garrafa_<id>`, mesmos ids do jogo) e, com --folha, a folha de
conferência garrafas_v2_folha.png (render Cycles na luz âmbar do bar).

Convenções que o jogo usa (src/lab/assets.ts): material `vidro_*` vira vidro transparente,
`liquido_*` vira líquido, `rotulo_*` é papel. O rótulo fica virado para -X (o jogo gira a
garrafa para o bartender). Origem no centro do fundo; Z para cima no Blender.
"""
import math
import os
import sys

import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import labels  # noqa: E402
import lib  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = args[0] if args else os.path.abspath('out')
SHEET = '--folha' in args
TEX = os.path.join(OUT, 'tex_garrafas_v2')
os.makedirs(TEX, exist_ok=True)
lib.reset()

SEG = 40
FRONT = math.pi  # rótulo em -X


# ------------------------------------------------------------------ geometria
def revolve(name, prof, seg=SEG, mod=None, arc=None, uv=True):
    """Revolve [(raio, altura)] em torno de Z. `mod(theta, h)` multiplica o raio (quadrado,
    caneluras, anéis). `arc=(a0, a1)` faz só uma fatia (rótulo). UV: u = ângulo, v = altura."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    a0, a1 = arc if arc else (0.0, 2 * math.pi)
    full = arc is None
    n = seg if full else seg + 1
    hmin = min(h for _, h in prof)
    hmax = max(h for _, h in prof)
    span = max(hmax - hmin, 1e-6)
    rings = []
    for r, h in prof:
        if r <= 1e-7:
            rings.append(bm.verts.new((0, 0, h)))
            continue
        ring = []
        for i in range(n):
            t = a0 + (a1 - a0) * i / seg
            k = mod(t, h) if mod else 1.0
            ring.append(bm.verts.new((r * k * math.cos(t), r * k * math.sin(t), h)))
        rings.append(ring)
    for j in range(len(rings) - 1):
        A, B = rings[j], rings[j + 1]
        va, vb = (prof[j][1] - hmin) / span, (prof[j + 1][1] - hmin) / span
        cols = seg if full else seg
        for i in range(cols):
            i2 = (i + 1) % n if full else i + 1
            ua, ub = i / seg, (i + 1) / seg
            if isinstance(A, list) and isinstance(B, list):
                quad = (A[i], A[i2], B[i2], B[i])
                uvs = ((ua, va), (ub, va), (ub, vb), (ua, vb))
            elif isinstance(A, list):
                quad = (A[i], A[i2], B)
                uvs = ((ua, va), (ub, va), ((ua + ub) / 2, vb))
            elif isinstance(B, list):
                quad = (A, B[i2], B[i])
                uvs = (((ua + ub) / 2, va), (ub, vb), (ua, vb))
            else:
                continue
            try:
                f = bm.faces.new(quad)
            except ValueError:
                continue
            for loop, (u, v) in zip(f.loops, uvs):
                loop[uvl].uv = (u, v) if uv else (0, 0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    lib.link(obj)
    for p in mesh.polygons:
        p.use_smooth = True
    return obj


def quad(name, w, h, center, normal_rot=0.0, tilt=0.0):
    """Etiqueta plana (para garrafas quadradas) virada para -X, com UV cheia."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    cx, cy, cz = center
    pts = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    verts = []
    for (u, v) in pts:
        # gira no próprio plano (rótulo inclinado do whisky)
        uu = u * math.cos(tilt) - v * math.sin(tilt)
        vv = u * math.sin(tilt) + v * math.cos(tilt)
        verts.append(bm.verts.new((cx, cy - uu, cz + vv)))
    f = bm.faces.new(verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if f.normal.x > 0:
        bmesh.ops.reverse_faces(bm, faces=[f])
    # UV pela posição (depois de virar a face): quem olha de -X vê a direita em -Y
    for loop in f.loops:
        uu = cy - loop.vert.co.y
        vv = loop.vert.co.z - cz
        lu = uu * math.cos(tilt) + vv * math.sin(tilt)
        lv = -uu * math.sin(tilt) + vv * math.cos(tilt)
        loop[uvl].uv = (lu / w + 0.5, lv / h + 0.5)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    lib.link(obj)
    return obj


def disc(name, r, center, seg=32):
    """Medalhão redondo (selo, rótulo redondo) virado para -X."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    cx, cy, cz = center
    c = bm.verts.new((cx, cy, cz))
    ring = [bm.verts.new((cx, cy + r * math.cos(2 * math.pi * i / seg), cz + r * math.sin(2 * math.pi * i / seg)))
            for i in range(seg)]
    for i in range(seg):
        a, b = ring[i], ring[(i + 1) % seg]
        f = bm.faces.new((c, a, b))
        for loop in f.loops:
            v = loop.vert.co
            loop[uvl].uv = (0.5 - (v.y - cy) / (2 * r), 0.5 + (v.z - cz) / (2 * r))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.x > 0:
            bmesh.ops.reverse_faces(bm, faces=[f])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    lib.link(obj)
    return obj


# ------------------------------------------------------------------ modificadores de forma
def square(n=7.0):
    """Seção quadrada de cantos arredondados (superelipse); o raio vira a meia-largura."""
    def m(t, h):
        c, s = abs(math.cos(t)), abs(math.sin(t))
        return 1.0 / ((c ** n + s ** n) ** (1 / n))
    return m


def square_below(h_top, n=7.0):
    sq = square(n)

    def m(t, h):
        if h >= h_top:
            return 1.0
        k = min(1.0, (h_top - h) / 0.02)
        return 1.0 + (sq(t, h) - 1.0) * k
    return m


def flutes(count, depth, zones):
    """Caneluras verticais só nas faixas de altura `zones` [(h0, h1)]."""
    def m(t, h):
        for h0, h1 in zones:
            if h0 <= h <= h1:
                edge = min(1.0, (h - h0) / 0.008, (h1 - h) / 0.008)
                return 1.0 + depth * edge * math.cos(count * t)
        return 1.0
    return m


# ------------------------------------------------------------------ materiais
def glass(gid, tint, rough=0.05):
    return lib.principled(f'vidro_garrafa_{gid}', tint, roughness=rough, transmission=1.0, ior=1.5)


def liquid(gid, color):
    return lib.principled(f'liquido_{gid}', color, roughness=0.08, transmission=0.6, ior=1.34)


def metal(name, color, rough=0.3):
    return lib.principled(name, color, roughness=rough, metallic=1.0)


def paint(name, color, rough=0.45):
    return lib.principled(name, color, roughness=rough)


cork = lib.principled('rolha', (0.42, 0.3, 0.18), roughness=0.85)
gold = metal('tampa_dourada', (0.75, 0.55, 0.22), 0.28)
silver = metal('tampa_prata', (0.78, 0.78, 0.8), 0.25)
copper = metal('tampa_cobre', (0.72, 0.38, 0.2), 0.3)
alu = metal('aluminio', (0.8, 0.8, 0.82), 0.3)


def label(gid, lines, paper, ink, accent, w=512, h=704, suffix='', scale=1.55):
    # marcas grandes, como nas garrafas de verdade (o render encolhe o que não couber);
    # rótulos que dão a volta na garrafa usam `scale` menor para a marca caber na frente
    lines = [(t, size if t == '---' else size * scale, style, *rest) for t, size, style, *rest in lines]
    img = labels.render_label(gid + suffix, lines, paper, ink, accent, outdir=TEX, width=w, height=h)
    return lib.textured(f'rotulo_{gid}{suffix}', img)


def put(obj, material):
    lib.assign(obj, material)
    return obj


def fill_profile(prof, level, inset=0.93, bottom=0.004):
    """Líquido: o perfil do vidro um pouco menor, do fundo até `level` (fração da altura)."""
    top = max(h for _, h in prof) * level
    out = [(0, bottom), (body_radius_at(prof, bottom) * inset - 0.001, bottom)]
    for r, h in prof:
        if h <= bottom:
            continue
        if h >= top:
            break
        out.append((max(0.0, r * inset - 0.001), h))
    last_r = out[-1][0] if len(out) > 1 else prof[1][0] * inset
    out.append((last_r, top))
    out.append((0, top))
    return out


def cap(name, r, h0, height, material, ridges=0):
    prof = [(0, h0), (r, h0), (r, h0 + height), (r * 0.92, h0 + height + 0.002), (0, h0 + height + 0.002)]
    m = flutes(ridges, 0.04, [(h0 + 0.001, h0 + height)]) if ridges else None
    return put(revolve(name, prof, 24, m), material)


def body_radius_at(prof, h):
    for (r0, h0), (r1, h1) in zip(prof, prof[1:]):
        if h0 <= h <= h1 and h1 > h0:
            return r0 + (r1 - r0) * (h - h0) / (h1 - h0)
    return prof[-1][0]


def band(gid, prof, h0, h1, mat, half_angle=1.0, offset=0.0009, mod=None, name=None):
    """Rótulo que abraça a garrafa (fatia do perfil entre h0 e h1)."""
    pts = [(r + offset, h) for r, h in prof if h0 <= h <= h1]
    pts = [(body_radius_at(prof, h0) + offset, h0)] + pts + [(body_radius_at(prof, h1) + offset, h1)]
    pts = sorted(set(pts), key=lambda p: p[1])
    return put(revolve(name or f'r_{gid}', pts, SEG, mod, arc=(FRONT - half_angle, FRONT + half_angle)), mat)


# ------------------------------------------------------------------ as garrafas
def b_campari():
    gid = 'campari'
    # alta e fina, ombro com anéis em relevo (inspiração: bitter italiano)
    prof = [(0, 0), (0.033, 0), (0.035, 0.004), (0.035, 0.2), (0.0335, 0.215), (0.031, 0.228),
            (0.0275, 0.24), (0.024, 0.25), (0.018, 0.262), (0.0135, 0.275), (0.012, 0.31), (0.0135, 0.312),
            (0.0135, 0.318)]
    rings = flutes(36, 0.025, [(0.205, 0.255)])
    parts = [put(revolve('g_' + gid, prof, mod=rings), glass(gid, (0.95, 0.9, 0.9)))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.86)), liquid(gid, (0.62, 0.02, 0.05))))
    parts.append(band(gid, prof, 0.075, 0.15, label(gid, [('RUBRO', 0.014, 'display'), ('---', 0.004, ''),
                                                             ('bitter aperitivo', 0.006, 'italic'),
                                                             ('Milão · 1904', 0.005, 'serif')],
                                                       (0.93, 0.9, 0.84), (0.6, 0.04, 0.05), (0.15, 0.1, 0.08)),
                      half_angle=0.95))
    parts.append(cap('c_' + gid, 0.0145, 0.3, 0.03, gold, ridges=24))
    return parts


def b_cola():
    gid = 'cola'
    # garrafa de vidro com cintura e caneluras (refrigerante clássico)
    prof = [(0, 0), (0.026, 0), (0.0285, 0.004), (0.029, 0.03), (0.0265, 0.055), (0.0255, 0.07), (0.029, 0.095),
            (0.0305, 0.115), (0.028, 0.14), (0.021, 0.165), (0.0145, 0.185), (0.0115, 0.205), (0.0125, 0.208),
            (0.0125, 0.212)]
    mod = flutes(14, 0.035, [(0.006, 0.05), (0.118, 0.15)])
    parts = [put(revolve('g_' + gid, prof, mod=mod), glass(gid, (0.55, 0.7, 0.6)))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.84, 0.9), mod=None), liquid(gid, (0.1, 0.03, 0.015))))
    parts.append(band(gid, prof, 0.058, 0.09, label(gid, [('COLA', 0.016, 'display'), ('NEGRA', 0.01, 'bold')],
                                                       (0.68, 0.05, 0.06), (0.97, 0.94, 0.88), (0.97, 0.94, 0.88),
                                                       w=704, h=320, scale=0.5),
                      half_angle=math.pi * 0.98))
    # tampinha de metal com saia ondulada
    parts.append(cap('c_' + gid, 0.0135, 0.208, 0.008, metal('tampa_vermelha', (0.55, 0.06, 0.06), 0.35),
                     ridges=21))
    return parts


def b_vodka():
    gid = 'vodka'
    # frasco de boticário: corpo largo, ombro curto e redondo, gargalo curto
    prof = [(0, 0), (0.04, 0), (0.0425, 0.004), (0.0425, 0.17), (0.041, 0.185), (0.036, 0.197), (0.027, 0.206),
            (0.016, 0.212), (0.0125, 0.218), (0.0125, 0.245), (0.0135, 0.247)]
    parts = [put(revolve('g_' + gid, prof), glass(gid, (0.95, 0.97, 0.99), 0.03))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.9)), liquid(gid, (0.96, 0.97, 0.98))))
    # texto "impresso" direto no vidro: rótulo largo e claro
    parts.append(band(gid, prof, 0.05, 0.15, label(gid, [('NEVE', 0.016, 'display'), ('FUNDA', 0.011, 'bold'),
                                                            ('---', 0.004, ''), ('vodka de inverno', 0.0055, 'italic'),
                                                            ('destilada 3 vezes', 0.0045, 'serif')],
                                                      (0.95, 0.96, 0.98), (0.12, 0.2, 0.55), (0.7, 0.1, 0.1)),
                      half_angle=1.05))
    parts.append(cap('c_' + gid, 0.0145, 0.244, 0.022, silver, ridges=20))
    return parts


def b_cachaca():
    gid = 'cachaca'
    # alta e clara, tampa amarela, rótulo redondo no peito e faixa embaixo
    prof = [(0, 0), (0.036, 0), (0.038, 0.004), (0.038, 0.19), (0.033, 0.215), (0.022, 0.235), (0.0135, 0.25),
            (0.012, 0.29), (0.013, 0.292)]
    parts = [put(revolve('g_' + gid, prof), glass(gid, (0.92, 0.96, 0.93), 0.04))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.86)), liquid(gid, (0.97, 0.95, 0.86))))
    medal = label(gid, [('47', 0.03, 'display'), ('ENGENHO', 0.008, 'bold'), ('cachaça', 0.006, 'italic')],
                  (0.96, 0.78, 0.15), (0.45, 0.06, 0.05), (0.45, 0.06, 0.05), w=512, h=512, suffix='_medalha')
    parts.append(put(disc('m_' + gid, 0.026, (-0.0395, 0, 0.13)), medal))
    parts.append(band(gid, prof, 0.03, 0.075, label(gid, [('ENGENHO QUARENTA E SETE', 0.008, 'bold'),
                                                             ('aguardente de cana', 0.006, 'italic')],
                                                       (0.97, 0.95, 0.9), (0.45, 0.06, 0.05), (0.85, 0.65, 0.1),
                                                       w=704, h=320), half_angle=1.2))
    parts.append(cap('c_' + gid, 0.0145, 0.29, 0.026, paint('tampa_amarela', (0.95, 0.72, 0.08), 0.35), ridges=24))
    return parts


def b_gin():
    gid = 'gin'
    # vidro verde em gomos (lembra uma coqueteleira), selo vermelho no peito
    prof = [(0, 0), (0.038, 0), (0.041, 0.006)]
    for k in range(4):  # quatro gomos
        h = 0.006 + k * 0.045
        prof += [(0.043, h + 0.01), (0.0435, h + 0.03), (0.041, h + 0.045)]
    prof += [(0.04, 0.19), (0.034, 0.205), (0.022, 0.218), (0.0145, 0.226), (0.013, 0.245), (0.0145, 0.247)]
    parts = [put(revolve('g_' + gid, prof), glass(gid, (0.25, 0.62, 0.32), 0.05))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.85, 0.9)), liquid(gid, (0.92, 0.96, 0.93))))
    parts.append(band(gid, prof, 0.035, 0.12, label(gid, [('JARDIM', 0.012, 'display'), ('PÁLIDO', 0.01, 'bold'),
                                                             ('---', 0.004, ''), ('gin seco de Londres', 0.005, 'italic')],
                                                       (0.94, 0.93, 0.86), (0.08, 0.25, 0.16), (0.6, 0.08, 0.06)),
                      half_angle=0.85))
    seal = label(gid, [('J', 0.04, 'display')], (0.62, 0.06, 0.06), (0.95, 0.85, 0.6), (0.95, 0.85, 0.6),
                 w=256, h=256, suffix='_selo')
    parts.append(put(disc('s_' + gid, 0.014, (-0.0435, 0, 0.152)), seal))
    parts.append(cap('c_' + gid, 0.0155, 0.245, 0.024, metal('tampa_preta', (0.05, 0.05, 0.05), 0.4), ridges=22))
    return parts


def b_ginger_beer():
    gid = 'ginger_beer'
    # lata de 350 ml
    prof = [(0, 0.002), (0.025, 0.002), (0.031, 0.008), (0.033, 0.016), (0.033, 0.108), (0.03, 0.118),
            (0.027, 0.122), (0.0265, 0.124), (0.0255, 0.121), (0, 0.121)]
    body_prof = [(0.0332, 0.016), (0.0332, 0.108)]
    can_print = label(gid, [('GENGIBRE', 0.013, 'display'), ('---', 0.004, ''), ('cerveja de gengibre', 0.006, 'italic'),
                            ('picante · 350 ml', 0.005, 'serif')],
                      (0.1, 0.38, 0.22), (0.96, 0.92, 0.75), (0.96, 0.92, 0.75), w=704, h=512, scale=0.6)
    parts = [put(revolve('k_' + gid, prof), alu)]
    parts.append(put(revolve('p_' + gid, body_prof, SEG), can_print))
    # anel de abrir
    parts.append(put(revolve('a_' + gid, [(0, 0.1215), (0.008, 0.1215), (0.008, 0.123), (0, 0.123)], 16), alu))
    return parts


def b_orange_liqueur():
    gid = 'orange_liqueur'
    # garrafa quadrada âmbar, ombro baixo, tampa de cobre
    prof = [(0, 0), (0.036, 0), (0.038, 0.005), (0.038, 0.15), (0.034, 0.165), (0.022, 0.178), (0.0145, 0.186),
            (0.0135, 0.215), (0.0145, 0.217)]
    sq = square_below(0.172, 6.0)
    parts = [put(revolve('g_' + gid, prof, mod=sq), glass(gid, (0.85, 0.45, 0.15), 0.05))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.85, 0.9), mod=sq), liquid(gid, (0.85, 0.42, 0.08))))
    parts.append(put(quad('r_' + gid, 0.062, 0.075, (-0.0392, 0, 0.085)),
                     label(gid, [('ÂMBAR', 0.013, 'display'), ('de Sevilha', 0.008, 'italic'), ('---', 0.004, ''),
                                 ('licor de laranja', 0.0055, 'serif'), ('triple sec', 0.005, 'bold')],
                           (0.95, 0.88, 0.7), (0.45, 0.16, 0.05), (0.85, 0.45, 0.1))))
    parts.append(cap('c_' + gid, 0.016, 0.214, 0.02, copper, ridges=0))
    return parts


def b_rum():
    gid = 'rum'
    # âmbar, ombro alto e caído, rótulo no gargalo e no corpo, tampa dourada
    prof = [(0, 0), (0.036, 0), (0.038, 0.005), (0.038, 0.18), (0.035, 0.2), (0.027, 0.222), (0.018, 0.24),
            (0.0135, 0.255), (0.0125, 0.295), (0.0135, 0.297)]
    parts = [put(revolve('g_' + gid, prof), glass(gid, (0.6, 0.35, 0.12), 0.05))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.84)), liquid(gid, (0.62, 0.3, 0.06))))
    parts.append(band(gid, prof, 0.05, 0.14, label(gid, [('PORTO', 0.012, 'display'), ('ESCURO', 0.012, 'display'),
                                                            ('---', 0.004, ''), ('rum dourado', 0.006, 'italic'),
                                                            ('1931', 0.005, 'serif')],
                                                      (0.12, 0.08, 0.05), (0.88, 0.72, 0.38), (0.88, 0.72, 0.38)),
                      half_angle=1.0))
    parts.append(band(gid, prof, 0.258, 0.28, label(gid, [('PORTO ESCURO', 0.009, 'bold')], (0.88, 0.72, 0.38),
                                                           (0.12, 0.08, 0.05), (0.12, 0.08, 0.05), w=512, h=160,
                                                           suffix='_gargalo'),
                      half_angle=math.pi * 0.98, name='rg_' + gid))
    parts.append(cap('c_' + gid, 0.0145, 0.295, 0.024, gold, ridges=24))
    return parts


def b_lemon_juice():
    gid = 'lemon_juice'
    # garrafinha de vidro verde-claro com suco verde
    prof = [(0, 0), (0.032, 0), (0.034, 0.005), (0.034, 0.13), (0.03, 0.15), (0.02, 0.168), (0.0145, 0.178),
            (0.0135, 0.2), (0.0145, 0.202)]
    parts = [put(revolve('g_' + gid, prof), glass(gid, (0.8, 0.95, 0.75), 0.05))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.82)), liquid(gid, (0.62, 0.85, 0.18))))
    parts.append(band(gid, prof, 0.045, 0.115, label(gid, [('LIMÃO', 0.014, 'display'), ('---', 0.004, ''),
                                                              ('suco espremido', 0.006, 'italic'),
                                                              ('da fruta', 0.005, 'serif')],
                                                        (0.97, 0.97, 0.9), (0.22, 0.45, 0.1), (0.5, 0.7, 0.15)),
                      half_angle=0.9))
    parts.append(cap('c_' + gid, 0.0155, 0.2, 0.02, paint('tampa_verde', (0.3, 0.6, 0.12), 0.4), ridges=20))
    return parts


def b_tequila():
    gid = 'tequila'
    # alta e transparente, ombro marcado, faixa azul embaixo do rótulo
    prof = [(0, 0), (0.035, 0), (0.037, 0.005), (0.037, 0.2), (0.034, 0.212), (0.022, 0.222), (0.0135, 0.232),
            (0.012, 0.295), (0.0135, 0.297)]
    parts = [put(revolve('g_' + gid, prof), glass(gid, (0.94, 0.97, 0.96), 0.03))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.86)), liquid(gid, (0.97, 0.95, 0.88))))
    parts.append(band(gid, prof, 0.085, 0.16, label(gid, [('SOL DE', 0.009, 'serif'), ('PEDRA', 0.014, 'display'),
                                                             ('---', 0.004, ''), ('tequila prata', 0.0055, 'italic')],
                                                       (0.97, 0.96, 0.92), (0.1, 0.12, 0.35), (0.7, 0.55, 0.2)),
                      half_angle=0.9))
    parts.append(band(gid, prof, 0.045, 0.075, label(gid, [('100% AGAVE AZUL', 0.008, 'bold')], (0.1, 0.14, 0.42),
                                                            (0.95, 0.92, 0.82), (0.95, 0.92, 0.82), w=704, h=256,
                                                            suffix='_faixa'),
                      half_angle=1.1, name='rf_' + gid))
    parts.append(cap('c_' + gid, 0.0145, 0.295, 0.026, silver, ridges=24))
    return parts


def vermouth(gid, tint, liq, title, sub, paper, ink, accent, cap_color):
    # gargalo longo, ombro caído, rótulo escudo largo
    prof = [(0, 0), (0.037, 0), (0.0395, 0.005), (0.0395, 0.165), (0.036, 0.19), (0.027, 0.215), (0.017, 0.24),
            (0.0125, 0.26), (0.0115, 0.3), (0.013, 0.302)]
    parts = [put(revolve('g_' + gid, prof), glass(gid, tint, 0.05))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.8)), liquid(gid, liq)))
    parts.append(band(gid, prof, 0.035, 0.14, label(gid, [('VERMUTE', 0.009, 'serif'), (title, 0.013, 'display'),
                                                             ('---', 0.004, ''), (sub, 0.007, 'italic'),
                                                             ('Turim', 0.005, 'serif')], paper, ink, accent),
                      half_angle=1.05))
    parts.append(band(gid, prof, 0.262, 0.285, label(gid, [(title, 0.009, 'bold')], accent, paper, paper, w=512,
                                                            h=160, suffix='_gargalo'),
                      half_angle=math.pi * 0.98, name='rg_' + gid))
    parts.append(cap('c_' + gid, 0.0135, 0.3, 0.025, metal(f'tampa_{gid}', cap_color, 0.35), ridges=22))
    return parts


def b_dry_vermouth():
    return vermouth('dry_vermouth', (0.35, 0.6, 0.3), (0.92, 0.92, 0.7), 'BRANCO', 'seco',
                    (0.96, 0.95, 0.9), (0.12, 0.12, 0.12), (0.6, 0.08, 0.08), (0.7, 0.1, 0.1))


def b_sweet_vermouth():
    return vermouth('sweet_vermouth', (0.32, 0.08, 0.08), (0.38, 0.05, 0.05), 'NOTURNO', 'rosso',
                    (0.95, 0.92, 0.85), (0.12, 0.08, 0.06), (0.55, 0.06, 0.06), (0.55, 0.06, 0.06))


def b_whisky():
    gid = 'whisky'
    # garrafa quadrada com rótulo inclinado (24°), tampa dourada
    prof = [(0, 0), (0.035, 0), (0.036, 0.004), (0.036, 0.19), (0.032, 0.205), (0.02, 0.217), (0.014, 0.225),
            (0.0135, 0.255), (0.0145, 0.257)]
    sq = square_below(0.21, 8.0)
    parts = [put(revolve('g_' + gid, prof, mod=sq), glass(gid, (0.9, 0.82, 0.7), 0.04))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.85, 0.9), mod=sq), liquid(gid, (0.68, 0.33, 0.07))))
    parts.append(put(quad('r_' + gid, 0.058, 0.068, (-0.0372, 0, 0.105), tilt=math.radians(24)),
                     label(gid, [('CARVALHO', 0.011, 'display'), ('NEGRO', 0.013, 'bold'), ('---', 0.004, ''),
                                 ('whisky escocês · 12 anos', 0.005, 'italic')],
                           (0.1, 0.08, 0.06), (0.88, 0.72, 0.38), (0.88, 0.72, 0.38))))
    parts.append(cap('c_' + gid, 0.0155, 0.255, 0.026, gold, ridges=0))
    return parts


def b_sugar_syrup():
    gid = 'sugar_syrup'
    # garrafa fina de xarope, tampa branca com bico dosador
    prof = [(0, 0), (0.029, 0), (0.031, 0.005), (0.031, 0.2), (0.028, 0.215), (0.019, 0.232), (0.0125, 0.245),
            (0.0115, 0.275), (0.0125, 0.277)]
    parts = [put(revolve('g_' + gid, prof), glass(gid, (0.95, 0.97, 0.95), 0.04))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.78)), liquid(gid, (0.97, 0.95, 0.85))))
    parts.append(band(gid, prof, 0.03, 0.17, label(gid, [('XAROPE', 0.012, 'display'), ('de açúcar', 0.007, 'italic'),
                                                            ('---', 0.004, ''), ('de cana', 0.006, 'serif'),
                                                            ('para coquetéis', 0.005, 'italic')],
                                                      (0.97, 0.96, 0.92), (0.3, 0.2, 0.1), (0.75, 0.55, 0.2), w=448,
                                                      h=800),
                      half_angle=1.0))
    white = paint('tampa_branca', (0.92, 0.9, 0.86), 0.4)
    parts.append(cap('c_' + gid, 0.0135, 0.275, 0.018, white))
    parts.append(put(revolve('b_' + gid, [(0, 0.293), (0.004, 0.293), (0.0035, 0.305), (0, 0.305)], 12), white))
    return parts


def b_soda_water():
    gid = 'soda_water'
    # garrafinha PET 500 ml: plástico azulado, cintura com anéis, tampa preta
    prof = [(0, 0), (0.026, 0), (0.031, 0.008), (0.032, 0.03), (0.0315, 0.11), (0.0325, 0.13), (0.03, 0.16),
            (0.021, 0.185), (0.0135, 0.2), (0.0135, 0.21), (0.016, 0.211), (0.0135, 0.213)]
    rings = flutes(1, 0.0, [])

    def ribs(t, h):
        if 0.035 <= h <= 0.105:
            return 1.0 - 0.03 * (0.5 + 0.5 * math.cos(h * 2 * math.pi / 0.012))
        return rings(t, h)
    parts = [put(revolve('g_' + gid, prof, mod=ribs), glass(gid, (0.75, 0.88, 0.97), 0.08))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.88)), liquid(gid, (0.9, 0.95, 0.98))))
    parts.append(band(gid, prof, 0.11, 0.135, label(gid, [('ÁGUA', 0.012, 'display'), ('com gás · 500 ml', 0.007, 'italic')],
                                                       (0.05, 0.05, 0.06), (0.92, 0.95, 0.98), (0.4, 0.7, 0.95),
                                                       w=704, h=224, scale=0.55),
                      half_angle=math.pi * 0.98))
    parts.append(cap('c_' + gid, 0.0155, 0.212, 0.016, paint('tampa_pet', (0.05, 0.05, 0.06), 0.5), ridges=30))
    return parts


def b_angostura():
    gid = 'angostura'
    # frasquinho de amargo com rótulo de papel maior que a garrafa e tampa amarela (só decoração)
    prof = [(0, 0), (0.026, 0), (0.028, 0.004), (0.028, 0.1), (0.024, 0.112), (0.014, 0.122), (0.011, 0.13),
            (0.011, 0.14), (0.012, 0.141)]
    parts = [put(revolve('g_' + gid, prof), glass(gid, (0.35, 0.18, 0.08), 0.06))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.85)), liquid(gid, (0.3, 0.06, 0.03))))
    parts.append(band(gid, prof, 0.012, 0.118, label(gid, [('AMARGO', 0.011, 'display'), ('aromático', 0.007, 'italic'),
                                                              ('---', 0.004, ''), ('receita de 1824', 0.005, 'serif'),
                                                              ('algumas gotas bastam', 0.0045, 'italic'),
                                                              ('44,7% vol · 100 ml', 0.0045, 'serif')],
                                                        (0.97, 0.96, 0.93), (0.12, 0.1, 0.08), (0.65, 0.1, 0.08),
                                                        w=512, h=704, scale=0.75),
                      half_angle=math.pi * 0.95, offset=0.0035))
    parts.append(cap('c_' + gid, 0.0135, 0.14, 0.022, paint('tampa_amarela_ang', (0.95, 0.75, 0.05), 0.35), ridges=20))
    return parts


def b_licor_cafe():
    gid = 'licor_cafe'
    # garrafa escura de licor de café com rótulo amarelo (só decoração)
    prof = [(0, 0), (0.034, 0), (0.036, 0.005), (0.036, 0.17), (0.032, 0.192), (0.021, 0.21), (0.013, 0.225),
            (0.012, 0.265), (0.013, 0.267)]
    parts = [put(revolve('g_' + gid, prof), glass(gid, (0.15, 0.08, 0.05), 0.05))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.8)), liquid(gid, (0.12, 0.05, 0.02))))
    parts.append(band(gid, prof, 0.035, 0.14, label(gid, [('CAFÉ', 0.016, 'display'), ('DA SERRA', 0.01, 'bold'),
                                                             ('---', 0.004, ''), ('licor de café', 0.006, 'italic')],
                                                       (0.93, 0.75, 0.15), (0.2, 0.08, 0.04), (0.5, 0.08, 0.05)),
                      half_angle=1.0))
    parts.append(cap('c_' + gid, 0.0145, 0.265, 0.024, gold, ridges=22))
    return parts


def b_tonic_water():
    gid = 'tonic_water'
    # garrafinha de vidro verde-clara de água tônica (cliente 11, Gin-tônica; 11/12/2026), tampa de metal
    prof = [(0, 0), (0.027, 0), (0.03, 0.006), (0.03, 0.1), (0.027, 0.122), (0.016, 0.15), (0.012, 0.18),
            (0.012, 0.2), (0.0135, 0.202), (0.012, 0.204)]
    parts = [put(revolve('g_' + gid, prof), glass(gid, (0.78, 0.92, 0.8), 0.05))]
    parts.append(put(revolve('l_' + gid, fill_profile(prof, 0.86)), liquid(gid, (0.93, 0.96, 0.9))))
    parts.append(band(gid, prof, 0.03, 0.095, label(gid, [('TÔNICA', 0.013, 'display'), ('---', 0.004, ''),
                                                            ('água tônica · quinino', 0.006, 'italic'),
                                                            ('200 ml', 0.005, 'serif')],
                                                      (0.96, 0.93, 0.82), (0.1, 0.2, 0.18), (0.85, 0.62, 0.1),
                                                      w=512, h=600, scale=0.9),
                      half_angle=1.1))
    parts.append(cap('c_' + gid, 0.0145, 0.2, 0.012, gold, ridges=21))
    return parts


BUILDERS = [b_rum, b_cachaca, b_whisky, b_tequila, b_gin, b_vodka, b_orange_liqueur, b_campari, b_sweet_vermouth,
            b_dry_vermouth, b_cola, b_soda_water, b_ginger_beer, b_lemon_juice, b_sugar_syrup, b_angostura,
            b_licor_cafe, b_tonic_water]


def join(parts, name):
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = obj.data.name = name
    return obj


bottles = []
for i, build in enumerate(BUILDERS):
    gid = build.__name__[2:]
    print('CONSTRUINDO', gid)
    obj = join(build(), f'garrafa_{gid}')
    obj.location = ((i % 9) * 0.14, (i // 9) * 0.2, 0)
    bottles.append(obj)

# v3 (11/12/2026): + água tônica; a v2 continua em public/models/props/garrafas_v2.glb
lib.export(bottles, os.path.join(OUT, 'garrafas_v3.glb'))


# ------------------------------------------------------------------ folha de conferência
if SHEET:
    scene = bpy.context.scene
    lib.use_gpu()
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 2400, 900
    scene.view_settings.view_transform = 'AgX'
    world = bpy.data.worlds.new('fundo')
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.012, 0.008, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    for i, obj in enumerate(bottles):
        obj.location = (i * 0.1 - (len(bottles) - 1) * 0.05, 0, 0)
        obj.rotation_euler = (0, 0, 0)
    # balcão escuro
    bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0, 0))
    floor = bpy.context.active_object
    lib.assign(floor, lib.principled('balcao_folha', (0.025, 0.012, 0.007), roughness=0.55))
    # luzes quentes como as luminárias do bar
    for x, e in ((-0.5, 60), (0.4, 45)):
        data = bpy.data.lights.new('luz', 'POINT')
        data.energy = e
        data.color = (1.0, 0.72, 0.42)
        data.shadow_soft_size = 0.15
        lo = bpy.data.objects.new('luz', data)
        lo.location = (x, -0.6, 0.8)
        scene.collection.objects.link(lo)
    rim = bpy.data.lights.new('contra', 'AREA')
    rim.energy = 30
    rim.size = 2
    rim.color = (1.0, 0.8, 0.55)
    ro = bpy.data.objects.new('contra', rim)
    ro.location = (0, 0.8, 0.6)
    ro.rotation_euler = (math.radians(-60), 0, 0)
    scene.collection.objects.link(ro)
    cam_data = bpy.data.cameras.new('cam')
    cam_data.lens = 50
    cam = bpy.data.objects.new('cam', cam_data)
    # câmera do lado -X (onde estão os rótulos), um pouco acima
    cam.location = (0, 0, 0)
    scene.collection.objects.link(cam)
    scene.camera = cam
    for obj in bottles:
        obj.rotation_euler.z = 0
    # as garrafas em fila no eixo X; vira cada uma para a câmera em -Y
    for obj in bottles:
        obj.rotation_euler.z = math.radians(90)
    cam.location = (0, -2.2, 0.22)
    cam.rotation_euler = (math.radians(87), 0, 0)
    cam_data.lens = 40
    scene.render.filepath = os.path.join(OUT, 'garrafas_v2_folha.png')
    bpy.ops.render.render(write_still=True)
    print('FOLHA', scene.render.filepath)
print('PRONTO')
