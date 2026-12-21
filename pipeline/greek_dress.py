"""Greek dress for the converted Rocketbox bodies: modelled pleats, simulated over real motion.

Run one garment:  Blender -b --factory-startup -P pipeline/greek_dress.py -- tunic walk [preview.png]
Coordinates are metres, z up, the body faces -y. Shoulders and belt follow the body, the rest is cloth.
"""
import bpy, glob, math, os, sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = ROOT + '/external_assets/rocketbox/Assets/'
TMP = ROOT + '/out/dress/'
ARMS = ('UpperArm', 'Forearm', 'Hand', 'Finger')
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
GARMENTS = {
    # belt and hem heights, armpit row, column and pleat counts, fullness at the hem
    'tunic': dict(body='Sports_Male_01', sex='m', hem=.56, belt=1.09, pit=1.27, cols=216, pleats=27, flare=.055, amp=.016, step=.021,
                  neck=(1.40, 1.465), strap=(.085, .175), colour=(.62, .53, .40)),
    # Belted over the overfold. The skirt is a second layer that starts under the belt.
    'peplos': dict(body='Sports_Female_01', sex='f', hem=.91, belt=1.12, pit=1.235, cols=192, pleats=22, flare=.062, amp=.015, step=.021, layered=True, bend=.6, weight=1.9, air=7,
                   neck=(1.352, 1.40), strap=(.07, .143), colour=(.50, .20, .13),
                   skirt=dict(hem=.065, belt=1.10, cols=192, pleats=24, flare=.02, amp=.017, step=.029, tuck=.022)),
    # Worn without a tunic, right shoulder bare, the end thrown over the left shoulder.
    'himation': dict(body='Sports_Male_01', sex='m', hem=.20, belt=None, pit=1.17, cols=192, pleats=13, flare=.045, amp=.015, step=.024, bend=14, weight=1.35, air=3,
                     strap=(.075, .19), colour=(.66, .60, .49)),
}
CLIPS = {'walk': '{}_walk_neutral_01', 'stand': '{}_idle_neutral_01', 'sit': 'm_sit_chair_idle_neutral_01'}


def load(path):
    old = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path)
    new = [o for o in bpy.data.objects if o not in old]
    return next(o for o in new if o.type == 'ARMATURE'), [o for o in new if o.type == 'MESH']


def curves(action):
    return [f for l in action.layers for s in l.strips for b in s.channelbags for f in b.fcurves]


class Body:
    def __init__(self, name):
        self.arm, meshes = load(f'{SRC}Avatars/Professions/{name}/Export/{name}.fbx')
        self.arm.animation_data_clear()
        self.mesh = meshes[0]
        me, W = self.mesh.data, self.mesh.matrix_world
        self.names = [g.name for g in self.mesh.vertex_groups]
        self.v = np.array([W @ v.co for v in me.vertices])
        self.w = np.zeros((len(self.v), len(self.names)))
        for v in me.vertices:
            for g in v.groups:
                self.w[v.index, g.group] = g.weight
        arm = [i for i, n in enumerate(self.names) if any(a in n for a in ARMS)]
        self.isarm = self.w[:, arm].sum(1) > .55
        self.core = BVHTree.FromPolygons([Vector(p) for p in self.v], [p.vertices[:] for p in me.polygons if not self.isarm[list(p.vertices)].any()])

        head = [i for i, n in enumerate(self.names) if 'Head' in n or 'Neck' in n]
        high = self.isarm | (self.w[:, head].sum(1) > .5)
        self.torso = BVHTree.FromPolygons([Vector(p) for p in self.v], [p.vertices[:] for p in me.polygons if not high[list(p.vertices)].any()])

    def radius(self, z, angle, slab=.03):
        """Convex outline of the torso or both legs at height z, as a polar function about (0, centre)."""
        p = self.v[(~self.isarm) & (abs(self.v[:, 2] - z) < slab)][:, :2]
        cy = (p[:, 1].min() + p[:, 1].max()) / 2
        d = np.stack([np.sin(angle), -np.cos(angle)], 1)
        n = np.stack([np.sin(np.linspace(0, 2 * np.pi, 720, False)), -np.cos(np.linspace(0, 2 * np.pi, 720, False))], 1)
        support = (n @ (p - [0, cy]).T).max(1)
        c = d @ n.T
        return np.where(c > .05, support / np.maximum(c, .05), 9).min(1), cy


