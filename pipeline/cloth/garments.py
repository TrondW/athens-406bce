"""Greek garments cut as the real ones were: whole rectangles from the loom, pinned, belted and worn.

    python3.11 pipeline/cloth/garments.py tunic peplos …   simulate (out/cloth/NAME.npz)

Lengths are metres of cloth. A tube is woven all in one piece or sewn at one side; the pins sit where vase
paintings and the Erechtheion maidens show them, and the belt catches the cloth at one height, so that the
extra length above it falls over as the kolpos (Lee, Body, Dress and Identity in Ancient Greece, 2015, ch. 4;
Barker, "Greek, Roman and Byzantine garments", 1922, measured from the monuments). Sizes are fitted to our bodies.
"""
import json, os, subprocess, sys, time
import numpy as np
import sys as _s; _s.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import true_sums  # noqa: F401  stops where sums come out wrong
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = ROOT + '/out/cloth/'
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))


class Body:
    def __init__(self, sex):
        raw = open(f'{OUT}{sex}.pose', 'rb').read()
        n = int(np.frombuffer(raw, '<u4', 1)[0])
        self.h = json.loads(raw[4:4 + n])
        a = {k: np.frombuffer(raw, '<' + t, c, 4 + n + o) for k, (o, c, t) in self.h['arrays'].items()}
        self.names, self.poses = self.h['bones'], self.h['poses']
        self.J = len(self.names)
        self.P, self.N = a['position'].reshape(-1, 3).astype(float), a['normal'].reshape(-1, 3).astype(float)
        self.bi, self.bw = a['bi'].reshape(-1, 4).astype(int), a['bw'].reshape(-1, 4).astype(float)
        self.T = a['index'].reshape(-1, 3).astype(int)
        self.M = a['pose'].reshape(-1, self.J, 3, 4).astype(float)
        self.joint = {n: np.array(p) for n, p in zip(self.names, self.h['joints'])}

    def row(self, pose, f=0):
        return self.poses[pose]['row'] + f

    def matrices(self, row, bi=None, bw=None):
        bi, bw = (self.bi, self.bw) if bi is None else (bi, bw)
        return np.einsum('vk,vkij->vij', bw, self.M[row][bi])

    def posed(self, row):
        return np.einsum('vij,vj->vi', self.matrices(row), np.c_[self.P, np.ones(len(self.P))])

    def top(self, x, z=(-.12, .06), P=None):
        """Highest skin over a point of the shoulder: the place of a pin."""
        P = self.P if P is None else P
        a, b, c = (P[self.T[:, k]] for k in range(3))
        best = None
        for zz in np.linspace(*z, 37):
            d = (b[:, 0] - a[:, 0]) * (c[:, 2] - a[:, 2]) - (c[:, 0] - a[:, 0]) * (b[:, 2] - a[:, 2])
            with np.errstate(all='ignore'):
                u = ((x - a[:, 0]) * (c[:, 2] - a[:, 2]) - (c[:, 0] - a[:, 0]) * (zz - a[:, 2])) / d
                v = ((b[:, 0] - a[:, 0]) * (zz - a[:, 2]) - (x - a[:, 0]) * (b[:, 2] - a[:, 2])) / d
            ok = (u >= 0) & (v >= 0) & (u + v <= 1)
            if ok.any():
                y = (a[:, 1] + u * (b[:, 1] - a[:, 1]) + v * (c[:, 1] - a[:, 1]))[ok].max()
                if y < 1.62 and (best is None or y > best[1]):
                    best = (x, y, zz)
        return np.array(best)

    def weights_at(self, p, k=6, ban=(), P=None):
        """Joints of the nearest skin, four at most."""
        from scipy.spatial import cKDTree
        P = self.P if P is None else P
        W = np.zeros((len(self.P), self.J))
        np.add.at(W, (np.arange(len(self.P))[:, None], self.bi), self.bw)
        bad = [i for i, n in enumerate(self.names) if any(b in n for b in ban)]
        ok = W[:, bad].sum(1) < .35 if bad else np.ones(len(W), bool)
        ids = np.where(ok)[0]
        d, j = cKDTree(P[ids]).query(p, k=k)
        out = (W[ids][j] / (d[..., None] + .012)).sum(1)
        if bad:
            out[:, bad] = 0
        return four(out)


def four(W):
    """Keep the four strongest joints."""
    j = np.argsort(-W, 1)[:, :4]
    w = np.take_along_axis(W, j, 1)
    return j, w / np.maximum(w.sum(1, keepdims=True), 1e-9)


class Pattern:
    """Sheets of cloth on a grid, with everything the solver needs to know about them."""
    def __init__(self):
        self.pos, self.uv, self.tri, self.con, self.rest, self.comp, self.rad, self.order = [], [], [], [], [], [], [], []
        self.n = 0
        self.pins, self.tethers, self.belt, self.grids = [], [], [], []

    def sheet(self, pos, u, v, rad, closed=False, keep=None, bend=1e-5, shear=5e-6, stretch=1e-8, bend_u=None, wide=None, prop=0, loose=None):
        """pos rows × columns × 3; u, v metres on the loom. closed joins the last column to the first."""
        R, C = pos.shape[:2]
        k = len(self.grids)
        idx = np.arange(R * C).reshape(R, C) + self.n
        self.grids.append(dict(idx=idx, u=u, v=v, closed=closed, first=self.n))
        U, Vv = np.meshgrid(u, v)
        self.pos.append(pos.reshape(-1, 3)); self.uv.append(np.stack([U, Vv, np.full_like(U, k)], -1).reshape(-1, 3))
        self.rad.append(np.broadcast_to(rad, (R, C)).reshape(-1).astype(float))
        W = wide if wide else (u[-1] - u[0] + (u[1] - u[0]))

        def link(dr, dc, comp, only=None):
            r0 = np.arange(R - dr)[:, None]
            if closed:
                c0 = np.arange(C)[None, :]
            else:
                c0 = np.arange(max(0, -dc), C - max(0, dc))[None, :]
            r0, c0 = np.broadcast_arrays(r0, c0)
            a, b = idx[r0, c0], idx[r0 + dr, (c0 + dc) % C]
            du = np.abs(u[(c0 + dc) % C] - u[c0])
            du = np.minimum(du, W - du) if closed else du
            dv = np.abs(v[r0 + dr] - v[r0])
            self.con.append(np.stack([a, b], -1).reshape(-1, 2)); self.rest.append(np.hypot(du, dv).reshape(-1))
            k_ = np.full(a.size, comp, float)
            if loose and dr > 1:
                # (first row above the belt, how much softer the cloth is from there up): short lengths blouse, long ones hang.
                k_ *= np.where(np.broadcast_to(r0 + dr, a.shape).reshape(-1) > loose[0], loose[1], 1)
            self.comp.append(k_); self.order.append(np.broadcast_to(-v[r0 + dr] if v[-1] > v[0] else v[r0], a.shape).reshape(-1))
        link(1, 0, stretch); link(0, 1, stretch * 3); link(1, 1, shear); link(1, -1, shear)
        up = -bend if prop else bend          # a prop keeps the fall from buckling and never pulls it short
        link(2, 0, up); link(0, 2, bend_u or bend); link(4, 0, up * 12); link(0, 4, (bend_u or bend) * 12)
        if prop:
            link(8, 0, up * prop)                    # heavy wool falls in long folds and does not crumple across them
        cols = np.arange(C if closed else C - 1); nxt = (cols + 1) % C
        a, b, c, d = idx[:-1][:, cols], idx[:-1][:, nxt], idx[1:][:, nxt], idx[1:][:, cols]
        self.tri.append(np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)]))
        self.n += R * C
        return idx

    def pin(self, ids, place, body, on=0., off=1e9, hold=.5, ban=('Finger',)):
        j, w = body.weights_at(np.asarray(place), k=4, ban=ban)
        self.pins += [(int(i), p, a, b, on, off, hold) for i, p, a, b in zip(ids, place, j, w)]


