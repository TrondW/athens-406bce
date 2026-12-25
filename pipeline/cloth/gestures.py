"""Cloth for standing gestures, added to a finished garment.

    node pipeline/cloth/poses.mjs && python3.11 pipeline/cloth/gestures.py peplos chiton himation

A gown simulated only on hanging arms lets a folded arm pass through its sleeve and its overfold. Here the gown
is hung once, the arms are brought into each gesture, and that fall is written behind the moments which
assets/dress/NAME.cloth already has. Nothing else in the file changes, and cloth.js finds the new moments by name.

The shipped chiton was cut on the grid of commit 0d1e163 (step .0108), before its present settings. Its gestures were
therefore simulated with garments.py and cloth.cpp of that commit; with today's settings the threads do not match, and
add() says so: 'from a thread' must be a fraction of a millimetre.

The shipped himation was hung on the fingers of commit 3fccd63, which lay a centimetre elsewhere, and other folds came
of it. The variable HUNG names the men.pose that poses.mjs of that commit writes: the mantle is put on in those poses, falls to a
tenth of a millimetre as it was shipped, and only then follows today's gestures.

    HUNG=old/out/cloth/men.pose python3.11 pipeline/cloth/gestures.py himation

A man's mantle is no tube but one wrapped rectangle, and his left arm lies in it. When that arm rises the whole
cloth goes with it, down to the hem: it hangs from shoulder and forearm. So all of it follows the gesture.
"""
import gzip, json, os, sys
import numpy as np
from scipy.spatial import cKDTree
import garments
from garments import Body, GARMENTS, OUT, ROOT, smooth
from pack import grid_normals, tuck, unit

GESTURES = {'peplos': ('folded', 'chin', 'clasp'), 'chiton': ('folded', 'chin', 'clasp'),
            'himation': ('folded', 'chin', 'clasp', 'behind', 'write')}   # cloak and hip were tried and looked worse than without


class Hung(Body):
    """Today's body, standing and dressing as it did when the shipped garment was hung."""
    def __init__(self, sex):
        super().__init__(sex)
        garments.OUT, out = os.path.dirname(os.path.abspath(os.environ['HUNG'])) + '/', garments.OUT
        old = Body(sex)
        garments.OUT = out
        self.M = self.M.copy()
        for pose in ('spread', 'idle', 'lower', 'dress', 'undress', 'spreadToDress'):
            a, b, n = self.row(pose), old.row(pose), self.poses[pose]['frames']
            self.M[a:a + n] = old.M[b:b + n]


class Stout(Hung):
    """For the solver alone: under a gesture the left arm swells by some eight millimetres on its way there. In the city the arm
    never lies quite as it did on the loom, and cloth that touched the skin would let it through."""
    SWELL = {'L_UpperArm': ('L_Forearm', 1.16, 1.035), 'L_Forearm': ('L_Hand', 1.22, 1.), 'L_Hand': ('L_Finger2', 1.22, 1.03)}

    def __init__(self, sex):
        super().__init__(sex)
        for bone, (to, wide, long) in self.SWELL.items():
            a, j = self.joint[bone], self.names.index(bone)
            u = unit((self.joint[to] - a)[None])[0]
            more = (wide - 1) * (np.eye(3) - np.outer(u, u)) + (long - 1) * np.outer(u, u)
            for pose in GESTURES['himation']:
                at, n = self.row('to:' + pose), self.poses['to:' + pose]['frames']
                for row, k in [(at + i, smooth(0, .6, i / (n - 1))) for i in range(n)] + [(self.row(pose), 1.)]:
                    L = self.M[row, j].copy()
                    self.M[row, j, :, :3] = L[:, :3] @ (np.eye(3) + k * more)
                    self.M[row, j, :, 3] = L[:, 3] - k * L[:, :3] @ more @ a


def read(path):
    raw = open(path, 'rb').read()
    n = int(np.frombuffer(raw, '<u4', 1)[0])
    head, data = json.loads(raw[4:4 + n]), gzip.decompress(raw[4 + n:])
    return head, {k: np.frombuffer(data, t if t[1] == '1' else '<' + t, c, o).copy() for k, (o, c, t) in head['arrays'].items()}


def write(path, head, arrays):
    head['arrays'], blob = {}, b''
    for k, a in arrays.items():
        blob += b'\0' * (-len(blob) % 4)
        head['arrays'][k] = [len(blob), int(a.size), a.dtype.str[1:]]
        blob += a.tobytes()
    head['bytes'] = len(blob)
    j = json.dumps(head).encode()
    j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f:
        f.write(np.uint32(len(j)).tobytes() + j + gzip.compress(blob, 9, mtime=0))