def pleats(g, a):
    rng = np.random.default_rng(406)
    wobble = sum(rng.uniform(.15, .5) * np.sin(k * a + rng.uniform(0, 6.28)) for k in (2, 3, 5, 7))
    wave = (np.abs(np.sin((2 * (g['pleats'] // 2) * a + wobble) / 2)) ** .7) * 2 - 1.1
    return wave * (1 + .35 * np.sin(3 * a + 1) + .25 * np.sin(5 * a + 4))


def diagonal(x, z, a):
    """Cloak folds run from the right calf up to the left shoulder, front and back."""
    slope = .25 + .75 * smooth(.45, 1.25, z)
    q = 30 * (z - slope * x) + 1.3 * np.sin(2 * a + 1) + .9 * np.sin(3 * a)
    return (np.abs(np.sin(q / 2)) ** .75) * 2 - 1.1


def below(b, g, a, wave, top, cloak=False):
    """Rows from the hem to the waist. A skirt hangs from the widest part above it."""
    zs = np.linspace(g['hem'], top, round((top - g['hem']) / g['step']) + 1)
    rows, hip = [], None
    for z in zs[::-1]:
        r, cy = b.radius(max(z, .16), a)
        hip = (r, cy) if hip is None else (np.maximum(r, hip[0]), hip[1] * .9 + cy * .1)
        t = (top - z) / (top - g['hem'])
        if cloak:
            w = diagonal(np.sin(a) * hip[0], z, a)
            rr = hip[0] + .014 + g['flare'] * t + g['amp'] * (w * (1 - .5 * t) + wave * .9 * t)
        else:
            rr = hip[0] + .006 + (.03 - g.get('tuck', 0)) * smooth(0, .15, t) + g['flare'] * t + (.004 + g['amp'] * smooth(0, .5, t) * (1 + .5 * t)) * wave
        rows.append(np.stack([np.sin(a) * rr, hip[1] - np.cos(a) * rr, np.full(len(a), z)], 1))
    return rows[::-1]


def panel_rows(b, a, base, top, wave, count, gap, fold=.004):
    rows = []
    for k in range(1, count + 1):
        t = k / count
        p = base * (1 - t) + top * t
        if wave is None:
            wave = lambda q: diagonal(q[:, 0], q[:, 2], a)
        w = wave(p) if callable(wave) else wave
        for i in range(len(a)):
            front = -1 if np.cos(a[i]) > 0 else 1
            hit = b.torso.ray_cast(Vector((p[i, 0], front, p[i, 2])), Vector((0, -front, 0)))[0]
            if hit and (hit.y - p[i, 1]) * front > -gap:
                p[i, 1] = hit.y + front * (gap + fold * (w[i] + 1) * (1 - t ** 3))
        rows.append(p)
    return rows


def grid(P, keep, closed, row, uvx, uvy, mat=0):
    R, N = keep.shape
    idx = -np.ones((R, N), int)
    idx[keep] = np.arange(keep.sum())
    F, U = [], []
    for r in range(R - 1):
        for c in range(N if closed else N - 1):
            d = (c + 1) % N
            if keep[r, c] and keep[r, d] and keep[r + 1, c] and keep[r + 1, d]:
                F.append((idx[r, c], idx[r, d], idx[r + 1, d], idx[r + 1, c]))
                U.append([(uvx[c], uvy[r]), (uvx[c + 1], uvy[r]), (uvx[c + 1], uvy[r + 1]), (uvx[c], uvy[r + 1])])
    rc = np.argwhere(keep)
    return dict(P=P[keep], F=F, U=U, pin=row[keep], mat=mat, rc=rc)


def lengths(P, mid):
    ring = np.vstack([P[mid], P[mid][:1]])
    return (np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))]),
            np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, 0], axis=0), axis=1))]))


