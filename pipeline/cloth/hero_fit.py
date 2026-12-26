"""From a drape of hero_drape.py to what the page moves (src/game/hero-loom.js): a coarse net that is simulated and a
fine cloth that hangs on it.

    python3.11 pipeline/cloth/hero_fit.py sack cream …      $W/NAME.npz → assets/dress/hero-NAME.bin

The coarse net are the control points of a cubic B-spline surface along the threads; the fine points are what is left
over, in the frame of that surface. Standing still the fine cloth is the drape itself.
"""
import json, os, subprocess, sys
import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import factorized
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_drape import Body, GARMENTS, W, normals, smooth  # noqa: E402
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../assets/dress/')
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def basis(t):
    """Cubic B-spline: values and slopes of the four neighbours."""
    a = 1 - t
    return np.stack([a ** 3, 3 * t ** 3 - 6 * t ** 2 + 4, 3 * a ** 3 - 6 * a ** 2 + 4, t ** 3], -1) / 6, np.stack([-a ** 2, 3 * t ** 2 - 4 * t, -(3 * a ** 2 - 4 * a), t ** 2], -1) / 2


def knots(stops, step):
    """Fine rows to knots: straight between the stops, each stop a knot."""
    at, n = [0], 0
    for a, b in zip(stops, stops[1:]):
        n += max(1, int(round((b - a) / step))); at.append(n)
    return np.array(stops), np.array(at)


class Net:
    """The padded nets of all sheets one below the other: the picture that the shader reads."""
    def __init__(self):
        self.controls = 0; self.sheets = []; self.direct = []; self.ghost = []; self.wide = 0; self.high = 0

    def sheet(self, ids, flip=False):
        R, C = ids.shape; row = self.high; self.sheets.append(dict(row=row, rows=R, cols=C, flip=flip, ids=ids)); self.high += R + 2; self.wide = max(self.wide, C + 3); return len(self.sheets) - 1

    def close(self, over):
        """over[k](r, c): the control beyond the edge of sheet k where it is sewn on, or None where it ends."""
        w = self.wide; g = []
        for k, s in enumerate(self.sheets):
            R, C = s['rows'], s['cols']; at = lambda r, c: (s['row'] + r + 1) * w + c + 1
            self.direct += [(at(r, c), int(s['ids'][r, c])) for r in range(R) for c in range(C)]
            for r in range(R):
                for c, a, b in ((-1, 0, 1), (C, C - 1, C - 2)):
                    o = over(k, r, c)
                    if o is None: g.append((at(r, c), at(r, a), at(r, b)))
                    else: self.direct.append((at(r, c), int(o)))
            for r, a, b in ((-1, 0, 1), (R, R - 1, R - 2)):
                for c in range(-1, C + 1):
                    o = over(k, r, c) if 0 <= c < C else None
                    if o is None: g.append((at(r, c), at(a, c), at(b, c)))
                    else: self.direct.append((at(r, c), int(o)))
        self.high += 1; self.ghost = g; n = w * self.high
        # As one matrix: every cell of the picture out of the controls.
        rows, cols, val = [list(q) for q in zip(*[(t, c, 1.) for t, c in self.direct])]
        M = sp.csr_matrix((val, (rows, cols)), (n, self.controls)).tolil()
        for t, a, b in g: M[t] = 2 * M[a] - M[b]
        self.M = M.tocsr()

    def taps(self, sheet, s, t):
        q = self.sheets[sheet]; i = np.clip(np.floor(s).astype(int), 0, q['cols'] - 2); j = np.clip(np.floor(t).astype(int), 0, q['rows'] - 2)
        bs, ds = basis(s - i); bt, dt = basis(t - j); r = np.repeat(np.arange(len(s)), 16)
        cell = ((q['row'] + j[:, None, None] + np.arange(4)[None, :, None]) * self.wide + i[:, None, None] + np.arange(4)[None, None, :]).reshape(-1)
        make = lambda a, b: sp.csr_matrix(((b[:, :, None] * a[:, None, :]).reshape(-1), (r, cell)), (len(s), self.wide * self.high)) @ self.M
        return make(bs, bt), make(ds, bt), make(bs, dt)


def frame(du, dv, flip):
    n = unit(np.cross(du, dv)); t = unit(du); return t, np.cross(n, t), n * np.where(flip, -1, 1)[:, None]


def panels(info, step):
    """Two widths sewn into one tunic. → net, for every fine point (sheet, s, t), the rows that matter."""
    R, C, below, slot, k = info['rows'], info['cols'], info['below'], info['slot'], info['neck']
    fr, tr = knots([0, below, slot, R - 1], step); fc, tc = knots([0, k[0] - 1, k[-1] + 1, C - 1], step); r_, c_ = tr[-1] + 1, tc[-1] + 1
    net = Net(); F = np.arange(r_ * c_).reshape(r_, c_); B = np.full((r_, c_), -1); n = r_ * c_
    kb, ks, n0, n1 = tr[1], tr[2], tc[1], tc[2]
    for r in range(r_):
        for c in range(c_):
            if r < ks and c in (0, c_ - 1): B[r, c] = F[r, c]
            elif r == r_ - 1 and not n0 < c < n1: B[r, c] = F[r, c]
            else: B[r, c] = n; n += 1
    net.controls = n; net.sheet(F); net.sheet(B, True); both = (F, B)

    def over(q, r, c):
        o = both[1 - q]
        if r == r_: return None if n0 < c < n1 else o[r_ - 2, c]
        if r < 0: return None
        return (o[r, 1] if c < 0 else o[r, c_ - 2]) if r < ks else None
    net.close(over)
    rr, cc = np.mgrid[0:R, 0:C]; s = np.interp(cc.reshape(-1), fc, tc); t = np.interp(rr.reshape(-1), fr, tr)
    sheet = np.repeat([0, 1], R * C); free = {}
    lines = []  # free edges of the fine cloth: (points in order, direction out in (u, v), kind)
    g = np.arange(R * C).reshape(R, C); neck = np.arange(k[0] - 1, k[-1] + 2)
    for q in (0, 1):
        o = q * R * C
        lines += [(g[0] + o, (0, -1), 'hem'), (g[-1, neck] + o, (0, 1), 'hem'), (g[slot - 1:, 0] + o, (-1, 0), 'edge'), (g[slot - 1:, -1] + o, (1, 0), 'edge')]
    cu = np.interp(np.arange(c_), tc, fc) * info['step']; cv = np.interp(np.arange(r_), tr, fr) * info['step']
    return net, sheet, np.r_[s, s], np.r_[t, t], lines, dict(belt=int(kb), slot=int(ks), neck=[int(n0), int(n1)], cu=cu, cv=cv, shape=(R, C), stops=([below, slot], [k[0] - 1, k[-1] + 1]), row=rr.reshape(-1), col=cc.reshape(-1))