def write(path, arrays):
    with open(path, 'wb') as f:
        head = ''.join(f'{k} {"i" if a.dtype.kind in "iu" else "f"} {a.size}\n' for k, a in arrays.items())
        f.write((head + 'END\n').encode())
        for a in arrays.values():
            f.write(np.ascontiguousarray(a).astype('<i4' if a.dtype.kind in 'iu' else '<f4').tobytes())


def edge_at(U, s, d):
    return U[min(len(U) - 1, int(round(s / d)))]


class Timeline:
    def __init__(self, body):
        self.b, self.A, self.B, self.k, self.calm, self.wind, self.keep, self.state, self.names = body, [], [], [], [], [], [], [], {}
        self.free, self.hands, self.barrel, self.horse = False, [], 0., []
        self.kept = 0

    def hold(self, pose, seconds, calm=1., wind=(0, 0, 0)):
        r = self.b.row(pose, self.b.poses[pose]['frames'] - 1)
        for _ in range(round(seconds * 60)):
            self._add(r, r, 0, calm, wind)

    def move(self, pose, seconds, calm=1., wind=(0, 0, 0)):
        n, k = self.b.poses[pose]['frames'], round(seconds * 60)
        for i in range(k):
            f = i / k * (n - 1)
            a = int(f)
            self._add(self.b.row(pose, a), self.b.row(pose, min(a + 1, n - 1)), f - a, calm, wind)

    def cycle(self, pose, times, record, calm=.8, wind=(0, 0, 0)):
        """Whole turns of a gait. The last ones are kept, one picture for each recorded frame."""
        n = self.b.poses[pose]['frames']
        seconds = self.b.poses[pose]['seconds']
        k = round(seconds * 60)
        for turn in range(times):
            for i in range(k):
                f = i / k * n
                a = int(f)
                got = record and turn >= times - 2
                self._add(self.b.row(pose, a), self.b.row(pose, (a + 1) % n), f - a, calm, wind, f'{pose}{turn - times + 2}' if got else None)

    def snap(self, name):
        self.keep[-1] = self.kept
        self.names.setdefault(name, []).append((self.kept, self.A[-1], self.B[-1], self.k[-1]))
        self.kept += 1

    def remember(self):
        self.state[-1] = 1

    def back(self):
        self._return = True

    def _add(self, a, b, k, calm, wind, name=None):
        self.A.append(a); self.B.append(b); self.k.append(k); self.calm.append(calm); self.wind.append(wind); self.keep.append(-1); self.hands.append(int(self.free)); self.horse.append(self.barrel)
        self.state.append(2 if getattr(self, '_return', False) else 0)
        self._return = False
        if name:
            self.snap(name)


def ellipse(W, b, n):
    """Points of a flattened ring of length W, evenly spaced, the first in front."""
    t = np.linspace(0, 2 * np.pi, 4001)
    lo, hi = .05, W / 2
    for _ in range(50):
        a = (lo + hi) / 2
        q = np.stack([a * np.sin(t), b * np.cos(t)], 1)
        l = np.linalg.norm(np.diff(q, axis=0), axis=1).sum()
        lo, hi = (a, hi) if l < W else (lo, a)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    at = np.arange(n) / n * s[-1]
    x, z = np.interp(at, s, q[:, 0]), np.interp(at, s, q[:, 1])
    d = np.stack([x / a ** 2, z / b ** 2], 1)
    return np.stack([x, z], 1), d / np.linalg.norm(d, axis=1, keepdims=True)


def bulge(D, L, n):
    """Heights and outward offsets of n + 1 points on a bow of length L over a gap D."""
    if L <= D * 1.001:
        return np.linspace(0, D, n + 1), np.zeros(n + 1)
    t = np.linspace(0, 1, 400)
    lo, hi = 0, L
    for _ in range(40):
        A = (lo + hi) / 2
        y, o = D * t, A * np.sin(np.pi * t) ** .8
        s = np.hypot(np.diff(y), np.diff(o)).sum()
        lo, hi = (A, hi) if s < L else (lo, A)
    s = np.r_[0, np.cumsum(np.hypot(np.diff(y), np.diff(o)))]
    at = np.linspace(0, s[-1], n + 1)
    return np.interp(at, s, y), np.interp(at, s, o)