def bodice(b, g):
    """A tube pinned on both shoulders and gathered by the belt."""
    N = g['cols']
    a = np.arange(N) / N * 2 * np.pi
    wave = pleats(g, a)
    rows = below(b, g, a, wave, g['belt'])
    belt = len(rows) - 1
    for z in np.linspace(g['belt'], g['pit'], max(5, round((g['pit'] - g['belt']) / g['step']) + 1))[1:]:
        r, cy = b.radius(z, a)
        t = (z - g['belt']) / (g['pit'] - g['belt'])
        rr = r + .014 + .032 * math.sin(math.pi * min(1, t * 1.25 + .12)) + (.004 + .007 * math.sin(math.pi * min(1, t + .15))) * wave
        rows.append(np.stack([np.sin(a) * rr, cy - np.cos(a) * rr, np.full(N, z)], 1))
    pit = len(rows) - 1
    s, side, (n0, n1) = np.sin(a), np.abs(np.sin(a)), g['strap']
    top = np.zeros((N, 3))
    ridge = self_ridge(b, n0)
    for i in range(N):
        front = np.cos(a[i]) > 0
        if side[i] < .42:
            x, neck = s[i] / .42 * n0, g['neck'][0 if front else 1]
            z = neck + (ridge[2] - neck) * (side[i] / .42) ** 2.2
            y = b.torso.ray_cast(Vector((x, -1 if front else 1, z)), Vector((0, 1 if front else -1, 0)))[0]
            top[i] = (x, (y.y if y else ridge[1]) + (-.012 if front else .012), z)
        else:
            top[i] = self_ridge(b, math.copysign(n0 + (n1 - n0) * (side[i] - .42) / .58, s[i]))
    rows += panel_rows(b, a, rows[-1], top, wave, 11, .012)
    P = np.array(rows)
    R = len(P)
    keep = np.ones((R, N), bool)
    keep[pit + 2:, side > .955] = False
    r = np.arange(R)[:, None] * np.ones((1, N))
    pin = np.maximum(r == belt, smooth(R - 4, R - 1.5, r) * (side > .40))
    weld = [(R - 1, c) for c in range(N) if keep[R - 1, c] and side[c] >= .42]
    return [dict(grid(P, keep, True, pin, *lengths(P, belt - 6)), weld=weld), cord(b, g['belt'], .013)]


def cord(b, z, gap):
    """A narrow woven belt, tied close over the gathers."""
    N = 72
    a = np.arange(N) / N * 2 * np.pi
    r, cy = b.radius(z, a)
    P = []
    for h, o in ((-.011, 0), (-.009, .005), (0, .007), (.009, .005), (.011, 0)):
        rr = r + gap + o
        P.append(np.stack([np.sin(a) * rr, cy - np.cos(a) * rr, z + h + .004 * np.sin(2 * a)], 1))
    P = np.array(P)
    return grid(P, np.ones(P.shape[:2], bool), True, np.ones(P.shape[:2]), *lengths(P, 2), mat=1)


