"""Fit waves to Damon or a centre part with a woven fillet to Myrto.
Blender -b --factory-startup --python pipeline/copyist.py
Run with STUDY=<name> for a new editable close-up under out/copyist.
"""
import os
import struct
import sys
import zlib
from math import sin, cos, pi, sqrt
from random import Random
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bake_citizen_light import ROOT, MODEL_DIR, read_mesh

myrto = '--myrto' in sys.argv
character = 'myrto' if myrto else 'copyist'
source = MODEL_DIR / ('hero_woman_hebe.glb' if myrto else 'hero_demosthenes.glb')
parts = {name:(p,n,f) for name,p,n,f in read_mesh(source)}
eye = Vector(parts['mat_eyes'][0].mean(axis=0))
cap, _, tris = parts['mat_hair']
origin = Vector((.008, .014, -.085) if myrto else (.004, .012, -.073))
scalp = BVHTree.FromPolygons([Vector(p)-eye for p in cap],tris.tolist(),all_triangles=True)
rng = Random(40619)
sample = rng.uniform
points, normals, colors, uv, faces = [], [], [], [], []
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.file_preview_type = 'NONE'


def project(point):
    direction = (point-origin).normalized()
    hit = scalp.ray_cast(origin+direction*.23, -direction, .18)[0]
    if hit is None:
        return None
    # The mesh has two overlapping shells and flat faces. Use the outermost
    # intersection and a low-frequency normal for comb direction.
    n = hit-origin
    n.x *= 1.59
    n.y *= 1.12
    return hit, n.normalized()


def tuft(root, n, fringe, bridge=False):
    x,y,z = root
    front = max(0, min(1, (z+.074)/.062))
    crown = max(0, min(1, (y-.044)/.06))
    # Sweep the wave towards the temple, leave a short off-centre part.
    part = max(-1,min(1,(x+.030)/.033))
    flow = Vector((.86*front*part + sample(-.29,.29),
                   -1+sample(-.19,.26)+crown*.6,
                   -.43+.84*crown+front*.30))
    if myrto:
        # Part above the bridge of the nose, comb towards the knot
        # behind the ears. Narrow return waves soften the hairline.
        part = max(-1,min(1,(x-.006)/.014))
        flow = Vector((part*(.87*front+.28*crown)+sample(-.08,.08),
                       -.25+.54*front-.38*crown+sample(-.09,.09),
                       -.95+.62*front))
        if fringe:
            flow = Vector((part*.82,-.23+sample(-.42,.16),-.32))
    if bridge:
        # Continue the sweep off the parting, with a trailing end that
        # curls toward the temple. Do not point the tips at the eyebrows.
        flow=Vector((.78*part+sample(-.12,.18),-.66+sample(-.19,.18),.26))
    flow = (flow-n*flow.dot(n)).normalized()
    lateral = n.cross(flow).normalized()
    length = sample(.030,.057) if not fringe else sample(.012,.036) * (.88 + .26*sin(x*104))
    width = sample(.0031,.0059) if not fringe else sample(.0021,.0045)
    lift = sample(.0036,.0077) * (1+.45*crown) * (.72 if fringe else 1)
    wave = sample(.002,.006)*(-1 if rng.random()<.37 else 1)
    if myrto:
        if not fringe:
            length = sample(.052,.082)
            width = sample(.004,.008)
            lift = sample(.0041,.0072)
        wave *= .62
    phase = sample(-.92,.8)
    if bridge:
        length=sample(.029,.049)
        width=sample(.003,.005)
        wave=sample(.002,.004)
        lift=sample(.005,.009)
    dye = sample(.58,1.15)
    # The main lock is convex. Narrow satellites trace the same guide,
    # splitting away from it at different rates. Endpoints sink into the cap.
    steps = 8
    path = []
    for k in range(steps+1):
        t = k/steps
        bend = wave*sin(phase+4.8*t)*sin(pi*t)
        pt = root+flow*((t-(.16 if fringe else .42))*length)+lateral*bend
        hit = project(pt)
        if hit and (pt-hit[0]).length < .013:
            pt, nn = hit
        else:
            nn = n
            pt -= n*(.004*t*t)
        path.append((pt,nn))
    for i in range(3 if bridge else rng.choice((3,3,4) if myrto else (3,4,4,5))):
        start = len(points)
        w = width if not i else sample(.00022,.00093)
        offset = 0 if not i else sample(-1.1,1.1)
        loose = 0 if not i else sample(-.002,.004)
        bias = 1 if not i else sample(1.06,1.60)
        columns = (-1,-.38,.34,1) if not i else (-1,1)
        count = len(columns)
        for k,(pt,nn) in enumerate(path):
            t = k/steps
            tangent = (path[min(steps,k+1)][0]-path[max(0,k-1)][0]).normalized()
            side = nn.cross(tangent).normalized()
            arch = sin(pi*t)**.81
            radius = w*(.045+.955*sin((.19+.81*t)*pi)**.76)
            center = pt+side*(offset*width*(.42+.64*t)+loose*t*t)
            height = arch*(lift+loose) - (.0032 if not fringe else .0018)
            if i:
                height += (.0032 if myrto else .0023)*arch*(1-offset**2)
            for j,s in enumerate(columns):
                pos = center+side*(s*radius)+nn*(height+.33*radius*(1-s*s))
                points.append(pos)
                normals.append((nn+side*s*(.87 if not i else .41)-tangent*.26*cos(pi*t)).normalized())
                colors.append(dye*bias*(.31+.69*arch)*(.69+.31*(1-s*s)))
                uv.append(((1+s)*.5,t))
                if k and j:
                    v = len(points)-1
                    faces.extend([(v-count-1,v-1,v-count),(v-count,v-1,v)])