def tube(body, g):
    """A sewn tube with two pins or a row of buttons on each side, a belt, and a turned-down top if there is one."""
    d, W = g['step'], g['wide']
    C = int(round(W / d / 4)) * 4
    ring, out = ellipse(C * d, g.get('deep', .165), C)
    s = np.arange(C) * d
    below, above, over = (int(round(g[k] / d)) for k in ('below', 'above', 'over'))
    yb, R = g['belt'], below + above + over + 1
    rng = np.random.default_rng(g.get('seed', 406))
    half = C * d / 2
    fold = np.where(s <= half, s, s - 2 * half)            # signed distance along the ring from the front, + to her left
    side = np.minimum(np.abs(fold), half - np.abs(fold))     # from the nearest of front and back middle
    spread = body.posed(body.row('spread'))
    shoulder = np.interp(np.abs(ring[:, 0]), [0, .10, .16, .22], [body.top(.10, P=spread)[1] + .012, body.top(.10, P=spread)[1] + .012, body.top(.14, P=spread)[1] + .015, body.top(.17, P=spread)[1] + .02])
    neck = g['neck'] / 2
    if g.get('buttons'):
        top = shoulder + .02
    elif g.get('one'):
        # Pinned on the left only: from that pin the upper edge runs down under the right arm (the exomis).
        away = np.where(fold > 0, side - neck, neck + side)
        top = shoulder * (1 - smooth(.02, .14, away)) + g['arm'] * smooth(.02, .14, away)
        left = (fold > 0) & (side < neck)
        top = np.where(left, shoulder * (1 - smooth(neck - .02, neck - .12, side)) + g['arm'] * smooth(neck - .02, neck - .12, side), top)
    else:
        top = shoulder * (1 - smooth(neck + .02, neck + .14, side)) + g['arm'] * smooth(neck + .02, neck + .14, side)
    P = np.zeros((R, C, 3))
    if g.get('folds'):
        # Laid in folds by hand when the belt is tied: so many to the round, none quite like the next.
        t = s / (C * d)
        t = t + sum(rng.uniform(.5, 1) * np.sin(2 * np.pi * (k * t + rng.uniform())) / k for k in (2, 3, 5)) * .30 / g['folds'] * 2
        pleat = np.sin(2 * np.pi * g['folds'] * t) * g.get('deepen', .012) * (1 + .35 * np.sin(2 * np.pi * (4 * t + rng.uniform())))
    else:
        pleat = 0
    wob = pleat + sum(rng.uniform(.4, 1) * np.sin(2 * np.pi * k * s / (C * d) + rng.uniform(0, 6.3)) for k in (9, 14, 19, 25, 33)) * .0035
    for c in range(C):
        y, o = bulge(top[c] - yb, above * d, above)
        skirt = np.arange(below + 1) * d
        Y = np.r_[yb - skirt[::-1], yb + y[1:]]
        O = np.r_[np.zeros(below + 1), o[1:]]
        if over:
            l = np.arange(1, over + 1) * d
            Y = np.r_[Y, top[c] - l]
            under = np.interp(top[c] - l, yb + y, o, left=0)      # always outside the layer beneath
            O = np.r_[O, np.maximum.accumulate(under + .012 + .012 * smooth(0, .06, l))]
        O = O + wob[c] * (1 + 2 * smooth(yb, 0, Y))
        P[:, c, 0], P[:, c, 1], P[:, c, 2] = ring[c, 0] + out[c, 0] * O, Y, ring[c, 1] + out[c, 1] * O
    # Cloth that would start in the ground lies on it.
    P[..., 1] = np.maximum(P[..., 1], .005)
    v = np.arange(R) * d
    heavy = np.ones((R, C))
    if g.get('hem'):
        # The weaving began with a stout band, and the last threads were knotted: both edges hang heavy.
        heavy[:2] = heavy[-2:] = 1 / g['hem']
    rad = np.full((R, C), g.get('thick', .4 * d))
    near = np.abs(np.arange(R) - below)
    rad *= (.55 + .45 * smooth(0, 5, near))[:, None]
    pat = Pattern()
    idx = pat.sheet(P, s, v, rad, closed=True, bend=g.get('bend', 1e-5), bend_u=g.get('bend_u'), shear=g.get('shear', 5e-6), prop=g.get('stiff', 6) if g.get('folds') else 0, loose=(below, g.get('loose', 20.)) if g.get('folds') else None)
    pat.heavy = heavy.reshape(-1)
    pat.belt = [(int(i), yb) for i in idx[below]]
    topmost = below + above
    if over:
        # The turned-down part hangs from the fold.
        for r in range(topmost + 1, R):
            pat.tethers += [(int(idx[r, c]), int(idx[topmost, c]), (r - topmost) * d * 1.002) for c in range(C)]
    for r in range(R if not over else topmost + 1):
        if r != below:
            pat.tethers += [(int(idx[r, c]), int(idx[below, c]), abs(r - below) * d * 1.002) for c in range(C)]
    # Pins: front and back meet on the shoulder, a few centimetres of cloth gathered under each.
    col = lambda at: int(round((at % (C * d)) / d)) % C
    def gather(at, place, normal, along, width, squeeze, lift, bone_ban=('Finger',)):
        n = int(round(width / d / 2))
        for k in range(-n, n + 1):
            c = (col(at) + k) % C
            p = place + along * k * d * squeeze + normal * (lift + .0032 * (1 if k % 2 else -1))
            pat.pin([idx[topmost, c]], [p], body, hold=.5 if abs(k) < n else .3, ban=bone_ban)
    for x in (1, -1):
        if g.get('one') and x < 0:
            continue
        if g.get('buttons'):
            arm = body.joint['L_Forearm'] - body.joint['L_UpperArm']
            for i, q in enumerate(g['buttons']):
                # q metres of cloth from the neck, reached along the shoulder and the top of the arm
                run = q * g['tight']
                xs = g['open']
                base = body.top(xs)
                reach = body.joint['L_UpperArm'][0] - xs
                if run < reach:
                    place = body.top(xs + run)
                    up = np.array([0, 1., 0])
                else:
                    t = (run - reach) / np.linalg.norm(arm)
                    axis = body.joint['L_UpperArm'] + arm * t
                    up = np.cross(np.cross(arm, [0, 1., 0]), arm); up /= np.linalg.norm(up)
                    place = surface(body, axis, up)
                al = arm / np.linalg.norm(arm) if run >= reach else np.array([1., 0, 0])
                place, up, al = (k * [x, 1, 1] for k in (place, up, al))
                for f, z in ((1, .004), (-1, -.004)):
                    at = (neck + q) if f > 0 else (half - neck - q)
                    gather(x * at, place + [0, 0, z], up, al * f * 0 + al, .03, .5, .006 + (.003 if f < 0 else 0))
        else:
            place = body.top(x * g['pin'])
            for f in (1, -1):
                at = neck if f > 0 else half - neck
                gather(x * at, place + [0, 0, .008 * f], np.array([0, 1., 0]), np.array([1., 0, 0]), g.get('gather', .07), .34, .006 + (.005 if f < 0 else 0))
    if over:
        pat.layer = (np.repeat(np.arange(R), C) > topmost).astype(int)
    pat.info = dict(rows=R, cols=C, below=below, above=above, over=over, step=d)
    return pat


