"""Hair, beards, hair bag and sandals for the converted Rocketbox bodies. Modelled here, no scanned parts.

Run: Blender -b --factory-startup -P pipeline/greek_kit.py -- man_a man_b man_c woman_a
Writes external_assets/people-web/{hair,beard,elder-hair,elder-beard,sakkos,sandals}-BODY.dress, BODY-hair.png
(red: scalp hair, green: beard, in the head's own UV) and locks.png. Coordinates are metres, z up, facing -y.
"""
import bpy, glob, json, os, sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from greek_dress import SRC, Body, smooth
from greek_hair import atlas, groom, noise, pick
from people_fix import LINE, dark_points, fit_face, head_triangles
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/external_assets/people-web/'
# eye height, centre of the skull front to back, hairline above the eyes by angle from the face
MAN = dict(eye=1.686, mid=-.005, line=LINE)
WOMAN = dict(eye=1.612, mid=.065, line=((0, .088), (.5, .080), (.85, .056), (1.1, .018), (1.4, .034), (1.75, .0), (2.1, -.04), (3.2, -.06)))
SOURCE = {'man_a': 'Sports_Male_01', 'man_b': 'Sports_Male_03', 'man_c': 'Sports_Male_04', 'woman_a': 'Sports_Female_01'}
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


def scalp(p, k):
    """Metres inside the hairline, negative on the face."""
    a = np.arctan2(abs(p[..., 0]), -(p[..., 1] - k['mid']))
    return p[..., 2] - k['eye'] - np.interp(a, *zip(*k['line']))


def side(p):
    """Hair in front of the ear, which joins the beard."""
    a = np.arctan2(abs(p[..., 0]), -(p[..., 1] - MAN['mid']))
    return smooth(.48, .80, a) * smooth(1.36, 1.24, a)


def jaw(p, k):
    """Metres inside the beard, negative on lips, cheeks and neck."""
    x, y, z = abs(p[..., 0]), p[..., 1], p[..., 2] - (k['eye'] - .073)
    low = z + .060 - np.clip((y + .09) / .09, 0, 1) * .045
    cheek = np.minimum(.002 + np.clip((x - .034) / .036, 0, 1) ** 1.7 * .050 - z, x - .027)
    chin = -.013 - z
    lip = np.minimum(np.minimum(z - .007, .024 - z - x * .25), .034 - x)
    return np.minimum(np.maximum(np.maximum(cheek, chin), lip), np.minimum(low, -.012 - y))


