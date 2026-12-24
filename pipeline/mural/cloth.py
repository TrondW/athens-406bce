"""Drapery for the wall painter: woven sheets laid round the resting body, then
carried into the pose with it. Position-based dynamics on a grid, in numpy.

A garment is a grid of threads. Its folds are laid in on purpose, column by
column, so the painter knows afterwards where every fold runs.
Figure height is 1; a man of 1.70 m gives gravity 5.8 per second squared.
"""
import numpy as np
from scipy.spatial import cKDTree
from fast import relax
from body import unit, normals, rot, NB, quat, matrix, KEEP, AT, skin

smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
ARM = [i for i, b in enumerate(KEEP) if b.startswith(('upperarm', 'lowerarm', 'wrist', 'finger'))]
HAND = [i for i, b in enumerate(KEEP) if b.startswith(('lowerarm02', 'wrist', 'finger'))]
HEAD = [i for i, b in enumerate(KEEP) if b.startswith(('neck', 'head', 'jaw'))]
G = np.array([0, -5.8, 0])


class Form:
    """The resting body as something to lay cloth on."""
    def __init__(self, body):
        self.body = body; self.P = body.points[:NB]; W = body.W[:NB]; self.T = np.vstack([body.F[:, [0, 1, 2]], body.F[:, [0, 2, 3]]])
        self.arm, self.hand = W[:, ARM].sum(1) > .5, W[:, HAND].sum(1) > .5; self.high = W[:, HEAD].sum(1) > .5; self.N = normals(self.P, self.T); self.tall = body.tall
        self.trunk = np.where(~self.arm & ~self.high)[0]; self.tree = cKDTree(self.P[self.trunk])
        shoulders = body.joints[AT['upperarm01.L']]
        self.shoulder = shoulders; self.pit = shoulders[1] - .062 * body.tall; self.waist = body.joints[AT['spine04']][1] + .03 * body.tall

    def radius(self, y, a, slab=.012):
        """Outline of trunk or both legs at height y as a polar function; a = 0 in front, a quarter turn to the body's left."""
        p = self.P[:0]
        while len(p) < 24: p = self.P[(~self.arm) & (~self.high) & (abs(self.P[:, 1] - y) < slab)][:, [0, 2]]; slab *= 1.5
        cz = (p[:, 1].min() + p[:, 1].max()) / 2
        t = np.linspace(0, 2 * np.pi, 360, False); n = np.stack([np.sin(t), np.cos(t)], 1); d = np.stack([np.sin(a), np.cos(a)], 1)
        support = ((p - [0, cz]) @ n.T).max(0); c = d @ n.T
        return np.where(c > .05, support / np.maximum(c, .05), 9).min(1), cz

    def face(self, x, y, front):
        """Depth of the chest or the back at (x, y)."""
        q = self.P[self.trunk]; side = self.N[self.trunk][:, 2] * (1 if front else -1) > .1; q = q[side]
        d = (q[:, 0] - x) ** 2 + (q[:, 1] - y) ** 2; i = np.argpartition(d, 6)[:6]; w = 1 / (d[i] + 1e-6); return (q[i, 2] * w).sum() / w.sum()

    def limbs(self):
        """Rings of skin down each leg, from below the crotch to the ankle: [[(points, radius), ...], ...]."""
        out = []; J, y = self.body.joints, self.P[:, 1]
        for s in 'LR':
            hip, knee, foot = (J[AT[f'{b}.{s}']] for b in ('upperleg01', 'lowerleg01', 'foot')); W = self.body.W[:NB][:, [i for i, b in enumerate(KEEP) if b.startswith(('upperleg', 'lowerleg')) and b.endswith(s)]].sum(1) > .5; side = np.sign(knee[0]); l = []
            for a, b, t in ((hip, knee, .22), (hip, knee, .60), (hip, knee, 1), (knee, foot, .45), (knee, foot, .92)):
                h = a[1] + (b[1] - a[1]) * t; i = np.where(W & (abs(y - h) < .014 * self.tall) & (self.P[:, 0] * side > 0))[0]; q = self.P[i][:, [0, 2]]; l.append((i, np.linalg.norm(q - q.mean(0), axis=1).max() * .94))
            out.append(l)
        return out

    def ridge(self, x):
        """The top of the shoulder at x."""
        q = self.P[~self.high & (abs(self.P[:, 0] - x) < .008)]; return q[np.argmax(q[:, 1])]


