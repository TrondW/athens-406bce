"""The hero's mantle, laid by hand and not left to fall: every fold is a line that runs from his left shoulder down across the back,
under the right arm round the hip and up over belly and breast to the same shoulder. Between two lines the wool goes out and falls
back under itself, so a fold is as deep as it is drawn here. Only the end that hangs behind is given to the loom, to fall as it likes.

Own space: metres / TALL, he looks along +z, his left is +x. Used by hero_drape.py (GARMENTS['madder'])."""
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator as Curve
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from scipy.spatial import ConvexHull, cKDTree

TALL = .955
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
run_of = lambda Z: np.r_[0, np.cumsum(np.linalg.norm(np.diff(Z, axis=0), axis=1))]
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# A place is on the back ('b', x, y), at his right side ('r', z, y), before him ('f', x, y) or on the shoulder ('t', x).
# Each line: up to three parts, the back downwards, the hip, the front upwards. Of the hip only its lowest height is given.
PICTURE = {
    # the roll: the upper edge, turned in and out over itself
    'roll': ([('t', .10), ('b', .07, 1.42), ('b', .035, 1.365), ('b', 0, 1.305), ('b', -.05, 1.22), ('b', -.10, 1.13), ('b', -.15, 1.065)], .995,
             [('f', -.135, 1.025), ('f', -.10, 1.075), ('f', -.06, 1.14), ('f', -.02, 1.205), ('f', .01, 1.27), ('f', .04, 1.345), ('f', .075, 1.43), ('t', .105)]),
    # the border that is turned outwards, its woven edge
    'edge': ([('t', .108), ('b', .085, 1.39), ('b', .05, 1.27), ('b', .015, 1.175), ('b', -.03, 1.10), ('b', -.06, 1.06), ('b', -.10, 1.02), ('b', -.15, .985)], .940,
             [('f', -.12, .975), ('f', -.08, 1.0), ('f', -.04, 1.035), ('f', 0, 1.085), ('f', .025, 1.145), ('f', .045, 1.21), ('f', .068, 1.29), ('f', .095, 1.38), ('t', .118)]),
    # the valleys between the folds
    'v1': ([('t', .125), ('b', .10, 1.37), ('b', .06, 1.25), ('b', .02, 1.145), ('b', -.03, 1.075), ('b', -.06, 1.04), ('b', -.10, 1.002), ('b', -.15, .970)], .928,
           [('f', -.12, .955), ('f', -.08, .982), ('f', -.04, 1.02), ('f', 0, 1.072), ('f', .03, 1.135), ('f', .055, 1.20), ('f', .08, 1.28), ('f', .105, 1.37), ('t', .125)]),
    'v2': ([('t', .150), ('b', .12, 1.34), ('b', .08, 1.20), ('b', .04, 1.10), ('b', 0, 1.02), ('b', -.05, .965), ('b', -.10, .925), ('b', -.15, .900)], .845,
           [('f', -.12, .880), ('f', -.08, .910), ('f', -.04, .955), ('f', 0, 1.01), ('f', .035, 1.08), ('f', .06, 1.14), ('f', .08, 1.20), ('f', .105, 1.28), ('f', .13, 1.37), ('t', .150)]),
    'v3': ([('t', .180), ('b', .145, 1.32), ('b', .10, 1.15), ('b', .05, 1.02), ('b', 0, .915), ('b', -.05, .850), ('b', -.10, .805), ('b', -.15, .770)], .725,
           [('f', -.12, .768), ('f', -.07, .825), ('f', -.03, .885), ('f', 0, .95), ('f', .03, 1.02), ('f', .06, 1.09), ('f', .085, 1.16), ('f', .11, 1.24), ('f', .135, 1.32), ('f', .155, 1.39), ('t', .178)]),
    'v4': ([('t', .215), ('b', .18, 1.30), ('b', .13, 1.10), ('b', .08, .92), ('b', .03, .815), ('b', -.03, .730), ('b', -.09, .675), ('b', -.15, .630)], .590,
           [('f', -.12, .618), ('f', -.08, .655), ('f', -.04, .710), ('f', -.01, .78), ('f', .02, .855), ('f', .05, .935), ('f', .08, 1.01), ('f', .11, 1.10), ('f', .135, 1.20), ('f', .16, 1.30), ('f', .18, 1.38), ('t', .196)]),
    'v5': ([('t', .25), ('b', .21, 1.30), ('b', .155, 1.05), ('b', .11, .84), ('b', .05, .70), ('b', -.02, .630), ('b', -.09, .575), ('b', -.15, .550)], .527,
           [('f', -.12, .550), ('f', -.06, .595), ('f', 0, .665), ('f', .045, .745), ('f', .09, .84), ('f', .125, .95), ('f', .145, 1.08), ('f', .16, 1.20), ('f', .18, 1.31), ('f', .195, 1.39), ('t', .206)]),
    # the lower edge; before his left thigh it goes to and fro, where the front hangs from the shoulder in a fold
    'hem': ([('t', .285), ('b', .245, 1.30), ('b', .20, 1.13), ('b', .165, .95), ('b', .135, .78), ('b', .10, .655), ('b', .05, .605), ('b', 0, .563), ('b', -.05, .530), ('b', -.10, .505), ('b', -.155, .487)], .465,
            [('f', -.13, .495), ('f', -.10, .513), ('f', -.05, .553), ('f', 0, .60), ('f', .05, .65), ('f', .10, .705), ('f', .150, .763), ('f', .165, .785),
             ('f', .150, .800), ('f', .110, .822), ('f', .083, .838), ('f', .095, .853), ('f', .150, .880), ('f', .205, .902), ('f', .234, .908), ('f', .232, .935), ('f', .212, .99), ('f', .200, 1.05), ('f', .206, 1.12), ('f', .226, 1.19), ('f', .250, 1.26), ('f', .275, 1.33), ('t', .290)]),
    # the two edges of that fold: where it turns back, and where it turns again
    'back': (7, [('f', .165, .785), ('f', .168, .87), ('f', .168, .975), ('f', .165, 1.09), ('f', .170, 1.21), ('f', .185, 1.32), ('f', .20, 1.40), ('t', .214)]),
    # Towards the shoulder the fold opens: there nothing of it lies double any more.
    'again': (10, [('f', .083, .838), ('f', .092, .95), ('f', .108, 1.07), ('f', .128, 1.18), ('f', .147, 1.27), ('f', .170, 1.355), ('f', .194, 1.42), ('t', .228)]),
    # The end he began with, inside the front. The end that hangs behind, its short edge from the upper corner to the lower one:
    # share of the width, x, height, how many layers lie over it.
    'first': ([('t', .112), ('f', .095, 1.40), ('f', .082, 1.30), ('f', .075, 1.18), ('f', .066, 1.06), ('f', .058, .94), ('f', .055, .80)], [('t', .218), ('f', .200, 1.36), ('f', .186, 1.27), ('f', .172, 1.17), ('f', .163, 1.06), ('f', .158, .95)]),
    'tail': [(1.0, .188, .880, 0), (.83, .058, .862, .3), (.60, .228, .765, 1.3), (.42, .105, .668, 2.2), (.20, .185, .520, 2.7), (.0, .250, .425, 2.0)],
    # Its long lower edge hangs beside that, outside, and swings to and fro as well: height, how far out.
    'swing': [(1.42, 0), (1.18, .030), (1.0, .062), (.90, .020), (.79, -.045), (.72, -.035), (.62, .028), (.55, .020), (.42, 0)],
}
def lifted(plan, high=.21, low=.50, top=1.06, **o):
    """The same mantle drawn up: what hung lowest goes highest, and the folds between lie closer."""
    up = lambda y: y + high * float(smooth(top, low, y)); line = lambda l: [(k, *q[:-1], up(q[-1])) if k != 't' else (k, *q) for k, *q in l]
    return {**{k: (line(q[0]), up(q[1]), line(q[2])) if k in ('roll', 'edge', 'v1', 'v2', 'v3', 'v4', 'v5', 'hem') else (q[0], line(q[1])) if k in ('back', 'again') else q for k, q in plan.items()}, **o}