# Stratified surface coverage with an independent line of fine temple and
# forehead wisps. The latter extend just across the skin at the cap edge.
for i in range(525):
    y = 1-2*(i+.5)/525
    a = i*2.399963+sample(-.052,.052)
    d = Vector((sin(a)*sqrt(1-y*y), y, cos(a)*sqrt(1-y*y)))
    root = project(origin+d)
    if root:
        tuft(*root,False)
for i in range(48):
    a = -1.47 + (i+sample(0,1))*2.94/48
    for j in range(-10 if myrto else -22,85,2):
        hit = project(Vector((.081*sin(a),j*.001,-.073+.09*cos(a))))
        if hit and hit[0].y > -.022:
            tuft(*hit,True)
            break

# Follow the curved ridgeline from the scalp to the fringe. The original
# uniform sampling left bare patches where this surface curves out of sight.
if not myrto:
    for row in range(6):
        for i in range(21):
            angle=-1.22+(i+sample(.05,.95))*2.40/21
            height=.041+.007*row+.008*cos(angle)+sample(-.003,.003)
            hit=project(Vector((.079*sin(angle),height,-.072+.088*cos(angle))))
            if hit and hit[0].z>-.058:
                tuft(*hit,False,True)

# Fine curls at the temple and part. Sample the fitted cap from outside
# rather than placing a horizontal fringe across the brow. End the tips
# above the lids and let adjacent strands split as they leave the roots.
def wisp(root, n):
    x,y,z = root
    temple = max(0, min(1, (abs(x)-.045)/.022))
    side = 1 if x>-.022 else -1
    flow = Vector((side*(.67+sample(-.20,.34))*(1-temple),
                   -.79+sample(-.14,.24), -.28*temple+.09))
    flow = (flow - n*flow.dot(n)).normalized()
    across = n.cross(flow).normalized()
    drop = min(sample(.010,.027), max(.006, (y-.023+.026*temple)/max(.3,-flow.y)))
    curl = sample(-.003,.003)
    lift = sample(.0021,.0048)
    for strand in range(3):
        split = (strand-1)*sample(.00055,.0016)
        width = sample(.00021,.00044)
        power = sample(.86,1.48)
        for k in range(8):
            t = k/7
            b = sin(pi*t)
            r = width*(.09+.91*sin((.32+.68*t)*pi))
            center = (root + flow*(drop*t)
                      + across*(curl*sin(t*5.4)*t+split*(.09+t))
                      + n*(-.0013+.0031*t+lift*b))
            for edge in [-1,1]:
                points.append(center+across*(edge*r))
                normals.append((n+across*(.23*edge+.18*sin(4.1*t))).normalized())
                colors.append(power*(.47+.53*b))
                uv.append(((edge+1)*.5,t))
            if k:
                v = len(points)-1
                faces.extend([(v-3,v-1,v-2),(v-2,v-1,v)])

if not myrto:
    for i in range(56):
        a = -1.49 + (i+sample(.08,.92))*2.98/56
        for j in range(0,73,2):
            hit = project(Vector((.081*sin(a),j*.001,-.073+.09*cos(a))))
            if hit:
                if hit[0].z > -.067:
                    wisp(*hit)
                break

# Multi-scale contact between adjacent locks. A hair casts less occlusion
# than an opaque surface and the cap already accounts for diffuse shadow.
mesh = BVHTree.FromPolygons(points, faces, all_triangles=True)
for i,(p,n) in enumerate(zip(points,normals)):
    orient = n.to_track_quat('Z','Y')
    blocked = 0
    for k in range(8):
        angle = k*2.399963
        r = sqrt((k+.5)/8)
        v = orient @ Vector((r*cos(angle),r*sin(angle),sqrt(1-r*r)))
        distance = mesh.ray_cast(p+n*.00027, v, .012)[3]
        if distance is not None:
            blocked += 1-distance/.012
    colors[i] *= 1-.078*blocked