def wrap(body, g):
    """The himation: one rectangle, carried round the body by hands that hold its upper edge.

    One end hangs in front from the left shoulder, the cloth crosses the back, passes under the right arm and
    is thrown over the left shoulder again: epi dexia, the decent way to wear it (Aristophanes, Birds 1567-1571).
    """
    d, L, H = g['step'], g['long'], g['high']
    C, R = int(round(L / d)) + 1, int(round(H / d)) + 1
    s, v = np.arange(C) * d, np.arange(R) * d
    D = body.posed(body.row('dress'))
    xs = g['pin']
    sh = body.top(xs, P=D)[1]
    a, b, c = g['front'], g['front'] + g['back'], g['front'] + g['back'] + g['chest']   # left shoulder, right side, left shoulder again
    under, side = g['under'], g['side']
    pit = lambda t: t * t * (3 - 2 * t)
    lerp = lambda p, q, t: p + (q - p) * t

    def chain(points, length):
        """Points at a distance along a line through the given corners."""
        P = np.array(points, float)
        k = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        out = np.stack([np.interp(length, k, P[:, i]) for i in range(3)], -1)
        over = np.maximum(length - k[-1], 0)
        e = (P[-1] - P[-2]) / np.linalg.norm(P[-1] - P[-2])
        return out + over[:, None] * e

    def edge(t):
        """Where the upper edge is at a moment of putting the mantle on."""
        U = np.zeros((C, 3))
        p1, p2 = pit(np.clip(t / g['t1'], 0, 1)), np.clip((t - g['t1'] - .15) / g['t2'], 0, 1)
        lay = pit(np.clip((t - g['t1'] - .15 - g['t2'] - .05) / .35, 0, 1))         # and laid down on the shoulder
        S0, S1 = np.array([xs, sh + .11, -.25]), np.array([xs, sh + .055 - .040 * lay, -.03])
        S = lerp(S0, S1, p1)
        l = np.maximum(a - s, 0)
        th = 1.75 * p1
        out = S + l[:, None] * np.array([np.cos(th), 0, np.sin(th)])
        down = chain([S1, [xs - .01, sh - .03, .175], [xs - .015, sh - .30, .235], [xs - .02, sh - 1.2, .235]], l)
        k = pit(np.clip((t - g['t1'] * .72) / (g['t1'] * .45), 0, 1))
        left = lerp(out, down, k)
        Q0, Q1 = np.array([xs - (b - a), under, -.25]), np.array([-side, under, -.02])
        Q = lerp(Q0, Q1, p1)
        u = np.clip((s - a) / (b - a), 0, 1)[:, None]
        mid = lerp(S, Q, u)
        mid[:, 2] -= .10 * np.sin(np.pi * u[:, 0]) * p1
        m = np.maximum(s - b, 0)
        # The free end swings round the front, then over the shoulder to the back.
        q = pit(np.clip(p2 / .62, 0, 1))
        ph = np.pi - (np.pi - .75) * q
        far = Q + m[:, None] * np.array([np.cos(ph), .10 * q, np.sin(ph)])
        r = pit(np.clip((p2 - .42) / .58, 0, 1))
        S2 = np.array([xs + .015, sh + .085 - .052 * lay, -.02])
        hug = chain([Q1, [-side * .72, under + .01, .125], [-.02, under + .06, .20], [xs * .8, sh - .09, .18], S2], m)
        n = np.maximum(m - (c - b), 0)
        w = .75 - (.75 + 1.60) * r
        hug = np.where((n > 0)[:, None], S2 + n[:, None] * np.array([np.cos(w), .06, np.sin(w)]), hug)
        right = lerp(far, hug, pit(np.clip((p2 - .30) / .45, 0, 1)))
        U = np.where((s < a)[:, None], left, np.where((s <= b)[:, None], mid, right))
        return U

    top = edge(0.)
    P = np.zeros((R, C, 3))
    rng = np.random.default_rng(g.get('seed', 7))
    for r in range(R):
        P[r] = top - [0, H - v[r], 0]
    P[..., 2] += .006 * sum(rng.uniform(.4, 1) * np.sin(2 * np.pi * s * k + rng.uniform(0, 6.3)) for k in (3.1, 4.7, 6.3))[None, :] * smooth(0, .2, H - v)[:, None]
    P[..., 1] = np.maximum(P[..., 1], .006)
    pat = Pattern()
    idx = pat.sheet(P, s, v, np.full((R, C), g.get('thick', .4 * d)), bend=g.get('bend', 7e-5), shear=g.get('shear', 5e-6))
    held = np.arange(0, C, 3)
    end, stay = g['t1'] + .15 + g['t2'], g['t1'] + .15 + g['t2'] + .50
    off = np.where(s[held] < a - .06, g['t1'] * 1.22, np.where(s[held] > c + .04, end + .02, stay))
    pat.hands = [(int(idx[-1, h]), edge, h, 0., o) for h, o in zip(held, off)]
    pat.latches = []
    for at, soft, w in ((a, .25, .055), (c, .25, .055), (b, .02, .05), ((b + c) / 2 - .05, .006, .03)):
        for h in np.where(np.abs(s - at) < w)[0][::2]:
            pat.latches.append((int(idx[-1, h]), stay - .05, soft))
    for r in range(R - 1):
        pat.tethers += [(int(idx[r, k]), int(idx[-1, k]), (R - 1 - r) * d * 1.004) for k in range(C)]
    pat.info = dict(rows=R, cols=C, below=0, above=0, over=0, step=d, wrap=True)

    def script(t):
        t.hold('dress', stay + .9, 2.5)
        t.move('undress', 1.0, 2.)
        t.hold('idle', 1.4, 2.)
        t.hold('idle', .4, 7.)
    pat.script = script
    return pat