def skirt(b, g):
    a = np.arange(g['cols']) / g['cols'] * 2 * np.pi
    P = np.array(below(b, g, a, pleats(g, a), g['belt']))
    pin = np.zeros(P.shape[:2])
    pin[-1] = 1
    return [grid(P, np.ones(P.shape[:2], bool), True, pin, *lengths(P, len(P) // 2))]


def cloak(b, g):
    """The himation: wrapped under the right arm and over the left shoulder, with a hanging end."""
    N = g['cols']
    a = np.arange(N) / N * 2 * np.pi
    wave = pleats(g, a)
    rows = below(b, g, a, wave, g['pit'], cloak=True)
    pit = len(rows) - 1
    base, s, (n0, n1) = rows[-1], np.sin(a), g['strap']
    ridge = self_ridge(b, n0)
    top = np.zeros((N, 3))
    for i in range(N):
        front = np.cos(a[i]) > 0
        if s[i] < .45:
            u = (s[i] + 1) / 1.45
            x, z = -.165 + (n0 + .165) * u, 1.20 + (ridge[2] - 1.20) * u ** 1.25
            y = b.torso.ray_cast(Vector((x, -1 if front else 1, z)), Vector((0, 1 if front else -1, 0)))[0]
            e = min(1, abs(np.cos(a[i])) * 3)
            top[i] = (x, base[i, 1] * (1 - e) + ((y.y if y else ridge[1]) + (-.018 if front else .018)) * e, z)
        else:
            top[i] = self_ridge(b, n0 + (n1 - n0) * (s[i] - .45) / .55)
    rows += panel_rows(b, a, base, top, None, 15, .015, .010)
    P = np.array(rows)
    R = len(P)
    # The rolled upper edge gives the cloak its weight.
    for k, o in ((R - 1, .004), (R - 2, .012), (R - 3, .012), (R - 4, .005)):
        m = s < .45
        P[k, m, 1] += np.where(np.cos(a[m]) > 0, -o, o)
    keep = np.ones((R, N), bool)
    for c in np.where(s > .95)[0]:
        keep[pit + 1:, c] = P[pit + 1:, c, 2] < 1.27
    r = np.arange(R)[:, None] * np.ones((1, N))
    pin = np.maximum(smooth(R - 4, R - 1.5, r) * (s > .42), smooth(R - 5, R - 2, r) * .75 * (s <= .42))
    weld = [(R - 1, c) for c in range(N) if keep[R - 1, c] and s[c] >= .45]
    main = dict(grid(P, keep, True, pin, *lengths(P, pit - 8)), weld=weld)
    # The thrown end: up the front, over the left shoulder and down the back.
    M, u = 44, np.linspace(0, 1, 44)
    fold = (np.abs(np.sin(u * 6.5 * np.pi + .4)) ** .7) * 2 - 1.1
    ends = []
    for t in np.concatenate([np.linspace(-1, -.06, 26), np.linspace(-.04, .04, 5), np.linspace(.06, 1, 30)]):
        f = abs(t)
        z = ridge[2] - .01 - f * (.72 if t < 0 else .88)
        spread = smooth(0, .5, f)
        x = (.085 + .115 * u) * (1 - spread) + (.045 + .215 * u) * spread
        row = []
        for x_, w in zip(x, fold):
            crown = self_ridge(b, min(x_, .2))
            if f < .05:
                row.append((x_, crown[1] + t * .9, crown[2] + .022 + .004 * w))
                continue
            d = -1 if t < 0 else 1
            zz = min(z, crown[2] + .01)
            hit = b.torso.ray_cast(Vector((min(x_, .15), d, zz)), Vector((0, -d, 0)))[0]
            y = hit.y if hit else crown[1]
            y = max(y * d, .075 if f > .15 else y * d)
            row.append((x_, d * (y + .034 + .02 * spread + (.006 + .018 * spread) * w), zz))
        ends.append(row)
    E = np.array(ends)
    # Never swing back in towards the body below the chest.
    for d, order in ((-1, range(24, -1, -1)), (1, range(32, len(E)))):
        for k in order:
            q = k + 1 if d < 0 else k - 1
            E[k, :, 1] = d * np.maximum(E[k, :, 1] * d, E[q, :, 1] * d - .004)
    f = np.abs(np.concatenate([np.linspace(-1, -.06, 26), np.linspace(-.04, .04, 5), np.linspace(.06, 1, 30)]))[:, None] * np.ones((1, M))
    x, y = lengths(E, 5)
    return [main, grid(E, np.ones(E.shape[:2], bool), False, 1 - smooth(.10, .26, f), x, y)]


def self_ridge(b, x):
    best = max((b.torso.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1)))[0] or Vector((x, y, 0)) for y in np.linspace(-.03, .09, 25)), key=lambda p: p.z)
    return np.array([x, best.y, best.z + .007])