# Fit a continuous woven band against the OUTER locks. Each vertical
# section is kept tangent to the head so the temple edge never floats.
ribbon_start = len(points)
if myrto:
    steps = 128
    rows = [-.008,-.0072,-.0064,-.0056,-.0049,-.0043,0,.0043,.0049,.0056,.0064,.0072,.008]
    def section(i,h):
        a = i*2*pi/steps
        return (Vector((.008,.041+.034*cos(a)+.003*sin(2*a)+h,-.082)),
                Vector((sin(a),0,cos(a))))
    def distance(i,h):
        o,d = section(i,h)
        hits = [bvh.ray_cast(o+d*.22,-d,.17)[3] for bvh in (mesh,scalp)]
        return max([.070]+[.22-t for t in hits if t is not None])
    radii = []
    for i in range(steps):
        radii.append([max(distance(i+shift,h) for shift in (-.38,0,.38)) for h in rows])
    for i in range(steps):
        for j,h in enumerate(rows):
            o,d = section(i,h)
            # Envelope the highest few strands, then smooth short spikes.
            r = sum(max(radii[(i+t+s)%steps][k] for s in (-1,0,1)
                        for k in range(max(0,j-2),min(len(rows),j+3))) for t in (-1,0,1))/3
            edge = j in (2,4,8,10)
            row = len(points)
            points.append(o+d*(r+(.0028 if edge else .0021)))
            normals.append((d+Vector((0,.18*cos(i*2*pi/steps)+h*12,0))).normalized())
            colors.append(.89+.06*sin(i*1.73))
            uv.append((i/steps,1 if edge else 0))
            if j:
                other = ribbon_start+((i+1)%steps)*len(rows)+j
                faces.extend([(row-1,other-1,row),(row,other-1,other)])
assert 0 < len(points) < 65536
blob = bytearray(struct.pack('<4sIII', b'CUT1', zlib.crc32(cap.tobytes()),len(points),len(faces)))
for p,n,c,tex in zip(points,normals,colors,uv):
    blob.extend(struct.pack('<3h3b3B', *(round(v*100000) for v in p), *(round(v*127) for v in n),
                            min(255,round(c*128)),*(round(v*255) for v in tex)))
for f in faces:
    blob.extend(struct.pack('<3H',*f))
if myrto:
    blob[:4] = b'CUT2'
    blob.extend(struct.pack('<I',ribbon_start))
print(character,len(points),'vertices',len(faces),'triangles',len(blob),'bytes')
(ROOT/'src/data'/(character+'.bin')).write_bytes(blob)


def blender(p):
    return Vector((p.x,-p.z,p.y))


def portrait():
    label = os.environ.get('STUDY','waves')
    if not label.replace('-','').isalnum():
        raise ValueError('Invalid study label')
    folder = ROOT / 'out' / 'copyist' / label
    folder.mkdir(parents=True,exist_ok=True)
    bpy.ops.import_scene.gltf(filepath=str(source))
    cap_mat = bpy.data.materials['mat_hair']
    cap_mat.node_tree.nodes.clear()
    output = cap_mat.node_tree.nodes.new('ShaderNodeOutputMaterial')
    base = cap_mat.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
    base.inputs['Base Color'].default_value = (.018,.008,.004,1)
    base.inputs['Roughness'].default_value = .78
    cap_mat.node_tree.links.new(base.outputs[0],output.inputs[0])
    data = bpy.data.meshes.new('Combed waves')
    data.from_pydata([blender(p+eye) for p in points],[],faces)
    data.update()
    data.polygons.foreach_set('use_smooth',[True]*len(faces))
    data.normals_split_custom_set_from_vertices([blender(n) for n in normals])
    hair = bpy.data.objects.new('Damon • cropped waves',data)
    scene = bpy.context.scene
    scene.collection.objects.link(hair)
    dye = data.color_attributes.new(name='Umber',type='FLOAT_COLOR',domain='POINT')
    for v,c in zip(dye.data,colors):
        v.color = (.033*c,.016*c,.007*c,1)
    mat = cap_mat.copy()
    mat.name = 'Burnished tips'
    nodes = mat.node_tree.nodes
    pigment = nodes.new('ShaderNodeVertexColor')
    pigment.layer_name = 'Umber'
    mat.node_tree.links.new(pigment.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
    data.materials.append(mat)
    center = blender(eye)
    def point(obj, target):
        obj.rotation_euler = (target-obj.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=center+Vector((.29,-.78,.085)))
    scene.camera = bpy.context.object
    scene.camera.data.lens = 86
    point(scene.camera,center+Vector((0,.035,.007)))
    scene.world = bpy.data.worlds.new('Limestone court')
    scene.world.color = (.31,.36,.44)
    for label,loc,power,size,tone in [('Shade',(-1.1,-1.2,2.6),68,1.65,(1,.86,.74)),
                                       ('Rim',(1.1,.8,2.3),95,.8,(1,.83,.61))]:
        bpy.ops.object.light_add(type='AREA',location=loc)
        light=bpy.context.object
        light.name=label
        light.data.energy=power
        light.data.size=size
        light.data.color=tone
        point(light,center)
    scene.render.engine='CYCLES'
    scene.cycles.samples=12
    scene.cycles.use_denoising=True
    scene.render.resolution_x=720
    scene.render.resolution_y=720
    scene.render.resolution_percentage=100
    scene.render.filepath='//Portrait.png'
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Damon.blend'))
    bpy.ops.render.render(write_still=True)


if '--bake' not in sys.argv and not myrto:
    portrait()