def rectangle(info, step):
    """One cloth, free on all four sides."""
    R, C, d = info['rows'], info['cols'], info['step']; fr, tr = knots([0, R - 1], step); fc, tc = knots([0, C - 1], step); r_, c_ = tr[-1] + 1, tc[-1] + 1
    net = Net(); net.controls = r_ * c_; net.sheet(np.arange(r_ * c_).reshape(r_, c_)); net.close(lambda q, r, c: None)
    rr, cc = np.mgrid[0:R, 0:C]; g = np.arange(R * C).reshape(R, C); lines = [(g[0], (0, -1), 'edge'), (g[-1], (0, 1), 'edge'), (g[:, 0], (-1, 0), 'edge'), (g[:, -1], (1, 0), 'edge')]
    return net, np.zeros(R * C, int), np.interp(cc.reshape(-1), fc, tc), np.interp(rr.reshape(-1), fr, tr), lines, dict(cu=np.interp(np.arange(c_), tc, fc) * d, cv=np.interp(np.arange(r_), tr, fr) * d, shape=(R, C), stops=([], []), row=rr.reshape(-1), col=cc.reshape(-1), a=info['a'], c=info['c'])


def fit(net, sheet, s, t, X):
    A = sp.vstack([net.taps(q, s[sheet == q], t[sheet == q])[0] for q in range(len(net.sheets))]).tocsr(); o = np.argsort(np.concatenate([np.where(sheet == q)[0] for q in range(len(net.sheets))])); A = A[o]
    # A little stiffness, so that no control runs away where the cloth is folded on itself.
    rows = []
    for q in net.sheets:
        i = q['ids']
        for a, b, c in ((i[:-2], i[1:-1], i[2:]), (i[:, :-2], i[:, 1:-1], i[:, 2:])): rows.append(np.stack([a.reshape(-1), b.reshape(-1), c.reshape(-1)], 1))
    q = np.concatenate(rows); n = len(q); D = sp.csr_matrix((np.tile([1, -2, 1], n), (np.repeat(np.arange(n), 3), q.reshape(-1))), (n, net.controls))
    solve = factorized((A.T @ A + .02 * (D.T @ D)).tocsc()); return np.stack([solve(A.T @ X[:, k]) for k in range(3)], 1)


def evaluate(net, sheet, s, t, c):
    P, U, V = (np.zeros((len(s), 3)) for _ in range(3)); flip = np.zeros(len(s), bool)
    for q, sh in enumerate(net.sheets):
        m = sheet == q; a, b, d = net.taps(q, s[m], t[m]); P[m], U[m], V[m] = a @ c, b @ c, d @ c; flip[m] = sh['flip']
    return P, *frame(U, V, flip)


def light(P, N, T, body):
    h = np.array([len(P), len(T), len(body.P), len(body.T)], '<i4'); f = W + 'light.in'
    with open(f, 'wb') as o:
        for a, y in ((h, '<i4'), (P, '<f4'), (N, '<f4'), (T, '<i4'), (body.P_, '<f4'), (body.T, '<i4')): o.write(np.ascontiguousarray(a, y).tobytes())
    subprocess.run(['taskpolicy', '-a', W + 'light', f, f + '.out'], check=True); r = np.fromfile(f + '.out', '<f4').reshape(-1, 4); os.remove(f); os.remove(f + '.out'); return r


def rolled(lines, X, N, P, frm, r):
    """A hem: the edge turned over and sewn, a cord as thick as two cloths. New points round the edge, on the old threads."""
    at, D, NN, tri = [], [], [], []; base = len(X)
    for ids, out, kind in lines:
        rad = r[kind]; ids = np.asarray(ids); e = X[ids]; along = unit(np.gradient(e, axis=0)); n = N[ids]; o = unit(np.cross(along, n)); inner = X[ids]
        # Out is away from the cloth.
        T_, B_, _ = (f[ids] for f in frm); want = T_ * out[0] + B_ * out[1] * (1 if not lines.flip[ids[0]] else -1); o *= np.where((o * want).sum(1) < 0, -1, 1)[:, None]
        ang = np.radians([150, 90, 35, -35, -90, -150]); ring = [(np.cos(a) - .35, np.sin(a)) for a in ang]; k = len(ring); first = base + len(at) * 0 + sum(map(len, at))
        for (x, y) in ring:
            at.append(ids); D.append(e + rad * (x * o + y * n)); NN.append(unit((x + .35) * o + y * n))
        m = len(ids); order = 1 if (np.cross(along, o) * n).sum() > 0 else -1
        for j in range(k - 1):
            for i in range(m - 1):
                a, b, c, d = first + j * m + i, first + j * m + i + 1, first + (j + 1) * m + i, first + (j + 1) * m + i + 1
                tri += [(a, b, c), (b, d, c)] if order > 0 else [(a, c, b), (b, c, d)]
    return np.concatenate(at), np.concatenate(D), np.concatenate(NN), np.array(tri)