def build(b, name):
    import bmesh
    g = GARMENTS[name]
    parts = cloak(b, g) if name == 'himation' else bodice(b, g) + (skirt(b, g['skirt']) if 'skirt' in g else [])
    V, F, U, pins, mats, weld = [], [], [], [], [], []
    for part in parts:
        n = sum(map(len, V))
        V.append(part['P'])
        F += [tuple(i + n for i in f) for f in part['F']]
        U += part['U']
        mats += [part['mat']] * len(part['F'])
        pins.append(part['pin'])
        at = {tuple(x): i + n for i, x in enumerate(part['rc'])}
        weld += [at[tuple(x)] for x in part.get('weld', [])]
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(p) for p in np.concatenate(V)], [], F)
    uv = me.uv_layers.new(name='UVMap')
    for f, corners in zip(me.polygons, U):
        for l, q in zip(f.loop_indices, corners):
            uv.data[l].uv = q
    me.polygons.foreach_set('material_index', mats)
    me.attributes.new('pin', 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(pins).astype(np.float32))
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    bmesh.ops.remove_doubles(bm, verts=[bm.verts[i] for i in weld], dist=.004)
    bm.to_mesh(me)
    bm.free()
    pin = np.array([d.value for d in me.attributes['pin'].data])
    co = np.array([v.co for v in me.vertices])
    for p in me.polygons:
        p.use_smooth = True
    # Skin weights: torso bones from the nearest skin, thighs shared smoothly across the skirt.
    from mathutils.kdtree import KDTree
    ok = np.where(~b.isarm)[0]
    kd = KDTree(len(ok))
    for i in ok:
        kd.insert(b.v[i], i)
    kd.balance()
    banned = [i for i, n in enumerate(b.names) if any(k in n for k in ARMS + ('Head', 'Calf', 'Foot', 'Toe', 'Thigh'))]
    W = np.zeros((len(co), len(b.names)))
    for i, p in enumerate(co):
        for q, j, d in kd.find_n(p, 8):
            W[i] += b.w[j] / (d + .01)
    W[:, banned] = 0
    pel = b.names.index('Bip01 Pelvis')
    W[W.sum(1) < 1e-6, pel] = 1
    W /= W.sum(1, keepdims=True)
    low = 1 - smooth(.80, .95, co[:, 2])
    left = smooth(-.13, .13, co[:, 0])
    leg = low * .85
    W *= (1 - leg)[:, None]
    W[:, b.names.index('Bip01 L Thigh')] += leg * left
    W[:, b.names.index('Bip01 R Thigh')] += leg * (1 - left)
    for i, n in enumerate(b.names):
        used = np.where(W[:, i] > .001)[0]
        if len(used):
            vg = ob.vertex_groups.new(name=n)
            for j in used:
                vg.add([int(j)], float(W[j, i]), 'REPLACE')
    vg = ob.vertex_groups.new(name='PIN')
    for j in np.where(pin > .01)[0]:
        vg.add([int(j)], float(pin[j]), 'REPLACE')
    m = ob.modifiers.new('rig', 'ARMATURE')
    m.object = b.arm
    ob['layered'], ob['bend'] = bool(g.get('layered')), g.get('bend', 2.4)
    return ob, W


START = -44