def pleats(a, count, rng, uneven=.35):
    """A wave round the body with folds of unequal width; +1 on a ridge."""
    wob = sum(rng.uniform(.1, .45) * np.sin(k * a + rng.uniform(0, 6.28)) for k in (1, 2, 3, 5)) * uneven * 2
    return np.sin(count * a + wob) * (1 + .3 * np.sin(3 * a + rng.uniform(0, 6)) + .2 * np.sin(5 * a + rng.uniform(0, 6)))


class Sheet:
    """Rows from top to hem, columns round the body or across it."""
    def __init__(self, P, keep=None, closed=True, pins=None, name='cloth', wave=None, rest=1.0, belt=None):
        self.P = np.asarray(P, float); R, N = self.P.shape[:2]; self.keep = np.ones((R, N), bool) if keep is None else keep
        self.closed, self.name, self.wave, self.belt = closed, name, wave, belt; self.pin = np.zeros((R, N)) if pins is None else pins
        roll = lambda X, k: np.roll(X, -k, 1); L = lambda A, B: np.linalg.norm(A - B, axis=-1)
        P = self.P; self.rest = dict(v=L(P[:-1], P[1:]) * rest, h=L(P, roll(P, 1)), d=L(P[:-1], roll(P, 1)[1:]), e=L(roll(P, 1)[:-1], P[1:]), vv=L(P[:-2], P[2:]), hh=L(P, roll(P, 2)))

    def shell(self, P):
        """The sheet as something the next garment lies on: points and outward normals."""
        a = np.gradient(P, axis=0); b = np.roll(P, -1, 1) - np.roll(P, 1, 1); n = unit(np.cross(a, b)); c = P.mean(1, keepdims=True); flip = np.sign(((P - c) * n).sum(-1).mean()) or 1; k = self.keep; return P[k][::2], n[k][::2] * flip

    def grid(self):
        R, N = self.keep.shape; i = np.arange(R * N).reshape(R, N); j = np.roll(i, -1, 1); C = N if self.closed else N - 1
        k = self.keep; ok = (k[:-1] & k[1:] & np.roll(k, -1, 1)[:-1] & np.roll(k, -1, 1)[1:])[:, :C]
        q = np.stack([i[:-1, :C], i[1:, :C], j[1:, :C], j[:-1, :C]], -1)[ok]; return np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def guard(Q, P, now, old, ra, rb, pad):
    """Keep threads on the side of a limb where they were. P: where they lay before the step; now, old: its two ends."""
    a, b = now; ab = b - a; L = np.linalg.norm(ab); u = ab / L; t = np.clip((Q - a) @ ab / L ** 2, 0, 1)[..., None]; d = Q - a - t * ab
    e = P - old[0] - t * (old[1] - old[0]); e = e - (e @ u)[..., None] * u; n = np.linalg.norm(e, axis=-1, keepdims=True); e = e / np.maximum(n, 1e-6)
    r = ra + (rb - ra) * t[..., 0] + pad; side = (d * e).sum(-1); lat = ((d - side[..., None] * e) ** 2).sum(-1); need = np.sqrt(np.maximum(r * r - lat, 0)); hit = (need > side) & (lat < r * r) & (n[..., 0] < .22); Q[hit] += (e * (need - side)[..., None])[hit]