class Head:
    def __init__(self, body, k):
        self.b, self.k = Body(SOURCE[body]), k
        me = self.b.mesh.data
        if body == 'man_b':
            ref = Body(SOURCE['man_a'])
            self.b.v, folds = fit_face(self.b.v, head_triangles(me), ref.v, head_triangles(ref.mesh.data),
                                       dark_points(me, bpy.data.images.load(glob.glob(f'{SRC}Avatars/Professions/{SOURCE[body]}/Textures/*_head_color.tga')[0])))
        head = [i for i, m in enumerate(me.materials) if m.name.split('.')[0].endswith('_head')]
        folds = set() if body != 'man_b' else folds
        me.calc_loop_triangles()
        tri = [t for t in me.loop_triangles if t.material_index in head and not folds & set(t.vertices)]
        self.t = np.array([t.vertices[:] for t in tri])
        uv = me.uv_layers[0].data
        self.uv = np.array([[uv[l].uv[:] for l in t.loops] for t in tri])
        v = self.b.v
        self.tree = BVHTree.FromPolygons([Vector(p) for p in v], self.t.tolist())
        n = np.zeros_like(v)
        for j in range(3):
            np.add.at(n, self.t[:, j], np.cross(v[self.t[:, 1]] - v[self.t[:, 0]], v[self.t[:, 2]] - v[self.t[:, 0]]))
        self.n = unit(n)
        used = np.unique(self.t)
        self.kd = KDTree(len(used))
        for i in used:
            self.kd.insert(v[i], i)
        self.kd.balance()

    def roots(self, field, gap, rng, tries=40000, face=False):
        """Evenly spread points on the skin where field is positive. Ears and mouth interior are left out."""
        v, t = self.b.v, self.t
        c = np.array([0, self.k['mid'], self.k['eye']])
        area = np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1)
        f = rng.choice(len(t), tries, p=area / area.sum())
        q = rng.random((tries, 2))
        q[q.sum(1) > 1] = 1 - q[q.sum(1) > 1]
        P = v[t[f, 0]] + q[:, :1] * (v[t[f, 1]] - v[t[f, 0]]) + q[:, 1:] * (v[t[f, 2]] - v[t[f, 0]])
        keep, grid = [], {}
        for p in P[field(P) > 0]:
            d = p - c
            far = np.linalg.norm(d)
            hit = self.tree.ray_cast(Vector(c + d / far * .3), Vector(-d / far))
            inner = self.tree.ray_cast(Vector(c), Vector(d / far))
            # The mouth cavity hides the chin from inside, so a beard only has to be visible from outside.
            if not face and (inner[0] is None or inner[3] < far - .004) or hit[0] is None or .3 - hit[3] > far + .004:
                continue
            cell = tuple((p // gap).astype(int))
            near = [o for i in range(-1, 2) for j in range(-1, 2) for l in range(-1, 2) for o in grid.get((cell[0] + i, cell[1] + j, cell[2] + l), [])]
            if all(np.linalg.norm(p - o) > gap for o in near):
                grid.setdefault(cell, []).append(p)
                keep.append(p)
        return np.array(keep)


def join(parts):
    n, out = 0, {k: [] for k in 'P N U C W F mat'.split()}
    for p in parts:
        for k in out:
            out[k].append(p[k] + n if k == 'F' else p[k])
        n += len(p['P'])
    return {k: np.concatenate(v) for k, v in out.items()}


def save(b, name, m):
    """Same file as pack_dress.py, standing pose only, with an extra shade and tone per vertex."""
    order = np.argsort(m['mat'], kind='stable')
    F, mat = m['F'][order], m['mat'][order]
    tri = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]], 1).reshape(-1, 3)
    assert len(m['P']) < 65536
    J = np.argsort(-m['W'], axis=1)[:, :4]
    w = np.take_along_axis(m['W'], J, 1)
    w /= w.sum(1, keepdims=True)
    used = np.unique(J)
    yup = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], -1)
    A = {'index': tri.astype('<u2'), 'uv': m['U'].astype('<f4'), 'joints': np.searchsorted(used, J).astype('u1'), 'weights': np.round(w * 65535).astype('<u2'),
         'stand': yup(m['P']).astype('<f4'), 'standNormal': np.round(yup(m['N']) * 127).astype('i1'), 'shade': np.round(np.clip(m['C'], 0, 1) * 255).astype('u1')}
    if 'T' in m:
        A['tangent'] = np.round(np.concatenate([yup(m['T']), np.ones((len(m['P']), 1))], 1) * 127).astype('i1')
    head, body, at = {}, [], 0
    for k, a in A.items():
        raw = a.tobytes()
        raw += b'\0' * (-len(raw) % 4)
        head[k] = [at, int(a.size), a.dtype.str.lstrip('<|')]
        at += len(raw)
        body.append(raw)
    split = int((mat == 0).sum()) * 6
    j = json.dumps(dict(name=name, vertices=len(m['P']), bones=[b.names[i] for i in used], groups=[[0, split], [split, tri.size - split]], arrays=head)).encode()
    j += b' ' * (-len(j) % 4)
    open(f'{OUT}{name}.dress', 'wb').write(np.uint32(len(j)).tobytes() + j + b''.join(body))
    print('KIT', name, len(m['P']), 'verts', len(tri), 'tris', round((at + len(j)) / 1e6, 2), 'MB')


def grow_all(h, name, roots, gap, *how, rng, width, rows, lock=.015, **style):
    """Save hair in three weights: NAME for close views, then NAME.1 and NAME.2 with fewer, wider cards."""
    save(h.b, name, groom(h, roots, *how, rng, width=width, rows=rows, lock=lock, **style))
    for level, (sparse, wide, count) in enumerate(((1.8 if 'beard' in name else 2.1, 1.9, 4), (4.2, 3.6, 3)), 1):
        # A separate generator, so that the close version never changes with these.
        own = np.random.default_rng(level)
        save(h.b, f'{name}.{level}', groom(h, pick(roots, gap * sparse, own), *how, own, width=width * wide, rows=count, lock=max(lock, gap * sparse * 1.6), **dict(style, stray=0)))