# How deep the folds are: share of the way (-1 shoulder, 0 hip, 1 shoulder in front), metres. Two of them are deep in front, two on the back,
# the others run out on the way, and round the hip all lie shallow.
DEEP = {'v1': [(-1, .008), (-.7, .015), (-.4, .010), (0, .012), (.25, .016), (.45, .006), (.62, .010), (1, .020)], 'v2': [(-1, .012), (-.78, .030), (-.45, .044), (-.18, .028), (0, .018), (.3, .032), (.6, .038), (.8, .030), (1, .024)],
        'v3': [(-1, .006), (-.7, .013), (-.35, .006), (0, .020), (.35, .040), (.62, .038), (.85, .020), (1, .014)], 'v4': [(-1, .008), (-.75, .022), (-.42, .037), (-.15, .019), (0, .016), (.22, .024), (.42, .010), (.55, .004), (1, .004)]}
# The empty sling for his staff sits on the belt behind him, under the wool: x, height, how much room, how wide, how high.
SLING = (.000, 1.060, .021, .065, .045)
# What of the width lies under each line, from the lower edge: 'back' and 'again' by the places where the edge turns (A, B, C).
WIDTH = dict(roll=[(-1, .70), (-.5, .70), (0, .705), (.35, .70), (.7, .675), (1, .675)], v1=[(-1, .60), (0, .605), (.4, .60), (1, .58)], v2=[(-1, .48), (0, .48), (.4, .48), (1, .50)], v3=[(-1, .35), (0, .33), (.4, .35), (.6, .40), (1, .415)],
             v4=[(-1, .22), (0, .17), ('A', .21), ('B', .265), ('C', .33), (1, .34)], v5=[(-1, .11), (0, .08), ('A', .09), ('B', .155), ('C', .265), (1, .27)], back=[('A', 0), ('B', .095), ('C', .225), (1, .21)], again=[('B', 0), ('C', .150), (1, .150)])
