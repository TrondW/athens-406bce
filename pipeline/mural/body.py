"""Bodies for the wall painter: MakeHuman's base mesh (CC0), shaped and posed in numpy.

A pose names directions in the picture, not joint angles: x right, y up, z towards
the viewer. dir(a, d): a degrees counter-clockwise from the right, d degrees out of
the picture. Trunk and head take (yaw, pitch, roll): yaw 0 looks at the viewer,
90 to the right; pitch leans forward; roll leans to the body's left.
"""
import gzip, json, os
import numpy as np
import scipy.sparse as sp

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = ROOT + '/external_assets/mpfb2/unpacked/mpfb2_src/mpfb2-2.0.18/src/mpfb/data/'
CACHE = os.environ.get('MURAL_CACHE', '/Volumes/Loadstar/Code/athens-work/tmp/mural') + '/'
rad = np.radians
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def dir_(a, d=0):
    return np.array([np.cos(rad(d)) * np.cos(rad(a)), np.cos(rad(d)) * np.sin(rad(a)), np.sin(rad(d))])


def rot(axis, deg):
    a = unit(np.asarray(axis, float)); t = rad(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K


def ypr(yaw=0, pitch=0, roll=0):
    return rot((0, 1, 0), yaw) @ rot((1, 0, 0), pitch) @ rot((0, 0, 1), -roll)


def quat(R):
    """Rotation matrix to quaternion (w, x, y, z)."""
    t = np.trace(R)
    if t > 0:
        s = np.sqrt(t + 1) * 2; return np.array([s / 4, (R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s])
    i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(1e-12, 1 + R[i, i] - R[j, j] - R[k, k])) * 2
    q = np.zeros(4); q[0] = (R[k, j] - R[j, k]) / s; q[i + 1] = s / 4; q[j + 1] = (R[j, i] + R[i, j]) / s; q[k + 1] = (R[k, i] + R[i, k]) / s
    return q


def matrix(q):
    w, x, y, z = q / np.linalg.norm(q)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])


def slerp(A, B, t):
    a, b = quat(A), quat(B); c = a @ b
    if c < 0: b, c = -b, -c
    if c > .9995: return matrix(a * (1 - t) + b * t)
    o = np.arccos(c); return matrix((np.sin((1 - t) * o) * a + np.sin(t * o) * b) / np.sin(o))


def frame(x, y):
    """Orthonormal frame with first axis x and second near y."""
    x = unit(x); z = unit(np.cross(x, y)); return np.stack([x, np.cross(z, x), z], 1)


def read_base():
    v, faces, group = [], {}, None
    for line in open(D + '3dobjs/base.obj'):
        k = line.split()
        if not k: continue
        if k[0] == 'v': v.append([float(x) for x in k[1:4]])
        elif k[0] == 'g': group = k[1]
        elif k[0] == 'f': faces.setdefault(group, []).append([int(c.split('/')[0]) - 1 for c in k[1:]])
    return np.array(v), faces


BASE, FACES = read_base(); NV = len(BASE); NB = 13380  # the first NB points are skin
RIG = json.load(open(D + 'rigs/standard/rig.default.json'))
GROUP = json.load(open(D + 'mesh_metadata/basemesh_vertex_groups.json'))


def target(name):
    v = np.zeros((NV, 3))
    for line in gzip.open(f'{D}targets/{name}.target.gz', 'rt'):
        if line.strip() and line[0] != '#':
            i, *d = line.split(); v[int(i)] = [float(x) for x in d]
    return v