def octahedron(n):
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-12)
    x, y, z = n.T
    fold = z < 0
    a = np.where(fold, (1 - np.abs(y)) * np.where(x >= 0, 1, -1), x)
    b = np.where(fold, (1 - np.abs(x)) * np.where(y >= 0, 1, -1), y)
    return np.rint(np.c_[a, b] * 127).astype(int)


def rolled(c, n, r):
    """The rolled edge along the points c, as in pack.py."""
    a = np.arange(5) / 5 * 2 * np.pi
    t = unit(np.gradient(c, axis=0))
    n = unit(n - t * (n * t).sum(1, keepdims=True))
    out = np.cos(a)[None, :, None] * n[:, None] + np.sin(a)[None, :, None] * np.cross(t, n)[:, None]
    return c[:, None] + out * r, out


def tucked(P, U, tri, body, row, deep=.009, wide=.20):
    """On the left shoulder a mantle lies double. Under a raised arm the two are pressed together until they touch, and the lower one came up
    through the upper in flat patches. Which is the upper no longer shows there, but the loom knows: it is the end that was thrown over
    last. Nobody sees the lower one, so it goes a little deeper where it is covered."""
    M = body.M[row, body.names.index('L_UpperArm')]
    at = M[:, :3] @ body.joint['L_UpperArm'] + M[:, 3]
    out, tree, push = P - at, cKDTree(P), np.zeros(len(P))
    r = np.linalg.norm(out, axis=1)
    out /= np.maximum(r, 1e-9)[:, None]
    for v in np.where(r < wide)[0]:
        w = np.array(tree.query_ball_point(P[v], .02))
        push[v] = (U[w, 0] - U[v, 0] > .25).sum() > 2                # a later round of the same cloth
    e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    many = np.maximum(np.bincount(e[:, 0], minlength=len(P)), 1)
    for _ in range(4):                                               # soft towards the edge of what is covered
        push = np.minimum(push, np.bincount(e[:, 0], push[e[:, 1]], minlength=len(P)) / many)
    return P - out * (push * deep * (1 - smooth(wide * .7, wide, r)))[:, None]


