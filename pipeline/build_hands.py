"""Hands and feet for the crowd, with separate toes, nails and knuckles.

Run: python3.11 pipeline/build_hands.py
Source: MakeHuman base mesh, shapes, weights and skins (CC0, external_assets/mpfb2).
The bodies are Rocketbox's (MIT). Their own hands have flat-sided fingers and
their feet no toes to speak of, so MakeHuman's are laid on the same finger bones
and joined at wrist and shin. Every recorded movement and every grip still fits.
Output: generated/people/limbs-man_a.bin, limbs-woman_a.bin, limbs.jpg (light skin above, dark below).
"""
import glob, json, os
import numpy as np
from PIL import Image
import build_cast as bc

OUT = bc.ROOT + '/generated/people/'
WEIGHTS = json.load(open(bc.D + 'rigs/standard/weights.default.json'))['weights']
WHO = {
    'man_a': dict(sex='male', age=32, weight=.42, muscle=.72, more={'hand-fingers-diameter-incr': .35, 'hand-scale-incr': .10}),
    'woman_a': dict(sex='female', age=28, weight=.40, muscle=.45, more={}),
}
U0, U1, V0, V1 = .015, .772, .004, .204  # the strip of the skin picture that holds hands and feet
unit = lambda v: v / np.linalg.norm(v)
smooth = bc.smooth


def frame(a, b, ref):
    """y along the bone, z towards ref."""
    y = unit(b - a); z = unit(ref - y * (ref @ y))
    return np.stack([np.cross(y, z), y, z], 1)


def nearest(points, p, t, chunk=400):
    """Closest points on a mesh: position, triangle, weights of its corners."""
    a, b, c = p[t[:, 0]], p[t[:, 1]], p[t[:, 2]]; ab, ac = b - a, c - a
    at, tri, bary = np.zeros_like(points), np.zeros(len(points), int), np.zeros((len(points), 3))
    for s in range(0, len(points), chunk):
        q = points[s:s + chunk, None]; ap = q - a
        d1, d2 = (ab * ap).sum(-1), (ac * ap).sum(-1); bp = q - b; d3, d4 = (ab * bp).sum(-1), (ac * bp).sum(-1); cp = q - c; d5, d6 = (ab * cp).sum(-1), (ac * cp).sum(-1)
        va, vb, vc = d3 * d6 - d5 * d4, d5 * d2 - d1 * d6, d1 * d4 - d3 * d2
        with np.errstate(all='ignore'):
            k = 1 / (va + vb + vc); v, w = vb * k, vc * k
            e = lambda x, y: np.clip(np.nan_to_num(x / y), 0, 1)
            ea, eb, ec = e(d1, d1 - d3), e(d2, d2 - d6), e(d4 - d3, (d4 - d3) + (d5 - d6))
        inside = (va >= 0) & (vb >= 0) & (vc >= 0)
        cand = [(np.where(inside, 1 - v - w, 0), np.where(inside, v, 0), np.where(inside, w, 0)), (1 - ea, ea, 0 * ea), (1 - eb, 0 * eb, eb), (0 * ec, 1 - ec, ec)]
        best = np.full(ap.shape[:2], np.inf); W = np.zeros(ap.shape[:2] + (3,))
        for i, (x, y, z) in enumerate(cand):
            r = ((x[..., None] * a + y[..., None] * b + z[..., None] * c - q) ** 2).sum(-1)
            if i == 0: r = np.where(inside, r, np.inf)
            m = r < best; best = np.where(m, r, best); W[m] = np.stack([x, y, z], -1)[m]
        j = best.argmin(1); r = np.arange(len(j)); tri[s:s + chunk] = j; bary[s:s + chunk] = W[r, j]
        at[s:s + chunk] = W[r, j, :1] * a[j] + W[r, j, 1:2] * b[j] + W[r, j, 2:] * c[j]
    return at, tri, bary


def neighbours(faces, n):
    import scipy.sparse as sp
    e = np.array([(f[i], f[(i + 1) % len(f)]) for f in faces for i in range(len(f))])
    m = sp.csr_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)); m.data[:] = 1
    return sp.diags(1 / np.maximum(m.sum(1).A1, 1)) @ m


