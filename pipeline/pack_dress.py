"""Pack simulated dress from out/dress into external_assets/people-web/NAME.dress for src/living/greek-dress.js.

File: uint32 header length, JSON header, then little-endian arrays at 4-byte offsets. Axes become y up, metres.
Standing and seated cloth is stored in the bind pose for skinning. The walk is stored as positions per frame.
"""
import json, os
import numpy as np
import true_sums  # noqa: F401  stops where sums come out wrong
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = ROOT + '/out/dress/', ROOT + '/external_assets/people-web/'
STEP = 2


def normals(P, Q):
    n = np.cross(P[Q[:, 2]] - P[Q[:, 0]], P[Q[:, 3]] - P[Q[:, 1]])
    out = np.zeros_like(P)
    for k in range(4):
        np.add.at(out, Q[:, k], n)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)


yup = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)
for name, still in (('tunic', ('stand', 'sit')), ('himation', ('stand', 'sit')), ('peplos', ('stand',))):
    d = {c: np.load(f'{SRC}{name}-{c}.npz') for c in ('walk', *still)}
    w = d['walk']
    Q = w['quads']
    assert all((d[c]['quads'] == Q).all() for c in still)
    key = np.concatenate([Q.reshape(-1, 1), np.round(w['uv'].reshape(-1, 2) * 1e4).astype(int)], 1)
    uniq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    src, uv = uniq[:, 0], w['uv'].reshape(-1, 2)[first]
    q = inv.reshape(-1, 4)
    order = np.argsort(w['mat'], kind='stable')
    q, mat = q[order], w['mat'][order]
    tri = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]], 1).reshape(-1, 3)
    split = int(3 * sum(len(set(t)) == 3 for t in tri[np.repeat(mat == 0, 2)]))
    tri = tri[[len(set(t)) == 3 for t in tri]]
    joints = np.argsort(-w['weights'], axis=1)[:, :4]
    weight = np.take_along_axis(w['weights'], joints, 1)
    weight /= weight.sum(1, keepdims=True)
    used = np.unique(joints)
    remap = {int(j): i for i, j in enumerate(used)}
    F = w['frames'][::STEP]
    lo, hi = yup(F).reshape(-1, 3).min(0), yup(F).reshape(-1, 3).max(0)
    arrays = {
        'index': tri.astype('<u2'), 'uv': uv.astype('<f4'),
        'joints': np.vectorize(remap.get)(joints)[src].astype('u1'), 'weights': np.round(weight[src] * 65535).astype('<u2'),
        'walk': np.round((yup(F)[:, src] - lo) / (hi - lo) * 65535).astype('<u2'),
        'walkNormal': np.round(yup(np.stack([normals(f, Q) for f in F]))[:, src] * 127).astype('i1'),
    }
    for c in still:
        arrays[c] = yup(d[c]['bind'])[src].astype('<f4')
        arrays[c + 'Normal'] = np.round(yup(normals(d[c]['bind'], Q))[src] * 127).astype('i1')
    head, body, at = {}, [], 0
    for k, a in arrays.items():
        raw = a.tobytes()
        raw += b'\0' * (-len(raw) % 4)
        head[k] = [at, int(a.size), a.dtype.str.lstrip('<|')]
        at += len(raw)
        body.append(raw)
    meta = dict(name=name, vertices=len(src), frames=len(F), seconds=len(w['frames']) / 30, lo=lo.tolist(), hi=hi.tolist(),
                bones=[str(w['names'][j]) for j in used], groups=[[0, split], [split, tri.size - split]], arrays=head)
    j = json.dumps(meta).encode()
    j += b' ' * (-len(j) % 4)
    open(f'{OUT}{name}.dress', 'wb').write(np.uint32(len(j)).tobytes() + j + b''.join(body))
    print(name, len(src), 'verts', len(tri), 'tris', len(F), 'frames', round(os.path.getsize(f'{OUT}{name}.dress') / 1e6, 2), 'MB')