# How the wool goes from one valley to the next: share of the way down, share of the depth. Out of the shade it comes up steeply to a
# sharp crest that has the light on it, and from there it sinks slowly into a broad flat valley.
FOLD = np.array([(0, 0), (.004, .22), (.018, .55), (.05, .84), (.10, .98), (.15, 1.0), (.23, .93), (.36, .72), (.52, .44), (.68, .20), (.84, .05), (1.0, 0)])
FLAP = np.array([(0, 0), (.12, .55), (.35, .95), (.6, 1.0), (.8, .92), (.93, .70), (1.0, .35)])
SOFT = np.array([(0, 0), (.2, .5), (.5, 1.), (.8, .7), (1., .0)])
FRONT = np.array([(0, 0), (.05, .55), (.14, .95), (.28, 1.), (.42, .62), (.52, .36), (.62, .42), (.76, .72), (.9, .55), (1., .0)])

# For running it is drawn up over the hip, clear of both thighs, and lies close; the end behind is one narrow streamer.
RUN = lifted(PICTURE, swing=[(1.42, 0), (.6, 0)], tail=[(1.0, .165, .860, 0), (.72, .062, .820, .5), (.42, .215, .740, 1.6), (.0, .150, .600, 2.4)])


def taut(r, ps):
    """A section through him as wool spans it: no hollows."""
    q = np.c_[np.sin(ps) * r, np.cos(ps) * r]; h = q[ConvexHull(q).vertices]; h = h[np.argsort(np.arctan2(h[:, 0], h[:, 1]) % (2 * np.pi))]; h = np.r_[h, h[:1]]; d = np.c_[np.sin(ps), np.cos(ps)]; out = np.array(r)
    for p, e in zip(h[:-1], np.diff(h, axis=0)):
        den = d[:, 0] * e[1] - d[:, 1] * e[0]; ok = np.abs(den) > 1e-9; den = np.where(ok, den, 1); t = (p[0] * e[1] - p[1] * e[0]) / den; u = (p[0] * d[:, 1] - p[1] * d[:, 0]) / den; m = ok & (u >= -1e-6) & (u <= 1 + 1e-6) & (t > 0); out[m] = np.maximum(out[m], t[m])
    return out