def macro(sex, age, weight, muscle, ideal=0, height=.5):
    g, a = sex, age
    W = {'baby': (10 - a) / 9, 'child': 1 - (10 - a) / 9} if a < 10 else {'child': (25 - a) / 15, 'young': (a - 10) / 15} if a < 25 else {'young': 1 - (a - 25) / 65, 'old': (a - 25) / 65}
    v = np.zeros((NV, 3)); w, m = weight, muscle
    wl = {'minweight': max(0, 1 - 2 * w), 'averageweight': 1 - abs(2 * w - 1), 'maxweight': max(0, 2 * w - 1)}; ml = {'minmuscle': max(0, 1 - 2 * m), 'averagemuscle': 1 - abs(2 * m - 1), 'maxmuscle': max(0, 2 * m - 1)}
    for k, s in W.items():
        if s <= 0: continue
        v += s * target(f'macrodetails/caucasian-{g}-{k}')
        for wn, ws in wl.items():
            for mn, ms in ml.items():
                if s * ws * ms > 0:
                    v += s * ws * ms * target(f'macrodetails/universal-{g}-{k}-{mn}-{wn}')
                    if ideal and os.path.exists(f'{D}targets/macrodetails/proportions/{g}-{k}-{mn}-{wn}-idealproportions.target.gz'):
                        v += s * ws * ms * ideal * target(f'macrodetails/proportions/{g}-{k}-{mn}-{wn}-idealproportions')
    return v


