import math, os, sys, bpy
args = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = args[0], args[1]
PEOPLE = ['executivo', 'turista_em_pe', 'aposentado_em_pe', 'festeira', 'cavalheiro', 'universitario_em_pe', 'detetive', 'encharcado', 'alongado']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
for i, key in enumerate(PEOPLE):
    before = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, f'mascara_{key}.glb'))
    for o in scene.objects:
        if o not in before and o.parent is None:
            o.location.x += (i - (len(PEOPLE) - 1) / 2) * 0.78
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'METAL'; prefs.get_devices()
    for d in prefs.devices: d.use = True
    scene.cycles.device = 'GPU'
except Exception: pass
scene.cycles.samples = 64; scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 3000, 1100
scene.view_settings.view_transform = 'AgX'
w = bpy.data.worlds.new('f'); scene.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.03, 0.015, 0.01, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 0.7
bpy.ops.mesh.primitive_plane_add(size=20)
m = bpy.data.materials.new('chao'); m.use_nodes = True
m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.03, 0.015, 0.009, 1)
m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.5
bpy.context.active_object.data.materials.append(m)
for x in (-2.6, 0, 2.6):
    d = bpy.data.lights.new('l', 'POINT'); d.energy = 650; d.color = (1, .7, .4); d.shadow_soft_size = .4
    o = bpy.data.objects.new('l', d); o.location = (x, 2.4, 2.6); scene.collection.objects.link(o)
r = bpy.data.lights.new('r', 'AREA'); r.energy = 250; r.size = 6; r.color = (1, .75, .5)
ro = bpy.data.objects.new('r', r); ro.location = (0, -2.5, 2.2); ro.rotation_euler = (math.radians(55), 0, 0); scene.collection.objects.link(ro)
c = bpy.data.cameras.new('c'); c.lens = 32
co = bpy.data.objects.new('c', c); co.location = (0, 7.2, 1.0); co.rotation_euler = (math.radians(89), 0, math.radians(180))
scene.collection.objects.link(co); scene.camera = co
scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('ELENCO', OUT)