class Lines(list):
    flip = None


def skins(body, row, P, ban, soft=6, net=None):
    """Joints and weights of the nearest skin, evened out along the net."""
    S = body.posed(row); ok = np.array([not any(b in n for b in ban) for n in body.names]); W_ = np.zeros((len(S), body.J)); np.add.at(W_, (np.arange(len(S))[:, None], body.bi), body.bw); W_[:, ~ok] = 0
    # The skin between its points too: cloth that lies on it has to go exactly where it goes.
    n = 5; bc = np.array([(i / n, j / n, 1 - (i + j) / n) for i in range(n + 1) for j in range(n + 1 - i)]); T = body.T; Q = np.einsum('kc,tcx->tkx', bc, S[T]).reshape(-1, 3); w3 = np.repeat(np.arange(len(T)), len(bc)); b3 = np.tile(bc, (len(T), 1))
    good = W_[T[w3]].sum(2).min(1) > .6; Q, w3, b3 = Q[good], w3[good], b3[good]; d, i = cKDTree(Q).query(P, 8); w = 1 / (d + .004) ** 2
    full = np.zeros((len(P), body.J))
    for k in range(8): full += w[:, k, None] * np.einsum('pc,pcj->pj', b3[i[:, k]], W_[T[w3[i[:, k]]]])
    full /= full.sum(1, keepdims=True); near = np.exp(-(d[:, 0] / .03) ** 2)[:, None] * .75
    for _ in range(soft): full = (1 - near) * (net @ full) + near * full
    j = np.argsort(-full, 1)[:, :4]; v = np.take_along_axis(full, j, 1); return j, v / v.sum(1, keepdims=True)


def clear(X, tri, body):
    """The valleys of the folds lifted off the skin of the trunk and the arms: breast and shoulder blades move under the cloth when
    he swings his arms, and the thin places are the first through which one would see them. The hills stay where they hang."""
    step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    d, i = cKDTree(body.P_).query(X, 6); nn = unit(body.N_[i].sum(1)); far = ((X - body.P_[i].mean(1)) * nn).sum(1); x, y = np.abs(X[:, 0]), X[:, 1]
    breast = step(1.08, 1.18, y) * (1 - step(1.40, 1.47, y) * (1 - step(.08, .13, x))) * (1 - step(.24, .30, x)); need = step(1.06, 1.10, y) * (1 - .5 * step(1.42, 1.47, y) * (1 - step(.08, .13, x))) * (.005 + .005 * breast)
    p = np.where((d[:, 0] < .05) & (far > -.03), np.clip(need - far, 0, .03), 0); e = np.r_[tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]; e = np.r_[e, e[:, ::-1]]; many = np.bincount(e[:, 0], minlength=len(X)).clip(1); q = p.copy()
    for _ in range(24): q = np.maximum(p, np.bincount(e[:, 0], q[e[:, 1]], len(X)) / many)
    print('  lifted off the skin: %d points, %.1f mm in the mean, %.1f at most' % ((q > .001).sum(), 1e3 * q[q > .001].mean(), 1e3 * q.max())); return X + nn * q[:, None]


def neckline(body, at, n_front, n_back):
    """One soft line round his neck: in front a round scoop, at the sides over the ridge of the shoulder, behind a shallow curve below it,
    everywhere a thread's breadth on the skin. at: half its width, how deep in front, how deep behind."""
    from scipy.interpolate import PchipInterpolator as Curve
    P = body.P_; wide, front, back = at; low = lambda px: P[(np.abs(P[:, 0] - px) < .013) & (P[:, 1] > 1.38) & (P[:, 1] < 1.62)]; ridge = [(lambda q: q[q[:, 1].argmax()])(low(s_ * wide)) for s_ in (1, -1)]; loop = []
    for sign, deep, count in ((1, front, n_front), (-1, back, n_back)):
        th = np.linspace(0, np.pi, 97); x = -wide * np.cos(th); t = (x + wide) / (2 * wide); y0 = ridge[1][1] * (1 - t) + ridge[0][1] * t; y = y0 + .003 - deep * np.sin(th) ** 1.15; keep, z = [], []
        for a, px, py in zip(th, x, y):
            if np.sin(a) < .42: continue
            m = (np.abs(P[:, 0] - px) < .013) & (np.abs(P[:, 1] - py) < .012) & (sign * (P[:, 2] - ridge[0][2]) > 0)
            if m.sum() > 2: keep.append(a); z.append(np.quantile(sign * P[m, 2], .9) * sign + sign * .006)
        z = Curve(np.r_[0, keep, np.pi], np.r_[ridge[1][2], z, ridge[0][2]])(th); from scipy.ndimage import gaussian_filter1d; z = z + np.sin(th) * (gaussian_filter1d(z, 4, mode='nearest') - z)
        q = np.stack([x, y, z], 1); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; u = np.linspace(0, l[-1], count + 2)[1:-1]; loop.append(np.stack([np.interp(u, l, q[:, k]) for k in range(3)], 1)); print('  neckline %s: %.0f cm, lowest %.3f, corners %.3f' % ('before' if sign > 0 else 'behind', 100 * l[-1], y.min(), y0.mean()))
    return np.r_[loop[0], loop[1][::-1]]