def drape(body, g):
    """A shawl laid over the head: a rectangle whose front edge lies across the hair from ear to ear."""
    d, W, L = g['step'], g['long'], g['high']
    C, R = int(round(W / d / 2)) * 2 + 1, int(round(L / d)) + 1
    s, v = np.arange(C) * d, np.arange(R) * d                  # v counts from the front edge back
    I = body.posed(body.row('idle'))
    head = I[(I[:, 1] > body.joint['Head'][1] + .05)]
    mid = np.array([0, (head[:, 1].max() + body.joint['Head'][1]) / 2 + .02, np.median(head[:, 2])])
    u, r_, tip = s - (C - 1) / 2 * d, g.get('arch', .115), np.radians(g.get('tip', 24))
    flat = np.minimum(np.abs(u), np.pi / 2 * r_)
    x = np.sign(u) * (r_ * np.sin(flat / r_) + .50 * np.maximum(np.abs(u) - flat, 0))
    y = mid[1] + r_ * np.cos(flat / r_) - .866 * np.maximum(np.abs(u) - flat, 0)
    back, down = np.minimum(v, .22), np.maximum(v - .22, 0)
    front = head[:, 2].max() - .055
    rng = np.random.default_rng(g.get('seed', 5))
    wob = .006 * sum(rng.uniform(.4, 1) * np.sin(2 * np.pi * u * k + rng.uniform(0, 6.3)) for k in (2.1, 3.7, 5.3))
    P = np.zeros((R, C, 3))
    P[..., 0] = x
    P[..., 1] = y + .012 - .80 * down[:, None]
    P[..., 2] = front - back[:, None] - .60 * down[:, None] + wob - .5 * np.maximum(np.abs(u) - .18, 0) * smooth(.18, .5, np.abs(u))
    pat = Pattern()
    idx = pat.sheet(P[::-1], s, v, np.full((R, C), g.get('thick', .4 * d)), bend=g.get('bend', 7e-5), bend_u=g.get('bend_u'), shear=g.get('shear', 5e-6))
    # Pins in the hair, from one ear over the crown to the other. The last row of the sheet is the front edge.
    for q in np.linspace(-g.get('held', .10), g.get('held', .10), 7):
        a = q / r_
        way = np.array([np.sin(a), np.cos(a) * np.cos(tip), np.cos(a) * np.sin(tip)])
        c = (C - 1) // 2 + int(round(q / d))
        spot = surface(body, mid, way) + way * g.get('gap', .005) * 1.2
        # The place is given on the resting body.
        pat.pin([idx[-1, c]], [spot], body, hold=.5, ban=('Finger', 'Arm', 'Hand'))
    for r in range(R - 1):
        pat.tethers += [(int(idx[r, k]), int(idx[-1, k]), (R - 1 - r) * d * 1.004) for k in range(C)]
    pat.info = dict(rows=R, cols=C, below=0, above=0, over=0, step=d, wrap=True)

    def script(t):
        t.hold('idle', 2.6, 2.2)
        t.hold('idle', .5, 7.)
    pat.script = script
    return pat


def cloak(body, g):
    """The chlamys of riders and travellers: a short mantle pinned over the right shoulder, the left arm under it."""
    d, L, H = g['step'], g['long'], g['high']
    C, R = int(round(L / d)) + 1, int(round(H / d)) + 1
    s, v = np.arange(C) * d, np.arange(R) * d
    I = body.posed(body.row('idle'))
    xs = -g['pin']
    pin = body.top(xs, P=I) + np.array([0, g['gap'] + .010, .006])
    a, b = g['front'], g['front'] + g['loop']                 # the two places that meet under the brooch
    ring, _ = ellipse(L * 1.06, .25, 720)
    first = int(np.argmin(np.hypot(ring[:, 0] + .345, ring[:, 1] - .05)))
    pick = (first + np.round(s / (L * 1.06) * 720).astype(int)) % 720
    open_ = np.stack([ring[pick, 0], np.full(C, pin[1] + .10), ring[pick, 1]], 1)
    y = pin[1]
    neck = np.array([pin, [-.065, y - .035, .085], [.02, y - .055, .115], [.085, y - .02, .085], [.125, y + .005, .0], [.085, y + .018, -.085], [0, y + .015, -.115], [-.075, y + .010, -.085], pin])
    k = np.r_[0, np.cumsum(np.linalg.norm(np.diff(neck, axis=0), axis=1))]
    q = np.clip((s - a) / (b - a), 0, 1) * k[-1]
    shut = np.stack([np.interp(q, k, neck[:, i]) for i in range(3)], -1)
    for free, z in ((np.maximum(a - s, 0), 1), (np.maximum(s - b, 0), -1)):
        out = np.minimum(free, .13)
        shut += np.stack([-.10 * out, -.25 * out - np.maximum(free - .13, 0), z * .95 * out], 1)

    def edge(t):
        p = np.clip(t / g['t1'], 0, 1)
        p = p * p * (3 - 2 * p)
        return open_ + (shut - open_) * p

    P = np.zeros((R, C, 3))
    rng = np.random.default_rng(g.get('seed', 11))
    for r in range(R):
        P[r] = open_ - [0, H - v[r], 0]
    P[..., 0] += .006 * sum(rng.uniform(.4, 1) * np.sin(2 * np.pi * s * m + rng.uniform(0, 6.3)) for m in (3.1, 4.7, 6.3))[None, :] * smooth(0, .2, H - v)[:, None]
    pat = Pattern()
    idx = pat.sheet(P, s, v, np.full((R, C), g.get('thick', .4 * d)), bend=g.get('bend', 7e-5), bend_u=g.get('bend_u'), shear=g.get('shear', 5e-6))
    pat.hands = [(int(idx[-1, h]), edge, h, 0., g['t1'] + .1) for h in range(0, C, 3)]
    pat.latches = [(int(idx[-1, h]), g['t1'] + .02, .5) for at in (a, b) for h in np.where(np.abs(s - at) < .028)[0]]
    for r in range(R - 1):
        pat.tethers += [(int(idx[r, k_]), int(idx[-1, k_]), (R - 1 - r) * d * 1.004) for k_ in range(C)]
    pat.info = dict(rows=R, cols=C, below=0, above=0, over=0, step=d, wrap=True)

    def script(t):
        t.hold('idle', g['t1'] + 1.8, 2.2)
        t.hold('idle', .5, 7.)
    pat.script = script
    return pat


def outfit(body, names):
    """How far the clothes beneath stand off the skin, for the layer that goes over them."""
    from scipy.spatial import cKDTree
    T = cKDTree(body.P)
    got = []
    for name in names:
        raw = np.load(f'{OUT}{name}.npz')
        F, info = raw['frames'], json.loads(str(raw['info']))
        for n, l in info['names'].items():
            for k, a, b, t in (l[::9] if n.startswith(('walk', 'carry')) else l[:1] if n == 'stand' else []):
                M = body.M[a] * (1 - t) + body.M[b] * t
                m = np.einsum('vk,vkij->vij', body.bw, M[body.bi])
                P = np.einsum('vij,vj->vi', m, np.c_[body.P, np.ones(len(body.P))])
                N = np.einsum('vij,vj->vi', m[:, :, :3], body.N)
                N /= np.linalg.norm(N, axis=1, keepdims=True)
                d, j = cKDTree(P).query(F[k], distance_upper_bound=.11)
                ok = np.isfinite(d)
                off = ((F[k][ok] - P[j[ok]]) * N[j[ok]]).sum(1)
                far = np.zeros(len(P))
                np.maximum.at(far, j[ok], np.clip(off, 0, .065))
                got.append(far)
    far = np.percentile(np.array(got), 88, axis=0)
    d, j = T.query(body.P, k=36)
    w = np.exp(-(d / .035) ** 2)
    for _ in range(2):
        far = np.maximum((far[j] * w).sum(1) / w.sum(1), .6 * far)
    hands = np.array(['Hand' in n or 'Finger' in n or 'Forearm' in n or 'Foot' in n or 'Toe' in n for n in body.names])
    return far * (1 - np.where(hands[body.bi], body.bw, 0).sum(1)) * (body.P[:, 1] < 1.46)