# Bones that move here. Everything else follows its nearest listed ancestor.
KEEP = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head', 'jaw']
for s in 'LR':
    KEEP += [f'{b}.{s}' for b in ('clavicle', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist', 'upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02', 'foot', 'toe1-1')]
    KEEP += [f'finger{f}-{k}.{s}' for f in range(1, 6) for k in range(1, 4)]
AT = {b: i for i, b in enumerate(KEEP)}


def owner(b):
    if b.startswith('toe') and b not in AT: return 'toe1-1' + b[-2:]  # all toes bend as one
    if b.startswith(('pelvis',)): return 'root'
    while b not in AT: b = RIG['bones'][b]['parent'] if 'bones' in RIG else RIG[b]['parent']
    return b


BONES = RIG.get('bones', RIG)


def weights():
    W = np.zeros((NV, len(KEEP)))
    for b, l in json.load(open(D + 'rigs/standard/weights.default.json'))['weights'].items():
        if not l: continue
        a = np.array(l); W[a[:, 0].astype(int), AT[owner(b)]] += a[:, 1]
    s = W.sum(1); W[s == 0, 0] = 1
    return W / W.sum(1, keepdims=True)


def subdivision(faces, n):
    """One Catmull-Clark step as a sparse matrix on points, and the new quads."""
    edges = {}
    for i, f in enumerate(faces):
        for a, b in zip(f, f[1:] + f[:1]): edges.setdefault((min(a, b), max(a, b)), []).append(i)
    ei = {e: n + len(faces) + k for k, e in enumerate(edges)}; rows = [{} for _ in range(n + len(faces) + len(edges))]
    def add(r, src, k):
        for i, w in src.items(): rows[r][i] = rows[r].get(i, 0) + w * k
    fp = [{v: 1 / len(f) for v in f} for f in faces]
    for i, s in enumerate(fp): add(n + i, s, 1)
    around, rim, spokes = [[] for _ in range(n)], [[] for _ in range(n)], [[] for _ in range(n)]
    for i, f in enumerate(faces):
        for v in f: around[v].append(i)
    for (a, b), fs in edges.items():
        r = ei[a, b]
        if len(fs) == 2: add(r, {a: .25, b: .25}, 1); add(r, fp[fs[0]], .25); add(r, fp[fs[1]], .25)
        else: add(r, {a: .5, b: .5}, 1); rim[a].append(b); rim[b].append(a)
        spokes[a].append(b); spokes[b].append(a)
    for v in range(n):
        if len(rim[v]) == 2: add(v, {v: .75, rim[v][0]: .125, rim[v][1]: .125}, 1); continue
        if rim[v] or not around[v]: add(v, {v: 1}, 1); continue
        k = len(around[v]); add(v, {v: (k - 3) / k + 1 / k}, 1)
        for o in spokes[v]: add(v, {o: 1 / k / k}, 1)
        for i in around[v]: add(v, fp[i], 1 / k / k)
    I, J, V = zip(*[(r, c, w) for r, d in enumerate(rows) for c, w in d.items()])
    quads = []
    for i, f in enumerate(faces):
        for a in range(len(f)):
            b, z = f[(a + 1) % len(f)], f[a - 1]
            quads.append([f[a], ei[min(f[a], b), max(f[a], b)], n + i, ei[min(z, f[a]), max(z, f[a])]])
    return sp.csr_matrix((V, (I, J)), (len(rows), n)), np.array(quads)


both = lambda k, v: {k.replace('*', 'l'): v, k.replace('*', 'r'): v}
# Faces after the manner of the time: brow and nose in one line, full chin, large eyes.
GREEK = {'nose/nose-greek-incr': 1, 'nose/nose-hump-decr': .35, 'forehead/forehead-trans-forward': .25, 'chin/chin-prominent-incr': .45, 'chin/chin-height-incr': .3,
         'head/head-oval': .35, **both('eyes/*-eye-scale-incr', .7), 'mouth/mouth-scale-horiz-decr': .35, 'mouth/mouth-lowerlip-volume-incr': .4, 'nose/nose-scale-depth-incr': .15}
KINDS = {
    'man': dict(sex='male', age=30, weight=.42, muscle=.86, ideal=.9, tall=1.0, shape={**GREEK, 'torso/torso-vshape-incr': .35}),
    'youth': dict(sex='male', age=21, weight=.40, muscle=.74, ideal=1, tall=.97, shape=GREEK),
    'elder': dict(sex='male', age=62, weight=.42, muscle=.58, ideal=.5, tall=.98, shape=GREEK),
    'boy': dict(sex='male', age=11, weight=.45, muscle=.5, ideal=.5, tall=.80, shape=GREEK),
    'woman': dict(sex='female', age=25, weight=.50, muscle=.52, ideal=.9, tall=.95, shape=GREEK),
    'girl': dict(sex='female', age=13, weight=.45, muscle=.5, ideal=.5, tall=.82, shape=GREEK),
}


def straight_nose(P):
    """Brow and nose in one line, as every painter of the time drew them."""
    s = P[:NB]; top = s[:, 1].max(); h = s[:, 1] > top - .16 * top; mid = np.where(h & (abs(s[:, 0]) < .0022))[0]; m = s[mid]; tip = m[np.argmax(m[:, 2] - .15 * (top - m[:, 1]))]; k = top
    blunt = np.exp(-((P[:, 0] / (.011 * k)) ** 2 + ((P[:, 1] - tip[1]) / (.011 * k)) ** 2)) * (P[:, 2] > tip[2] - .025 * k); P = P.copy(); P[:, 2] -= .0042 * k * blunt; P[:, 1] += .0012 * k * blunt; s = P[:NB]; m = s[mid]
    yb, yt = tip[1] + .0035 * k, tip[1] + .049 * k; f = m[(m[:, 1] > tip[1] - .004) & (m[:, 2] > tip[2] - .03 * k)]; o = np.argsort(f[:, 1]); prof = lambda y: np.interp(y, f[o, 1], f[o, 2])
    y = P[:, 1]; line = np.interp(y, [yb, yt], [prof(yb), prof(yt) + .001 * k]); t = np.clip((y - yb) / (yt - yb), 0, 1); d = np.maximum(line - prof(y), 0) * (y > yb) * (y < yt); wide = (.0052 + .0045 * t) * k
    P = P.copy(); near = (y > yb) & (y < yt) & (P[:, 2] > tip[2] - .045 * k); P[:, 2] += np.where(near, d * np.exp(-(P[:, 0] / wide) ** 2), 0); return P


class Body:
    """A body at rest, one figure 1.00 m high times `tall`, feet on y = 0."""
    cache = {}

    def __init__(self, kind):
        k = KINDS[kind]; self.kind = kind; path = f'{CACHE}body-{kind}.npz'
        stamp = json.dumps(k, sort_keys=True) + 'n3'
        if os.path.exists(path) and str(np.load(path)['stamp']) == stamp:
            z = np.load(path); self.points, self.joints = z['points'], z['joints']
        else:
            P = BASE + macro(k['sex'], k['age'], k['weight'], k['muscle'], k['ideal'])
            for t, s in k['shape'].items(): P = P + s * target(t)
            skin = P[:NB]; P = P - [0, skin[:, 1].min(), 0]; P = straight_nose(P / np.ptp(skin[:, 1]) * k['tall'])
            self.points = P; self.joints = np.array([self.joint(P, b) for b in KEEP]); np.savez(path, points=P, joints=self.joints, stamp=stamp)
        self.tall = k['tall']
        if 'W' not in Body.cache:
            path = CACHE + 'topology.npz'
            if os.path.exists(path): z = np.load(path); S = sp.csr_matrix((z['d'], z['i'], z['p']), z['s']); Body.cache.update(W=z['W'], S=S, Q=z['Q'], F=z['F'])
            else:
                F = [f for f in FACES['body']]; S, Q = subdivision(F, NB); W = weights()
                np.savez(path, d=S.data, i=S.indices, p=S.indptr, s=S.shape, W=W, Q=Q, F=np.array(F)); Body.cache.update(W=W, S=S, Q=Q, F=np.array(F))
        self.W, self.S, self.Q, self.F = (Body.cache[x] for x in 'WSQF')
        self.parent = [AT[owner(BONES[b]['parent'])] if BONES[b]['parent'] else -1 for b in KEEP]
        # The hands' own frames at rest: along the fingers, towards the thumb, out of the palm.
        J = lambda b: self.joints[AT[b]]; self.hand = {}
        for s in 'LR':
            along = J(f'finger3-1.{s}') - J(f'wrist.{s}'); thumb = J(f'finger2-1.{s}') - J(f'finger5-1.{s}'); self.hand[s] = frame(along, thumb)

    @staticmethod
    def joint(P, b):
        h = BONES[b]['head']; st = h.get('strategy')
        if st == 'CUBE':
            r = GROUP[h['cube_name']][0]; return P[r[0]:r[1] + 1].mean(0)
        if st == 'MEAN': return P[h['vertex_indices']].mean(0)
        if st == 'VERTEX': return P[h['vertex_index']]
        raise ValueError(st)

    def solve(self, p):
        """World rotation of every bone for a pose, and where every joint ends up."""
        J = self.joints; R = [np.eye(3)] * len(KEEP); at = lambda b: J[AT[b]]
        pel, chest, head = ypr(*p.get('pelvis', (0, 0, 0))), None, None
        chest = ypr(*p['chest']) if 'chest' in p else pel; head = ypr(*p['head']) if 'head' in p else chest
        R[0] = pel
        for b, t in (('spine05', .12), ('spine04', .34), ('spine03', .56), ('spine02', .80), ('spine01', 1)): R[AT[b]] = slerp(pel, chest, t)
        for b, t in (('neck01', .28), ('neck02', .55), ('neck03', .8), ('head', 1)): R[AT[b]] = slerp(chest, head, t)
        R[AT['jaw']] = head @ rot((1, 0, 0), p.get('mouth', 0))
        for s, sign in (('L', 1), ('R', -1)):
            ua0, fa0 = unit(at(f'lowerarm01.{s}') - at(f'upperarm01.{s}')), unit(at(f'wrist.{s}') - at(f'lowerarm01.{s}'))
            ua = p.get(f'ua{s}'); ua = chest @ dir_(-80 if s == 'L' else -100, 5) if ua is None else dir_(*ua)
            fa = p.get(f'fa{s}'); fa = unit(ua + chest @ np.array([0, .05, .25])) if fa is None else dir_(*fa)
            # Shoulder blade and collar bone rise with the arm.
            local = chest.T @ ua; lift = np.degrees(np.arcsin(np.clip(local[1], -1, 1))); up = np.clip((lift + 10) / 100, 0, 1) * 30 - np.clip((-lift - 60) / 30, 0, 1) * 3
            fore = np.degrees(np.arctan2(local[2], abs(local[0]) + .25)) * .16 * np.cos(rad(lift))
            clav = chest @ rot((0, 0, 1), sign * up) @ rot((0, 1, 0), -sign * fore); R[AT[f'clavicle.{s}']] = clav
            # The elbow's axis: across the plane of the bent arm; for a straight arm as the shoulder has it.
            h0 = unit(np.cross(ua0, np.array([0, 0, 1.]))); rest = clav @ h0; bend = np.cross(ua, fa); near = rest - ua * (rest @ ua)
            h = unit(bend + near * .12 * max(0, 1 - np.linalg.norm(bend) / .35))
            A = frame(ua, h) @ frame(ua0, h0).T
            twist = lambda Rf, Rt, axis, t: slerp(Rf, Rt, t)
            # Upper arm: the half next to the shoulder follows its turn less.
            q = frame(ua, near) @ frame(ua0, h0).T
            R[AT[f'upperarm01.{s}']] = slerp(q, A, .45); R[AT[f'upperarm02.{s}']] = A
            B = frame(fa, h) @ frame(fa0, h0).T
            # The hand: 'grip' is the way a held shaft points on the thumb's side; 'palm' the way the palm looks.
            H0 = self.hand[s]; bent = p.get(f'wr{s}', 0)
            if f'grip{s}' in p:
                g = dir_(*p[f'grip{s}']); along = fa - g * (fa @ g)
                if np.linalg.norm(along) < .35: along = along + (h if p.get(f'turn{s}', 1) > 0 else -h) * .35 - g * (h @ g) * .35
                along = unit(along); T = np.stack([along, g, np.cross(along, g)], 1)
            elif f'palm{s}' in p:
                n = dir_(*p[f'palm{s}']); along = dir_(*p[f'hand{s}']) if f'hand{s}' in p else fa; n = unit(n - along * (n @ along)); third = -n if s == 'R' else n
                T = np.stack([along, np.cross(third, along), third], 1)
            else: T = B @ H0
            H = T @ H0.T @ np.eye(3)
            # Do not let the forearm wring by more than it can.
            rel = B.T @ H; ax = fa0; c = rel @ h0; ang = np.degrees(np.arctan2(np.cross(h0, c) @ ax, h0 @ c)); ang = np.clip(ang, -130, 130)
            R[AT[f'lowerarm01.{s}']] = B @ rot(ax, ang * .28); R[AT[f'lowerarm02.{s}']] = B @ rot(ax, ang * .74); R[AT[f'wrist.{s}']] = H
            self.fingers(R, H, H0, p.get(f'fingers{s}', 'grip' if f'grip{s}' in p else 'easy'), s)
        for s, sign in (('L', 1), ('R', -1)):
            t0, c0 = unit(at(f'lowerleg01.{s}') - at(f'upperleg01.{s}')), unit(at(f'foot.{s}') - at(f'lowerleg01.{s}'))
            th = dir_(*p[f'th{s}']) if f'th{s}' in p else pel @ t0; ca = dir_(*p[f'ca{s}']) if f'ca{s}' in p else th
            knee = np.array([1., 0, 0]); rest = pel @ rot((0, 1, 0), sign * p.get(f'out{s}', 12)) @ knee; near = rest - th * (rest @ th); bend = np.cross(th, ca)
            h = unit(bend + near * .35 * max(0, 1 - np.linalg.norm(bend) / .55)); k0 = unit(knee - t0 * (knee @ t0))
            A = frame(th, h) @ frame(t0, k0).T; q = frame(th, near) @ frame(t0, k0).T
            R[AT[f'upperleg01.{s}']] = slerp(q, A, .5); R[AT[f'upperleg02.{s}']] = A
            B = frame(ca, h) @ frame(c0, k0).T; R[AT[f'lowerleg01.{s}']] = B; R[AT[f'lowerleg02.{s}']] = B
            f0 = np.array([0, -.25, 1.]); f0 = unit(at(f'toe1-1.{s}') - at(f'foot.{s}'))
            if f'ft{s}' in p:
                f = dir_(*p[f'ft{s}']); side = B @ k0; side = unit(side - f * (side @ f)); F = frame(f, side) @ frame(f0, knee).T
            else: F = B
            R[AT[f'foot.{s}']] = F; toe = p.get(f'toe{s}', 0); R[AT[f'toe1-1.{s}']] = F @ rot((1, 0, 0), -toe)
        pos = np.zeros((len(KEEP), 3))
        order = sorted(range(len(KEEP)), key=lambda i: self.depth(i))
        for i in order:
            j = self.parent[i]; pos[i] = J[i] if j < 0 else pos[j] + R[j] @ (J[i] - J[j])
        return np.array(R), pos

    def depth(self, i):
        n = 0
        while self.parent[i] >= 0: i = self.parent[i]; n += 1
        return n

    CURL = {'grip': ((42, 30, 20), (78, 88, 55)), 'easy': ((8, 8, 6), (22, 24, 14)), 'flat': ((2, 2, 0), (2, 4, 2)), 'spread': ((-8, 0, 0), (0, 4, 2)), 'pinch': ((28, 26, 18), (48, 52, 26)), 'cup': ((14, 14, 10), (34, 38, 22)), 'fist': ((46, 40, 30), (86, 94, 60))}

    def fingers(self, R, H, H0, how, s):
        point = how == 'point'; thumb, rest = self.CURL['grip' if point else how]
        along, across = H0[:, 0], H0[:, 1]; third = -H0[:, 2] if s == 'R' else H0[:, 2]  # third: out of the palm
        axis = np.cross(along, third)
        for f in range(1, 6):
            c = np.array(thumb if f == 1 else rest, float); turn = np.eye(3)
            if point and f == 2: c = np.array((4, 4, 2.))
            if how == 'pinch' and f > 3: c = c * (.8 if f == 4 else .6)
            if how in ('spread', 'flat') and f > 1: turn = rot(third, (0, 0, 7, 0, -7, -15)[f] * (1 if how == 'spread' else .35) * (1 if s == 'R' else -1))
            ax = unit(np.cross(across, third) * .8 + axis * .75) if f == 1 else axis; total = 0  # the thumb closes across the palm
            for k in range(3):
                total += c[k]; R[AT[f'finger{f}-{k + 1}.{s}']] = H @ turn @ rot(ax, total)

    def pose(self, p, fine=True):
        """Skin points (subdivided once when fine), all base points, joints and rotations."""
        R, pos = self.solve(p); Q = np.array([quat(r) for r in R]); t = pos - np.einsum('bij,bj->bi', R, self.joints)
        X = skin(self.points, self.W, Q, t)
        return dict(points=X, skin=self.S @ X[:NB] if fine else X[:NB], R=R, pos=pos, body=self)


def skin(P, W, Q, t):
    """Dual-quaternion skinning: joints keep their volume."""
    near = np.argmax(W, 1); sign = np.sign(np.einsum('vi,bi->vb', Q[near], Q)); sign[sign == 0] = 1; W = W * sign
    w, v = Q[:, 0], Q[:, 1:]; dual = .5 * np.c_[-(t * v).sum(1), w[:, None] * t + np.cross(t, v)]
    a, b = W @ Q, W @ dual; n = np.linalg.norm(a, axis=1, keepdims=True); a, b = a / n, b / n
    aw, av, bw, bv = a[:, :1], a[:, 1:], b[:, :1], b[:, 1:]
    return P + 2 * np.cross(av, np.cross(av, P) + aw * P) + 2 * (aw * bv - bw * av + np.cross(av, bv))


def tris(Q):
    return np.vstack([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])


def normals(P, T):
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); n = np.zeros_like(P)
    for k in range(3):
        for c in range(3): n[:, c] += np.bincount(T[:, k], f[:, c], len(P))
    return unit(n)