class Hull:
    """What it lies on: him in his tunic, hollows spanned, as points with the way out of them."""
    def __init__(self, body, on, pose, tools):
        over, normals, shell_of, tunic_hull, upper = tools; row, idle = body.row(pose), body.row('idle'); q = body.posed(row); n = normals(q, body.T); Q = q + n * over(body, on, idle)[:, None]
        shell, (_, stands) = shell_of(body, Q, False), tunic_hull(body, on, idle); ys, ps = np.arange(.30, 1.30, .012), np.radians(np.arange(0, 360, 3.)); y, p = np.meshgrid(ys, ps, indexing='ij')
        R = np.stack([np.maximum(shell(np.full(len(ps), v), ps) - .004, stands(np.full(len(ps), v), ps) + .002) for v in ys]); R = np.stack([taut(r, ps) if v < 1.22 else r for v, r in zip(ys, R)]); R = gaussian_filter(R, (1.5, 1.5), mode=('nearest', 'wrap'))
        A = np.stack([np.sin(p) * R, y, np.cos(p) * R], -1); N = unit(np.cross(np.gradient(A, axis=0), np.gradient(np.concatenate([A[:, -1:], A, A[:, :1]], 1), axis=1)[:, 1:-1])); N *= np.sign((N * np.stack([np.sin(p), 0 * p, np.cos(p)], -1)).sum(-1, keepdims=True))
        # Below the arms the shell, above it he himself, his left upper arm too.
        share = lambda keys: np.where(np.array([any(k in b for k in keys) for b in body.names])[body.bi], body.bw, 0).sum(1); him = share(('Head', 'Neck', 'Forearm', 'Hand', 'Finger', 'R_UpperArm')) < .35; keep = him & (Q[:, 1] > 1.24) & (Q[:, 1] < 1.56) | him & (share(('L_UpperArm',)) > .5) & (Q[:, 1] > 1.16)
        self.P, self.N = np.r_[A[y < 1.28], Q[keep]], np.r_[N[y < 1.28], n[keep]]; self.t = cKDTree(self.P); self.front, self.back, self.right = self.seen(2, 0, 1), self.seen(2, 0, -1), self.seen(0, 2, -1); self.x = np.arange(.04, .33, .01); self.top = upper(Q[him], self.x)

    def seen(self, out, across, side):
        """How far he stands out, seen from one side."""
        m = self.N[:, out] * side > .15; a, z = self.P[m][:, [across, 1]], self.P[m][:, out] * side; t = cKDTree(a)
        def at(u, y): d, i = t.query(np.c_[np.ravel(u), np.ravel(y)], 16); w = np.exp(-(d / .014) ** 2) + 1e-9; return ((z[i] * w).sum(1) / w.sum(1)).reshape(np.shape(u))
        return at

    def base(self, X, times=3, s=.020):
        """The nearest place on him, and the way out."""
        shape = X.shape; X = X.reshape(-1, 3).copy()
        for _ in range(times):
            d, i = self.t.query(X, 48); w = np.exp(-((d - d[:, :1]) / s) ** 2 - (d / (d[:, :1] + .045)) ** 2); w /= w.sum(1, keepdims=True); q, n = (self.P[i] * w[..., None]).sum(1), unit((self.N[i] * w[..., None]).sum(1)); X -= n * ((X - q) * n).sum(1)[:, None]
        return X.reshape(shape), n.reshape(shape)

    def points(self, line):
        """The heights are measured on a picture: his shoulder stands a little higher."""
        out = []; high = lambda y: y + .040 * smooth(1.20, 1.48, y)
        for k, a, *y in line: out.append(dict(t=lambda: [a, *(float(np.interp(a, self.x, q)) for q in self.top)], f=lambda: [a, high(y[0]), float(self.front(a, high(y[0])))], b=lambda: [a, high(y[0]), -float(self.back(a, high(y[0])))], r=lambda: [-float(self.right(a, y[0])), y[0], a])[k]())
        return np.array(out, float)


WIDE = {}  # what of the width lies under the two turns of the front fold, by station, as it was laid last
NB, NF = 150, 260  # stations from the shoulder to the hip and from there up to the shoulder
T = np.r_[np.linspace(-1, 0, NB + 1), np.linspace(0, 1, NF + 1)[1:]]


def spline(Q, n=3000):
    d = np.r_[0, np.cumsum(np.sqrt(np.linalg.norm(np.diff(Q, axis=0), axis=1)))]; u = np.linspace(0, d[-1], n); X = CubicSpline(d, Q)(u); return X, run_of(X), lambda k: np.interp(d[k], u, run_of(X))