def animate(b, clip, loop):
    """Blend the A pose into the clip, then hold its first frame or loop it in place. Returns its length."""
    ref, extra = load(glob.glob(f'{SRC}Animations/*/{clip}.max.fbx')[0])
    for o in extra:
        o.hide_render = True
    act = ref.animation_data.action
    n = int(act.frame_range[1]) - 1
    for f in curves(act):
        k = f.keyframe_points
        if not loop:
            y = f.evaluate(1)
            for q in k:
                q.co.y = y
        elif f.data_path.endswith('location') and len(k) > 1:
            d = k[-1].co.y - k[0].co.y
            for q in k:
                q.co.y -= d * (q.co.x - 1) / n
        if loop:
            f.modifiers.new('CYCLES')
        f.update()
    for p in b.arm.pose.bones:
        for kind in ['COPY_ROTATION'] + (['COPY_LOCATION'] if p.name.endswith('Pelvis') else []):
            c = p.constraints.new(kind)
            c.target, c.subtarget = ref, p.name
            for f, v in ((START, 0), (START + 26, 1)):
                c.influence = v
                c.keyframe_insert('influence', frame=f)
    return n


def simulate(b, ob, last):
    # A light collider without arms, so a swinging hand can't snag the cloth.
    col = b.mesh.copy()
    col.data = b.mesh.data.copy()
    bpy.context.collection.objects.link(col)
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(col.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.where(b.isarm)[0]], context='VERTS')
    bm.to_mesh(col.data)
    bm.free()
    col.hide_render = True
    col.modifiers.new('col', 'COLLISION')
    col.collision.thickness_outer = .006
    col.collision.cloth_friction = 6
    bpy.ops.mesh.primitive_plane_add(size=6)
    floor = bpy.context.object
    floor.hide_render = True
    floor.modifiers.new('col', 'COLLISION')
    floor.collision.thickness_outer = .012
    c = ob.modifiers.new('cloth', 'CLOTH')
    s = c.settings
    s.quality, s.mass = 6 if ob.get('layered') else 9, .28
    s.tension_stiffness = s.compression_stiffness = 22
    s.shear_stiffness, s.bending_stiffness = 6, ob.get('bend', 2.4)
    s.tension_damping = s.compression_damping = 8
    s.air_damping = 1.4
    s.vertex_group_mass = 'PIN'
    c.collision_settings.collision_quality = 3 if ob.get('layered') else 4
    c.collision_settings.distance_min = .005
    c.collision_settings.use_self_collision = bool(ob.get('layered'))
    c.collision_settings.self_distance_min, c.collision_settings.self_friction = .004, 2
    c.point_cache.frame_start, c.point_cache.frame_end = START, last
    return col


def grab(ob):
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = e.to_mesh()
    out = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', out)
    e.to_mesh_clear()
    return out.reshape(-1, 3)


def depth_inside(b, ob, pts):
    """How far cloth points sit inside the posed skin, arms excluded, in metres."""
    e = b.mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
    W = e.matrix_world
    bvh = BVHTree.FromPolygons([W @ v.co for v in e.data.vertices], [p.vertices[:] for p in e.data.polygons if not b.isarm[list(p.vertices)].any()])
    d = np.zeros(len(pts))
    for i, p in enumerate(pts):
        q, n, _, dist = bvh.find_nearest(Vector(p))
        d[i] = dist if (Vector(p) - q).dot(n) < 0 else 0
    return d


def four(x):
    """Shoulder seams leave a few triangles. Repeat their last corner."""
    return list(x) + [x[-1]] * (4 - len(x))