def sewn(X, to, tri, loops, step, fade=.045, lay=None):
    """A sewn edge is stiffer than the cloth: it runs in an even line, and the cloth beside it follows. In the drape it is only the
    last thread, crumpled and in places through itself. loops: closed rows of points (order, how even: centimetres)."""
    from scipy.ndimage import gaussian_filter1d
    n = to.max() + 1; P = np.zeros((n, 3)); P[to] = X; fixed, D0 = np.zeros(n, bool), np.zeros((n, 3))
    for ids, even in loops:
        w = to[ids]; w = w[np.r_[True, w[1:] != w[:-1]]]; w = w[:-1] if w[0] == w[-1] else w; e = P[w]
        if even < 0: fixed[w] = True; D0[w] = 0 if lay is None else lay(len(w)) - e; continue
        q = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[e, e[:1]], axis=0), axis=1))]; m = int(round(q[-1] / .004)); u = np.linspace(0, q[-1], m, endpoint=False)
        r = np.stack([np.interp(u, q, np.r_[e[:, k], e[:1, k]]) for k in range(3)], 1); g = lambda a: gaussian_filter1d(a, even / .4, axis=0, mode='wrap'); f = g(r); f += .85 * g(r - f)
        new = np.stack([np.interp(q[:-1], np.r_[u, q[-1]], np.r_[f[:, k], f[:1, k]]) for k in range(3)], 1); fixed[w] = True; D0[w] = new - e
    e = to[np.r_[tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]]; e = np.unique(np.sort(e[e[:, 0] != e[:, 1]], 1), axis=0); A = sp.csr_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)); deg = np.asarray(A.sum(1)).ravel()
    # The way of the edge fades into the cloth over four centimetres.
    L = sp.diags(deg + 6 * (step / fade) ** 2) - A; free = np.where(~fixed)[0]; solve = factorized(L[free][:, free].tocsc()); rhs = A[free][:, np.where(fixed)[0]] @ D0[fixed]; D = D0.copy(); D[free] = np.stack([solve(rhs[:, k]) for k in range(3)], 1); P += D
    # And right beside it no crumple stays.
    near = fixed.astype(float); W1 = sp.diags(1 / np.maximum(deg, 1)) @ A
    for _ in range(5): near = np.maximum(near, .8 * (W1 @ near) * 1.2).clip(0, 1)
    near[fixed] = 0
    for _ in range(14): P += (near * .5)[:, None] * (W1 @ P - P)
    if lay:
        # What the lower edge leaves over lay in one fold right under it: it is given to the cloth of the whole breast.
        ring = np.where(fixed, 0, 99)
        for k in range(1, 24): ring[(ring == 99) & ((A @ (ring < k).astype(float)) > 0)] = k
        B = sp.diags(1 / np.maximum(deg, 1)) @ A - sp.identity(n); w = .004 * 2.2 ** np.maximum(0, ring - 9.); w[fixed] = 1e6; solve = factorized((B.T @ B + sp.diags(w)).tocsc()); P0 = P; P = np.stack([solve(w * P[:, k]) for k in range(3)], 1); print('  laid out under the neck: %.1f mm at most' % (1e3 * np.linalg.norm(P - P0, axis=1).max()))
    print('  edges laid even: %.1f mm at most, %.1f in the mean' % (1e3 * np.linalg.norm(D0, axis=1).max(), 1e3 * np.linalg.norm(D0[fixed], axis=1).mean())); return P[to]


def wool(X, info, soft, edge):
    """Thick wool makes no fold narrower than it is stiff: crumples of a few centimetres, which the drape leaves where much cloth
    lies on one place, are laid out, and the woven edge most of all. One sheet, free on four sides."""
    R, C = info['rows'], info['cols']; g = np.arange(R * C).reshape(R, C); rows, vals = [], []
    for a, b, c, at in ((g[:-2], g[1:-1], g[2:], (g[:, [0, 1, -2, -1]],)), (g[:, :-2], g[:, 1:-1], g[:, 2:], (g[[0, 1, -2, -1]],))):
        q = np.stack([a.reshape(-1), b.reshape(-1), c.reshape(-1)], 1); k = np.full(len(q), soft); k[np.isin(q[:, 1], at[0]) & np.isin(q[:, 0], at[0]) & np.isin(q[:, 2], at[0])] = edge; rows.append(q); vals.append(k)
    q, k = np.concatenate(rows), np.sqrt(np.concatenate(vals)); n = len(q); D = sp.csr_matrix(((np.tile([1., -2., 1.], (n, 1)) * k[:, None]).reshape(-1), (np.repeat(np.arange(n), 3), q.reshape(-1))), (n, R * C))
    solve = factorized((sp.identity(R * C) + D.T @ D).tocsc()); Y = np.stack([solve(X[:, i]) for i in range(3)], 1); print('  wool laid out: %.1f mm in the mean, %.1f at most' % (1e3 * np.linalg.norm(Y - X, axis=1).mean(), 1e3 * np.linalg.norm(Y - X, axis=1).max())); return Y


def combed(X, info, least):
    """The folds of a mantle run with its threads. Along the threads every bend that is shorter than `least` metres is a crumple of the
    narrow place between shoulder and arm, and it is combed out: what costs is that the bend changes, so a round shoulder stays round."""
    R, C = info['rows'], info['cols']; g = np.arange(R * C).reshape(R, C); q = np.stack([g[:, k:C - 3 + k].reshape(-1) for k in range(4)], 1); n = len(q); lam = (least / (2 * np.pi * info['step'])) ** 6
    D = sp.csr_matrix(((np.tile([-1., 3., -3., 1.], (n, 1)) * np.sqrt(lam)).reshape(-1), (np.repeat(np.arange(n), 4), q.reshape(-1))), (n, R * C)); solve = factorized((sp.identity(R * C) + D.T @ D).tocsc()); Y = np.stack([solve(X[:, i]) for i in range(3)], 1)
    print('  combed: %.1f mm in the mean, %.1f at most' % (1e3 * np.linalg.norm(Y - X, axis=1).mean(), 1e3 * np.linalg.norm(Y - X, axis=1).max())); return Y


