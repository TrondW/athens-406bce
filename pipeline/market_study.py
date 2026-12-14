"""Fixed-camera Cycles reference for Athens. Run via node pipeline/market-study.mjs."""
import sys
import json
from pathlib import Path
import math
import bpy
import numpy as np
from mathutils import Vector

inputs, output, photo, mode = sys.argv[sys.argv.index('--') + 1:]
draft = mode != 'final'
output = Path(output)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.render.resolution_x, scene.render.resolution_y = 1600, 1000
scene.render.resolution_percentage = 50 if draft else 100
scene.cycles.samples = 6 if draft else 48
scene.cycles.use_denoising = True
scene.cycles.use_adaptive_sampling = False
scene.cycles.seed = 406
scene.cycles.max_bounces = 5
scene.cycles.glossy_bounces = 1
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.world = bpy.data.worlds.new('Open sky')
if not scene.world.node_tree:
    scene.world.use_nodes = True
sky = scene.world.node_tree.nodes['Background']
sky.inputs['Color'].default_value = (.47, .65, 1., 1.)
sky.inputs['Strength'].default_value = .52


def surface(obj, label, roughness, color=None):
    material = bpy.data.materials.new(label)
    if not material.node_tree:
        material.use_nodes = True
    obj.data.materials.append(material)
    tree = material.node_tree
    bsdf = tree.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = roughness
    if color:
        bsdf.inputs['Base Color'].default_value = (*color, 1)
    return tree, bsdf


def import_game(name):
    bpy.ops.wm.ply_import(filepath=str(Path(inputs) / (name + '.ply')), import_colors='SRGB')
    obj = bpy.context.object
    obj.data.validate()
    obj.data.update()
    return obj


stall = import_game('stall')
stall.name = 'Tripods • vendor, baskets and awning'
tree, shader = surface(stall, 'Market • vertex pigment', .77)
pigment = tree.nodes.new('ShaderNodeVertexColor')
pigment.layer_name = stall.data.color_attributes[0].name
pigment.location = (-540, 220)
tree.links.new(pigment.outputs['Color'], shader.inputs['Base Color'])

# Share the thickness variation with the game. The Principled surface
# remains opaque on fruit and reeds. A diffuse transmission lobe only
# opens on leaves and petals. Validate before assigning per-vertex data.
layers = np.fromfile(Path(inputs)/'translucency.bin', dtype='<f4').reshape(-1, 6)
actual = np.empty(3*len(stall.data.vertices), dtype=np.float32)
stall.data.vertices.foreach_get('co', actual)
if len(layers) != len(stall.data.vertices) or not np.allclose(actual.reshape(-1,3), layers[:, :3], atol=3e-5, rtol=0):
    raise ValueError('PLY import changed stall vertex order')
if not 0 < layers[:, 3].max() <= .35 or layers[:, 3].min() < 0:
    raise ValueError('Invalid petal transmission')
attr = stall.data.attributes.new('Petal transmission', 'FLOAT', 'POINT')
attr.data.foreach_set('value', layers[:, 3].copy())
for col, name in [(4, 'Stem phase'), (5, 'Stem travel')]:
    channel = stall.data.attributes.new(name, 'FLOAT', 'POINT')
    channel.data.foreach_set('value', layers[:, col].copy())
weight = tree.nodes.new('ShaderNodeAttribute')
weight.attribute_name = attr.name
weight.location = (40, 530)
sheet = tree.nodes.new('ShaderNodeBsdfTranslucent')
sheet.location = (30, -410)
tree.links.new(pigment.outputs['Color'], sheet.inputs['Color'])
split = tree.nodes.new('ShaderNodeMixShader')
split.location = (360, 190)
tree.links.new(weight.outputs['Fac'], split.inputs[0])
tree.links.new(shader.outputs[0], split.inputs[1])
tree.links.new(sheet.outputs[0], split.inputs[2])
surface_out = tree.nodes.get('Material Output')
surface_out.location = (590, 190)
tree.links.new(split.outputs[0], surface_out.inputs['Surface'])
print('Translucent vertices', np.count_nonzero(layers[:, 3]), flush=True)