def lines(hull, plan):
    out = {}
    for k in ('roll', 'edge', 'v1', 'v2', 'v3', 'v4', 'v5', 'hem'):
        # At his side a thread hangs as a rope does between back and front: lowest once, and round there.
        b, low, f = plan[k]; side = [('r', -.06, low + .36 * (b[-1][2] - low)), ('r', 0, low), ('r', .06, low + .36 * (f[0][2] - low))]; Q = hull.points(b + side + f); X, L, at = spline(Q); hip = at(len(b) + 1)
        e = np.r_[np.linspace(0, hip, NB + 1), np.linspace(hip, L[-1], NF + 1)[1:]]; out[k] = np.stack([np.interp(e, L, X[:, c]) for c in range(3)], 1)
        if k == 'hem': turns = [float((at(len(b) + 3 + plan[q][0]) - hip) / (L[-1] - hip)) for q in ('back', 'again')]; far = L[-1] - hip
    for k, r0 in zip(('back', 'again'), turns):
        X, L, _ = spline(hull.points(plan[k][1])); t = np.clip((T - r0) / (1 - r0), 0, 1) * L[-1]; X = np.stack([np.interp(t, L, X[:, c]) for c in range(3)], 1); out[k] = np.where((T < r0)[:, None], out['hem'], X)
    return out, dict(A=turns[0], B=turns[1], C=turns[1] + .155 / far)


def round_him(hull, plan, H, deep=1.):
    """→ for each station and each place across the width (0 the lower edge) where the wool lies."""
    L, turn = lines(hull, plan); n = len(T); A, B, C = (turn[k] for k in 'ABC'); tab = lambda q: (lambda a: Curve(a[:, 0], a[:, 1])(np.clip(T, a[0, 0], a[-1, 0])))(np.array([(turn.get(x, x), y) for x, y in q], float))
    v = {k: tab(q) for k, q in WIDTH.items()}; v['back'] = np.where(T < A, 0, v['back']); v['again'] = np.where(T < B, 0, v['again']); WIDE.update(back=v['back'], again=v['again'], roll=v['roll']); v['hem'] = np.zeros(n); v['top'] = np.full(n, H); k_ = lambda x: np.full(n, float(x))
    # The border is turned out round the hip and across the belly; towards the shoulder it runs out.
    out = np.maximum(1 - smooth(-.80, -.52, T), smooth(.30, .56, T)); v['edge'] = H - np.maximum(.062 * out, 1e-4); L['top'] = L['edge'] + (L['roll'] - L['edge']) * (out * .8)[:, None]
    wave = lambda k: 1 + .16 * np.sin(2 * np.pi * (1.3 + .37 * k) * T + 1.7 * k) + .08 * np.sin(2 * np.pi * (2.9 + .6 * k) * T + 2.9 * k); amp = {k: tab(DEEP[k]) * wave(i + 1) * deep for i, k in enumerate(DEEP)}; low = k_(.009)
    end = 1 - .5 * smooth(.84, .93, T) - .5 * smooth(.94, 1, T); mid, last = smooth(A, A + .05, T) * end, smooth(B - .01, B + .05, T) * end
    way = [('top', 'edge', None, .017 - .003 * out, .018 - .005 * out, 0), ('edge', 'roll', FLAP, .018 - .005 * out, k_(.008), .010 + .010 * out), ('roll', 'v1', None, k_(.009), low, 0), *[(a, b, FOLD, low, low, amp[a]) for a, b in (('v1', 'v2'), ('v2', 'v3'), ('v3', 'v4'), ('v4', 'v5'))],
           ('v5', 'back', SOFT, low, .009 + .005 * mid, .012 * (1 - smooth(A - .02, A + .02, T)) + .006), ('back', 'again', None, .009 + .009 * mid, .009 + .018 * mid, 0), ('again', 'hem', FRONT, .009 + .030 * last, .009 + .028 * last, smooth(B, C, T) * tab([(0, .016), (.7, .018), (1, .020)]))]
    P, out_, part = [], [], []
    for a, b, form, la, lb, am in way:
        form = np.c_[np.linspace(0, 1, 7), np.zeros(7)] if form is None else form; m = len(form); t = np.linspace(0, 1, m)[None]; s = form[:, 0][None, :, None]
        P.append(L[a][:, None] * (1 - s) + L[b][:, None] * s); out_.append(la[:, None] * (1 - t) + lb[:, None] * t + np.reshape(am, (-1, 1)) * form[:, 1][None]); part.append(m)
    P, out_ = np.concatenate(P, 1), np.concatenate(out_, 1); out_ = out_ * (1 - .45 * smooth(-.80, -.95, T))[:, None] + (.009 * smooth(.80, .95, T))[:, None]; X, N = hull.base(P); front = (T > 0)[:, None]; x, y, room, wide, high = SLING; out_ = out_ + room * np.exp(-((P[..., 0] - x) / wide) ** 2 - ((P[..., 1] - y) / high) ** 2) * smooth(0, -.3, N[..., 2])
    # From the shoulder the front hangs free past the hollow before his arm: there it keeps the place it was drawn at.
    span = smooth(1.41, 1.30, P[..., 1]); start = .150 - .045 * span; free = (smooth(0, .050, P[..., 0] - start) * smooth(1.42, 1.34, P[..., 1]) * smooth(.45, .55, T)[:, None])[..., None]
    board = hull.front(np.full(P.shape[:2], .125), P[..., 1]) - .22 * (P[..., 0] - .125); Z = P.copy(); Z[..., 2] = gaussian_filter1d(P[..., 2] * (1 - span) + np.maximum(P[..., 2], board) * span, 7, axis=0); X = X * (1 - free) + Z * free; N = unit(N * (1 - free) + np.array([.15, 0, 1.]) * free)
    # Under the front there is room for the end he began with, and for his tunic where it stands out over the thigh.
    room = (.012 * smooth(.0, .06, X[..., 0]) * smooth(.88, .96, X[..., 1]) + .016 * smooth(.12, .16, X[..., 0]) * (1 - smooth(.84, .95, X[..., 1]))) * front; Y = X + N * (out_ + room)[..., None]
    W = np.linspace(0, H, 241); G = np.zeros((n, len(W), 3))
    for i in range(n):
        at = 0; l = []
        for (a, b, *_), m in zip(way, part): e = run_of(Y[i, at:at + m]); at += m; l.append(v[a][i] + (v[b][i] - v[a][i]) * e / max(e[-1], 1e-9))
        l = np.maximum.accumulate(-np.concatenate(l) + np.arange(at) * 1e-7)
        for c in range(3): G[i, :, c] = np.interp(W, -l[::-1], Y[i, ::-1, c])
    k = (smooth(C, C + .06, T)[:, None] * smooth(.12, .07, W)[None])[..., None]; G = G * (1 - k) + gaussian_filter1d(G, 6, axis=1, mode='nearest') * k
    return W, gaussian_filter1d(G, 1.6, axis=0, mode='nearest')