def layered(X, info):
    """What lies under stays under: the first end inside the front that goes over it, the second end outside the back. Measured from the
    axis through him in cells of a centimetre by three degrees; what has to move moves with its neighbours."""
    from scipy.ndimage import gaussian_filter, maximum_filter, minimum_filter
    R, C = info['rows'], info['cols']; X = X.reshape(R, C, 3).copy(); s = np.arange(C)[None] * info['step'] * np.ones((R, 1)); a, b = (np.array(info[k])[:, None] for k in 'ac')
    ang, r = np.arctan2(X[..., 0], X[..., 2]), np.hypot(X[..., 0], X[..., 2]); row, col = (X[..., 1] / .01).astype(int), ((ang + np.pi) / (2 * np.pi) * 120).astype(int) % 120; low = X[..., 1] < 1.29; k = row * 120 + col
    first, second, round_ = s < a - .01, s > b + .03, (s > a + .06) & (s < b - .05)
    for mask, over_, sign, gap in ((first, round_ & (ang > -.6) & (s > (a + b) / 2), 1, .012), (second, round_ & (s < (a + b) / 2 + .1), -1, .026)):
        m = np.full(200 * 120, 9. if sign > 0 else -9.); np.minimum.at(m, k[over_ & low], r[over_ & low]) if sign > 0 else np.maximum.at(m, k[over_ & low], r[over_ & low]); m = m.reshape(200, 120)
        m = minimum_filter(m, (5, 3), mode=('nearest', 'wrap')) if sign > 0 else maximum_filter(m, (5, 3), mode=('nearest', 'wrap')); lim = m.reshape(-1)[k]; need = np.where(mask & low & (np.abs(lim) < 8), sign * (r - lim) + gap, 0).clip(0, .09)
        go = gaussian_filter(maximum_filter(need, 7), 2.2) * mask * smooth(1.31, 1.25, X[..., 1]) * (smooth(0, .06, np.where(sign > 0, a - s, s - b))); f = (r - sign * go) / r; X[..., 0] *= f; X[..., 2] *= f; print('  layer', 'under' if sign > 0 else 'over', 'moved %d points, %.0f mm at most' % ((need > 0).sum(), 1e3 * go.max()))
    return X.reshape(-1, 3)


def cling(X, info, tunic):
    """Round the right hip nothing holds the upper edge out from him: its border lies on the tunic over the belt, and from there the cloth
    goes out over the hip. tunic: the points of what is under it."""
    from scipy.ndimage import gaussian_filter, maximum_filter
    R, C = info['rows'], info['cols']; X = X.reshape(R, C, 3).copy(); cell = lambda P: ((P[..., 1] / .01).astype(int).clip(0, 199), ((np.arctan2(P[..., 0], P[..., 2]) + np.pi) / (2 * np.pi) * 120).astype(int) % 120)
    m = np.zeros((200, 120)); body = np.abs(tunic[:, 0]) < .20; np.maximum.at(m, cell(tunic[body]), np.hypot(tunic[body, 0], tunic[body, 2])); m = gaussian_filter(maximum_filter(m, (3, 5), mode=('nearest', 'wrap')), (1.2, 1.6), mode=('nearest', 'wrap'))
    top = X[..., 1].max(0); s = np.arange(C) * info['step']; round_ = (s > info['a'][-1] + .10) & (s < info['c'][-1] - .25); r = np.hypot(X[..., 0], X[..., 2]); k = smooth(1.17, 1.10, top) * smooth(.90, .97, top) * round_
    k = gaussian_filter(k, 6)[None] * smooth(.13, .035, top[None] - X[..., 1]); go = np.clip(r - m[cell(X)] - .014, 0, .14) * k; go = np.maximum(gaussian_filter(go, (1.5, 4)), .85 * go)
    f = (r - go) / r; X[..., 0] *= f; X[..., 2] *= f; print('  upper edge laid on the waist: %d points, %.0f mm at most' % ((go > .002).sum(), 1e3 * go.max())); return X.reshape(-1, 3)


def edges(info):
    """The neck, the two arm holes and the hem of a sewn tunic, as closed rows of points."""
    R, C, slot, k = info['rows'], info['cols'], info['slot'], info['neck']; F = np.arange(R * C).reshape(R, C); B = F + R * C; neck = np.arange(k[0] - 1, k[-1] + 2)
    return [(np.r_[F[-1, neck], B[-1, neck[::-1]]], 2.2), *[(np.r_[F[slot - 1:, c], B[slot - 1:, c][::-1]], 1.6) for c in (0, C - 1)], (np.r_[F[0], B[0][::-1]], .8)]


def hung(X, N, high):
    """A wide neck carries heavy wool by the shoulders alone: from each point of the shoulder soft folds run down and in across
    the breast and lose themselves over the belly, no two alike. Only outwards: the valleys stay where they hang."""
    x, y, z = X.T; q = np.zeros(len(X)); step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    for side, folds in ((1, ((12, 7, 1., .30), (30, 6.5, .8, .24), (50, 8, .55, .19))), (-1, ((8, 6.5, .75, .25), (25, 8, 1., .33), (47, 7, .7, .21)))):
        dx, dy = side * .118 - x, 1.425 - y; r = np.hypot(dx, dy) + 1e-6; a = np.degrees(np.arctan2(side * dx, dy))
        for at, wide, much, long in folds:
            bend = at + 26 * (r / .30) ** 2 * (at / 60); w = wide * (1 + .25 * np.sin(9 * r + at)); q = np.maximum(q, much * np.exp(-((a - bend) / w) ** 2) * step(.02, .09, r) * (1 - step(.55 * long, 1.15 * long, r)))
    q *= step(.0, .35, N[:, 2]) * (1 - step(.17, .21, np.abs(x))) * step(1.08, 1.14, y); print('  folds from the shoulders: %d points, %.1f mm at most' % ((q > .1).sum(), 1e3 * high * q.max())); return X + N * (high * q)[:, None]