PLATES = {}  # which quads are nail: found on the first body, the same for all
def nails(P, J):
    """The nail plates of the base mesh. For each point: millimetres inside the plate's edge (negative outside) and
    the way along it, 0 at the root and 1 at the free edge."""
    depth, along = np.full(bc.NV, -3.), np.zeros(bc.NV); F = bc.GROUPS['body']; found = []
    for side in 'lr':
        kn = [J(f'{side}-finger-{k}-1') for k in range(2, 6)]; w = J(f'{side}-hand'); N = unit(np.cross(kn[0] - w, kn[3] - w)) * (1 if side == 'l' else -1)
        for kind, count in (('finger', 5), ('toe', 5)):
            for f in range(1, count + 1):
                last = 2 if kind == 'toe' and f == 1 else 3
                a, b = J(f'{side}-{kind}-{f}-{last}'), J(f'{side}-{kind}-{f}-{last + 1}'); y = unit(b - a)
                s = np.zeros(bc.NV)
                for v, q in WEIGHTS[f'{kind}{f}-{last}.{side.upper()}']: s[v] += q
                fs = [[c[0] for c in q] for q in F if min(s[c[0]] for c in q) > .30]; mid = np.array([P[q].mean(0) for q in fs])
                n = np.array([unit(np.cross(P[q[2]] - P[q[0]], P[q[3]] - P[q[1]])) for q in fs])
                back = np.array([0, 1., 0]) if kind == 'toe' else N if f > 1 else unit(np.cross(y, kn[0] - a)) * (1 if side == 'l' else -1)
                back = unit(back - y * (back @ y)); reach = (P[[v for q in fs for v in q]] - a) @ y; top = reach.max()
                edges = {}
                for i, q in enumerate(fs):
                    for k in range(4): edges.setdefault(frozenset((q[k], q[(k + 1) % 4])), []).append(i)
                # Start from the broadest quad that looks backwards and spread over its broad neighbours: a ring of
                # narrow quads, the fold of skin, runs round every plate. Then follow it out to the free edge.
                area = np.array([np.linalg.norm(np.cross(P[q[2]] - P[q[0]], P[q[3]] - P[q[1]])) for q in fs]); score = area * (n @ back > .72) * ((mid - a) @ y > .42 * top)
                short = np.array([min(np.linalg.norm(P[q[i]] - P[q[(i + 1) % 4]]) for i in range(4)) for q in fs]); seed = int(score.argmax()); plate, open_ = {seed}, [seed]; x = np.cross(y, back)
                for onward_only in (False, True):
                    open_ = list(plate)
                    while open_:
                        i = open_.pop()
                        for k in range(4):
                            for j in edges[frozenset((fs[i][k], fs[i][(k + 1) % 4]))]:
                                if j in plate or n[j] @ n[i] < .78 or n[j] @ back < .35: continue
                                step_ = mid[j] - mid[i]
                                if (step_ @ y > 1.2 * abs(step_ @ x)) if onward_only else (short[j] > .35 * np.sqrt(area[seed]) and (step_ @ n[i] <= 0 or n[j] @ n[i] > .93)): plate.add(j); open_.append(j)
                    if not onward_only: broad = set(plate)
                # A single quad at one corner of the edge would make the nail lopsided.
                beside = lambda j: any(i in plate and i != j and abs((mid[i] - mid[j]) @ x) > 1.2 * abs((mid[i] - mid[j]) @ y) for k in range(4) for i in edges[frozenset((fs[j][k], fs[j][(k + 1) % 4]))])
                plate = broad | {j for j in plate - broad if beside(j)}
                plate = PLATES.setdefault((side, kind, f), {tuple(fs[i]) for i in plate}); plate = {i for i, q in enumerate(fs) if tuple(q) in plate}
                rim = [e for e, l in edges.items() if len([i for i in l if i in plate]) == 1]; ids = {v for i in plate for v in fs[i]}; edge = {v for e in rim for v in e}
                A, B = np.array([P[list(e)[0]] for e in rim]), np.array([P[list(e)[1]] for e in rim])
                yy = (P[list(ids)] - a) @ y; lo, hi = yy.min(), yy.max(); found.append((kind, f, len(plate), round((hi - lo) * 1000, 1)))
                for v in {v for q in fs for v in q}:
                    t = np.clip(((P[v] - A) * (B - A)).sum(1) / ((B - A) ** 2).sum(1), 0, 1); d = np.linalg.norm(A + t[:, None] * (B - A) - P[v], axis=1).min() * 1000
                    depth[v] = 0 if v in edge else d if v in ids else -min(d, 3); along[v] = ((P[v] - a) @ y - lo) / (hi - lo)
    print('nails', found[:10]); return depth, along