def picture(name, px):
    im = bpy.data.images.new(name, px.shape[1], px.shape[0], alpha=px.shape[2] == 4)
    im.alpha_mode = 'CHANNEL_PACKED'
    im.colorspace_settings.name = 'Non-Color'
    full = np.ones((*px.shape[:2], 4), np.float32)
    full[..., :px.shape[2]] = px
    im.pixels.foreach_set(full.ravel())
    im.filepath_raw, im.file_format = f'{OUT}{name}.png', 'PNG'
    im.save()


def paint(h, name, rng, size=512):
    """Rasterise the hairline and beard line into the head's UVs."""
    img, hit = np.zeros((size, size, 3), np.float32), np.zeros((size, size), bool)
    v = h.b.v
    # Brows and short hair that the source artist painted, found as skin much darker than the cheeks.
    tex = bpy.data.images.load(glob.glob(f'{SRC}Avatars/Professions/{SOURCE[name]}/Textures/*_head_color.tga')[0])
    w, hh = tex.size
    lum = (np.array(tex.pixels[:]).reshape(hh, w, 4)[..., :3] @ [.3, .6, .1])
    lum = lum[(np.arange(size) + .5).astype(int) * hh // size][:, (np.arange(size) + .5).astype(int) * w // size]
    skin = None
    painted = lambda q, x, y: smooth(.80, .55, lum[y, x] / skin)
    near = lambda q: smooth(-.036, -.020, scalp(q, h.k))
    cheek = [lum[int(b) % size, int(a) % size] for t, uv in zip(h.t, h.uv) for a, b in [uv.mean(0) * size]
             if abs(v[t].mean(0)[2] - h.k['eye'] + .035) < .012 and .02 < abs(v[t].mean(0)[0]) < .05 and v[t].mean(0)[1] < h.k['mid'] - .05]
    skin = np.median(cheek)
    for t, uv in zip(h.t, h.uv):
        p = uv * size - .5
        lo, hi = np.floor(p.min(0)).astype(int) - 1, np.ceil(p.max(0)).astype(int) + 2
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1]))
        a, b = p[1] - p[0], p[2] - p[0]
        det = a[0] * b[1] - a[1] * b[0]
        if abs(det) < 1e-9:
            continue
        dx, dy = X - p[0, 0], Y - p[0, 1]
        r, s = (dx * b[1] - dy * b[0]) / det, (a[0] * dy - a[1] * dx) / det
        ok = (r > -.08) & (s > -.08) & (r + s < 1.08)
        q = v[t[0]] + r[ok][:, None] * (v[t[1]] - v[t[0]]) + s[ok][:, None] * (v[t[2]] - v[t[0]])
        x, y = X[ok] % size, Y[ok] % size
        ragged = rng.normal(0, .0016, len(q))
        old = painted(q, x, y) * near(q) * (h.k is MAN)
        brow = painted(q, x, y) * .9 * (abs(q[:, 2] - h.k['eye'] - .020) < .012) * (q[:, 1] < h.k['mid'] - .06)
        img[y, x, 0] = np.maximum(smooth(-.001, .009, scalp(q, h.k) + ragged), old)
        img[y, x, 1] = np.maximum(smooth(-.002, .016, jaw(q, h.k) + ragged * 2), smooth(.0, .008, scalp(q, h.k) + .030 * side(q) + ragged) * smooth(.3, .6, side(q)) * (h.k is MAN))
        img[y, x, 2] = np.maximum(smooth(-.001, .009, scalp(q, MAN) + ragged), np.maximum(old, brow)) if h.k is MAN else img[y, x, 0]
        hit[y, x] = True
    for _ in range(4):
        for ax in (0, 1):
            for d in (1, -1):
                new = np.roll(hit, d, ax) & ~hit
                img[new] = np.roll(img, d, ax)[new]
                hit |= new
    picture(name + '-hair', img)