def stacked(P, hull, rank, s, v, moves=None, gap=.004, times=6):
    """What lies over another part of the cloth lies over it: each point stands a wool's thickness farther out than all of lower rank under it.
    P: rows x columns of points. moves: which of them may give way, all if not told. All of one rank over the same place of him gives way
    alike, so its own folds stay as they are, and wool spans the hollows between the crests it lies on.
    Out is away from him; only where the front hangs free past the hollow before his arm, out is forward."""
    R, C = rank.shape; S, V = np.broadcast_to(s, (R, C)), np.broadcast_to(v[:, None], (R, C)); P = P.copy(); may = np.ones((R, C), bool) if moves is None else moves; f = unit(np.array([.15, 0, 1.]))
    for turn in range(times):
        most = 0
        for k in np.unique(rank)[1:]:
            free = (rank > 1) & (rank < 5) & (P[..., 0] > .11) & (P[..., 1] > 1) & (P[..., 1] < 1.46) & (P[..., 2] > 0)
            for ahead in (False, True):
                me = (rank == k) & may & (free if ahead else np.ones((R, C), bool)); low = (rank < (2 if k == 5 else k)) & (free if ahead else np.ones((R, C), bool)) # (the last end goes on from the front, it does not lie on it)
                if not me.any() or not low.any(): continue
                if ahead: h = P @ f; b = P - h[..., None] * f; n = np.broadcast_to(f, P.shape)
                else: b, n = hull.base(P); h = ((P - b) * n).sum(-1)
                near, i = cKDTree(b[low]).query(b[me], 40, distance_upper_bound=.016); ok = near < 9; j = np.where(ok, i, 0)
                # Its own neighbours along the threads are the same wool, not another layer; and what is two fingers away does not lie on it.
                # Front and back are one sheet round his right hip: only at the left shoulder, a man's length of thread apart, one lies on the other.
                ds = np.abs(S[low][j] - S[me][:, None]); dv = np.abs(V[low][j] - V[me][:, None]); under = np.floor(rank[low][j])
                ok &= np.where((k == 2) & (under == 1), ds > 1.2, np.where((k == 1) & (under == 0), ds > .30, (ds > .12) | (dv > (.025 if k % 1 else .06))))
                if not ahead: ok &= ~(free[me][:, None] & free[low][j])
                rise = h[low][j] + gap - h[me][:, None]; lift = np.where(ok & (rise < (.040 if ahead else .026)), rise, 0).max(1).clip(0, .009); most = max(most, lift.max())
                if lift.max() < 2e-4: continue
                at = cKDTree(b[me]); D = at.sparse_distance_matrix(at, .040, output_type='coo_matrix'); q = np.arange(len(lift)); r, c, d = np.r_[D.row, q], np.r_[D.col, q], np.r_[D.data, 0 * q]
                wide = np.zeros(len(lift)); np.maximum.at(wide, r, lift[c] * (d < .016)); w = np.exp(-(d / .020) ** 2); even = np.bincount(r, w * wide[c]) / np.bincount(r, w)
                N = np.stack([np.bincount(r, w * n[me][c, a]) for a in range(3)], 1); P[me] += unit(N) * even[:, None]
        print(f'  one layer over the other, turn {turn + 1}: {most * 1000:.1f} mm at most')
    return P