jar = import_game('hydria')
jar.name = 'Hydria • The Met 17.230.15'
if not jar.data.uv_layers or abs(jar.dimensions.z - .4249) > .001:
    raise RuntimeError('Missing photo UVs or unexpected hydria scale')
bpy.ops.object.shade_smooth()
tree, shader = surface(jar, 'Black slip • projected museum photograph', .49)
shader.inputs['Specular IOR Level'].default_value = .28
source = tree.nodes.new('ShaderNodeTexImage')
source.location = (-560, 210)
source.image = bpy.data.images.load(photo)
source.image.pack()
tint = tree.nodes.new('ShaderNodeMixRGB')
tint.blend_type = 'MULTIPLY'
tint.inputs[0].default_value = 1.0
tint.inputs[2].default_value = (.484, .332, .246, 1.)
source.location = (-870, 210)
tint.location = (-510, 240)
tree.links.new(source.outputs['Color'], tint.inputs[1])
tree.links.new(tint.outputs[0], shader.inputs['Base Color'])
# Match the game material. Sample untinted red in linear light, allowing
# the painted border and figure silhouettes to survive in the highlights.
channels = tree.nodes.new('ShaderNodeSeparateColor')
channels.location = (-670, -40)
burnish = tree.nodes.new('ShaderNodeMapRange')
burnish.label = 'Burnished slip to reserved clay'
burnish.location = (-325, 35)
burnish.interpolation_type = 'SMOOTHSTEP'
for key, value in [('From Min', .08), ('From Max', .58), ('To Min', .402), ('To Max', .607)]:
    burnish.inputs[key].default_value = value
tree.links.new(source.outputs['Color'], channels.inputs[0])
tree.links.new(channels.outputs['Red'], burnish.inputs['Value'])
tree.links.new(burnish.outputs[0], shader.inputs['Roughness'])
noise = tree.nodes.new('ShaderNodeTexNoise')
noise.location = (-840, -220)
noise.inputs['Scale'].default_value = 75
noise.inputs['Detail'].default_value = 3
pores = tree.nodes.new('ShaderNodeBump')
pores.inputs['Distance'].default_value = .00012
pores.location = (-480,-200)
tree.links.new(noise.outputs['Fac'],pores.inputs['Height'])
tree.links.new(pores.outputs[0],shader.inputs['Normal'])
jar['source'] = 'The Metropolitan Museum of Art, Rogers Fund, 1917. Public domain. https://www.metmuseum.org/art/collection/search/250552'

deck = json.loads((Path(inputs) / 'wood.json').read_text())
wood = import_game('wood')
wood.name = 'Trestle • split boards, pegs and rails'
tree, shader = surface(wood, 'Sun-aged wood • Poly Haven', .8)
pigment = tree.nodes.new('ShaderNodeVertexColor')
pigment.layer_name = wood.data.color_attributes[0].name
pigment.location = (-940, 10)
sources = {}
for index, name in enumerate(('diff','nor_gl','arm')):
    node = tree.nodes.new('ShaderNodeTexImage')
    node.location = (-950, 340-index*450)
    node.image = bpy.data.images.load(str(Path(deck['textures']) / (name+'.jpg')))
    if index:
        node.image.colorspace_settings.name = 'Non-Color'
    node.image.pack()
    sources[name] = node.outputs['Color']
mix = tree.nodes.new('ShaderNodeMixRGB')
mix.blend_type = 'MULTIPLY'
mix.inputs[0].default_value = 1
mix.location = (-530, 320)
tree.links.new(sources['diff'],mix.inputs[1])
tree.links.new(pigment.outputs[0],mix.inputs[2])
tree.links.new(mix.outputs[0],shader.inputs['Base Color'])
normal = tree.nodes.new('ShaderNodeNormalMap')
normal.location = (-520, -190)
normal.inputs['Strength'].default_value = .53
tree.links.new(sources['nor_gl'],normal.inputs['Color'])
tree.links.new(normal.outputs[0],shader.inputs['Normal'])
arm = tree.nodes.new('ShaderNodeSeparateColor')
arm.location = (-490, -540)
tree.links.new(sources['arm'],arm.inputs[0])
tree.links.new(arm.outputs['Green'],shader.inputs['Roughness'])
bpy.ops.object.shade_smooth()