def surface(body, a, d):
    """Skin met by a ray from inside a limb."""
    p, q, r = (body.P[body.T[:, k]] for k in range(3))
    e, f = q - p, r - p
    h = np.cross(d, f)
    det = (e * h).sum(1)
    with np.errstate(all='ignore'):
        s = a - p
        u = (s * h).sum(1) / det
        k = np.cross(s, e)
        v = (k * d).sum(1) / det
        t = (f * k).sum(1) / det
    ok = (u >= 0) & (v >= 0) & (u + v <= 1) & (t > .01) & (t < .12)
    return a + d * t[ok].min()


DORIC = dict(sex='women', make=tube, hull=1., step=.0130, wide=2.10, below=.975, belt=1.075, neck=.42, pin=.112, arm=1.17, gather=.10, folds=15, hem=2.5, bend=2e-6, bend_u=6e-5, stiff=400, weight=.42,
             friction=.08, cling=0., air=.5, fast=3., web=True, gaits=('walk',), rests=('balance', 'sit', 'squat', 'ground', 'turnOver'))
# Men sit on the bare hillside of the Pnyx in six ways, each also the other way round (src/living/ground-seat.js).
SEATS = [f'ground{n}{s}' for n in ('Hug', 'Knees', 'Fold', 'Chin', 'Cross', 'Lean') for s in ('', 'Left')]
GARMENTS = {
    # A man's short chiton of undyed wool, to the knee.
    'tunic': dict(sex='men', make=tube, step=.0085, wide=1.88, below=.52, above=.535, over=0, belt=1.055, neck=.46, pin=.125, arm=1.21, gather=.09, bend=7e-5, weight=.24, gaits=('walk', 'run'), rests=('sit', 'squat', 'ride', 'ground', *SEATS)),
    # The workman's exomis: the same piece pinned on the left shoulder alone (Aristophanes, Lysistrata 662).
    'exomis': dict(sex='men', make=tube, one=True, step=.0085, wide=1.80, below=.50, above=.505, over=0, belt=1.055, neck=.44, pin=.125, arm=1.20, gather=.10, bend=7e-5, weight=.26, seed=93, gaits=('walk',), rests=('sit', 'squat', 'ground', *SEATS)),
    # The Doric peplos of heavy wool, belted under the overfold.
    # Fifteen laid folds: the caryatids and the women of the Parthenon's east frieze wear theirs so.
    # The overfold ends well above the belt, and the cloth that is drawn up blouses over it.
    'peplos': dict(DORIC, above=.52, over=.27, seed=431),
    # A longer overfold. Not in the game yet: its blouse catches under the turned-down edge at her left breast.
    'peplos_long': dict(DORIC, above=.56, over=.36),
    # The Ionic chiton: fine linen, very wide, buttoned along both arms.
    'chiton': dict(sex='women', make=tube, hull=1., step=.0122, wide=2.55, below=1.035, above=.50, over=0, belt=1.085, neck=.37, open=.105, arm=1.17, folds=27, hem=2., bend=2e-6, bend_u=6e-5, stiff=60, weight=.24,
                   friction=.25, rub=.06, cling=.004, air=.6, fast=3., web=True, buttons=(.02, .10, .18, .26, .34, .42), tight=.60, deep=.17, gaits=('walk',), rests=('balance', 'sit', 'squat', 'ground', 'turnOver')),
    # The citizen's mantle, worn over the bare body.
    'himation': dict(sex='men', make=wrap, step=.0100, long=2.80, high=1.20, front=.92, back=.42, chest=.74, pin=.088, under=1.215, side=.205, t1=1.5, t2=2.2, bend=9e-5, weight=.34, friction=.9, rub=.12, gaits=('walk',), rests=('sit', 'squat', 'ground', *SEATS)),
    # Drawn over the head by every decent woman out of doors: a light shawl, or the mantle itself.
    'veil': dict(sex='women', make=drape, step=.0110, long=1.30, high=.95, held=.10, gap=.007, under_=('peplos',), hair=.012, bend=6e-5, weight=.20, friction=.45, rub=.08, air=.5, fast=3., gaits=('walk', 'carry'), rests=('balance', 'sit', 'squat', 'ground', 'turnOver')),
    'mantle': dict(sex='women', make=drape, step=.0125, long=2.10, high=1.42, held=.10, gap=.008, under_=('peplos',), hair=.012, bend=8e-5, weight=.32, friction=.45, rub=.10, air=.5, fast=3., gaits=('walk', 'carry'), rests=('balance', 'sit', 'squat', 'ground', 'turnOver')),
    'chlamys': dict(sex='men', make=cloak, step=.0105, long=1.72, high=.92, front=.60, loop=.54, pin=.112, t1=1.2, gap=.007, under_=('tunic',), horse=True, bend=8e-5, weight=.34, friction=.35, rub=.10, air=1., fast=3., gaits=('walk', 'run'), rests=('sit', 'squat', 'ride', 'ground', *SEATS)),
}


def shins(body, F, rows):
    """The smallest share of either shin that has cloth before it, over all pictures of a walk."""
    low = (body.P[:, 1] > .30) & (body.P[:, 1] < .62) & (np.abs(body.P[:, 0]) < .25)
    least = 1.
    for f in range(0, min(len(F), 149), 5):
        a, b, t = rows[f]
        M = body.M[int(a)] * (1 - t) + body.M[int(b)] * t
        P = np.einsum('vk,vkij,vj->vi', body.bw, M[body.bi], np.c_[body.P, np.ones(len(body.P))])
        for side in (1, -1):
            q = P[low & (body.P[:, 0] * side > .02)][::3]
            near = [F[f][(np.abs(F[f][:, 1] - x[1]) < .03) & (np.abs(F[f][:, 0] - x[0]) < .05), 2] for x in q]
            least = min(least, np.mean([len(z) > 0 and z.max() > x[2] - .012 for z, x in zip(near, q)]))
    return least