def hang(sheet, frames, collide, anchors, settle=40, under=None, iters=7, wind=None, legs=None, stiff=.25, thick=.0055, drag=.02, seed=0, gravity=1., lead=0, keep_way=False):
    """Carry a sheet through body frames [(points, normals), ...] and let it come to rest.

    collide: indices of body points that hold the cloth out; anchors: (body index, offset) for each thread, used where pinned."""
    P = sheet.P.copy(); V = np.zeros_like(P); R, N = P.shape[:2]; pin = sheet.pin; w = np.where(sheet.keep, np.where(pin >= .999, 0, 1), 0).astype(float); dt = 1 / 60; r = sheet.rest; rng = np.random.default_rng(seed)
    fol = getattr(sheet, 'follow', None); sheet.way = []; at, off = anchors; steps = len(frames) + settle; soft = (pin > 0) & (pin < .999)
    for step in range(steps):
        X, M = frames[min(step, len(frames) - 1)]; goal = X[at] + off[..., :1] * M[at] + off[..., 1:]
        g = G * gravity * (.35 if step < len(frames) else 1); air = 0
        if wind is not None: air = wind(step / steps, P) * (1 if step > lead else 0)
        V = V * (1 - drag) + (g + air) * dt; V = np.clip(V, -2.2, 2.2); Q = P + V * dt * (w > 0)[..., None]
        Q[pin >= .999] = goal[pin >= .999]
        if soft.any(): Q[soft] += (goal[soft] - Q[soft]) * pin[soft][:, None]
        if fol is not None: Q += (goal - Q) * (fol * (w > 0))[..., None]
        Xc, Mc, floor = X[collide], M[collide], X[:, 1].min() + .003
        if legs: was = [[(b[i].mean(0), r) for i, r in l] for l in legs for b in (frames[min(max(step - 1, 0), len(frames) - 1)][0],)]; now = [[(X[i].mean(0), r) for i, r in l] for l in legs]
        if under is not None: Xc, Mc = np.vstack([Xc, under[step][0]]), np.vstack([Mc, under[step][1]])
        tree = cKDTree(Xc)
        Q = np.ascontiguousarray(Q); live = np.where((w > 0).ravel())[0]
        for turn, n in enumerate((iters // 2, iters // 2 - 1, 1)):
            relax(Q, w, sheet.closed, r, stiff, n); q = Q.reshape(-1, 3)
            if legs:
                for l, m in zip(now, was):
                    for j in range(len(l) - 1): guard(Q, P, (l[j][0], l[j + 1][0]), (m[j][0], m[j + 1][0]), l[j][1], l[j + 1][1], thick)
            if turn != 1: d, i = tree.query(q[live], k=1, distance_upper_bound=.09); near = np.isfinite(d); idx = live[near]; i = i[near]
            c, n = Xc[i], Mc[i]; h = ((q[idx] - c) * n).sum(1); lat = np.linalg.norm(q[idx] - c - h[:, None] * n, axis=1); push = np.where((h < thick) & (h > -.075) & (lat < .03), thick - h, 0); q[idx] += n * push[:, None]
            low = q[:, 1] < floor; q[low, 1] = floor; Q[pin >= .999] = goal[pin >= .999]
        V = (Q - P) / dt; P = Q
        if step > steps - 14: V *= .8
        if keep_way: sheet.way.append(sheet.shell(P))
    sheet.X = P; return sheet


def anchors(form, P):
    """Tie every thread to its nearest point of the resting body."""
    q = P.reshape(-1, 3); d, i = form.tree.query(q); i = form.trunk[i]; h = ((q - form.P[i]) * form.N[i]).sum(1)
    off = np.c_[h, q - form.P[i] - h[:, None] * form.N[i]]; R, N = P.shape[:2]; return i.reshape(R, N), off.reshape(R, N, 4)


def tube(form, top, hem, count, cols, amp, flare, seed, step=.0125, gap=.008):
    """Skirt: rows from `top` down to `hem`, hanging from the widest part above."""
    rng = np.random.default_rng(seed); a = np.arange(cols) / cols * 2 * np.pi; wave = pleats(a, count, rng); ys = np.linspace(top, hem, max(4, round((top - hem) / step) + 1)); rows, hip = [], None
    for y in ys:
        r, cz = form.radius(max(y, .1), a); hip = (r, cz) if hip is None else (np.maximum(r, hip[0]), hip[1] * .9 + cz * .1); t = (top - y) / (top - hem)
        rr = hip[0] + gap + flare * t + amp * (.35 + .65 * smooth(0, .35, t)) * (1 + .3 * t) * wave; rows.append(np.stack([np.sin(a) * rr, np.full(cols, y), hip[1] + np.cos(a) * rr], 1))
    return np.array(rows), wave


def chiton(form, hem=.36, belt=True, count=26, cols=208, amp=.0095, flare=.03, seed=1, slack=1.08, neck=(.030, .012), strap=(.048, .096), bare=None, overfold=None, top_rows=10):
    """A tube pinned on both shoulders and gathered by a cord. bare: 'L' or 'R' leaves that shoulder free (exomis)."""
    k = form.tall; hem *= k; rng = np.random.default_rng(seed); a = np.arange(cols) / cols * 2 * np.pi; wave = pleats(a, count, rng); waist, pit = form.waist, form.pit
    rows = []
    for y in np.linspace(pit, waist, max(4, round((pit - waist) / (.0125 * k)) + 1)):
        r, cz = form.radius(y, a); t = (pit - y) / (pit - waist); rr = r + .009 * k + .013 * k * np.sin(np.pi * min(1, t * 1.1)) * (1 if belt else .5) + .0045 * k * wave; rows.append(np.stack([np.sin(a) * rr, np.full(cols, y), cz + np.cos(a) * rr], 1))
    mid = len(rows) - 1; s, side = np.sin(a), abs(np.sin(a)); n0, n1 = strap[0] * k, strap[1] * k; top = np.zeros((cols, 3)); ry = form.ridge(n0)[1]
    for i in range(cols):
        front = np.cos(a[i]) > 0
        if side[i] < .42:
            x = s[i] / .42 * n0; y = ry - neck[0 if front else 1] * k * 1.6 * (1 - (side[i] / .42) ** 2.2) - .004; top[i] = x, y, form.face(x, y, front) + (.006 if front else -.006)
        else:
            p = form.ridge(np.sign(s[i]) * (n0 + (n1 - n0) * (side[i] - .42) / .58)); top[i] = p[0], p[1] + .005, p[2] + (.004 if front else -.004)
    up = [];
    for j in range(1, top_rows + 1):
        t = j / top_rows; p = rows[0] * (1 - t) + top * t; f = np.cos(a) > 0
        for i in range(cols):
            z = form.face(p[i, 0], min(p[i, 1], top[i, 1]), f[i])
            p[i, 2] = max(p[i, 2], z + .007 * k) if f[i] else min(p[i, 2], z - .007 * k)
        p[:, 2] += np.where(f, 1, -1) * .0032 * k * wave * (1 - t ** 2); up.append(p)
    skirt, _ = tube(form, waist, hem, count, cols, amp * k, flare * k, seed, step=.0125 * k); P = np.array(up[::-1] + rows + list(skirt[1:])); R = len(P); nt = top_rows; keep = np.ones((R, cols), bool)
    keep[:nt - 1, side > .93] = False
    if bare:
        off = s * (1 if bare == 'L' else -1) > .10; keep[:nt + 1, off] = False
        for q in range(4): keep[nt + 1 + q, s * (1 if bare == 'L' else -1) > .35 + .15 * q] = False
    pin = np.zeros((R, cols)); r = np.arange(R)[:, None]; pin = np.maximum(pin, (1 - smooth(.5, 3, r)) * (side > .40)); b = nt + mid
    if belt: pin[b] = 1
    pin[~keep] = 0; S = Sheet(P, keep, True, pin, 'chiton', wave, belt=b if belt else None); S.rest['v'][:b] *= slack
    S.follow = np.where(r < b, .02 + .14 * smooth(.45, .85, side), 0) * (1 if belt else .5); S.top = nt
    return S


def skirt(form, hem=.05, top=None, count=24, cols=200, amp=.011, flare=.035, seed=2, tilt=0):
    k = form.tall; P, wave = tube(form, (top or form.waist / k) * k, hem * k, count, cols, amp * k, flare * k, seed, step=.0125 * k); pin = np.zeros(P.shape[:2]); pin[0] = 1
    return Sheet(P, None, True, pin, 'skirt', wave)


def overfold(form, hem=.55, **o):
    """The upper fall of a peplos: shoulders to hip, over the cord."""
    S = chiton(form, hem=hem, belt=False, seed=o.pop('seed', 5), slack=1.0, amp=o.pop('amp', .008), flare=o.pop('flare', .02), **o); S.name = 'overfold'; S.P[..., [0, 2]] *= 1.05; return S


def himation(form, hem=.09, count=15, cols=208, seed=3, amp=.010, flare=.028, low=None, shoulder='L'):
    """The cloak round the body: under one arm, over the other shoulder."""
    k = form.tall; rng = np.random.default_rng(seed); a = np.arange(cols) / cols * 2 * np.pi; wave = pleats(a, count, rng, .6); s = np.sin(a) * (1 if shoulder == 'L' else -1); sg = 1 if shoulder == 'L' else -1; low = (low or .655) * k; ridge = form.ridge(sg * .07 * k)
    # Upper edge: low under the free arm, on the ridge of the shoulder on the other side.
    lift = smooth(-.55, .62, s); topy = low + (ridge[1] - low) * lift ** 1.15; R = max(24, round((form.pit - hem * k) / (.0125 * k))); rows = []
    for j in range(R + 1):
        t = j / R; y = topy * (1 - t) + hem * k * t; row = np.zeros((cols, 3))
        for i in range(cols):
            yy = y[i]; front = np.cos(a[i]) > 0
            if yy > form.pit:
                u = np.clip((yy - form.pit) / (ridge[1] - form.pit), 0, 1); r, cz = RAD(form, form.pit, a); x = np.sin(a[i]) * (r[i] + .012 * k); x = x * (1 - u) + sg * (.052 + .062 * np.clip((s[i] - .3) / .7, 0, 1)) * k * u; z = form.face(x, yy, front)
                zb = cz + np.cos(a[i]) * (r[i] + .012 * k); z = (max if front else min)(z + (.012 if front else -.012) * k, zb * (1 - u) + z * u); row[i] = x, yy + .006 * k * u, z * (1 - u ** 4) + ridge[2] * u ** 4
            else:
                r, cz = RAD(form, yy, a); row[i] = np.sin(a[i]) * (r[i] + .013 * k), yy, cz + np.cos(a[i]) * (r[i] + .013 * k)
        d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); row += d * ((flare * k * t) + amp * k * (.4 + .6 * smooth(.05, .5, t)) * wave)[:, None]; rows.append(row)
    P = np.array(rows); pin = np.zeros(P.shape[:2]); pin[:3] = smooth(.35, .6, s) * np.array([1, 1, .6])[:, None]; pin[0] = np.maximum(pin[0], .45); pin[1] = np.maximum(pin[1], .25); return Sheet(P, None, True, pin, 'himation', wave)


_R = {}
def RAD(form, y, a):
    k = (id(form), round(max(y, .1) * 160), len(a))
    if k not in _R: _R[k] = form.radius(max(y, .1), a)
    return _R[k]


def chlamys(form, length=.42, width=.44, count=7, cols=72, seed=4, at='R', spread=.10, both_sides=False):
    """A short cloak, pinned on one shoulder, falling behind."""
    k = form.tall; rng = np.random.default_rng(seed); u = np.linspace(-1, 1, cols); R = round(length / .0125); wave = pleats((u + 1) * np.pi, count, rng, .5); y0 = form.ridge(.045 * k)[1]; rows = []
    for j in range(R + 1):
        t = j / R; w = (.075 + (width / 2 - .075) * smooth(0, .9, t)) * k; x = u * w; y = np.full(cols, y0 - length * k * t + .01); z = np.array([form.face(np.clip(q, -.10 * k, .10 * k), min(yy, y0 - .02), False) for q, yy in zip(x, y)]) - .018 * k - .018 * k * t; z += .011 * k * wave * (.4 + .6 * t); rows.append(np.stack([x, y, z], 1))
    P = np.array(rows)
    # The upper edge comes round the neck to the brooch.
    for j in range(2):
        for i in range(cols):
            p = form.ridge(np.sign(u[i]) * (.035 + .045 * abs(u[i])) * k); P[j, i] = p[0], p[1] + .007 - j * .008, p[2] - .012 - .010 * j
    pin = np.zeros(P.shape[:2]); pin[0] = 1; pin[1] = .6; return Sheet(P, None, False, pin, 'chlamys', wave)


def frames(body, p, n=34, key=9):
    """The body on its way from rest into the pose."""
    R1, _ = body.solve(p); J = body.joints; order = sorted(range(len(KEEP)), key=body.depth); T = np.vstack([body.F[:, [0, 1, 2]], body.F[:, [0, 2, 3]]]); Q1 = [quat(r) for r in R1]; K = []
    for f in range(key + 1):
        t = f / key; t = t * t * (3 - 2 * t); Rt = []
        for q in Q1:
            q = q if q[0] >= 0 else -q; o = np.arccos(np.clip(q[0], -1, 1)); Rt.append(matrix(np.r_[np.cos(o * t), unit(q[1:]) * np.sin(o * t)]) if o > 1e-6 else np.eye(3))
        pos = np.zeros((len(KEEP), 3))
        for i in order:
            j = body.parent[i]; pos[i] = J[i] if j < 0 else pos[j] + Rt[j] @ (J[i] - J[j])
        Q = np.array([quat(r) for r in Rt]); K.append(skin(body.points[:NB], body.W[:NB], Q, pos - np.einsum('bij,bj->bi', np.array(Rt), J)))
    out = []
    for i in range(n):
        x = i / (n - 1) * key; a = min(int(x), key - 1); X = K[a] * (1 - x + a) + K[a + 1] * (x - a); out.append((X, normals(X, T)))
    return out