def one(name, g, base=None):
    """One way of wearing it: the net, what is left over for the fine points, light, and who carries it. base: the first way, whose threads it shares."""
    d = np.load(W + name + '.npz'); info = json.loads(str(d['info'])); body = Body(); row = body.row(info.get('stance', 'idle')); body.P_ = body.posed(row); body.N_ = normals(body.P_, body.T)
    X = d['frames'][-1][d['to']].astype(float); tri = (d['tri'] if base is None else base['tri0']).astype(int); to = d['to']; N = unit(normals(d['frames'][-1].astype(float), to[tri]))[to]
    if info['kind'] == 'panels': 
        loops = edges(info); half = len(loops[0][0]) // 2; X = sewn(X, to, tri, [(loops[0][0], -1)], info['step'], .10, lambda n: neckline(body, g.get('neckline', (.118, .058, .020)), n // 2, n - n // 2))
        X = clear(sewn(X, to, tri, [(loops[0][0], -1), *loops[1:]], info['step']), tri, body)
    if g.get('hung'): out0 = np.sign(np.median((N * (X - X.mean(0)))[:, 2])) or 1; X = hung(X, N * out0, g['hung'])
    if info['kind'] == 'panels': P0 = np.zeros((to.max() + 1, 3)); P0[to] = X; N = unit(normals(P0, to[tri]))[to]
    if info['kind'] == 'rectangle': X = wool(X, info, .12, .6) if g.get('worn') or info.get('laid') else cling(layered(wool(combed(X, info, g.get('comb', .20)), info, .35, 5.), info), info, np.load(W + 'cream.npz')['frames'][-1]); N = unit(normals(X, tri))
    if base is None:
        net, sheet, s, t, lines, note = {'panels': panels, 'rectangle': rectangle}[info['kind']](info, g.get('knot', 5)); q = lambda a: np.round(a * 512) / 512; s, t = q(s), q(t)
    else: net, sheet, s, t, lines, note = (base[k] for k in ('net', 'sheet', 's', 't', 'lines', 'note'))
    c = fit(net, sheet, s, t, X); P, *frm = evaluate(net, sheet, s, t, c); flip = np.array([net.sheets[k]['flip'] for k in sheet]); lines = Lines(lines); lines.flip = flip
    out = (N * frm[2]).sum(1); side = (1 if np.median(out) > 0 else -1) if base is None else base['side']; N *= side; tri0 = tri; tri = tri if side > 0 else tri[:, ::-1]
    res = X - P; print(name, 'controls', net.controls, 'picture', net.wide, 'x', net.high, 'left over: mean %.1f mm, 99%% %.1f, most %.1f' % tuple(1e3 * f(np.linalg.norm(res, axis=1)) for f in (np.mean, lambda a: np.percentile(a, 99), np.max)), 'turned', (out * side < 0).mean().round(3))
    at, HD, HN, ht = rolled(lines, X, N, P, frm, {'hem': .0023, 'edge': .0017 if info['kind'] == 'panels' else .0013})
    L = light(np.r_[X + N * .001, X - N * .001], np.r_[N, -N], tri, body); sky, inside = L[:len(X), 3], L[len(X):, 3]
    # Where one layer touches another a single point sees nothing: it takes the light of the places round it.
    if info['kind'] == 'rectangle':
        from scipy.ndimage import median_filter, gaussian_filter
        sky, inside = (gaussian_filter(np.maximum(q, median_filter(q, 13, mode='nearest')), 1.2).reshape(-1) for q in (sky.reshape(info['rows'], info['cols']), inside.reshape(info['rows'], info['cols'])))
    loc = lambda V, i: np.stack([(V * f[i]).sum(1) for f in frm], 1); every = np.arange(len(X)); D = np.r_[loc(res, every), loc(HD - P[at], at)]; M = np.r_[loc(N, every), loc(HN, at)]
    link = links(net, note, c); smoothnet = link.pop('smooth'); kind = g.get('worn', info['kind'])
    if base is not None: e = base['link']['link'].astype(int); link = dict(length=np.linalg.norm(c[e[:, 0]] - c[e[:, 1]], axis=1).astype('<f4'))
    j, w = skins(body, row, c, BAN[kind], net=smoothnet); extra = rules(kind, net, note, c, body, row, j, w, info)
    Mj = body.M[row]; blend = np.einsum('ck,ckij->cij', w, Mj[j]); inv = np.linalg.inv(blend[:, :, :3]); bind = np.einsum('cij,cj->ci', inv, c - blend[:, :, 3])
    dn = np.einsum('cji,cj->ci', blend[:, :, :3], extra.pop('skin')); idx = np.r_[every, at]
    # Fourth number of detail: 1 the back sheet, 2 a point of the hem, then 7 bits of open sky outside and 6 inside.
    bits = sheet[idx] + 2 * np.r_[np.zeros(len(X)), np.ones(len(at))] + 4 * np.round(np.r_[sky, sky[at] * .85].clip(0, 1) * 127) + 512 * np.round(np.r_[inside, inside[at]].clip(0, 1) * 63)
    arrays = lambda scale: dict(detail=np.c_[np.round(D / scale * 32767), bits].astype('<i2'), normal=np.c_[np.round(M * 127), np.zeros(len(M))].clip(-127, 127).astype('i1'),
                                net=c.astype('<f4'), bind=bind.astype('<f4'), skin=dn.astype('<f4'), joints=j.astype('u1'), weights=w.astype('<f4'), **extra, **link)
    return dict(net=net, sheet=sheet, s=s, t=t, lines=lines, note=note, side=side, tri0=tri0, link=link, arrays=arrays, most=np.abs(D).max(), idx=idx, every=every, at=at, rim=ht, info=info, stance=np.round(body.M[row], 6).reshape(body.J, 12).tolist(), bones=[n.split('#')[-1] for n in body.names])


