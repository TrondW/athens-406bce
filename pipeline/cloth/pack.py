"""Simulated garments made ready for the crowd.

    python3.11 pipeline/cloth/pack.py tunic peplos …      out/cloth/NAME.npz  ->  assets/dress/NAME.cloth

Every kept moment is turned back through the joints of its own pose. What is left is the shape of the cloth on
the resting body: fold, swing and lift without the stride itself. The game puts the joints back in, so the same
cloth follows a raised arm, a shorter step or a crouch it was never simulated for.

File: u32 length, JSON, then one gzip stream of all arrays. Points are whole eighths of a millimetre (i2, high and
low bytes apart, each moment less the one before); normals are folded onto an octahedron (two i1).
"""
import gzip, json, os, subprocess, sys
import numpy as np
from garments import Body, GARMENTS, OUT, ROOT, four, smooth, surface

TRIANGLES = {'tunic': (34000, 8000, 3000, 850, 190), 'exomis': (32000, 8000, 3000, 850, 190), 'himation': (36000, 10000, 3800, 1000, 190),
             'veil': (15000, 4000, 1500, 420, 120), 'mantle': (30000, 8000, 3000, 800, 190), 'chlamys': (24000, 6500, 2400, 640, 160),
             'peplos_long': (40000, 10000, 3800, 1050, 190),
             'peplos': (44000, 10000, 3800, 1050, 190), 'chiton': (46000, 10000, 3800, 1050, 190)}
FRAMES = {'walk': 16, 'carry': 16, 'run': 12}
UNIT = 8192


def grid_normals(P, tri):
    n = np.zeros_like(P)
    a, b, c = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]
    f = np.cross(b - a, c - a)
    for k in range(3):
        for e in range(3):
            n[:, e] += np.bincount(tri[:, k], f[:, e], len(P))
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def even(A, shape, closed, times):
    """Neighbours on the loom share their values, so no joint pulls a hard edge into the cloth."""
    G = A.reshape(*shape, -1)
    for _ in range(times):
        up, down = np.concatenate([G[1:], G[-1:]]), np.concatenate([G[:1], G[:-1]])
        if closed:
            left, right = np.roll(G, 1, 1), np.roll(G, -1, 1)
        else:
            left, right = np.concatenate([G[:, :1], G[:, :-1]], 1), np.concatenate([G[:, 1:], G[:, -1:]], 1)
        G = .5 * G + .125 * (up + down + left + right)
    return G.reshape(len(A), -1)


def joints(body, stand, row, shape, closed, head=False):
    """Which joints carry each point: the trunk above, the thigh and the shin below, with soft passages."""
    from scipy.spatial import cKDTree
    names = body.names
    skin = body.posed(row)
    W = np.zeros((len(skin), body.J))
    np.add.at(W, (np.arange(len(skin))[:, None], body.bi), body.bw)
    spine2 = names.index('Spine2')
    for i, n in enumerate(names):          # small joints hand their share to the large one they sit on
        side = n[:2]
        to = f'{side}UpperArm' if any(k in n for k in ('Forearm', 'Hand', 'Finger')) and side in ('L_', 'R_') else 'Spine2' if n in ('Neck', 'Head') and not head else None
        if to and n != to:
            W[:, names.index(to)] += W[:, i]
            W[:, i] = 0
    far = np.abs(body.P[:, 0]) < .42       # the skin of a hanging hand has no say over the skirt
    low_ = body.P[:, 1] < (9 if head else 1.56)
    trunk = [names.index(n) for n in ('Pelvis', 'Spine', 'Spine1', 'Spine2')]
    ids = np.where(far & low_)[0]
    d, j = cKDTree(skin[ids]).query(stand, k=10)
    near = (W[ids][j] / (d[..., None] + .015)).sum(1)
    keep = [i for i, n in enumerate(names) if n in ('Pelvis', 'Spine', 'Spine1', 'Spine2', 'L_Clavicle', 'R_Clavicle', 'L_UpperArm', 'R_UpperArm') or head and n in ('Neck', 'Head')]
    out = np.zeros_like(near)
    out[:, keep] = near[:, keep]
    x, y = stand[:, 0], stand[:, 1]
    arms = [names.index(n) for n in ('L_UpperArm', 'R_UpperArm', 'L_Clavicle', 'R_Clavicle')]
    out[:, arms] *= smooth(1.08, 1.24, y)[:, None]
    low = out.sum(1) < 1e-6
    out[low, names.index('Pelvis')] = 1
    out /= out.sum(1, keepdims=True)
    hip = .85 * smooth(.98, .80, y) + .15 * smooth(.80, .60, y)
    shin = smooth(.58, .40, y)
    left = smooth(-.13, .13, x)
    out *= (1 - hip)[:, None]
    for s, k in (('L_', left), ('R_', 1 - left)):
        out[:, names.index(s + 'Thigh')] += hip * (1 - shin) * k
        out[:, names.index(s + 'Calf')] += hip * shin * k
    out = even(out, shape, closed, 40)
    j, w = four(out)
    q = np.floor(w * 255 + .5).astype(int)
    q[:, 0] += 255 - q.sum(1)
    return j, q