def add(name):
    path = f'{ROOT}/assets/dress/{name}.cloth'
    head, a = read(path)
    V, M, size = head['vertices'], head['moments'], head['unit']
    body, sim = garments.Body(head['sex']), np.load(f'{OUT}{name}.npz')
    names = json.loads(str(sim['info']))['names']
    info = json.loads(str(sim['info']))
    R, C, wide = info['rows'], info['cols'], info['step']
    F = sim['frames'].astype(float)
    if GARMENTS[name].get('belt'):
        for P in F:
            tuck(P, sim['tri'].astype(int), info)
    bone = np.array([body.names.index(b) for b in head['bones']])
    J, W = bone[a['joints'].reshape(-1, 4)], a['weights'].reshape(-1, 4) / 255
    hard = a['trim'] > 0                                      # pins, buttons and the belt ride on the joints alone
    first = (a['low'] | a['high'].astype(np.uint16) << 8).astype(np.uint16).view(np.int16)[:3 * V].reshape(3, V).T / size

    def rest(at, k, row):
        """As in pack.py: back through the joints, no further from the standing cloth than the picture needs."""
        A = body.matrices(row, J, W)
        L = A[:, :, :3]
        T = np.swapaxes(L, 1, 2)
        damp = .05 * np.clip(1 - (np.linalg.svd(L, compute_uv=False)[:, -1] / .45) ** 2, 0, 1)
        G = T @ np.linalg.inv(L @ T + damp[:, None, None] * np.eye(3)[None])
        return first + np.einsum('vij,vj->vi', G, F[k][at] - A[:, :, 3] - np.einsum('vij,vj->vi', L, first))

    # Every point of the garment knows its place on the loom; where both long edges are hems, two places have one
    # number, and the standing cloth tells them apart. The loom is cut at her left side, as in pack.py.
    U = sim['cloth'][:, :2].astype(float)
    wrap = bool(info.get('wrap'))
    if not wrap:
        U[:, 0] = ((np.tile(np.arange(C), R) - C // 4) % C) * wide
    if info['over'] or wrap:
        U[:, 1] = np.minimum(U[:, 1], (R - 1) * wide - U[:, 1])
    uv = a['uv'].reshape(-1, 2) / size
    if not wrap:
        uv[:, 0] %= C * wide - 1e-4                           # the last column is the first
    far, near = cKDTree(U).query(uv, k=2)
    near = np.where(far < far[:, :1] + 1e-3, near, near[:, :1])
    s0, stood = names['stand'][0][:2]
    gap = np.stack([np.linalg.norm(rest(near[:, i], s0, stood) - first, axis=1) for i in range(2)], 1)
    at = near[np.arange(V), gap.argmin(1)]
    # On their way up the hands catch the skirt and take it along. Nobody stands like that: only what lies above
    # the belt, which holds the cloth in between, follows the gesture. The skirt hangs as it always did.
    above = np.ones(V) if wrap else smooth(info['below'] - 6, info['below'], at // C)
    # The free edge of a mantle is a roll of thread, the last points of the file: five to every second column, see pack.py.
    lip = np.arange(V - 5 * len(range(0, C, 2)), V).reshape(-1, 5) if wrap else None
    if wrap:
        at[lip] = (R - 1) * C + np.arange(0, C, 2)[:, None]
    print(name, V, 'points,', int(hard.sum()), 'of them no cloth; from a thread', round(far[~hard, 0].max() * 1000, 1), 'mm at most; from the shipped standing cloth',
          np.round(np.percentile(gap.min(1)[~hard], (50, 95, 100)) * 1000, 1), 'mm')
    step = (a['low'].astype(np.uint16) | a['high'].astype(np.uint16) << 8).astype(np.int16).reshape(M, 3, V)
    turn = a['normal'].reshape(M, 2, V)
    last, slant = step.sum(0, dtype=np.int64), turn.sum(0, dtype=np.int64)
    tri = a['index0'].reshape(-1, 3).astype(int)
    one = np.unique(np.rint(first * 4000).astype(int), axis=0, return_inverse=True)[1].ravel()   # seams share a normal
    # The sign of the shipped normals says which side of a triangle is out.
    def normals(P):
        f, n = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), np.zeros((one.max() + 1, 3))
        for k in range(3):
            np.add.at(n, one[tri[:, k]], f)
        n = n[one]
        return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    was = turn[0].astype(int)
    print('normals differ from the shipped ones by', round(float(np.abs(octahedron(normals(first)).T - was)[:, ~hard].mean()) / 127, 3))
    steps, turns = [step], [turn]
    for g in GESTURES[name]:
        if g in head['rests']:
            sys.exit(f'{name} already has cloth for {g}; start from the file without it')
        k, row = names[g][-1][0], body.row(g)
        if wrap:
            F[k] = tucked(F[k], sim['cloth'][:, :2], sim['tri'].astype(int), body, row)
        X = rest(at, k, row)
        X = first + above[:, None] * (X - first)
        X[hard] = first[hard]
        n = None
        if wrap:
            A = np.linalg.inv(body.matrices(row, J, W)[:, :, :3])
            n = unit(np.einsum('vij,vj->vi', A, grid_normals(F[k], sim['tri'].astype(int))[at]))
            X[lip], n[lip] = rolled(X[lip[:, 0]], n[lip[:, 0]], GARMENTS[name].get('roll', .0021))
        q = np.rint(X * size).astype(np.int64).T
        n = normals(X) if n is None else n
        n = np.where(np.abs(n).sum(1) > 0, octahedron(n).T, was)      # a face folded to nothing keeps the light it had
        steps.append((q - last).astype(np.int16)[None]); turns.append((n - slant).astype(np.int8)[None])
        last, slant = q, n
        head['rests'][g] = M - 1
        M += 1
    # Moment 0 is the resting cloth and has no row, so a row is one less than its moment.
    head['moments'] = M
    if 'order' in head:
        head['order'] += list(range(len(head['order']), M))
    step = np.concatenate(steps).astype(np.int16).view(np.uint16)
    a['low'], a['high'], a['normal'] = (step & 255).astype(np.uint8).ravel(), (step >> 8).astype(np.uint8).ravel(), np.concatenate(turns).ravel()
    write(path, head, a)


if __name__ == '__main__':
    for name in sys.argv[1:]:
        g, hung = GARMENTS[name], name == 'himation'
        if hung:
            garments.Body = Stout
        GARMENTS[name] = dict(g, gaits=(), rests=GESTURES[name], **(dict(ease=1.4, off=('folded', 'chin')) if hung else {}))
        garments.simulate(name)
        if hung:
            garments.Body = Hung
        add(name)
