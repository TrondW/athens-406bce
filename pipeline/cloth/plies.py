"""The plies of a wrapped garment, put in order in the finished file.

    python3.11 pipeline/cloth/plies.py himation      assets/dress/NAME.cloth, changed in place, once after packing

A mantle goes round its wearer more than once, and the end that was thrown over the shoulder last lies outermost. In the
simulation the ply beneath sometimes came through it by a few millimetres, at the left shoulder and the elbow, and the
light measured there was that of a dark hole. Here the ply beneath goes back under the one above it in every moment, and
round dark spots smaller than a hand are filled with the light around them. Long folds stay as dark as they are.
"""
import gzip, json, os, struct, sys
import numpy as np
from scipy.spatial import cKDTree

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ONLY = [int(x) for x in os.environ.get('MOMENTS', '').split(',') if x]     # for a quick look
KIND = {'u1': 'u1', 'i1': 'i1', 'u2': '<u2', 'u4': '<u4'}
UNDER, NEAR, FAR, TURN = .006, .045, .04, .55     # metres: how far beneath, how far apart plies are compared, the longest way, cloth between two plies


def read(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[:4])[0]
    head, raw = json.loads(b[4:4 + n]), gzip.decompress(b[4 + n:])
    return head, {k: np.frombuffer(raw, KIND[t], size, at).copy() for k, (at, size, t) in head['arrays'].items()}