def tuck(P, tri, info, by=.0045):
    """The ply that goes back up to the belt stays behind the blouse that hangs over it, by more than the
    lighter triangles of the game can lose; so does the blouse behind the turned-down top."""
    from scipy.spatial import cKDTree
    R, C, b, top = info['rows'], info['cols'], info['below'], info['below'] + info['above']
    G, moved = P.reshape(R, C, 3), 0
    r, reach = np.arange(R)[:, None], b + max(4, int(info['above'] * .55))
    low = b + 1 + np.argmin(G[b + 1:reach, :, 1], 0)                 # the lowest thread of the blouse in each column
    jobs = [((r > b) & (r < low - 1), (r > low + 1) & (r < low + int(.16 / info['step'])) & (r <= top), 1)]
    if info['over']:
        jobs.append(((r > b - int(.10 / info['step'])) & (r <= top - int(.06 / info['step'])), r > top + 2, -1))      # turned down, so its other face looks out
    for inner, outer, face in jobs:
        N = face * grid_normals(P, tri)
        i, o = (np.where(np.broadcast_to(m, (R, C)).reshape(-1))[0] for m in (inner, outer))
        if not len(i) or not len(o):
            continue
        d, j = cKDTree(P[o]).query(P[i], distance_upper_bound=.022)
        ok = np.isfinite(d)
        i, q = i[ok], o[j[ok]]
        s = ((P[i] - P[q]) * N[q]).sum(1)
        wrong = (s > -by) & (s < .02)
        P[i[wrong]] -= N[q[wrong]] * (s[wrong] + by)[:, None]
        moved += int(wrong.sum())
    return moved