def lay(body, g, tools):
    """→ the whole cloth as rows × columns of points, and where on the loom each thread crosses the shoulder."""
    plan, d = g['plan'], g['step']; R, C = int(round(g['high'] / TALL / d)) + 1, int(round(g['long'] / TALL / d)) + 1; s, v = np.arange(C) * d, np.arange(R) * d; H = v[-1]; hull = Hull(body, g['on'], g.get('pose', 'carry'), tools); W, X = round_him(hull, plan, H, g.get('deep', 1.))
    a, c = (np.interp(v / H, [0, 1], g['marks'][k]) for k in 'ac'); w = np.interp(v, W, np.arange(len(W))); i = np.minimum(w.astype(int), len(W) - 2); w = (w - i)[None, :, None]; Y = X[:, i] * (1 - w) + X[:, i + 1] * w
    # The first end: smooth and narrow between tunic and front, where nobody sees it; its borders keep more of their width.
    n = 60; k = v / H; k = .5 + .5 * np.sign(2 * k - 1) * np.abs(2 * k - 1) ** .8; q = np.linspace(0, 1, n); F = []
    for line in plan['first']: Z, L, _ = spline(hull.points(line)); F.append(np.stack([np.interp(np.linspace(0, L[-1], n), L, Z[:, c_]) for c_ in range(3)], 1))
    F = F[1][:, None] * (1 - k[None, :, None]) + F[0][:, None] * k[None, :, None]; F[..., 2] = np.where(F[..., 1] < 1.40, hull.front(F[..., 0], F[..., 1]), F[..., 2]); b, m = hull.base(F); up = smooth(1.36, 1.42, F[..., 1])[..., None]
    F = (b + m * .005) * (1 - up) + (F + [0, .004, 0]) * up; F = gaussian_filter1d(F + (Y[0] - F[0])[None] * (1 - smooth(0, .25, q))[:, None, None], 1.2, axis=0)
    # The other end, in flat folds down his back.
    n = 90; t = np.linspace(0, 1, n)[:, None]; z = np.array(plan['tail'])[::-1]; bx = gaussian_filter1d(np.interp(v / H, z[:, 0], z[:, 1]), 1.2, mode='nearest'); by, bl = (Curve(z[:, 0], z[:, k])(v / H) for k in (2, 3)); S = Y[-1]; ease = smooth(0, .75, t); G = np.zeros((n, R, 3))
    G[..., 0] = S[:, 0] * (1 - ease) + bx * ease; G[..., 1] = S[:, 1] * (1 - t) + by * t; back = -hull.back(np.minimum(G[..., 0], .20), np.minimum(G[..., 1], 1.44)); u = smooth(.02, .16, t); G[..., 2] = S[:, 2] * (1 - u) + (back - .034 - .008 * (3 - bl)) * u; out = np.array(plan.get('swing', [(0, 0)]))[::-1]; G[..., 0] += np.interp(G[..., 1], out[:, 0], out[:, 1]) * smooth(.30, .02, v / H) * smooth(.05, .3, t); G[..., 1] += .0105 * np.sin(np.pi * np.clip(t / .10, 0, 1)); G = gaussian_filter1d(G, 1.5, axis=0, mode='nearest'); G[0] = S
    P = np.zeros((R, C, 3)); ratio = []
    for j in range(R):
        r, r1, r2 = run_of(Y[:, j]), run_of(F[:, j]), run_of(G[:, j]); ratio.append(((c[j] - a[j]) / r[-1], a[j] / r1[-1], (s[-1] - c[j]) / r2[-1])); u = (s - a[j]) / (c[j] - a[j]) * r[-1]
        for k in range(3): P[j, :, k] = np.where(s < a[j], np.interp((a[j] - s) / a[j] * r1[-1], r1, F[:, j, k]), np.where(s > c[j], np.interp((s - c[j]) / (s[-1] - c[j]) * r2[-1], r2, G[:, j, k]), np.interp(u, r, Y[:, j, k])))
    print('  wool for each metre of way: round him, first end, last end; lower edge, middle, upper edge', np.array(ratio)[[0, R // 2, R - 1]].round(2).tolist())
    # From below: the end he began with, the back, the front, the two turns of its fold, and the end behind.
    U = (s[None] - a[:, None]) / (c - a)[:, None]; ti = np.array([np.interp(np.clip(U[j], 0, 1), np.linspace(0, 1, len(T)), T) for j in range(R)]); w_ = WIDE; back_, again_, roll_ = (np.interp(ti, T, w_[k]) for k in ('back', 'again', 'roll')); V = v[:, None]
    rank = np.where(U < 0, 0, np.where(U > 1, 5, np.where(ti < 0, 1, np.where(V >= back_, 2, np.where(V >= again_, 3, 4))))).astype(float); rank += .5 * ((V > roll_ + .012) & (ti > -.55) & (ti < .36) & (U > 0) & (U < 1)) # the border turned out over the wool
    return stacked(P, hull, rank, s, v), s, v, a, c, rank, hull


def pattern(body, g, tools, Pattern, web):
    """For the loom: all that is laid stands fast, and the last end falls from it."""
    P, s, v, a, c, rank, hull = lay(body, g, tools); R, C = len(v), len(s); d = g['step']; S = np.broadcast_to(s, (R, C)); a_, c_ = a[:, None], c[:, None]; pat = Pattern()
    near = np.maximum(np.exp(-((S - a_) / .12) ** 2), np.exp(-((S - c_) / .12) ** 2)); idx = pat.sheet(P, s, v, .4 * d * (1 - .62 * near), bend=g['bend'], shear=g['shear']); X = P.reshape(-1, 3)
    con, rest = np.concatenate(pat.con), np.concatenate(pat.rest); real = np.linalg.norm(X[con[:, 0]] - X[con[:, 1]], axis=1); past = np.maximum(a_ - S, S - c_).reshape(-1); k = 1 - smooth(.05, .35, np.maximum(past[con[:, 0]], past[con[:, 1]])); pat.rest = [rest * (1 - k) + real * k]
    pose = g.get('pose', 'carry'); ids = np.where((past < .06) | (S < a_).reshape(-1))[0]; j, w = body.weights_at(X[ids], k=4, ban=('Finger', 'Hand', 'Forearm', 'Head', 'Neck', 'Thigh', 'Calf', 'Foot')); M = np.einsum('vk,vkij->vij', w, body.M[body.row(pose, body.poses[pose]['frames'] - 1)][j]); at = np.linalg.solve(M[:, :, :3], (X[ids] - M[:, :, 3])[..., None])[..., 0]
    pat.pins = [(int(i), p, x, y, 0., 9e9, h) for i, p, x, y, h in zip(ids, at, j, w, .5 * (1 - .8 * smooth(-.02, .06, (S - c_).reshape(-1)[ids])))]; pat.web, pat.swell = web
    keep = smooth(-.02, .10, (S - c_).reshape(-1))[:, None]; pat.after = lambda F: stacked((P.reshape(-1, 3) * (1 - keep) + F * keep).reshape(R, C, 3).astype(float), hull, rank, s, v, moves=rank == 5).reshape(-1, 3).astype('f4')
    pat.info = dict(rows=R, cols=C, step=d, kind='rectangle', stance=pose, laid=True, a=a.tolist(), c=c.tolist())
    def script(t): t.hold(pose, 1.6, 3.5); t.hold(pose, .5, 8.)
    pat.script = script; return pat