def simulate(name, quick=False):
    g = GARMENTS[name]
    body = Body(g['sex'])
    pat = g['make'](body, g)
    P, uv = np.concatenate(pat.pos), np.concatenate(pat.uv)
    con, rest, comp, order = (np.concatenate(a) for a in (pat.con, pat.rest, pat.comp, pat.order))
    o = np.argsort(order, kind='stable')
    t = Timeline(body)
    t.free = bool(g.get('web'))                  # she lets go of the skirt while she dresses, or it hangs over her fingers
    if hasattr(pat, 'script'):
        pat.script(t)
    else:
        t.hold('spread', 1.5, 2.)
        t.move('lower', 1.1, 1.5)
        t.hold('idle', 2.0, 1.5)
        t.hold('idle', .5, 6.)
    t.snap('stand')
    t.remember()
    speed = {'walk': 1.1, 'carry': 1.0, 'run': 3.2}
    if '--film' in sys.argv:       # every third of a second of the dressing itself, to look at
        at = list(range(0, len(t.keep), 20))
        t.keep = [at.index(k) if k in at else -1 for k in range(len(t.keep))]
        t.names, quick = {'film': [(i, t.A[k], t.B[k], t.k[k]) for i, k in enumerate(at)]}, True
    if not quick:
        for gait in g['gaits']:
            t.back()
            t.free = bool(g.get('web'))          # a hand brushes along the skirt and does not carry it off
            w = (0, 0, -speed[gait] * g.get('air', 1.))
            t.move('to' + gait.title(), .5 if gait == 'carry' else .3, 1., (0, 0, w[2] / 2))
            t.cycle(gait, 7 if gait == 'run' else 4, True, g.get('calm', 1.), w)
        for pose in g['rests']:
            t.back()
            t.free = pose in g.get('off', {})
            t.barrel = 1. if pose == 'ride' and g.get('horse') else 0.
            t.move('to:' + pose, g.get('ease', .9), 1.5)
            t.hold('to:' + pose, 1.2, 2.)
            t.hold('to:' + pose, .4, 6.)
            t.snap(pose)
            t.barrel = 0.
    hold = pat.pins
    arrays = dict(pos=P, cloth=uv, w=getattr(pat, 'heavy', np.ones(len(P))), rad=np.concatenate(pat.rad), con=con[o], rest=rest[o], comp=comp[o], tri=np.concatenate(pat.tri),
                  bodyRest=body.P, bodyNormal=body.N, bodyJoint=body.bi, bodyWeight=body.bw, bodyTri=body.T, pose=body.M, joints=np.array([float(body.J)]),
                  rowA=np.array(t.A), rowB=np.array(t.B), blend=np.array(t.k, float), calm=np.array(t.calm, float), wind=np.array(t.wind, float), keep=np.array(t.keep), state=np.array(t.state),
                  substeps=np.array([float(g.get('substeps', 20))]), weight=np.array([g['weight']]), gap=np.array([g.get('gap', .005)]), friction=np.array([g.get('friction', .5)]), rub=np.array([g.get('rub', .05)]), cling=np.array([g.get('cling', .02)]))
    if g.get('fast'):
        arrays |= dict(fast=np.array([g['fast']]), soft=np.array([1.]))
    if any(t.horse):
        # The back of the horse under a rider's cloak: a barrel that swells to its size while he sits up.
        sat = body.posed(body.row('ride'))
        seat = sat[(np.abs(body.P[:, 0]) < .05) & (body.P[:, 1] > .7) & (body.P[:, 1] < 1.), 1].min()
        grown = np.array(t.horse) * 0.
        for f in range(1, len(grown)):
            grown[f] = min(1., grown[f - 1] + 1 / 50) if t.horse[f] else 0.
        arrays |= dict(barrel=grown * .29, barrelTop=np.array([seat - .005]))
    if any(t.hands):
        sides = 'R' if g.get('off') else 'LR'
        hand = np.array([('Hand' in n or 'Finger' in n) and n[0] in sides for n in body.names])
        away = np.where(hand[body.bi], body.bw, 0).sum(1) > .5
        for side in '' if g.get('buttons') else sides:   # and the forearm that carries it, unless a sleeve hangs on it
            a, b = body.joint[side + '_Forearm'], body.joint[side + '_Hand']
            along = ((body.P - a) * (b - a)).sum(1) / ((b - a) ** 2).sum()
            away |= (along > .2) & (np.abs(body.P[:, 0]) > .3)
        if g.get('off'):                        # the whole arm that lies upon the cloth, from the middle of the upper arm
            a, b = body.joint['R_UpperArm'], body.joint['R_Forearm']
            arm = np.array([n in ('R_UpperArm', 'R_Forearm') for n in body.names])
            away |= (np.where(arm[body.bi], body.bw, 0).sum(1) > .5) & (((body.P - a) * (b - a)).sum(1) / ((b - a) ** 2).sum() > .45)
        far = away[body.T].any(1)
        arrays |= dict(bodyTri=np.r_[body.T[~far], body.T[far]], handTris=np.array([int(far.sum())]), handsOff=np.array(t.hands))
    if hold:
        arrays |= dict(pin=np.array([h[0] for h in hold]), pinRest=np.array([h[1] for h in hold]), pinJoint=np.array([h[2] for h in hold]), pinWeight=np.array([h[3] for h in hold]),
                       pinOn=np.array([h[4] for h in hold], float), pinOff=np.array([h[5] for h in hold], float), pinHold=np.array([h[6] for h in hold], float))
    if hasattr(pat, 'layer'):
        arrays |= dict(layer=pat.layer, turnAt=np.array([(pat.info['below'] + pat.info['above']) * g['step']]), loom=np.array([pat.info['cols'] * g['step']]))
    if pat.tethers:
        arrays |= dict(tether=np.array([x[:2] for x in pat.tethers]), tetherLength=np.array([x[2] for x in pat.tethers]))
    if pat.belt:
        ids = np.array([b[0] for b in pat.belt])
        # The belt rides on the waist, not on the arms.
        ring = body.P[(np.abs(body.P[:, 1] - pat.belt[0][1]) < .03)]
        j, w = body.weights_at(np.array([[0, pat.belt[0][1], .08]]), k=8, ban=('Arm', 'Hand', 'Finger', 'Thigh', 'Forearm'))
        arrays |= dict(belt=ids, beltY=np.array([pat.belt[0][1]]), beltJoint=np.repeat(j, len(ids), 0), beltWeight=np.repeat(w, len(ids), 0), tieFrom=np.array([.15]), tieTo=np.array([1.0]), snug=np.array([g.get('snug', .010)]))
        if g.get('folds'):
            # Where each thread of the gathers belongs when they lie evenly along the skin of the waist.
            from scipy.spatial import ConvexHull
            waist = body.posed(body.row('idle'))
            waist = waist[(np.abs(waist[:, 1] - pat.belt[0][1]) < .02) & (np.abs(waist[:, 0]) < .19)][:, [0, 2]] - [0, .012]
            hull = waist[ConvexHull(waist).vertices]
            a = np.linspace(-np.pi, np.pi, 721)
            e = np.roll(hull, -1, 0) - hull
            def far(t):
                u = np.array([np.sin(t), np.cos(t)])
                den = u[0] * e[:, 1] - u[1] * e[:, 0]
                k, m = (hull[:, 0] * e[:, 1] - hull[:, 1] * e[:, 0]) / den, (hull[:, 0] * u[1] - hull[:, 1] * u[0]) / den
                return k[(k > 0) & (m >= -1e-6) & (m <= 1 + 1e-6)].min()
            r = np.array([far(t) for t in a])
            q = np.stack([np.sin(a) * r, np.cos(a) * r], 1)
            run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
            f = uv[ids][:, 0] / g['wide']
            f = np.where(f > .5, f - 1, f)
            arrays |= dict(beltTurn=np.interp(f * run[-1] + np.interp(0, a, run), run, a))
    if getattr(pat, 'hands', None):
        F, K = len(t.A), pat.hands
        path = np.zeros((F, len(K), 3))
        for f in range(F):
            at = K[0][1](f / 60)
            path[f] = at[[h[2] for h in K]]
        arrays |= dict(hand=np.array([h[0] for h in K]), handPath=path, handOn=np.array([h[3] for h in K], float), handOff=np.array([h[4] for h in K], float))
        ids = np.array([h[0] for h in pat.latches])
        where = np.array([edge_at(K[0][1](1e3), uv[i][0], g['step']) for i in ids])
        j, w = body.weights_at(where, k=6, ban=('Arm', 'Hand', 'Finger', 'Thigh', 'Head'))
        arrays |= dict(latch=ids, latchJoint=j, latchWeight=w, latchOn=np.array([h[1] for h in pat.latches], float), latchHold=np.array([h[2] for h in pat.latches], float))
    # The thighs brush past one another at every step and leave the cloth no room, so it would be pushed into
    # one of them and come out on the wrong side. Between them the body is taken a finger's breadth slimmer;
    # folk.js draws covered skin back by as much.
    x, y = body.P[:, 0], body.P[:, 1]
    inward = -np.sign(x) * body.N[:, 0]
    arrays['swell'] = -.015 * smooth(.05, .5, inward) * smooth(.36, .50, y) * (1 - smooth(.80, .88, y)) * (np.abs(x) < .2)
    if g.get('under_'):
        arrays['swell'] = arrays['swell'] + outfit(body, g['under_']) + g.get('hair', 0) * smooth(1.52, 1.58, y)
    if g.get('web'):
        # Pleats span the gap between the legs and do not fall into it: a hidden slab from bone to bone, down to
        # the middle of the shins and nearly as deep as the legs themselves, or cloth would be caught in the wedge
        # where they meet and the next step would leave it behind.
        bones = [('Thigh', 'Calf', t) for t in np.linspace(.04, .97, 11)] + [('Calf', 'Foot', t) for t in np.linspace(.06, .64, 6)]
        rows, P_, N_, J_, T_ = len(bones), [], [], [], []
        for k, side in enumerate(('L_', 'R_')):
            for i, (up, down, far) in enumerate(bones):
                q = body.joint[side + up] + (body.joint[side + down] - body.joint[side + up]) * far
                near = body.P[(np.abs(body.P[:, 1] - q[1]) < .03) & (body.P[:, 0] * (1 - 2 * k) > .03) & (np.abs(body.P[:, 0]) < .2), 2]
                for z, end in ((1, np.percentile(near, 96)), (-1, np.percentile(near, 4))):
                    P_.append([q[0], q[1], q[2] + (end - q[2]) * g.get('hull', .88)]); N_.append([0, -.6 * (i == rows - 1), z]); J_.append(body.names.index(side + up))
        at = lambda k, i, z: 2 * (k * rows + i) + z
        for i in range(rows - 1):
            for z in (0, 1):
                q = [at(0, i, z), at(0, i + 1, z), at(1, i + 1, z), at(1, i, z)]
                q = q[::-1] if z == 0 else q
                T_ += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
        q = [at(0, rows - 1, 0), at(0, rows - 1, 1), at(1, rows - 1, 1), at(1, rows - 1, 0)]
        T_ += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
        N_ = np.array(N_, float); N_ /= np.linalg.norm(N_, axis=1, keepdims=True)
        arrays |= dict(webRest=np.array(P_), webNormal=N_, webJoint=np.c_[np.array(J_), np.zeros((len(J_), 3), int)], webWeight=np.c_[np.ones(len(J_)), np.zeros((len(J_), 3))], webTri=np.array(T_))
    write(f'{OUT}{name}.in', arrays)
    # For shots/s-raw.js, a plain look at the result.
    rows = {k: r for v in t.names.values() for k, *r in v}
    json.dump(dict(sex=g['sex'], points=len(P), frames=[[int(a), int(b), float(c)] for a, b, c in (rows[k] for k in sorted(rows))], names={n: [k for k, *_ in v] for n, v in t.names.items()}), open(f'{OUT}{name}.json', 'w'))
    np.concatenate(pat.tri).astype('<u4').tofile(f'{OUT}{name}.tri')
    print(name, len(P), 'points', len(rest), 'links', len(t.A) / 60, 'seconds', flush=True)
    began = time.time()
    with open(f'{OUT}{name}.log', 'w') as log:
        subprocess.run([OUT + 'cloth12', f'{OUT}{name}.in', f'{OUT}{name}.raw'], check=True, stdout=log)
    print(open(f'{OUT}{name}.log').read()[-700:], round(time.time() - began), 's')
    F = np.fromfile(f'{OUT}{name}.raw', '<f4').reshape(-1, len(P), 3)
    if g.get('web') and 'walk' in g['gaits'] and not quick:
        least = shins(body, F, [rows[k] for k in sorted(rows)])
        print('shins under the skirt, at the least:', round(least, 2), '' if least > .85 else 'A LEG HAS SLIPPED OUT')
    np.savez(f'{OUT}{name}.npz', frames=F, cloth=uv, tri=np.concatenate(pat.tri), info=json.dumps(dict(name=name, sex=g['sex'], names=t.names, **pat.info)))


if __name__ == '__main__':
    quick = '--quick' in sys.argv
    for n in [a for a in sys.argv[1:] if not a.startswith('--')]:
        simulate(n, quick)