def build(name):
    g = GARMENTS[name]; b = one(name, g); ways = {w: one(f'{name}-{w}', GARMENTS[f'{name}-{w}'], b) for w in g.get('ways', [])}
    net, sheet, s, t, note, idx, every, at, info = (b[k] for k in ('net', 'sheet', 's', 't', 'note', 'idx', 'every', 'at', 'info'))
    up = np.array([net.sheets[k]['row'] for k in sheet]); step = info['step']; uv = np.stack([note['col'], note['row']], 1) * step; uv = np.r_[uv, uv] if len(uv) * 2 == len(s) else uv
    scale = max([b['most'], .045] + [w['most'] for w in ways.values()]) * 1.001
    arrays = dict(at=np.round(np.c_[s[idx] * 512, (t[idx] + up[idx]) * 512, np.r_[uv[every], uv[at]] * (32000 if uv.max() < 2 else 16000)]).astype('<u2'), **b['arrays'](scale),
                  direct=np.array(net.direct, '<u2').reshape(-1, 2), ghost=np.array(net.ghost, '<u2').reshape(-1, 3), rim=b['rim'].astype('<u2' if len(idx) < 65536 else '<u4'))
    for w, q in ways.items(): arrays |= {f'{w}.{k}': v for k, v in q['arrays'](scale).items()}
    head = dict(name=name, wide=net.wide, high=net.high, count=net.controls, scale=float(scale), loom=32000 if uv.max() < 2 else 16000, step=step, grid=[*note['shape']], stops=[[int(q) for q in p] for p in note['stops']], sheets=[dict(row=q['row'], rows=q['rows'], cols=q['cols'], flip=q['flip']) for q in net.sheets], bones=b['bones'],
                note={k: (np.asarray(v).round(5).tolist() if not isinstance(v, int) else v) for k, v in note.items() if k not in ('row', 'col', 'stops', 'a', 'c')}, weight=g['weight'], stance=b['stance'], ways={w: dict(stance=q['stance']) for w, q in ways.items()}, arrays={})
    write(OUT + f'hero-{name}.bin', head, arrays); print('  points', len(idx), 'links', len(b['link']['link']), 'bytes', os.path.getsize(OUT + f'hero-{name}.bin'))