def men(name):
    h, rng = Head(name, MAN), np.random.default_rng(406)
    paint(h, name, rng)
    crown = np.array([.012, .055, MAN['eye'] + .115])

    mouth = MAN['eye'] - .073

    def forward(p, n):
        """Youths: combed from the crown to the face, clear of the ears, as on the Parthenon frieze riders."""
        return unit(p - crown) + np.array([.25 * smooth(-.03, -.09, p[1]), -.25 * smooth(.03, -.02, p[1]), -.35])

    def back(p, n):
        """Men: brushed back from the face, then down behind the ears to the nape."""
        front = smooth(.03, -.05, p[1])
        side = smooth(.035, .065, abs(p[0])) * smooth(1.77, 1.72, p[2])
        return unit(p - crown) * (1 - front) + front * np.array([np.tanh(p[0] / .014) * .6, 1, .25 - .9 * side]) + np.array([0, 0, -.3])

    def down(p, n):
        z = p[2] - mouth
        if z > .004 and abs(p[0]) < .036:
            return np.array([np.sign(p[0]) * (1.3 + 14 * abs(p[0])), 0, -.45 - 14 * abs(p[0])])
        return np.array([-p[0] * 3.5, -.30, -1])

    # The strip above the lip is narrow, so it would never reach full thickness.
    over_lip = lambda p: 2.5 if p[2] - mouth > .004 and abs(p[0]) < .036 else 1

    def grow(chin, cheek, lip):
        def size(p):
            z = p[2] - mouth
            if z > .004 and abs(p[0]) < .036:
                return lip * (.6 + .4 * smooth(.004, .024, abs(p[0])))
            return cheek + (chin - cheek) * smooth(.068, .022, abs(p[0])) * smooth(.0, -.028, z)
        return size

    def top(front, rear):
        return lambda p: front + (rear - front) * smooth(-.06, .05, p[1])
    nape = lambda p: float(smooth(-.01, .06, p[1]) * smooth(1.76, 1.68, p[2]))

    if name != 'man_b':
        for tag, k, size, flow, style in (
                ('youth-', MAN, top(.046, .040), forward, dict(wave=.35, hook=2.2, lift=.010, swirl=22)),
                ('', MAN, top(.050, .060), back, dict(wave=lambda p: .35 + .7 * nape(p), hook=lambda p: .5 + 5.5 * nape(p), lift=.013, lock=.014, gravity=.02)),
                ('elder-', MAN, top(.040, .056), back, dict(wave=lambda p: .4 + .4 * nape(p), hook=lambda p: .5 + 2.2 * nape(p), lift=.0095, gather=.4))):
            # The source texture has hair painted a little lower than the line.
            inside = lambda p, k=k, low=.016 if tag == 'youth-' else .026: scalp(p, k) + .006 + low * side(p)
            grow_all(h, f'{tag}hair-{name}', h.roots(lambda p: inside(p) - .0005, .0041, rng), .0041, inside, flow, lambda p, size=size: size(p) * (1 - .5 * float(side(p) * smooth(1.735, 1.70, p[2]))), rng=rng, width=.0056, rows=6, **style,
                     flat=lambda p: .25 + .75 * float(smooth(.0, .06, np.linalg.norm(p - crown))))
    # A shaved line looks ruled, so the upper edge wanders and thins out.
    drift = noise(rng, 140)
    inside = lambda p: jaw(p, MAN) + .0035 * drift(p) * smooth(.036, .046, abs(p[0]))
    face = h.roots(lambda p: inside(p[0]) - .0003 if len(p) == 1 else np.array([inside(q) for q in p]) - .0003, .0030, rng, 120000, True)
    kind = dict(curly=True, lock=.0095, width=.0052, rows=6, deep=.68, soft=.009, stick=0., gravity=.25, gather=.5)
    grow_all(h, f'beard-{name}', face, .0030, lambda p: inside(p) * over_lip(p), down, grow(.040, .024, .027), rng=rng, lift=.0065, wave=.65, hook=1.0, **kind)
    grow_all(h, f'elder-beard-{name}', face, .0030, lambda p: inside(p) * over_lip(p), down, grow(.058, .032, .025), rng=rng, lift=.0075, wave=.65, hook=.6, **dict(kind, gravity=.32, lock=.013, rows=7))
    if name == 'man_a':
        sandals(h.b, name)


