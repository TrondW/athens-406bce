"""How much sky each point of a finished garment sees, written into assets/dress/NAME.cloth.

    python3.11 pipeline/cloth/foldlight.py tunic exomis himation peplos chiton chlamys

pack.py calls it for every garment. It measures the cloth on the resting body and leaves the arms out: in the game
an arm goes wherever its wearer puts it, and the shade of a hanging arm would stay on the skirt as a black smear.
A gown shows its reverse where it is turned down, so both sides are measured and the more open one is kept; its
direction tells the shader which side that is. A point pressed under another layer sees nothing at all. Layers slide
in the game, so such a point takes its value from the seen cloth around it and never falls to black.
"""
import gzip, json, sys
import numpy as np
from garments import Body, OUT, ROOT

KIND = {'u1': np.uint8, 'i1': np.int8, 'u2': np.uint16, 'u4': np.uint32}
LEAST = .20                    # white wool pressed fold on fold still passes light from wall to wall
ARM = ('UpperArm', 'Forearm', 'Hand', 'Finger')


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


def read(name):
    raw = open(f'{ROOT}/assets/dress/{name}.cloth', 'rb').read()
    n = int.from_bytes(raw[:4], 'little')
    return raw[:4 + n], json.loads(raw[4:4 + n]), bytearray(gzip.decompress(raw[4 + n:]))


def light(name):
    from pack import grid_normals, open_sky
    from scipy.sparse import coo_matrix
    head, m, data = read(name)
    a = {k: np.frombuffer(data, KIND[t], l, at) for k, (at, l, t) in m['arrays'].items()}
    V, M = m['vertices'], m['moments']
    P = np.cumsum((a['low'].astype('u2') | a['high'].astype('u2') << 8).astype('i2').reshape(M, 3, V).astype(int), 0).astype('i2').transpose(0, 2, 1) / m['unit']
    tri, trim = a['index0'].reshape(-1, 3).astype(int), a['trim'].reshape(-1)
    order = m.get('order') or list(range(M))
    body = Body(m['sex'])
    arm = np.array([any(k in n for k in ARM) for n in body.names])
    bare = (body.bw * arm[body.bi]).sum(1) < .5
    skin = body.T[bare[body.T].all(1)]
    # Points that lie on one another at the seam are one point here.
    _, weld = np.unique(np.rint(P[0] * 20000).astype(int), axis=0, return_inverse=True); weld = weld.reshape(-1)
    W = weld.max() + 1
    e = np.r_[tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]; e = weld[np.r_[e, e[:, ::-1]]]
    near = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (W, W)).tocsr(); near.data[:] = 1
    count = np.bincount(weld, minlength=W)
    one = lambda q: np.stack([np.bincount(weld, q[:, k], W) for k in range(q.shape[1])], 1) / count[:, None]

    def sky(k):
        p = P[order.index(k)]
        n = one(grid_normals(p, tri)); n = unit(n)[weld]
        A, B = (open_sky(p, s * n, tri, body.P, skin, f'{name}-fold') for s in (1, -1))
        # Which side is out is a matter of the whole piece of cloth, not of one point.
        lead = one(A[:, 3:] - B[:, 3:])
        for _ in range(12):
            lead = (lead + near @ lead) / (1 + near.sum(1).A)
        back = lead[weld, 0] < 0
        o = np.where(back[:, None], B, A); n = np.where(back[:, None], -n, n)
        v = one(np.c_[o[:, :3], o[:, 3:], n])
        for _ in range(2):
            v[:, 3:4] = .4 * v[:, 3:4] + .6 * (near @ v[:, 3:4]) / np.maximum(near.sum(1).A, 1)
        sure = smooth(.05, .24, v[:, 3:4])
        s, g = sure + 1e-4, (sure + 1e-4) * v[:, 3:4]
        for _ in range(24):
            s, g = s + near @ s, g + near @ g
            top = s.max(); s, g = s / top, g / top
        fill = .62 * g / np.maximum(s, 1e-30)
        w = np.clip(sure * v[:, 3:4] + (1 - sure) * np.maximum(fill, v[:, 3:4]), LEAST, 1)
        return np.c_[unit(unit(v[:, :3]) * sure + unit(v[:, 4:7]) * (1.15 - sure)), w][weld]

    first, turn = m['cycles']['walk']
    still, going = sky(0), np.mean([sky(first + 1 + turn * i // 4) for i in range(4)], 0)
    keep = trim > 0                                       # pins, buttons and cords stay as they are
    for key, q in (('still', still), ('going', going)):
        at, l, _ = m['arrays'][key]
        old = a[key].reshape(-1, 4)
        new = np.c_[np.rint(unit(q[:, :3]) * 127) + 128, np.rint(q[:, 3] * 255)].astype('u1')
        new[keep] = old[keep]
        print(name, key, 'darker than an eighth:', round(float((old[:, 3] < 32).mean()), 3), '->', round(float((new[:, 3] < 32).mean()), 3), ' middle', round(float(np.median(old[:, 3])) / 255, 2), '->', round(float(np.median(new[:, 3])) / 255, 2))
        a_new = new.tobytes()
        assert len(a_new) == l
        m.setdefault('_', {})[key] = (at, a_new)
    del a
    for at, b in m.pop('_').values():
        data[at:at + len(b)] = b
    with open(f'{ROOT}/assets/dress/{name}.cloth', 'wb') as f:
        f.write(head + gzip.compress(bytes(data), 9, mtime=0))


if __name__ == '__main__':
    for n in sys.argv[1:]:
        light(n)