def build(body):
    c = WHO[body]; names, rest, parts = bc.read_glb(bc.WEB + body + '.glb'); B = parts['body']; bp, bt = B['p'], B['t']
    P = bc.BASE + bc.macro(c)
    for k, s in c['more'].items():
        for side in 'lr': P = P + s * bc.target(f'hands/{side}-{k}')
    P = P * .1; J = lambda k: P[bc.joint[k]].mean(0); plate, onward = nails(P, J)
    owner = np.array([names[i] for i in range(len(names))])[B['j']]
    out = dict(p=[], n=[], uv=[], j=[], w=[], t=[], skin=[], seam=[], digit=[]); base = 0; planes = []
    for side, S in (('l', 'L_'), ('r', 'R_')):
        share = lambda bones: (lambda s: ([s.__setitem__(v, s[v] + w) for b in bones for v, w in WEIGHTS.get(f'{b}.{side.upper()}', [])], s)[1])(np.zeros(bc.NV))
        mine = np.array([[str(k).startswith(S) for k in row] for row in owner])
        for limb in ('hand', 'foot'):
            if limb == 'hand':
                W, E = J(f'{side}-hand'), J(f'{side}-elbow'); w0, e0 = rest[S + 'Hand'], rest[S + 'Forearm']
                knuckle = [J(f'{side}-finger-{k}-1') for k in range(2, 6)]; own = [rest[f'{S}Finger{k}'] for k in range(1, 5)]
                N, N0 = unit(np.cross(knuckle[0] - W, knuckle[3] - W)), unit(np.cross(own[0] - w0, own[3] - w0))
                mid, mid0 = np.mean(knuckle, 0), np.mean(own, 0); F, F0 = frame(W, mid, N), frame(w0, mid0, N0)
                long = np.linalg.norm(mid0 - w0) / np.linalg.norm(mid - W); wide = np.linalg.norm(own[0] - own[3]) / np.linalg.norm(knuckle[0] - knuckle[3])
                thick = (long + wide) / 2; print(body, side, 'hand long', round(long, 3), 'wide', round(wide, 3))
                palm = lambda v: w0 + ((v - W) @ F * [wide, long, thick]) @ F0.T
                A, A0 = frame(E, W, N), frame(e0, w0, N0)
                arm = lambda v: w0 + ((v - W) @ A * thick) @ A0.T
                bones = {'wrist': palm, 'lowerarm02': arm, 'lowerarm01': arm}
                def metacarpal(k):
                    a, b = W + (knuckle[k] - W) * .15, knuckle[k]; miss = own[k] - palm(b)
                    return lambda v: palm(v) + np.clip((v - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1.25)[:, None] ** 1.5 * miss
                for k in range(4): bones[f'metacarpal{k + 1}'] = metacarpal(k)
                skin = {}
                for f in range(1, 6):
                    q = [J(f'{side}-finger-{f}-{s}') for s in (1, 2, 3)]; r = [rest[f'{S}Finger{f - 1}'], rest[f'{S}Finger{f - 1}1'], rest[f'{S}Finger{f - 1}2']]
                    ref, ref0 = (N, N0) if f > 1 else (unit(knuckle[0] - q[0]), unit(own[0] - r[0]))
                    # The end of the last bone: as far as the finger itself reaches.
                    def tip(points, a, before):
                        d = unit(unit(points.mean(0) - a) + unit(a - before)); return a + d * ((points - a) @ d).max()
                    last = share([f'finger{f}-3']) > .6; q.append(tip(P[last], q[2], q[1]))
                    m = ((owner == f'{S}Finger{f - 1}2') * B['w']).sum(1) > .6; r.append(tip(bp[m], r[2], r[1]))
                    for s in range(3):
                        a, b, a0, b0 = q[s], q[s + 1], r[s], r[s + 1]
                        if f == 1 and s == 0: a0 = palm(a)  # Rocketbox's thumb begins half way along the ball of the thumb
                        k = np.linalg.norm(b0 - a0) / np.linalg.norm(b - a); G, G0 = frame(a, b, ref), frame(a0, b0, ref0); g = thick * (.97 if f > 1 else 1)
                        bones[f'finger{f}-{s + 1}'] = lambda v, a=a, a0=a0, G=G, G0=G0, k=k, g=g: a0 + ((v - a) @ G * [g, k, g]) @ G0.T
                        skin[f'finger{f}-{s + 1}'] = f'{S}Finger{f - 1}' + ['', '1', '2'][s]
                        if f == 1 and s == 0: skin[f'finger{f}-{s + 1}'] = S + 'Finger0'
                    print('  finger', f, 'length', [round(float(np.linalg.norm(r[s + 1] - r[s]) * 100), 1) for s in range(3)], 'MakeHuman', [round(float(np.linalg.norm(q[s + 1] - q[s]) * 100), 1) for s in range(3)])
                back = unit(E - W); far = lambda v: (v - W) @ back
                near_bones = share(list(bones)) > .35
                pick = near_bones & (far(P) < .068) & (np.linalg.norm(P - W, axis=1) < .30)
            else:
                K, H = J(f'{side}-ankle'), rest[S + 'Foot']; toe = np.mean([J(f'{side}-toe-{k}-1') for k in (2, 3)], 0); toe0 = rest[S + 'Toe0']
                flat = lambda v: v * [1, 0, 1]
                y, y0 = unit(flat(toe - K)), unit(flat(toe0 - H)); up = np.array([0, 1., 0]); F, F0 = (np.stack([np.cross(q, up), q, up], 1) for q in (y, y0))
                sole = share(['foot'] + [f'toe{a}-{b}' for a in range(1, 6) for b in (1, 2, 3)]) > .5
                own = (((owner == S + 'Foot') | (owner == S + 'Toe0')) * B['w']).sum(1) > .5
                L, L0 = (P[sole] - K) @ F, (bp[own] - H) @ F0
                span = lambda a, i: (a[:, i].min(), a[:, i].max()); (m0, m1), (n0, n1) = span(L, 1), span(L0, 1); k = (n1 - n0) / (m1 - m0)
                (x0, x1), (z0, z1) = span(L, 0), span(L0, 0); wide = (z1 - z0) / (x1 - x0); floor, floor0 = P[sole][:, 1].min(), bp[own][:, 1].min()
                high = (H[1] - floor0) / (K[1] - floor); print(body, side, 'foot long', round(k, 3), 'wide', round(wide, 3), 'high', round(high, 3))
                def place(v):
                    q = (v - K) @ F; q = np.stack([(q[:, 0] - x0) * wide + z0, (q[:, 1] - m0) * k + n0, (v[:, 1] - floor) * high], 1)
                    r = H + q[:, :1] * F0[:, 0] + q[:, 1:2] * F0[:, 1]; r[:, 1] = floor0 + q[:, 2]; return r
                bones, skin = {'foot': place}, {}
                pick = (share(['foot', 'lowerleg02', 'lowerleg01'] + [f'toe{a}-{b}' for a in range(1, 6) for b in (1, 2, 3)]) > .35) & ((P[:, 1] - floor) * high < .200)
                ball = (((toe - K) @ F)[1] - m0) * k + n0
            faces = [f for f in bc.GROUPS['body'] if all(pick[v[0]] for v in f)]; ids = sorted({v[0] for f in faces for v in f}); at = {v: i for i, v in enumerate(ids)}; q = P[ids]
            quads = [[at[v[0]] for v in f] for f in faces]
            if limb == 'hand':
                w = {b: share([b])[ids] for b in bones}; total = sum(w.values()); total = np.where(total < 1e-4, 1, total)
                v = sum((w[b] / total)[:, None] * bones[b](q) for b in bones)
                away = (v - w0) @ unit(e0 - w0)  # metres from the wrist towards the elbow
                hold = smooth(-.012, .020, away); offset = .0003
                n0 = unit(e0 - w0); planes.append([*n0, float(n0 @ w0) + .028, *(w0 - n0 * .08), .17, .0355 - .028])
            else:
                v = place(q); high_ = v[:, 1]; along = (v - H) @ F0[:, 1]
                # On the instep the sandal straps already lie on the old foot, so the new one keeps its shape there.
                hold = np.maximum(smooth(.085, .118, high_), .85 * (1 - smooth(ball - .035, ball + .004, along)))
                offset = .0003 * smooth(.075, .11, high_)
                planes.append([0, 1, 0, .138, *(H + F0[:, 1] * .05), .22, .009])
            M = neighbours(quads, len(ids))
            by = bt[(np.linalg.norm(bp[bt].mean(1) - v.mean(0), axis=1) < np.linalg.norm(v - v.mean(0), axis=1).max() + .08)]  # the part of the body round about
            for turn in range(4):
                goal, tri, b = nearest(v, bp, by); d = goal - v
                for _ in range(10): d = .5 * d + .5 * (M @ d)
                v = v + d * hold[:, None]
            tris = np.array([t for f in quads for t in ([f[0], f[1], f[2]], [f[0], f[2], f[3]])])
            n = bc.normals(v, tris, np.arange(len(v)), len(v)); v = v + n * np.broadcast_to(offset, len(v))[:, None]
            # Joints: near the join as the body has them, fingers by MakeHuman's own shares.
            goal, tri, b = nearest(v, bp, by); W4 = np.zeros((len(v), len(names)))
            for k in range(3):
                for a in range(4): np.add.at(W4, (np.arange(len(v)), B['j'][by[tri, k], a]), b[:, k] * B['w'][by[tri, k], a])
            old = sum(b[:, k:k + 1] * B['n'][by[tri, k]] for k in range(3)); at_skin = sum(b[:, k:k + 1] * B['uv'][by[tri, k]] for k in range(3))
            if limb == 'hand':
                mineW = np.zeros_like(W4)
                for bname in bones: mineW[:, names.index(skin.get(bname, S + ('Forearm' if 'lowerarm' in bname else 'Hand')))] += w[bname] / total
                s = smooth(-.025, .010, away)[:, None]; W4 = W4 * s + mineW * (1 - s)
            else:
                for _ in range(6): W4 = .5 * W4 + .5 * (M @ W4)
            order = np.argsort(-W4, 1)[:, :4]; ww = np.take_along_axis(W4, order, 1); ww /= ww.sum(1, keepdims=True)
            strip = lambda t: ((bc.UV[t][0] - U0) / (U1 - U0), (bc.UV[t][1] - V0) / (V1 - V0))
            outside = [not all(-.002 < strip(uv)[1] < 1.002 for _, uv in f) for f in faces]; sleeve = v[sorted({i for o, qd in zip(outside, quads) if o for i in qd})]
            seam = 1 - smooth(.002, .034, np.array([np.linalg.norm(sleeve - x, axis=1).min() for x in v])) if len(sleeve) else smooth(.088, .126, v[:, 1])
            axis, foot_ = (unit(e0 - w0), w0) if limb == 'hand' else (np.array([0, 1., 0]), H * [1, 0, 1]); side_ = unit(np.cross(axis, [0, 0, 1.])); other = np.cross(axis, side_)
            turn_ = np.arctan2((v - foot_) @ other, (v - foot_) @ side_); height = (v - foot_) @ axis; round_ = .035
            corner, points, T = {}, [], []
            for f, qd, o in zip(faces, quads, outside):
                r = []; start = turn_[qd[0]]
                for (pv, t), i in zip(f, qd):
                    # Metres round and along the limb, in the measure of the strip: .757 by .2 metres.
                    uv = strip(t) if not o else ((start + (turn_[i] - start + np.pi) % (2 * np.pi) - np.pi + 4) * round_ / .757, np.clip((height[i] + .03) / .2, 0, 1))
                    key = (i, round(uv[0], 5), round(uv[1], 5))
                    if key not in corner: corner[key] = len(points); points.append((i, uv))
                    r.append(corner[key])
                T += [[r[0], r[1], r[2]], [r[0], r[2], r[3]]]
            I = np.array([a for a, _ in points]); uv = np.array([b for _, b in points]); T = np.array(T)
            # Each island of the picture has a scale of its own. The relief of the skin wants metres.
            import scipy.sparse as sp, scipy.sparse.csgraph as cg
            _, isle = cg.connected_components(sp.coo_matrix((np.ones(2 * len(T)), (np.r_[T[:, 0], T[:, 0]], np.r_[T[:, 1], T[:, 2]])), (len(I), len(I))), directed=False)
            m = uv * [.757, .2]; q = v[I]; cross = lambda a: (a[T[:, 1]] - a[T[:, 0]], a[T[:, 2]] - a[T[:, 0]]); (a, b_), (c_, d_) = cross(q), cross(m)
            real, drawn = np.linalg.norm(np.cross(a, b_), axis=1), np.abs(c_[:, 0] * d_[:, 1] - c_[:, 1] * d_[:, 0]); scale = np.ones(len(I))
            for k in range(isle.max() + 1):
                f = isle[T[:, 0]] == k; scale[isle == k] = np.sqrt(real[f].sum() / max(drawn[f].sum(), 1e-9)); print('    island', k, f.sum(), 'triangles, scale', round(scale[isle == k][0], 2))
            n = bc.normals(v, tris, np.arange(len(v)), len(v)); n = n + hold[:, None] * (old - n); n /= np.linalg.norm(n, axis=1, keepdims=True)
            out['skin'].append(at_skin[I]); out['seam'].append(seam[I])
            under = smooth(-.10, .55, -(n @ (N0 if limb == 'hand' else np.array([0, 1., 0]))) * (1 if limb == 'foot' or side == 'l' else -1))
            out['digit'].append(np.stack([(plate[ids] + 3) / 8, onward[ids] / 1.5 + .25, under, 0 * under], 1)[I]); out['digit'][-1][:, 3] = scale / 4
            out['p'].append(v[I]); out['n'].append(n[I]); out['uv'].append(uv); out['j'].append(order[I]); out['w'].append(ww[I])
            out['t'].append(T + base); base += len(I); print('  ', limb, len(I), 'points', len(T), 'triangles, moved', round(float(np.abs(d).max()) * 1000, 1), 'mm')
    o = {k: np.concatenate(v) for k, v in out.items()}
    bc.pack(OUT + f'limbs-{body}.bin', {'body': body, 'bones': names, 'planes': [[round(float(x), 5) for x in q] for q in planes]}, {
        'position': bc.i16(o['p'], 2), 'normal': np.round(o['n'] * 127).astype('i1'), 'uv': np.round(np.clip(o['uv'], 0, 1) * 65535).astype('<u2'), 'joints': o['j'].astype('u1'), 'weights': np.round(o['w'] * 65535).astype('<u2'), 'skin': np.round((o['skin'] % 1) * 65535).astype('<u2'), 'seam': np.round(o['seam'] * 255).astype('u1'), 'digit': np.round(np.clip(o['digit'], 0, 1) * 255).astype('u1'), 'index': o['t'].astype('<u2')})
    print(body, os.path.getsize(OUT + f'limbs-{body}.bin') // 1024, 'KB')
    return o


def picture():
    size = (1536, 408); sheet = Image.new('RGB', (size[0], 2 * size[1]))
    for i, mix in enumerate(([('young_caucasian_male', .6), ('middleage_caucasian_male', .4)], [('young_african_male', 1)])):
        img = 0
        for skin, k in mix: img = img + k * np.asarray(Image.open(glob.glob(f'{bc.MH}data/skins/{skin}/*.png')[0]).convert('RGB'), float)
        n = img.shape[0]; crop = img[int((1 - V1) * n):int((1 - V0) * n), int(U0 * n):int(U1 * n)]
        sheet.paste(Image.fromarray(np.uint8(np.clip(crop, 0, 255))).resize(size, Image.LANCZOS), (0, i * size[1]))
    sheet.save(OUT + 'limbs.jpg', quality=88); print('limbs.jpg', os.path.getsize(OUT + 'limbs.jpg') // 1024, 'KB')


if __name__ == '__main__':
    picture()
    for b in WHO: build(b)