def waves(h):
    """Women's front hair: parted in the middle, waved over the temples and drawn back into the bag."""
    rng = np.random.default_rng(12)
    c = np.array([0, .085, WOMAN['eye'] + .022])
    axis = unit(np.array([0, .93, .36]))

    def inside(p):
        return scalp(p, WOMAN) + .009

    def bag(p):
        d = unit(p - c)
        up = d @ np.cross(axis, [1., 0, 0])
        up = up * np.sign(np.cross(axis, [1., 0, 0])[2]) / max(np.linalg.norm(d - axis * (d @ axis)), 1e-6)
        across = 1 - up * up
        # The same front edge as sakkos().
        return np.arccos(np.clip(d @ axis, -1, 1)) - (1.18 + .22 * max(up, 0) - .10 * max(-up, 0) - .10 * across) + .03

    def flow(p, n):
        s = np.sign(p[0]) or 1
        parting = smooth(.045, .0, abs(p[0])) * smooth(.02, .09, p[2] - WOMAN['eye'])
        return np.array([s * (.9 * parting + .15), 1, -.5 * parting - .1])
    roots = np.array([p for p in h.roots(lambda p: inside(p) - .0005, .0044, rng) if bag(p) > .02])
    grow_all(h, 'hair-woman_a', roots, .0044, inside, flow, lambda p: .012 + .066 * float(np.clip(bag(p), 0, 1.1)), rng=rng,
                 lock=.013, width=.0075, lift=.0080, wave=.75, hook=0, rows=10, gather=.35, gravity=0, stray=.03, swirl=25)