def links(net, note, c):
    """Threads, diagonals and bends between the controls, each once: (a, b, kind). 0 along the warp, 1 the weft, 2 across, 3 bend."""
    seen = {}; near = [set() for _ in range(net.controls)]
    G = [q['ids'] for q in net.sheets]; cells = {t: k for t, k in net.direct}; w = net.wide
    for q in net.sheets:
        R, C = q['rows'], q['cols']; at = lambda r, k: cells.get((q['row'] + r + 1) * w + k + 1)
        for r in range(-1, R + 1):
            for k in range(-1, C + 1):
                a = at(r, k)
                if a is None: continue
                for dr, dk, kind in ((1, 0, 0), (0, 1, 1), (1, 1, 2), (1, -1, 2), (2, 0, 3), (0, 2, 4)):
                    if not (r + dr <= R and -1 <= k + dk <= C): continue
                    if kind > 2 and at(r + dr // 2, k + dk // 2) is None: continue
                    b = at(r + dr, k + dk)
                    if b is None or a == b: continue
                    e = (min(a, b), max(a, b)); seen[e] = min(kind, seen.get(e, 9))
                    if kind < 2: near[a].add(b); near[b].add(a)
    e = np.array(list(seen)); kind = np.array(list(seen.values())); o = np.lexsort((-(c[e[:, 0], 1] + c[e[:, 1], 1]), kind)); e, kind = e[o], kind[o]
    S = sp.lil_matrix((net.controls, net.controls))
    for i, n in enumerate(near):
        S[i, i] = .4
        for k in n: S[i, k] = .6 / len(n)
    return dict(link=e.astype('<u2'), kind=kind.astype('u1'), length=np.linalg.norm(c[e[:, 0]] - c[e[:, 1]], axis=1).astype('<f4'), smooth=S.tocsr())


BAN = dict(panels=('bend', 'hip', 'knee', 'ankle', 'ball', 'elbow', 'wrist', 'Finger', 'Hand', 'Head', 'Neck', 'Toe', 'Foot', 'Calf', 'Forearm', 'turn'),
           rectangle=('bend', 'hip', 'knee', 'ankle', 'ball', 'R_shoulder', 'R_up', 'R_elbow', 'R_wrist', 'Finger', 'Head', 'Neck', 'Toe', 'Foot', 'Calf', 'turn', 'R_UpperArm', 'R_Forearm', 'R_Hand'),
           girt=('bend', 'hip', 'knee', 'ankle', 'ball', 'shoulder', 'up0', 'up1', 'elbow', 'wrist', 'Finger', 'Head', 'Neck', 'Toe', 'Foot', 'Calf', 'Thigh', 'turn', 'UpperArm', 'Forearm', 'Hand', 'Clavicle'))


def rules(kind, net, note, c, body, row, j, w, info):
    """For each control: stray, how far from the place that the skin gives it (1e3: free); back, how far it may go in;
    skin, the direction out of the skin; part 0 trunk, 1 left sleeve, 2 right sleeve, 3 skirt."""
    n = net.controls; stray, back, part = np.full(n, 1e3), np.zeros(n), np.zeros(n, 'u1')
    hand = np.array(['Hand' in q or 'Finger' in q or 'Forearm' in q for q in body.names]); S, SN = body.P_, body.N_; far = np.where(hand[body.bi], body.bw, 0).sum(1) < .2
    d, i = cKDTree(S[far]).query(c, 6); v = c - S[far][i].mean(1); nn = unit(SN[far][i].sum(1)); gap = (v * nn).sum(1); out = unit(np.where((gap > .012)[:, None], v, nn)); back = np.maximum(0, d[:, 0] - .009)
    arm = {k: np.where(np.char.find(np.array(body.names), k + '_UpperArm') >= 0)[0][0] for k in 'LR'}; upper = {k: np.array([bool(__import__('re').search(k + '_(UpperArm|up0|up1|shoulder)$', q)) for q in body.names]) for k in 'LR'}; on = {k: np.where(m_[j], w, 0).sum(1) for k, m_ in upper.items()}
    if kind == 'girt':
        # A roll goes with his hips; only the end hangs free.
        end = c[:, 1] < info['at'] - .075; stray = np.where(end, 1e3, .020); j[end] = [body.names.index('Pelvis'), 0, 0, 0]; w[end] = [1, 0, 0, 0]
        return dict(stray=stray.astype('<f4'), back=np.full(n, .012, '<f4'), skin=out, part=np.where(end, 4, 0).astype('u1'), gap=d[:, 0].astype('<f4'))
    if kind == 'rectangle':
        # Held where it lies on the left shoulder, twice, and over the forearm; close to him on the trunk; free below the hips.
        cu, cv = np.array(note['cu']), np.array(note['cv']); q = net.sheets[0]['ids']; loom = np.arange(len(info['a'])) * info['step']; s_, v_ = np.meshgrid(cu, cv); a, b = np.interp(v_, loom, info['a']), np.interp(v_, loom, info['c'])
        s_, a, b = (x[np.argsort(q.reshape(-1))] for x in (s_.reshape(-1), a.reshape(-1), b.reshape(-1)))
        on = np.minimum(np.abs(s_ - a), np.abs(s_ - b)); held = np.exp(-(on / .075) ** 2) * smooth(1.28, 1.40, c[:, 1])
        names = np.array(body.names); fore = np.isin(j, [k for k, n_ in enumerate(names) if 'L_Forearm' in n_ or 'L_Hand' in n_]); share = np.where(fore, w, 0).sum(1); lies = share * np.exp(-(d[:, 0] / .045) ** 2)
        trunk = smooth(.90, 1.06, c[:, 1]) * np.exp(-(d[:, 0] / .13) ** 2) * (1 - share); free = 1 - np.maximum.reduce([held, smooth(.25, .6, lies), trunk])
        m = .014 + .10 * smooth(.0, .9, 1 - held) * (1 - .75 * smooth(.25, .6, lies)); loose = (free > .55); stray = np.where(loose, 1e3, m); part = np.where(loose, 4, 0).astype('u1')
        # What goes round him is held by his hip, his hand and its own weight on wool: it hangs from its folds, a hand's breadth at the hip and
        # an ell at the lower edge, and is nowhere quite free. Free are the two ends.
        round_ = smooth(-.02, .10, s_ - a) * (1 - smooth(-.10, .02, s_ - b)); held_in = loose & (round_ > .5); stray = np.where(held_in, .045 + .27 * smooth(1.02, .52, c[:, 1]) + .25 * (1 - round_), stray)
        # The end that he began with lies between tunic and front: it has the room that is there.
        inner = loose & (s_ <= a + .02); stray = np.where(inner, .025 + .085 * smooth(.95, .55, c[:, 1]), stray); held_in |= inner
        pel = body.names.index('Pelvis'); low = loose & (c[:, 1] < 1.0) & (share < .3); j[low] = [pel, 0, 0, 0]; w[low] = [1, 0, 0, 0]; back = np.maximum(0, d[:, 0] - np.where(share > .3, .010, .024))
        print('  held', int((held > .5).sum()), 'on the forearm', int((lies > .4).sum()), 'near', int((~loose).sum()), 'free', int(loose.sum()))
        return dict(stray=stray.astype('<f4'), back=back.astype('<f4'), skin=out, part=part, gap=d[:, 0].astype('<f4'))
    belt, slot = note['belt'], note['slot']; cv = np.array(note['cv']); cu = np.array(note['cu']); half = cu[-1] / 2
    for q in net.sheets:
        R, C = q['rows'], q['cols']
        for r in range(R):
            for k in range(C):
                a = q['ids'][r, k]; x = abs(cu[k] - half); up = cv[r] - cv[belt]; top = cv[-1] - cv[r]
                if r == belt: stray[a], part[a] = 0, 0
                elif r < belt: stray[a], part[a] = 1e3, 3
                else:
                    stray[a] = min(.004 + .24 * smooth(0, .09, up), .012 + .24 * max(smooth(.01, .12, top), smooth(.15, .27, x))); part[a] = 0
                    for s, code in (('L', 1), ('R', 2)):
                        if on[s][a] > .5: part[a] = code
    # The skirt keeps its folds: remembered in the frame of the hips.
    pel = body.names.index('Pelvis'); sk = part == 3; j[sk] = [pel, 0, 0, 0]; w[sk] = [1, 0, 0, 0]
    b = np.unique(np.concatenate([q['ids'][belt] for q in net.sheets])); m = np.zeros(body.J); np.add.at(m, j[b], w[b]); m /= m.sum(); k = np.argsort(-m)[:4]; j[b] = k; w[b] = m[k] / m[k].sum()
    print('  belt carried by', [body.names[i] for i in k], (m[k] / m[k].sum()).round(2))
    return dict(stray=stray.astype('<f4'), back=back.astype('<f4'), skin=out, part=part, gap=d[:, 0].astype('<f4'))


def write(path, head, arrays):
    at = 0; blobs = []
    for k, a in arrays.items():
        a = np.ascontiguousarray(a); pad = -at % 4; at += pad; blobs.append(b'\0' * pad + a.tobytes()); head['arrays'][k] = [at, int(a.size), a.dtype.str[1:], int(a.shape[1]) if a.ndim > 1 else 1]; at += a.nbytes
    j = json.dumps(head, separators=(',', ':'), default=lambda q: q.tolist()).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f: f.write(np.array([len(j)], '<u4').tobytes() + j + b''.join(blobs))


if __name__ == '__main__':
    for n in sys.argv[1:]: build(n)