def layered(name, F, names, tri, shape, closed):
    """A mantle lies on what is worn beneath it: in every moment it is lifted off those garments."""
    from scipy.spatial import cKDTree
    body = Body(GARMENTS[name]['sex'])
    beneath = []
    for n in GARMENTS[name]['under_']:
        if os.path.exists(f'{OUT}{n}.npz'):
            raw = np.load(f'{OUT}{n}.npz')
            beneath.append((raw['frames'].astype(float), raw['tri'].astype(int), json.loads(str(raw['info']))['names']))
    worst = []
    for n, l in names.items():
        for i, (k, a, b, t) in enumerate(l):
            skin = body.posed_with(body.M[a] * (1 - t) + body.M[b] * t)
            S = cKDTree(skin)
            P = F[k]
            for U, T, their in beneath:
                q = their.get(n) or their.get(n.replace('carry', 'walk'))
                if not q:
                    continue
                u = U[q[i * len(q) // len(l)][0]]
                m = grid_normals(u, T)
                out = u - skin[S.query(u)[1]]
                face = np.where((out * m).sum(1) > .2 * np.linalg.norm(out, axis=1))[0]
                tree = cKDTree(u[face])
                for turn in range(5):
                    d, j = tree.query(P, distance_upper_bound=.045)
                    ok = np.isfinite(d)
                    j = face[np.where(ok, j, 0)]
                    s = ((P - u[j]) * m[j]).sum(1)
                    need = np.where(ok & (s < .006) & (s > -.04), .006 - s, 0)
                    if turn == 0:
                        worst.append((need > .006).mean())
                    push = m[j] * need[:, None]
                    P += push if turn > 3 else (2.2 - .3 * turn) * even(push, shape, closed, 14 - 4 * turn)
    print(name, 'lay under the clothes beneath it in', round(100 * np.mean(worst), 1), 'points of a hundred, at worst', round(100 * np.max(worst), 1))


def octa(n):
    n = n / np.maximum(np.abs(n).sum(-1, keepdims=True), 1e-9)
    s = np.where(n[..., :2] >= 0, 1., -1.)
    p = np.where(n[..., 2:] >= 0, n[..., :2], (1 - np.abs(n[..., 1::-1])) * s)
    return np.clip(np.rint(p * 127), -127, 127).astype(np.int8)


def open_sky(P, N, tri, skin, skin_tri, name):
    f = f'{OUT}{name}.rays'
    with open(f, 'wb') as h:
        np.array([len(P), len(tri), len(skin), len(skin_tri)], '<i4').tofile(h)
        for a, t in ((P, '<f4'), (N, '<f4'), (tri, '<i4'), (skin, '<f4'), (skin_tri, '<i4')):
            np.ascontiguousarray(a).astype(t).tofile(h)
    subprocess.run([OUT + 'light', f, f + '.out'], check=True)
    return np.fromfile(f + '.out', '<f4').reshape(-1, 4)


def ring_band(F0, idx, below):
    """A narrow belt round the gathers. The kolpos hides its knot."""
    c = F0[idx[below]]
    mid = c.mean(0)
    a = np.arctan2(c[:, 0] - mid[0], c[:, 2] - mid[2])
    r = np.hypot(c[:, 0] - mid[0], c[:, 2] - mid[2])
    n = 60
    t = np.arange(n) / n * 2 * np.pi - np.pi
    d = np.abs((a[None] - t[:, None] + np.pi) % (2 * np.pi) - np.pi)
    out = np.where(d < .16, r[None], 0).max(1)
    for _ in range(6):
        out = np.maximum(out, .25 * np.roll(out, 1) + .5 * out + .25 * np.roll(out, -1))
    y = np.array([c[d[i] < .16, 1].mean() for i in range(n)])
    y = (np.roll(y, 1) + y + np.roll(y, -1)) / 3
    # Where the blouse hangs over it the belt keeps underneath.
    hang = F0[idx[below + 4:]].reshape(-1, 3)
    ha, hr = np.arctan2(hang[:, 0] - mid[0], hang[:, 2] - mid[2]), np.hypot(hang[:, 0] - mid[0], hang[:, 2] - mid[2])
    under = np.array([((np.abs((ha - t[i] + np.pi) % (2 * np.pi) - np.pi) < .11) & (np.abs(hang[:, 1] - y[i]) < .020) & (hr > out[i] - .004) & (hr < out[i] + .05)).any() for i in range(n)]).astype(float)
    under = np.maximum.reduce([np.roll(under, k) for k in (-1, 0, 1)])
    out = out - .024 * under
    high, P, UV, T = .024, [], [], []
    for k, (h, o) in enumerate(((-.5, .0010), (-.36, .0036), (.36, .0036), (.5, .0010))):
        for i in range(n + 1):
            j = i % n
            q = out[j] + o
            P.append([mid[0] + np.sin(t[j]) * q, y[j] + h * high, mid[2] + np.cos(t[j]) * q]); UV.append([i / n * out.mean() * 2 * np.pi, (h + .5) * high])
    for k in range(3):
        for i in range(n):
            a_, b_ = k * (n + 1) + i, (k + 1) * (n + 1) + i
            T += [[a_, a_ + 1, b_ + 1], [a_, b_ + 1, b_]]
    return np.array(P), np.array(UV), np.array(T)


def knob(at, up, along, r, high, n=10):
    """A round pin head or button, domed."""
    along = along - up * (along @ up)
    along /= np.linalg.norm(along)
    s = np.cross(up, along)
    P, T = [at + up * high], []
    for q, h in ((.62, .80), (.95, .38), (1., .0)):
        for i in range(n):
            a = i / n * 2 * np.pi
            P.append(at + (along * np.cos(a) + s * np.sin(a)) * r * q + up * high * h)
    for i in range(n):
        T.append([0, 1 + i, 1 + (i + 1) % n])
        for k in range(2):
            a, b = 1 + k * n + i, 1 + k * n + (i + 1) % n
            T += [[a, a + n, b + n], [a, b + n, b]]
    return np.array(P), np.zeros((len(P), 2)), np.array(T)


def pack(name):
    raw = np.load(f'{OUT}{name}.npz')
    F, uv, tri, info = raw['frames'].astype(float), raw['cloth'].astype(float), raw['tri'].astype(int), json.loads(str(raw['info']))
    g, body = GARMENTS[name], Body(info['sex'])
    R, C, step = info['rows'], info['cols'], info['step']
    closed = not info.get('wrap')
    idx = np.arange(R * C).reshape(R, C)
    kept = {}
    for n, l in info['names'].items():
        for k, a, b, t in l:
            kept[k] = body.M[a] * (1 - t) + body.M[b] * t
    if g.get('belt'):
        print(name, 'points tucked behind the blouse in each picture:', round(np.mean([tuck(p, tri, info) for p in F])))
    names = info['names']
    if g.get('under_'):
        layered(name, F, names, tri, (R, C), closed)
    s0, ra, rb, k0 = names['stand'][0]
    J, Q = joints(body, F[s0], ra, (R, C), closed, head=g['make'].__name__ == 'drape')
    w = Q / 255

    stand0 = [None]

    def rest(P, k, N=None):
        M = np.einsum('vk,vkij->vij', w, kept[k][J])
        A = np.linalg.inv(M[:, :, :3])
        # Where a crouch folds two joints onto one another the way back is steep: go no further from the
        # standing cloth than the picture needs, or a point would fly while its wearer gets up.
        O = stand0[0]
        S = np.swapaxes(M[:, :, :3], 1, 2)
        least = np.linalg.svd(M[:, :, :3], compute_uv=False)[:, -1]
        damp = .05 * np.clip(1 - (least / .45) ** 2, 0, 1)                      # Nakamura and Hanafusa 1986
        G = S @ np.linalg.inv(M[:, :, :3] @ S + damp[:, None, None] * np.eye(3)[None])
        p = np.einsum('vij,vj->vi', A, P - M[:, :, 3]) if O is None else O + np.einsum('vij,vj->vi', G, P - M[:, :, 3] - np.einsum('vij,vj->vi', M[:, :, :3], O))
        if N is None:
            return p
        n = np.einsum('vij,vj->vi', A, N)
        return p, n / np.linalg.norm(n, axis=1, keepdims=True)

    def moment(k):
        return rest(F[k], k, grid_normals(F[k], tri))

    stand = moment(s0)
    stand0[0] = stand[0]
    cycles, frames = {}, []
    for gait, count in FRAMES.items():
        if gait == 'carry' and gait + '1' not in names and 'balance' in names:
            # Not simulated: the skirt of the walk under the sleeves of a woman who stands with a load on her head.
            up = smooth(.96, 1.10, stand[0][:, 1])[:, None]
            p, q = moment(names['balance'][0][0])
            cycles[gait] = [len(frames), count]
            frames += [(a * (1 - up) + p * up, unit(b * (1 - up) + q * up)) for a, b in frames[:count]]
            continue
        if gait + '1' not in names:
            continue
        one, two = [[k for k, *_ in names[gait + i]] for i in '01']
        n = len(two)
        P, N = [], []
        for i in range(n):                 # the last turn runs back into the first, so the circle closes
            a = smooth(.35, 1., i / n)
            p, q = moment(two[i]); r, s = moment(one[i])
            P.append(p * (1 - a) + r * a); N.append(q * (1 - a) + s * a)
        P, N = np.array(P), np.array(N)
        if gait == 'carry':
            # Below the belt a load on the head changes nothing.
            up = smooth(.96, 1.10, stand[0][:, 1])[None, :, None]
            P, N = walked[0] * (1 - up) + P * up, walked[1] * (1 - up) + N * up
        elif gait == 'walk':
            walked = P, N
        cycles[gait] = [len(frames), count]
        for j in range(count):
            at = j * n / count
            o = np.arange(-4, 5); q = np.exp(-(o - (at - round(at))) ** 2 / 4.5); q /= q.sum(); ii = (round(at) + o) % n
            m = np.einsum('t,tvk->vk', q, N[ii])
            frames.append((np.einsum('t,tvk->vk', q, P[ii]), m / np.linalg.norm(m, axis=1, keepdims=True)))
    rests = {}
    for n in g['rests']:
        rests[n] = len(frames)
        frames.append(moment(names[n][0][0]))

    # Light in the folds: standing, and the middle of a stride.
    def sky(k):
        o = open_sky(F[k], grid_normals(F[k], tri), tri, body.posed_with(kept[k]), body.T, name)
        return np.c_[rest(F[k], k, o[:, :3])[1], even(o[:, 3:], (R, C), closed, 1)]
    walk = [k for k, *_ in names['walk1']]
    still, going = sky(s0), np.mean([sky(walk[len(walk) * i // 5]) for i in range(5)], 0)

    # One cut from hem to top, at her left side, where the loom width meets itself.
    U = uv[:, :2].copy()
    total = (R - 1) * step
    order = np.arange(R * C)
    if closed:
        cut = C // 4
        U[:, 0] = ((np.tile(np.arange(C), R) - cut) % C) * step
        extra = idx[:, cut]
        order = np.r_[order, extra]
        U = np.r_[U, np.c_[np.full(R, C * step), U[extra, 1]]]
        nxt = np.arange(C) + R * C
        quad = tri.copy()
        cols = quad % C
        wrap = (cols == cut).any(1) & (cols == (cut - 1) % C).any(1) & (quad < R * C).all(1)
        q = quad[wrap]
        on = q % C == cut
        q[on] = q[on] // C + R * C
        quad[wrap] = q
        tri = quad
    if info['over'] or info.get('wrap'):
        U[:, 1] = np.minimum(U[:, 1], total - U[:, 1])     # both long edges are hems
    pick = lambda a: a[order]

    small = f'{OUT}{name}.lod'
    look = [F[s0], *(F[walk[len(walk) * i // 3]] for i in range(3)), *(F[names[n][0][0]] for n in ('sit',) if n in names)]
    N0 = grid_normals(F[s0], raw['tri'].astype(int))
    more = np.concatenate([N0] + [p - look[0] for p in look[1:]], 1)
    with open(small + '.in', 'wb') as h:
        np.array([len(order), more.shape[1]], '<u4').tofile(h)
        pick(look[0]).astype('<f4').tofile(h); pick(more).astype('<f4').tofile(h); tri.astype('<u4').tofile(h)
    print(name, subprocess.run(['node', ROOT + '/pipeline/cloth/simplify.mjs', small + '.in', small + '.out', *map(str, TRIANGLES[name])], check=True, capture_output=True, text=True).stdout.strip())
    cut = np.fromfile(small + '.out', '<u4')
    sizes, cut = cut[:5], cut[5:]
    lists = np.split(cut, np.cumsum(sizes)[:-1])

    # Points in the order they are first drawn.
    first, where = np.unique(lists[0], return_index=True)
    first = first[np.argsort(where)]
    new = np.full(len(order), -1)
    new[first] = np.arange(len(first))
    lists = [new[l].reshape(-1, 3) for l in lists]
    src = order[first]
    J0, Q0, still0, going0 = J, Q, still, going
    P = [stand[0][src]] + [f[0][src] for f in frames]
    N = [stand[1][src]] + [f[1][src] for f in frames]
    J, Q, U, still, going, trim = J[src], Q[src], U[first], still[src], going[src], np.zeros(len(src), int)

    # Belt, pins, buttons: solid things that stay where they were fastened.
    solid = []
    M0 = kept[s0]
    if g.get('belt'):
        p, u, t = ring_band(F[s0], idx, info['below'])
        j, q = body.weights_at(np.array([[0, g['belt'], .08]]), k=8, ban=('Arm', 'Hand', 'Finger', 'Thigh', 'Forearm'))
        solid.append((p, u, t, np.repeat(j, len(p), 0), np.repeat(q, len(p), 0), 1, True))
    # The free edge at neck and arms is rolled and whipped with thread; at arm's length one sees how thick it is.
    if not info['over']:
        row, w_ = (R - 1 if info.get('wrap') else info['below'] + info['above']), g.get('roll', .0021)
        cols = np.arange(0, C, 2) if info.get('wrap') else (C // 4 + np.arange(0, C + 1, 2)) % C
        at, sides = idx[row, cols], 5
        ring = np.arange(sides) / sides * 2 * np.pi
        def rolled(p, n):
            c, n = p[at], n[at]
            t = np.gradient(c, axis=0)
            if not info.get('wrap'):
                t[0] = t[-1] = c[1] - c[-2]
            t = unit(t); n = unit(n - t * (n * t).sum(1, keepdims=True)); b = np.cross(t, n)
            out = np.cos(ring)[None, :, None] * n[:, None] + np.sin(ring)[None, :, None] * b[:, None]
            return (c[:, None] + out * w_).reshape(-1, 3), out.reshape(-1, 3)
        both = [rolled(*stand)] + [rolled(*f) for f in frames]
        base, K, S = len(P[0]), np.repeat(at, sides), len(at)
        P = [np.r_[a, b[0]] for a, b in zip(P, both)]; N = [np.r_[a, b[1]] for a, b in zip(N, both)]
        J, Q, trim = np.r_[J, J0[K]], np.r_[Q, Q0[K]], np.r_[trim, np.zeros(len(K), int)]
        run = np.arange(S) * 2 * step if info.get('wrap') else np.minimum(np.arange(S) * 2, C) * step
        U = np.r_[U, np.c_[np.repeat(run, sides), np.full(len(K), min(row * step, total - row * step) if info.get('wrap') else row * step)]]
        still, going = np.r_[still, still0[K]], np.r_[going, going0[K]]
        a_, b_ = (np.arange(S - 1)[:, None] * sides + np.arange(sides)).reshape(-1), (np.arange(S - 1)[:, None] * sides + (np.arange(sides) + 1) % sides).reshape(-1)
        t = np.r_[np.c_[a_, b_, b_ + sides], np.c_[a_, b_ + sides, a_ + sides]] + base
        lists[0] = np.r_[lists[0], t]
    pins = fastenings(body, g)
    if g['make'].__name__ == 'cloak':
        # One round brooch where the two edges meet over the right shoulder.
        c = idx[-4:, [int(round(q / step)) for q in (g['front'], g['front'] + g['loop'])]].reshape(-1)
        n = unit(stand[1][c].mean(0) + np.array([0, .6, .35]))
        at = stand[0][c].mean(0)
        at += n * ((stand[0][c] - at) @ n).max()
        pins = [(at, n, np.array([1., 0, 0]), .0165, .0085)]
    for at, up, along, r, high in pins:
        p, u, t = knob(at, up, along, r, high)
        j, q = body.weights_at(at[None], k=4, ban=('Finger',))
        solid.append((p, u, t, np.repeat(j, len(p), 0), np.repeat(q, len(p), 0), 2, False))
    for p, u, t, j, q, kind, posed in solid:
        q = np.floor(q * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1)
        if posed:
            M = np.einsum('vk,vkij->vij', q / 255, M0[j])
            p = np.einsum('vij,vj->vi', np.linalg.inv(M[:, :, :3]), p - M[:, :, 3])
        n = grid_normals(p, t)
        base = len(P[0])
        P = [np.r_[a, p] for a in P]; N = [np.r_[a, n] for a in N]
        J, Q, U, trim = np.r_[J, j], np.r_[Q, q], np.r_[U, u], np.r_[trim, np.full(len(p), kind)]
        still, going = (np.r_[a, np.c_[n, np.full(len(p), .8)]] for a in (still, going))
        for l in range(3 if kind == 1 else 2):
            lists[l] = np.r_[lists[l], t + base]

    store(name, info['sex'], body, np.array(P), np.array(N), J, Q, U, trim, still, going, lists, cycles, rests)


def store(name, sex, body, P, N, J, Q, U, trim, still, going, lists, cycles, rests):
    """Write one garment. P, N: moments x points x 3 on the resting body."""
    P = np.rint(P * UNIT).astype(int)
    N = octa(N)
    assert np.abs(P).max() < 32000
    # A load on the head is told as the difference from the plain walk.
    row = list(range(len(P)))
    if 'carry' in cycles:
        (a, n), (b, _) = cycles['walk'], cycles['carry']
        pair = [k + 1 + j for j in range(n) for k in (a, b)]
        row = [0] + pair + [k for k in row[1:] if k not in pair]
    P, N = P[row], N[row]
    D = np.diff(P, axis=0, prepend=0).astype('<i2')
    pose = D.view(np.uint8).reshape(*D.shape, 2)
    E = np.diff(N.astype(int), axis=0, prepend=0).astype(np.int8)       # wraps round, undone the same way
    use = sorted(set(J.reshape(-1).tolist()))
    arrays = dict(low=np.moveaxis(pose[..., 0], 2, 1), high=np.moveaxis(pose[..., 1], 2, 1), normal=np.moveaxis(E, 2, 1),
                  uv=np.rint(U * UNIT).astype('<u2'), joints=np.array([use.index(k) for k in J.reshape(-1)], 'u1'), weights=Q.astype('u1'), trim=trim.astype('u1'),
                  still=np.c_[np.rint(still[:, :3] * 127) + 128, np.rint(np.clip(still[:, 3], 0, 1) * 255)].astype('u1'), going=np.c_[np.rint(unit(going[:, :3]) * 127) + 128, np.rint(np.clip(going[:, 3], 0, 1) * 255)].astype('u1'))
    for i, l in enumerate(lists):
        arrays[f'index{i}'] = l.astype('<u2' if len(P[0]) < 65536 else '<u4')
    head, body_, at = {}, [], 0
    for k, a in arrays.items():
        b = np.ascontiguousarray(a).tobytes()
        b += b'\0' * (-len(b) % 4)
        head[k] = [at, a.size, a.dtype.str[1:] if a.dtype.str[1:] != 'b1' else 'u1']
        body_.append(b); at += len(b)
    h = json.dumps(dict(name=name, sex=sex, vertices=len(P[0]), unit=UNIT, moments=len(P), cycles={k: v for k, v in cycles.items()}, rests=rests, order=row, bones=[body.names[k] for k in use], bytes=at, arrays=head), separators=(',', ':')).encode()
    h += b' ' * (-len(h) % 4)
    os.makedirs(ROOT + '/assets/dress', exist_ok=True)
    with open(f'{ROOT}/assets/dress/{name}.cloth', 'wb') as f:
        f.write(np.array([len(h)], '<u4').tobytes() + h + gzip.compress(b''.join(body_), 9, mtime=0))
    print(name, len(P[0]), 'points', [len(l) for l in lists], 'triangles', len(P), 'moments', round(os.path.getsize(f'{ROOT}/assets/dress/{name}.cloth') / 1e6, 2), 'MB')
    if name != 'scythian':
        import foldlight
        foldlight.light(name)                              # without the arms, on whichever side lies open
    if name == 'himation':
        import plies
        plies.plies(name)                                  # wound twice round the arm: the ply beneath goes back beneath


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


def fastenings(body, g):
    """Heads of the shoulder pins, or the small buttons of an Ionic sleeve, on the resting body."""
    out = []
    if g.get('buttons'):
        arm = body.joint['L_Forearm'] - body.joint['L_UpperArm']
        for q in g['buttons']:
            run, base, reach = q * g['tight'], g['open'], body.joint['L_UpperArm'][0] - g['open']
            if run < reach:
                at, up, al = body.top(base + run), np.array([0, 1., 0]), np.array([1., 0, 0])
            else:
                axis = body.joint['L_UpperArm'] + arm * ((run - reach) / np.linalg.norm(arm))
                up = np.cross(np.cross(arm, [0, 1., 0]), arm); up /= np.linalg.norm(up)
                at, al = surface(body, axis, up), arm / np.linalg.norm(arm)
            for x in (1, -1):
                m = np.array([x, 1, 1])
                out.append(((at + up * .0125) * m, up * m, al * m, .0062, .0042))
    elif g.get('pin') and g['make'].__name__ == 'tube':
        for x in ((1,) if g.get('one') else (1, -1)):
            at = body.top(x * g['pin'])
            up = unit(np.array([.25 * x, 1., .55]))
            r = .0105 if info_rich(g) else .0075
            out.append((at + np.array([0, .015, .012]), up, np.array([1., 0, 0]), r, r * .55))
    return out


def info_rich(g):
    return g['sex'] == 'women'


Body.posed_with = lambda self, M: np.einsum('vij,vj->vi', np.einsum('vk,vkij->vij', self.bw, M[self.bi]), np.c_[self.P, np.ones(len(self.P))])

if __name__ == '__main__':
    for n in sys.argv[1:]:
        pack(n)
