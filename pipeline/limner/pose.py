"""Models for the painters. A body is set in a pose, its dress is laid in pleats
and falls while it moves (Blender cloth), and the result is saved for ink.py.

    Blender -b --factory-startup -P pipeline/limner/pose.py -- OUT NAME ...

Metres, z up, a figure faces -y, its left hand is at +x. Poses: poses.py.
Bodies: Microsoft Rocketbox (MIT). Dress patterns: pipeline/greek_dress.py.
"""
import math, os, sys, time
from pathlib import Path
import bpy
import numpy as np
from mathutils import Matrix, Vector
HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent), str(HERE)]
import greek_dress as G
from poses import poses

FRAMES = 34
smooth = G.smooth


def aim(az, el):
    """Direction: az 0 forward, 90 to the figure's left, 180 back; el 90 up, -90 down."""
    a, e = math.radians(az), math.radians(el)
    return Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))


TIP = {'Bip01 L Thigh': 'Bip01 L Calf', 'Bip01 R Thigh': 'Bip01 R Calf', 'Bip01 L Calf': 'Bip01 L Foot', 'Bip01 R Calf': 'Bip01 R Foot',
       'Bip01 L Foot': 'Bip01 L Toe0', 'Bip01 R Foot': 'Bip01 R Toe0', 'Bip01 L UpperArm': 'Bip01 L Forearm', 'Bip01 R UpperArm': 'Bip01 R Forearm',
       'Bip01 L Forearm': 'Bip01 L Hand', 'Bip01 R Forearm': 'Bip01 R Hand', 'Bip01 L Hand': 'Bip01 L Finger2', 'Bip01 R Hand': 'Bip01 R Finger2',
       'Bip01 L Clavicle': 'Bip01 L UpperArm', 'Bip01 R Clavicle': 'Bip01 R UpperArm'}


def turn(b, name, R):
    """Rotate a bone, and all that hangs from it, about its own head by the world rotation R."""
    p = b.arm.pose.bones[name]
    W = b.arm.matrix_world
    M = W @ p.matrix
    h = M.translation.copy()
    p.matrix = W.inverted() @ (Matrix.Translation(h) @ R.to_4x4() @ Matrix.Translation(-h) @ M)
    bpy.context.view_layer.update()


def head_of(b, name):
    return b.arm.matrix_world @ b.arm.pose.bones[name].head


def set_pose(b, s):
    """`s`: yaw of the pelvis, lean/side/twist of the spine, and directions for the limbs."""
    rot = lambda deg, axis: Matrix.Rotation(math.radians(deg), 3, axis)
    turn(b, 'Bip01 Pelvis', rot(s.get('pelvis', 0), 'Z') @ rot(s.get('tilt', 0), 'X') @ rot(s.get('roll', 0), 'Y'))
    # Each vertebra takes its share: forward lean, side lean, turn.
    f, l, t = s.get('spine', (0, 0, 0))
    for n in ('Bip01 Spine', 'Bip01 Spine1', 'Bip01 Spine2'):
        turn(b, n, rot(t / 3, 'Z') @ rot(f / 3, 'X') @ rot(-l / 3, 'Y'))
        if n == 'Bip01 Spine':                       # the legs hang from this bone in the rig
            for k in ('L', 'R'):
                turn(b, f'Bip01 {k} Thigh', (rot(t / 3, 'Z') @ rot(f / 3, 'X') @ rot(-l / 3, 'Y')).inverted())
    y, p, r = s.get('head', (0, 0, 0))               # turn, nod, tip
    turn(b, 'Bip01 Neck', rot(y * .35, 'Z') @ rot(p * .4, 'X') @ rot(r * .4, 'Y'))
    turn(b, 'Bip01 Head', rot(y * .65, 'Z') @ rot(p * .6, 'X') @ rot(r * .6, 'Y'))
    for k in ('L', 'R'):
        for part in ('Clavicle', 'Thigh', 'Calf', 'Foot', 'UpperArm', 'Forearm', 'Hand'):
            d = s.get(k + ' ' + part)
            if d is None:
                continue
            n = f'Bip01 {k} {part}'
            now = (head_of(b, TIP[n]) - head_of(b, n)).normalized()
            turn(b, n, now.rotation_difference(aim(*d[:2])).to_matrix())
            if len(d) > 2:                           # roll about the limb's own axis
                turn(b, n, Matrix.Rotation(math.radians(d[2]), 3, aim(*d[:2])))
        curl = s.get(k + ' curl', 18)
        w = head_of(b, f'Bip01 {k} Hand')
        a, z = head_of(b, f'Bip01 {k} Finger1') - w, head_of(b, f'Bip01 {k} Finger4') - w
        axis = (z - a).normalized() * (1 if k == 'L' else -1)
        for i in range(1, 5):
            for j, q in (('', 1), ('1', 1.1), ('2', .8)):
                turn(b, f'Bip01 {k} Finger{i}{j}', Matrix.Rotation(math.radians(curl * q), 3, axis))
        if curl > 40:
            n = a.cross(z).normalized() * (1 if k == 'L' else -1)
            for j, q in (('', 14), ('1', 30), ('2', 34)):
                turn(b, f'Bip01 {k} Finger0{j}', Matrix.Rotation(math.radians(q), 3, (a + z).normalized() * (1 if k == 'L' else -1)))