def sakkos(h):
    """Cloth hair bag. It is drawn over the bun and tied by a band behind the hairline."""
    rng = np.random.default_rng(7)
    b = h.b
    tree = h.tree
    c = np.array([0, .085, WOMAN['eye'] + .022])
    A = unit(np.array([0, .93, .36]))
    X = np.array([1., 0, 0])
    Y = np.cross(A, X)
    rows, cols = 26, 72
    th = np.linspace(.02, 1, rows)[:, None]
    ph = np.linspace(0, 2 * np.pi, cols, False)[None]
    top = np.sin(ph) * np.sign((Y @ np.array([0, 0, 1])))
    limit = 1.18 + .22 * np.maximum(top, 0) - .10 * np.maximum(-top, 0) - .10 * np.cos(ph) ** 2
    a = th * limit
    D = np.cos(a)[..., None] * A + np.sin(a)[..., None] * (np.cos(ph)[..., None] * X + np.sin(ph)[..., None] * Y)
    R = np.zeros((rows, cols))
    for i in range(rows):
        for j in range(cols):
            q = tree.ray_cast(Vector(c + D[i, j] * .4), Vector(-D[i, j]))
            R[i, j] = .4 - q[3] if q[0] is not None else .06
    S = R.copy()
    for _ in range(70):
        pad = np.concatenate([np.roll(S[:1], cols // 2, 1), S, S[-1:]])
        S = (pad[:-2] + pad[2:] + np.roll(S, 1, 1) + np.roll(S, -1, 1) + 2 * S) / 6
        S = np.maximum(S, R)
    # A round end instead of the bun's point.
    ring = S[(th[:, 0] > .38) & (th[:, 0] < .5)].mean()
    S = np.minimum(S, ring * 1.06 + (S - ring * 1.06) * smooth(.05, .75, th))
    loose = smooth(1, .72, th)
    fold = sum(np.sin(ph * k + rng.uniform(0, 6) + 1.4 * th * s) * g for k, s, g in ((11, 1, .0016), (17, -2, .0013), (29, 1, .0007)))
    S = S + .0060 + loose * (.013 + fold * 1.3 * smooth(.02, .55, th)) - .003 * loose * np.maximum(top, 0) + .006 * loose * np.maximum(-top, 0)
    P = c + D * S[..., None]
    band = 22
    P[band:] += D[band:] * .0018
    # Turn the front edge under so that no gap shows.
    P = np.concatenate([P, (c + D[-1:] * (R[-1:, :, None] - .004))])
    n = rows + 1
    G = np.arange(n * cols).reshape(n, cols)
    F = np.stack([G[:-1], np.roll(G[:-1], -1, 1), np.roll(G[1:], -1, 1), G[1:]], -1).reshape(-1, 4)
    mat = np.repeat(np.arange(n - 1) >= band, cols).astype(int)
    p = P.reshape(-1, 3)
    if np.einsum('ij,ij->i', np.cross(p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]]), p[F[:, 0]] - c).mean() < 0:
        F = F[:, ::-1]
    N = np.zeros_like(p)
    f = np.cross(p[F[:, 2]] - p[F[:, 0]], p[F[:, 3]] - p[F[:, 1]])
    for k in range(4):
        np.add.at(N, F[:, k], f)
    W = np.zeros((len(p), len(b.names)))
    W[:, b.names.index('Bip01 Head')] = 1
    U = np.stack([np.repeat(ph, n, 0) * .1, np.repeat(np.linspace(0, .2, n)[:, None], cols, 1) + .2], -1).reshape(-1, 2)
    return dict(P=p, N=unit(N), U=U, C=np.ones((len(p), 2)), W=W, F=F, mat=mat)


def sandals(b, name):
    parts = []
    toe, ankle = (np.array(b.arm.matrix_world @ b.arm.data.bones['Bip01 L ' + k].head_local) for k in ('Toe0', 'Foot'))
    polys = [p.vertices[:] for p in b.mesh.data.polygons]
    for s, side in ((1, 'L'), (-1, 'R')):
        own = [i for i, n in enumerate(b.names) if n.startswith(f'Bip01 {side} ') and any(k in n for k in ('Foot', 'Toe', 'Calf'))]
        on = b.w[:, own].sum(1) > .5
        tree = BVHTree.FromPolygons([Vector(p) for p in b.v], [p for p in polys if on[list(p)].all()])
        kd = KDTree(int(on.sum()))
        for i in np.where(on)[0]:
            kd.insert(b.v[i], i)
        kd.balance()
        flip = np.array([s, 1, 1])
        u = unit(((toe - ankle) * flip) * [1, 1, 0])
        v = np.array([-u[1], u[0], 0]) * s   # towards the little toe
        if v[0] * s < 0:
            v = -v
        o = ankle * flip * [1, 1, 0]
        foot = b.v[on & (b.v[:, 2] < .035)] - o
        a, w = foot @ u, foot @ v
        a0, a1 = a.min() - .0044, a.max() + .0044
        # Footprint as support lines, so that it is a smooth outline round the toes.
        ang = np.linspace(0, 2 * np.pi, 180, False)
        dirs = np.stack([np.cos(ang), np.sin(ang)], 1)
        reach = (dirs @ np.stack([a, w])).max(1) + .0045
        rows, across = 30, 7
        t = a0 + (a1 - a0) * (1 - np.cos(np.linspace(0, np.pi, rows))) / 2
        edge = []
        for x in t:
            c = dirs[:, 1]
            hi = min((reach[i] - dirs[i, 0] * x) / c[i] for i in range(180) if c[i] > .03)
            lo = max((reach[i] - dirs[i, 0] * x) / c[i] for i in range(180) if c[i] < -.03)
            edge.append((lo, hi) if lo < hi else ((lo + hi) / 2,) * 2)
        edge = np.array(edge)
        base = b.v[on][:, 2].min()

        def add(P, F, mat):
            P = np.array(P)
            F = np.array(F)
            mid = P.mean(0)
            N = np.zeros_like(P)
            f = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]])
            for k in range(4):
                np.add.at(N, F[:, k], f)
            W = np.zeros((len(P), len(b.names)))
            for i, p in enumerate(P):
                for q, j, d in kd.find_n(p, 4):
                    W[i] += b.w[j] / (d + .004)
            U = np.stack([(P - o) @ u, (P - o) @ v], 1) * 4
            parts.append(dict(P=P, N=unit(N), U=U, C=np.ones((len(P), 2)), W=W, F=F, mat=np.full(len(F), mat)))

        def sheet(z, up):
            return [o + u * x + v * (l + (r - l) * k / (across - 1)) + [0, 0, z] for x, (l, r) in zip(t, edge) for k in range(across)], \
                   [(i * across + k, i * across + k + 1, (i + 1) * across + k + 1, (i + 1) * across + k)[::1 if up else -1] for i in range(rows - 1) for k in range(across - 1)]
        hand = np.cross(v, u)[2] > 0
        P, F = sheet(base + .0015, hand)
        add(P, F, 0)
        P, F = sheet(base - .0095, not hand)
        add(P, F, 0)
        ring = [o + u * x + v * l for x, (l, _) in zip(t, edge)] + [o + u * x + v * r for x, (_, r) in list(zip(t, edge))[::-1]]
        m = len(ring)
        add([p + [0, 0, z] for z in (base + .0015, base - .0095) for p in ring],
            [((i, (i + 1) % m, m + (i + 1) % m, m + i))[::1 if hand else -1] for i in range(m)], 0)

        def strap(centre, direction, wide, count, closed=False, thick=.0024):
            """Leather band: rays leave a point inside the foot, the band sits on the skin they reach."""
            P, last = [], None
            for i in range(count):
                c, d, n = centre(i / (count - (0 if closed else 1))), *direction(i / (count - (0 if closed else 1)))
                for e, up in ((-1, .0002), (-.8, thick), (.8, thick), (1, .0002)):
                    q = tree.ray_cast(Vector(c + n * e * wide / 2), Vector(d))
                    r = q[3] if q[0] is not None else (last or .03)
                    last = r
                    p = c + n * e * wide / 2 + d * (r + up)
                    p[2] = max(p[2], base - .002)
                    P.append(p)
            F = [(i * 4 + k, i * 4 + k + 1, ((i + 1) % count) * 4 + k + 1, ((i + 1) % count) * 4 + k) for i in range(count - (0 if closed else 1)) for k in range(3)]
            P = np.array(P)
            f = np.array(F)
            nrm = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 3]] - P[f[:, 0]])
            if np.einsum('ij,ij->i', nrm, P[f[:, 0]] - np.mean([centre(x) for x in np.linspace(0, 1, 9)], 0)).sum() < 0:
                F = [q[::-1] for q in F]
            add(P, F, 1)
        L, up = a1 - a0, np.array([0, 0, 1.])
        at = lambda k, z, off=0: o + u * (a0 + L * k) + v * off + up * (base + z)
        mid = lambda k: np.interp(a0 + L * k, t, edge.mean(1))

        def over(k, z, lean, wide):
            n = unit(u * np.cos(lean) - up * np.sin(lean))
            rise = np.cross(n, v)
            rise *= np.sign(rise[2])
            strap(lambda x: at(k, z, mid(k)), lambda x: (v * np.cos(np.pi * (1.12 * x - .06)) + rise * np.sin(np.pi * (1.12 * x - .06)), n), wide, 25)
        over(.70, .012, .05, .011)
        over(.50, .018, .35, .011)
        neck = ankle * flip + up * .012 + u * .004
        strap(lambda x: neck, lambda x: (u * np.cos(2 * np.pi * x) + v * np.sin(2 * np.pi * x), up), .011, 36, True)
        strap(lambda x: at(.24, .012 + .096 * x, mid(.2)), lambda x: (-u, v), .012, 10)
        for q in (1, -1):
            strap(lambda x: at(.33 - .05 * x, .010 + .085 * x, mid(.3)), lambda x: (unit(v * q - u * .15), u), .009, 10)
        # From between the first two toes, up the instep to the ankle.
        strap(lambda x: at(.80 - .44 * x, .010 + .048 * x, mid(.7) - .010 * (1 - x)), lambda x: (unit(up + u * .75 * x), v), .009, 26)
    save(b, f'sandals-{name}', join(parts))


if __name__ == '__main__':
    for who in sys.argv[sys.argv.index('--') + 1:]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        if who == 'woman_a':
            h = Head(who, WOMAN)
            paint(h, who, np.random.default_rng(3))
            save(h.b, 'sakkos-woman_a', sakkos(h))
            waves(h)
            sandals(h.b, who)
        else:
            men(who)
        if who == 'man_a':
            picture('locks', atlas(np.random.default_rng(11)))