def bake_visibility():
    # Orthonormal hemisphere with cosine weighting. Ignore the deck itself.
    # Only ambient visibility is exported. The sun remains fully dynamic.
    from mathutils.bvhtree import BVHTree
    deps = bpy.context.evaluated_depsgraph_get()
    trees = [BVHTree.FromObject(mesh, deps) for mesh in (jar, stall)]
    w, h = deck['columns'], deck['rows']
    cx, _, cz = deck['center']
    samples, radius = 64, .38
    rays = []
    for i in range(samples):
        t = (i+.5) / samples
        phi = i * math.pi * (3 - math.sqrt(5))
        rays.append(Vector((math.cos(phi)*math.sqrt(t),math.sin(phi)*math.sqrt(t),math.sqrt(1-t))))
    pixels = bytearray()
    for j in range(h):
        for i in range(w):
            origin = (cx + ((i+.5)/w-.5)*deck['w'], -cz - ((j+.5)/h-.5)*deck['d'], .00045)
            weight = 0
            for ray in rays:
                nearest = radius
                for mesh in trees:
                    dist = mesh.ray_cast(origin, ray, nearest)[3]
                    if dist is not None:
                        nearest = dist
                weight += (1-nearest/radius)**1.25
            pixels.append(round(255 * (1 - .95*weight/samples)))
    print('Market visibility',w,h,min(pixels),max(pixels))
    (output/'visibility.bin').write_bytes(pixels)


def bake_transfer():
    from mathutils.bvhtree import BVHTree
    import struct
    # One spatial index for the stall. Analytic wall and ground use the
    # same planes as the reference render, in metres from the hydria.
    points, triangles = [], []
    for obj in (jar, stall, wood):
        start = len(points)
        if obj == wood:
            first_board = len(triangles)
        points.extend(v.co.copy() for v in obj.data.vertices)
        triangles.extend(tuple(start+i for i in t.vertices) for t in obj.data.loop_triangles)
    mesh = BVHTree.FromPolygons(points, triangles, all_triangles=True)
    samples = (Path(inputs)/'samples.bin').read_bytes()
    if samples[:4] != b'SKY2':
        raise ValueError('Expected the jar, flowers, wood and two baskets')
    sizes = struct.unpack_from('<5I', samples, 4)
    sheet = None
    if mode == 'undersides':
        raw = (Path(inputs)/'sheet.bin').read_bytes()
        sheet = raw[12:]
        if raw[:4] != b'BCK1' or len(sheet) != sizes[1] or struct.unpack_from('<I',raw,4)[0] != sizes[1]:
            raise ValueError('Invalid garden mask')
        result = bytearray(raw[:12])
    else:
        result = bytearray(samples[:24])
    probes = struct.iter_unpack('<6f', samples[24:])
    for group, count in enumerate(sizes):
        if sheet is not None and group != 1:
            for _ in range(count):
                next(probes)
            continue
        rays = []
        budget = (96, 40, 48, 40, 40)[group]
        for i in range(budget):
            t = (i+.5) / budget
            phi = i*math.pi*(3-math.sqrt(5))
            rays.append(Vector((math.cos(phi)*math.sqrt(t),math.sin(phi)*math.sqrt(t),math.sqrt(1-t))))
        for vertex in range(count):
            x,y,z,nx,ny,nz = next(probes)
            if sheet is not None and not sheet[vertex]:
                result.extend((0,0,0,0))
                continue
            normal = Vector((nx,ny,nz))
            if normal.length < .001:
                normal = Vector((0,0,1))
            if sheet is not None:
                normal.negate()
            basis = normal.to_track_quat('Z','Y')
            origin = Vector((x,y,z)) + .00024*normal
            sums = [0,0,0,0]
            for ray in rays:
                d = basis @ ray
                paving = (-.91-z)/d.z if d.z < -.00001 and z > -.91 else 1e6
                wall = (1.88-x)/d.x if d.x > .00001 else 1e6
                distance = min(paving, wall, 12)
                face = mesh.ray_cast(origin, d, distance)[2]
                if face is None:
                    sums[1 if distance==paving else 2 if distance==wall else 0] += 1
                elif face >= first_board:
                    sums[3] += 1
            result.extend(round(255*v/budget) for v in sums)
        print('Traced',count,'samples at',budget,'rays per vertex',flush=True)
    dest = 'reverse.bin' if sheet is not None else 'transfer.bin'
    (output/dest).write_bytes(result)