def drop_feet(b, sink=0.):
    """Stand the lowest point of the body on the ground."""
    z = G.grab(b.mesh)
    W = np.array(b.mesh.matrix_world)
    z = (z @ W[:3, :3].T + W[:3, 3])[:, 2].min()
    p = b.arm.pose.bones['Bip01 Pelvis']
    M = b.arm.matrix_world @ p.matrix
    p.matrix = b.arm.matrix_world.inverted() @ (Matrix.Translation((0, 0, -z - sink)) @ M)
    bpy.context.view_layer.update()


def key(b, frame):
    for p in b.arm.pose.bones:
        p.rotation_mode = 'QUATERNION'
        p.keyframe_insert('rotation_quaternion', frame=frame)
        if p.name.endswith('Pelvis'):
            p.keyframe_insert('location', frame=frame)


def wind(s):
    if not s.get('wind'):
        return
    az, el, force = s['wind']
    bpy.ops.object.effector_add(type='WIND', location=(0, 0, 1))
    o = bpy.context.object
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(aim(az, el))
    o.field.strength, o.field.noise, o.field.flow = force, 1.2, .6


def sheet(b, s):
    """A cloak: a rectangle of wool, gathered along the shoulders or over an arm, free below."""
    n, m, w, h = 92, 72, s.get('w', 1.5), s.get('h', 1.05)
    P = np.zeros((m, n, 3)); pin = np.zeros((m, n))
    line = [np.array(q, float) for q in s['line']]     # fixed line in the resting pose: [x, y, z] points
    seg = np.concatenate([[0], np.cumsum([np.linalg.norm(q - p) for p, q in zip(line, line[1:])])])
    u = np.linspace(0, 1, n)
    top = np.stack([np.interp(u * seg[-1], seg, [q[i] for q in line]) for i in range(3)], 1)
    fold = np.sin(u * s.get('pleats', 9) * 2 * np.pi)
    away = np.array(s.get('out', (0, 1, 0)), float)
    for i in range(m):
        t = i / (m - 1)
        spread = 1 + (w / max(seg[-1], .2) - 1) * min(1, t * s.get('open', 1.0))
        c = top.mean(0)
        q = c + (top - c) * np.array([spread, spread, 1])
        P[i] = q + away * (.03 + .06 * t + .030 * fold[:, None] * min(1, .25 + t * 2)) + np.array([0, 0, -h * t])
    pin[0] = 1; pin[1] = .9
    me = bpy.data.meshes.new('cloak')
    i = np.arange(n * m).reshape(m, n)
    q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    me.from_pydata(P.reshape(-1, 3).tolist(), [], q.tolist())
    ob = bpy.data.objects.new('cloak', me)
    bpy.context.collection.objects.link(ob)
    vg = ob.vertex_groups.new(name='PIN')
    for j, v in enumerate(pin.ravel()):
        if v:
            vg.add([j], float(v), 'REPLACE')
    for bone in ([s['bone']] if isinstance(s['bone'], str) else s['bone']):
        g = ob.vertex_groups.new(name=bone)
        others = s['bone'] if not isinstance(s['bone'], str) else [bone]
        for j in range(n * m):
            x = P.reshape(-1, 3)[j, 0]
            if len(others) == 1:
                k = 1.
            else:
                a = smooth(-.12, .12, x)
                k = a if ' L ' in bone else 1 - a
            g.add([j], float(k), 'REPLACE')
    a = ob.modifiers.new('rig', 'ARMATURE'); a.object = b.arm
    uv = np.stack([np.tile(u, m), np.repeat(np.linspace(0, 1, m), n)], 1)
    ob['layered'], ob['bend'] = False, s.get('bend', 1.2)
    return ob, uv, q