def run(name, clip):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = 30
    g = GARMENTS[name]
    b = Body(g['body'])
    ob, W = build(b, name)
    loop = clip == 'walk'
    n = animate(b, CLIPS[clip].format(g['sex']), loop)
    last = 1 + 2 * n if loop else 26
    simulate(b, ob, last)
    if loop:
        # The walk is simulated in place. Extra weight stops the skirt from ballooning.
        ob.modifiers['cloth'].settings.effector_weights.gravity = g.get('weight', 1)
        ob.modifiers['cloth'].settings.air_damping = g.get('air', 1.4)
    frames, prior, inside = [], [], []
    sc.frame_start, sc.frame_end = START, last
    for f in range(START, last + 1):
        sc.frame_set(f)
        if loop and 1 <= f < 1 + n:
            prior.append(grab(ob))
        if (loop and 1 + n <= f < 1 + 2 * n) or (not loop and f == last):
            p = grab(ob)
            frames.append(p)
            if len(frames) % 6 == 1:
                inside.append(depth_inside(b, ob, p))
    F = np.array(frames)
    if loop:
        # Fade the end of the last cycle into the one before it, so the loop closes.
        k = 10
        for i in range(k):
            t = (i + 1) / (k + 1)
            F[n - k + i] = F[n - k + i] * (1 - t) + prior[n - k + i] * t
    inside = np.array(inside)
    seam = float(np.abs(F[0] - F[-1]).max())
    print(f'DRESS {name} {clip} verts {F.shape[1]} faces {len(ob.data.polygons)} frames {len(F)} inside>2mm {(inside > .002).mean():.4f} worst {inside.max()*1000:.1f} mm '
          f'z {F[...,2].min():.3f}..{F[...,2].max():.3f} width {np.ptp(F[...,0]):.2f} seam {seam*1000:.0f} mm')
    os.makedirs(TMP, exist_ok=True)
    me = ob.data
    bind = None
    if not loop:
        # Take the settled cloth back to the bind pose, so ordinary skinning reproduces it.
        A = np.array(b.arm.matrix_world)
        M = np.stack([A @ np.array(b.arm.pose.bones[x].matrix) @ np.linalg.inv(np.array(b.arm.data.bones[x].matrix_local)) @ np.linalg.inv(A)
                      if x in b.arm.pose.bones else np.eye(4) for x in b.names])
        T = np.einsum('vb,bij->vij', W, M)
        bind = np.einsum('vij,vj->vi', np.linalg.inv(T), np.c_[F[0], np.ones(len(W))])[:, :3]
    np.savez_compressed(f'{TMP}{name}-{clip}.npz', frames=F, weights=W, names=np.array(b.names), bind=bind if bind is not None else F[0],
                        quads=np.array([four(p.vertices[:]) for p in me.polygons]), uv=np.array([four([me.uv_layers[0].data[l].uv[:] for l in p.loop_indices]) for p in me.polygons]),
                        mat=np.array([p.material_index for p in me.polygons]))
    return b, ob


def preview(b, ob, path, name):
    sc = bpy.context.scene
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.6, .65, .72, 1)
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN'))
    l.data.energy, l.data.color, l.data.angle, l.rotation_euler = 4.5, (1, .88, .7), .01, (.9, .1, -.7)
    sc.collection.objects.link(l)
    skin = bpy.data.materials.new('skin')
    skin.diffuse_color = (.55, .33, .22, 1)
    m = bpy.data.materials.new('cloth')
    cordmat = bpy.data.materials.new('cord')
    for mat, col in ((cordmat, (.16, .07, .04)), (skin, (.50, .29, .19)), (m, GARMENTS[name]['colour'])):
        mat.use_nodes = True
        q = mat.node_tree.nodes['Principled BSDF']
        q.inputs['Base Color'].default_value, q.inputs['Roughness'].default_value = (*col, 1), .8
    b.mesh.data.materials.clear()
    b.mesh.data.materials.append(skin)
    ob.data.materials.append(m)
    ob.data.materials.append(cordmat)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.lens = 85
    sc.render.engine, sc.render.resolution_x, sc.render.resolution_y = 'BLENDER_EEVEE', 460, 860
    for i, ang in enumerate((-.35, 1.3, 2.9)):
        cam.location = (math.sin(ang) * 6.1, -math.cos(ang) * 6.1, 1.0)
        cam.rotation_euler = (math.radians(89.3), 0, ang)
        l.rotation_euler = (.95, 0, ang - .7)
        sc.render.filepath = path.replace('.png', f'-{i}.png')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    b, ob = run(args[0], args[1])
    if len(args) > 2:
        preview(b, ob, args[2], args[0])