def write(path, head, arrays):
    out, at = [], 0
    for k, a in arrays.items():
        b = a.tobytes()
        b += b'\0' * (-len(b) % 4)
        head['arrays'][k][0] = at
        out.append(b); at += len(b)
    h = json.dumps(head, separators=(',', ':')).encode()
    h += b' ' * (-len(h) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<I', len(h)) + h + gzip.compress(b''.join(out), 9, mtime=0))


def normals(P, T):
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    n = np.zeros_like(P)
    for k in range(3):
        for e in range(3):
            n[:, e] += np.bincount(T[:, k], f[:, e], len(P))
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def even(push, pairs, count, times):
    for _ in range(times):
        s = np.zeros_like(push)
        for e in range(3):
            s[:, e] = np.bincount(pairs[:, 0], push[pairs[:, 1], e], len(push))
        push = .5 * push + .5 * s / count[:, None]
    return push


def spread(P, T, step=.009):
    """Places on the cloth itself, close enough together that a stretched triangle has some of its own."""
    long = np.sqrt(np.max([((P[T[:, a]] - P[T[:, b]]) ** 2).sum(1) for a, b in ((0, 1), (1, 2), (2, 0))], 0))
    cut = np.clip(np.ceil(long / step), 1, 9).astype(int)
    tri, bar = [], []
    for n in np.unique(cut):
        t = np.where(cut == n)[0]
        i, j = np.meshgrid(np.arange(n), np.arange(n), indexing='ij')
        ok = i + j < n
        b = np.c_[(i[ok] + 1 / 3) / n, (j[ok] + 1 / 3) / n]
        b = np.c_[1 - b.sum(1), b]
        tri.append(np.repeat(t, len(b))); bar.append(np.tile(b, (len(t), 1)))
    return np.concatenate(tri), np.concatenate(bar)


def order(P, U, T, coarse, pairs, count, free):
    """Move the plies beneath back under the ply above. Also says which points lay wrong before.

    coarse: the lighter forms of the same cloth. They throw the shadows, so their plies beneath must stay under as well."""
    every = np.concatenate([T, *coarse])
    first, wrong = P, None
    for turn in range(6):
        N = normals(P, T)
        t, b = spread(P, every)
        fine = t < len(T)
        at = lambda a: (a[every[t]] * b[..., None]).sum(1)
        Q, face, along = at(P), at(N), at(U)[:, 0]
        face /= np.maximum(np.linalg.norm(face, axis=1, keepdims=True), 1e-9)
        # The ply above is the one that lies further along the cloth: each stretch of it is asked for apart.
        d, q = np.full(len(Q), np.inf), np.zeros(len(Q), int)
        loose = free[every[t]].max(1) > 0
        for low in np.arange(0, U[:, 0].max(), .25):
            i, o = np.where(loose & (along >= low) & (along < low + .25))[0], np.where(fine & (along > low + .25 + TURN))[0]
            if not len(i) or len(o) < 12:
                continue
            e, j = cKDTree(Q[o]).query(Q[i], k=12, distance_upper_bound=NEAR)
            e = np.where(np.isfinite(e) & ((face[o[np.minimum(j, len(o) - 1)]] * face[i][:, None]).sum(-1) > 0), e, np.inf)
            k = e.argmin(1); r = np.arange(len(i))
            d[i], q[i] = e[r, k], o[np.minimum(j[r, k], len(o) - 1)]
        s = ((Q - Q[q]) * face[q]).sum(1)
        need = np.where(np.isfinite(d) & (s > -UNDER) & (s < NEAR), s + UNDER, 0)
        # A corner follows the place on its triangles that lies most wrong.
        push, most = np.zeros_like(P), np.zeros(len(P))
        rank = np.argsort(need)
        for k in range(3):
            v, n = every[t[rank], k], need[rank]
            here = np.zeros(len(P)); here[v] = n
            better = here > most
            way = np.zeros_like(P); way[v] = -face[q[rank]]
            push[better] = way[better] * here[better][:, None]; most[better] = here[better]
        if turn == 0:
            wrong = np.where((most > UNDER - .001) & (free > .5))[0]
        soft = even(push, pairs, count, 3)
        P = P + free[:, None] * np.where((most > 0)[:, None], push, soft)
        go = P - first; far = np.linalg.norm(go, axis=1, keepdims=True)
        P = first + go * np.minimum(1, FAR / np.maximum(far, 1e-9))
    return P, wrong


def fill(w, U, reach=.055, wide=.013):
    """Close what is dark for less than twice the reach in every direction; a fold is long in one of them."""
    tree = cKDTree(U)
    near = tree.query_ball_point(U, np.hypot(reach, wide))
    a = np.repeat(np.arange(len(U)), [len(n) for n in near]); b = np.concatenate(near).astype(int)
    D = U[b] - U[a]
    best = np.full(len(U), np.inf)
    for t in np.arange(12) / 12 * np.pi:
        m = (np.abs(D @ [np.cos(t), np.sin(t)]) <= reach) & (np.abs(D @ [-np.sin(t), np.cos(t)]) <= wide)
        i, k = a[m], b[m]
        high = w.copy(); np.maximum.at(high, i, w[k])
        low = high.copy(); np.minimum.at(low, i, high[k])
        best = np.minimum(best, low)
    return np.maximum(w, best)


def plies(name, look=None):
    path = f'{ROOT}/assets/dress/{name}.cloth'
    head, A = read(path)
    V, M, unit = head['vertices'], head['moments'], head['unit']
    D = (A['low'].astype(np.uint16) | A['high'].astype(np.uint16) << 8).view(np.int16).reshape(M, 3, V)
    at = np.moveaxis(np.cumsum(D.astype(int), 0), 1, 2)
    P, U, T = at / unit, A['uv'].reshape(-1, 2) / unit, A['index0'].reshape(-1, 3).astype(int)
    coarse = [A[k].reshape(-1, 3).astype(int) for k in ('index1', 'index2')]
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.unique(np.concatenate([e, e[:, ::-1]]), axis=0)
    count = np.maximum(np.bincount(e[:, 0], minlength=V), 1)
    # The nape and the top of the shoulder carry all plies and lie right: only the hanging cloth and the arm are put in order.
    side, high = P[0][:, 0], P[0][:, 1]
    free = np.maximum(np.clip((1.28 - high) / .06, 0, 1), np.clip((1.455 - high) / .04, 0, 1) * np.clip((side - .17) / .04, 0, 1))
    new, told, spots, on = P.copy(), [], ([], []), ([], [])
    # On the ground the limbs themselves lie across one another; there the cloth stays as it was draped.
    ground = {k + 1 for n, k in head['rests'].items() if n.startswith('ground')}
    for m in ONLY or [m for m in range(M) if m not in ground]:
        new[m], n = order(P[m], U, T, coarse, e, count, free)
        told.append(n)
        for q in ([0] if m == 0 else range(1, 2) if m <= 16 else []):
            spots[q].append(P[m][n]); on[q].append(P[m])
    q = np.rint(new * unit).astype(int)
    small = np.abs(new - P).max(-1) < .0004
    q[small] = at[small]
    moved = np.linalg.norm(new - P, axis=-1)
    print(name, 'points above the ply that covers them, by moment:', [len(n) for n in told], '| moved at most', round(1000 * moved.max(), 1), 'mm, on average', round(1000 * moved[moved > .0004].mean(), 1) if (moved > .0004).any() else 0)
    D = np.moveaxis(np.diff(q, axis=0, prepend=0).astype('<i2'), 2, 1).copy()
    pose = D.view(np.uint8).reshape(*D.shape, 2)
    A['low'], A['high'] = pose[..., 0].copy(), pose[..., 1].copy()
    for k, here, sheet in (('still', spots[0], on[0]), ('going', spots[1], on[1])):
        s = A[k].reshape(-1, 4)
        # Only round the places where a ply came through; everywhere else the light was measured rightly.
        close = np.zeros(V)
        for p, whole in zip(here, sheet):
            if len(p):
                close = np.maximum(close, np.clip((.10 - cKDTree(p).query(whole)[0]) / .03, 0, 1))
        w = s[:, 3] + close * (fill(s[:, 3].astype(float), U) - s[:, 3])
        print(k, 'light filled at', int((w > s[:, 3] + 12).sum()), 'of', V, 'points')
        s[:, 3] = np.rint(w)
        A[k] = s
    if look:
        return new, U, T, A['still'].reshape(-1, 4)[:, 3] / 255., P
    write(path, head, A)


if __name__ == '__main__':
    for n in sys.argv[1:]:
        plies(n)