def stock(ob, b, last):
    G.START = 1
    return G.simulate(b, ob, last)


def run(name, out):
    s = poses[name]
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = 30
    g = {**G.GARMENTS[s.get('dress', 'tunic')], **s.get('cut', {})}
    G.GARMENTS['now'] = g
    b = G.Body(g['body'])
    bind = b.v.copy()
    names = b.names
    ob, W = G.build(b, 'now' if s.get('dress') != 'himation' else 'himation')
    gb = np.array([v.co for v in ob.data.vertices])
    gq = np.array([G.four(p.vertices[:]) for p in ob.data.polygons]); gm = np.array([p.material_index for p in ob.data.polygons])
    cloths = [(ob, None, None)]
    if 'cloak' in s:
        cloths.append(sheet(b, s['cloak']))
    # From the resting stance into the pose, then hold, or go on moving so that the cloth trails.
    key(b, 1)
    set_pose(b, s)
    drop_feet(b, s.get('sink', 0))
    key(b, FRAMES)
    last = FRAMES + s.get('hold', 22)
    v = s.get('run', 0)
    if v:
        b.arm.animation_data_create()
        for f, d in ((1, v * (last - 1) / 30), (last, 0)):
            b.arm.location.y = d
            b.arm.keyframe_insert('location', index=1, frame=f)
        act = b.arm.animation_data.action
        for c in G.curves(act):
            if c.data_path == 'location':
                for k in c.keyframe_points:
                    k.interpolation = 'LINEAR'
    wind(s)
    for o, *_ in cloths:
        G.START = 1
        G.simulate(b, o, last)
        o.modifiers['cloth'].settings.air_damping = s.get('air', 1.6)
    sc.frame_start, sc.frame_end = 1, last
    for f in range(1, last + 1):
        sc.frame_set(f)
    # The body, smoothed twice, carrying its resting shape for the painter's patterns.
    me = b.mesh.data
    body = G.grab(b.mesh)
    M = np.array(b.mesh.matrix_world)
    body = body @ M[:3, :3].T + M[:3, 3]
    faces = [tuple(p.vertices[:]) for p in me.polygons]
    mat = np.array([p.material_index for p in me.polygons])
    joints = {n: np.array(head_of(b, n)) for n in ('Bip01 L Hand', 'Bip01 R Hand', 'Bip01 L Finger2', 'Bip01 R Finger2', 'Bip01 L Forearm', 'Bip01 R Forearm', 'Bip01 Head', 'Bip01 Neck', 'Bip01 Pelvis', 'Bip01 Spine2', 'Bip01 L Foot', 'Bip01 R Foot', 'Bip01 L Finger1', 'Bip01 R Finger1', 'Bip01 L Finger4', 'Bip01 R Finger4')}
    A = np.array(b.arm.matrix_world)
    p = b.arm.pose.bones['Bip01 Head']
    skull = A @ np.array(p.matrix) @ np.linalg.inv(np.array(b.arm.data.bones['Bip01 Head'].matrix_local)) @ np.linalg.inv(np.array(b.arm.matrix_world.to_3x3().to_4x4() if v else A))
    data = dict(body=body, bind=bind, faces=np.array([list(f) + [f[-1]] * (4 - len(f)) for f in faces]), mat=mat, weights=b.w.astype(np.float32), names=np.array(names), skull=skull,
                dress=G.grab(ob), dress_bind=gb, dress_faces=gq, dress_mat=gm, joints=np.array(list(joints.values())), joint_names=np.array(list(joints)))
    if len(cloths) > 1:
        data.update(cloak=G.grab(cloths[1][0]), cloak_uv=cloths[1][1], cloak_faces=cloths[1][2])
    np.savez_compressed(f'{out}/{name}.npz', **data)
    print(f'POSE {name} {time.time()-t0:.0f} s  dress z {data["dress"][:,2].min():.2f}..{data["dress"][:,2].max():.2f} width {np.ptp(data["dress"][:,1]):.2f}', flush=True)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    os.makedirs(a[0], exist_ok=True)
    for n in (a[1:] if a[1:] != ['all'] else list(poses)):
        if n.startswith('+') and os.path.exists(f'{a[0]}/{n[1:]}.npz'):
            continue
        try:
            run(n.lstrip('+'), a[0])
        except Exception as e:
            import traceback; traceback.print_exc()