if mode == 'bake':
    bake_visibility()
if mode in ('bake','undersides'):
    bake_transfer()

# Keep the boundary planes used for transfer tracing. The packed materials
# provide texture and normal cues at the same physical scale for both renders.
def plane(label, location, rotation, asset, scale):
    bpy.ops.mesh.primitive_plane_add(size=56, location=location, rotation=rotation)
    obj = bpy.context.object
    obj.name = label
    tree, shader = surface(obj, label, .86)
    tex = tree.nodes.new('ShaderNodeTexCoord')
    tex.location = (-1430, 120)
    mapping = tree.nodes.new('ShaderNodeVectorMath')
    mapping.operation = 'SCALE'
    mapping.location = (-1180, 120)
    mapping.inputs['Scale'].default_value = 56/scale
    tree.links.new(tex.outputs['UV'], mapping.inputs[0])
    normal = tree.nodes.new('ShaderNodeNormalMap')
    normal.location = (-480, -90)
    normal.inputs['Strength'].default_value = .48
    tree.links.new(normal.outputs[0], shader.inputs['Normal'])
    for i, name in enumerate(('diff','nor_gl')):
        node = tree.nodes.new('ShaderNodeTexImage')
        node.location = (-820, 300-i*395)
        node.image = bpy.data.images.load(str(Path(deck['textures']).parent/asset/(name+'.jpg')))
        if i:
            node.image.colorspace_settings.name = 'Non-Color'
        node.image.pack()
        tree.links.new(mapping.outputs[0],node.inputs['Vector'])
        tree.links.new(node.outputs['Color'],normal.inputs['Color'] if i else shader.inputs['Base Color'])


plane('Proxy • limestone street', (0, 0, -.91), (0, 0, 0), 'cobblestone_floor_02', 2.5)
plane('Proxy • limewashed wall', (1.88, 0, 0), (0, -math.pi/2, 0), 'plaster_stone_wall_01', 3.9)
bpy.ops.object.light_add(type='SUN', location=(-2, 3, 4))
sun = bpy.context.object
sun.name = 'Slanting sunlight'

sun.data.energy = 8.0
sun.data.angle = math.radians(1.5)
sun.data.color = (1, .865, .68)

def z_up(position):
    x, y, z = position
    return Vector((x, -z, y))


pose = json.loads((Path(inputs) / 'camera.json').read_text())
sun.rotation_euler = (-z_up(pose['sun'])).to_track_quat('-Z', 'Y').to_euler()
scene['localSolarHour'] = pose['localSolarHour']
scene['supportHeights'] = pose.get('measured', 'level ground')
bpy.ops.object.camera_add(location=z_up(pose['eye']))
camera = bpy.context.object
camera.name = 'Market • close study'
target = z_up(pose['target'])
camera.rotation_euler = (target - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.lens = pose['lens']
camera.data.sensor_width = pose['sensor']
camera.data.dof.use_dof = True
camera.data.dof.focus_distance = (Vector((0, 0, .22)) - camera.location).length - .08
camera.data.dof.aperture_fstop = 4.5
scene.camera = camera
scene['study'] = 'Same camera, sky, sun and materials. Change Cycles diffuse bounces between 0 and 3. Flat street and wall are proxies. No game post-processing.'
for bounces, name in [(0, 'direct'), (3, 'bounce')]:
    scene.cycles.diffuse_bounces = bounces
    scene.render.filepath = str(output / (name + '.png'))
    bpy.ops.render.render(write_still=True)
if not draft:
    scene.render.filepath = '//bounce.png'
    # This background process only writes into the study directory.
    bpy.context.preferences.filepaths.file_preview_type = 'NONE'
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                area.spaces.active.region_3d.view_perspective = 'CAMERA'
                area.spaces.active.overlay.show_overlays = False
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'Athens-Market.blend'), compress=True)
