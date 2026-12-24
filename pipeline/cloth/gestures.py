"""Cloth for a woman's standing gestures, added to a finished garment.

    node pipeline/cloth/poses.mjs && python3.11 pipeline/cloth/gestures.py peplos chiton

A gown simulated only on hanging arms lets a folded arm pass through its sleeve and its overfold. Here the gown
is hung once, the arms are brought into each gesture, and that fall is written behind the moments which
assets/dress/NAME.cloth already has. Nothing else in the file changes, and cloth.js finds the new moments by name.

The shipped chiton was cut on the grid of commit 0d1e163 (step .0108), before its present settings. Its gestures were
therefore simulated with garments.py and cloth.cpp of that commit; with today's settings the threads do not match, and
add() says so: 'from a thread' must be a fraction of a millimetre.
"""
import gzip, json, sys
import numpy as np
from scipy.spatial import cKDTree
import garments
from garments import Body, GARMENTS, OUT, ROOT, smooth
from pack import tuck

GESTURES = ('folded', 'chin', 'clasp')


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


def add(name):
    path = f'{ROOT}/assets/dress/{name}.cloth'
    head, a = read(path)
    V, M, unit = head['vertices'], head['moments'], head['unit']
    body, sim = Body(head['sex']), np.load(f'{OUT}{name}.npz')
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
    first = (a['low'] | a['high'].astype(np.uint16) << 8).astype(np.uint16).view(np.int16)[:3 * V].reshape(3, V).T / unit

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
    U[:, 0] = ((np.tile(np.arange(C), R) - C // 4) % C) * wide
    if info['over']:
        U[:, 1] = np.minimum(U[:, 1], (R - 1) * wide - U[:, 1])
    uv = a['uv'].reshape(-1, 2) / unit
    uv[:, 0] %= C * wide - 1e-4                               # the last column is the first
    far, near = cKDTree(U).query(uv, k=2)
    near = np.where(far < far[:, :1] + 1e-3, near, near[:, :1])
    s0, stood = names['stand'][0][:2]
    gap = np.stack([np.linalg.norm(rest(near[:, i], s0, stood) - first, axis=1) for i in range(2)], 1)
    at = near[np.arange(V), gap.argmin(1)]
    # On their way up the hands catch the skirt and take it along. Nobody stands like that: only what lies above
    # the belt, which holds the cloth in between, follows the gesture. The skirt hangs as it always did.
    above = smooth(info['below'] - 6, info['below'], at // C)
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
    for g in GESTURES:
        if g in head['rests']:
            sys.exit(f'{name} already has cloth for {g}; start from the file without it')
        k, row = names[g][-1][0], body.row(g)
        X = rest(at, k, row)
        X = first + above[:, None] * (X - first)
        X[hard] = first[hard]
        q = np.rint(X * unit).astype(np.int64).T
        n = normals(X)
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
        g = GARMENTS[name]
        GARMENTS[name] = dict(g, gaits=(), rests=GESTURES)
        garments.simulate(name)
        add(name)
