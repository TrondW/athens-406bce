"""Borders and plants of the pebble floors, drawn along straight strips and rings."""
import numpy as np
from lay import circle

tau = 2 * np.pi


def spline(p, closed=False, n=8):
    """A smooth line through points; a point given with a third value 1 stays sharp."""
    p = [tuple(q) for q in p]
    sharp = [len(q) > 2 and q[2] for q in p]
    P = np.array([q[:2] for q in p], float)
    N = len(P)
    out = []
    for i in range(N if closed else N - 1):
        a, b = P[i], P[(i + 1) % N]
        z = P[i - 1] if (closed or i > 0) else a
        y = P[(i + 2) % N] if (closed or i + 2 < N) else b
        ta = (b - a) * .5 if sharp[i] else (b - z) * .5
        tb = (b - a) * .5 if sharp[(i + 1) % N] else (y - a) * .5
        if sharp[i]:
            ta = (b - a)
        if sharp[(i + 1) % N]:
            tb = (b - a)
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        h = 2 * t ** 3 - 3 * t ** 2 + 1, t ** 3 - 2 * t ** 2 + t, -2 * t ** 3 + 3 * t ** 2, t ** 3 - t ** 2
        out.append(h[0] * a + h[1] * ta + h[2] * b + h[3] * tb)
    if not closed:
        out.append(P[-1:])
    return np.concatenate(out)


def thick(p, w, closed=False):
    """A line of width w as a polygon with square corners."""
    p = np.asarray(p, float)
    if closed:
        p = np.vstack([p, p[:1]])
    d = np.diff(p, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
    n = np.stack([-d[:, 1], d[:, 0]], 1)
    L, Rr = [], []
    for i in range(len(p)):
        if i == 0:
            m = n[0]
        elif i == len(p) - 1:
            m = n[-1]
        else:
            m = n[i - 1] + n[i]; k = np.linalg.norm(m)
            m = n[i] if k < .3 else m / k / max(.35, (m / k) @ n[i])
        L.append(p[i] + m * w / 2); Rr.append(p[i] - m * w / 2)
    return np.array(L + Rr[::-1])


class Strip:
    """u runs along, v across from the inner edge (0) to the outer one (width)."""
    def __init__(s, origin, ang, length, width, flip=False):
        s.o, s.a, s.length, s.width, s.flip = np.array(origin, float), ang, length, width, flip

    def __call__(s, p):
        p = np.asarray(p, float)
        u = np.array([np.cos(s.a), np.sin(s.a)]); v = np.array([-u[1], u[0]]) * (-1 if s.flip else 1)
        return s.o + p[..., :1] * u + p[..., 1:2] * v


class Ring:
    def __init__(s, c, r0, r1, a0=0., a1=tau):
        s.c, s.r0, s.width, s.a0 = np.array(c, float), r0, r1 - r0, a0
        s.length = (a1 - a0) * (r0 + r1) / 2; s.mid = (r0 + r1) / 2

    def __call__(s, p):
        p = np.asarray(p, float)
        a = s.a0 + p[..., 0] / s.mid; r = s.r0 + p[..., 1]
        return s.c + np.stack([np.cos(a) * r, np.sin(a) * r], -1)


def dense(p, step=.006):
    """Extra points along straight edges, so that they bend round a ring."""
    p = np.asarray(p, float); q = np.vstack([p, p[:1]]); o = []
    for a, b in zip(q, q[1:]):
        n = max(1, int(np.linalg.norm(b - a) / step))
        o.append(a + (b - a) * np.linspace(0, 1, n, endpoint=False)[:, None])
    return np.concatenate(o)


def frame(x0, y0, x1, y1, w):
    """Four strips inside a rectangle, each running clockwise, and the corner squares left over."""
    L, H = x1 - x0 - 2 * w, y1 - y0 - 2 * w
    return [Strip((x0 + w, y0 + w), 0, L, w, True), Strip((x1 - w, y0 + w), np.pi / 2, H, w, True),
            Strip((x1 - w, y1 - w), np.pi, L, w, True), Strip((x0 + w, y1 - w), -np.pi / 2, H, w, True)], \
        [(x0 + w / 2, y0 + w / 2), (x1 - w / 2, y0 + w / 2), (x1 - w / 2, y1 - w / 2), (x0 + w / 2, y1 - w / 2)]


def meander(d, S, kind='white', line=.5, swastika=False):
    """The running key, one hooked line without a break."""
    h = S.width; unit = h / 3.9
    n = max(1, round(S.length / (4 * unit))); u = S.length / (4 * n)
    path = []
    for i in range(n):
        for a, b in ((0, 0), (0, 3), (3, 3), (3, 1), (2, 1), (2, 2), (1, 2), (1, 0)):
            path.append(((i * 4 + a + .5) * u, .45 * unit + b * unit))
    path = [(0, .45 * unit)] + path + [(S.length, .45 * unit)]
    d.fill(S(dense(thick(path, unit * line * 1.08))), kind, min(.0125, unit * line * .62))
    return n


def wave(d, S, kind='white', pitch=1.25, both=True):
    h = S.width; n = max(1, round(S.length / (h * pitch))); L = S.length / n
    c = [(0, 0), (.28, .10), (.50, .36), (.62, .70), (.80, .94), (1.00, .95), (1.13, .78), (1.10, .58), (.96, .50), (.87, .60, 1), (.95, .66), (.95, .76), (.86, .80), (.76, .68), (.74, .42), (.84, .16), (1.0, 0)]
    for i in range(n):
        p = spline(c, n=5) * [L, h * .97] + [i * L, 0]
        d.fill(S(p), kind, .0115)
    d.fill(S(dense([(0, 0), (S.length, 0), (S.length, h * .10), (0, h * .10)])), kind, .0115)
    return n


def triangles(d, S, kind='white', pitch=.9):
    h = S.width; n = max(1, round(S.length / (h * pitch))); L = S.length / n
    for i in range(n):
        d.fill(S(dense([(i * L + .02 * L, 0), ((i + .98) * L, 0), ((i + .5) * L, h * .96)])), kind, .012)
    return n


def tongues(d, S, kinds=('white', 'red'), pitch=.62):
    h = S.width; n = 2 * max(1, round(S.length / (h * pitch) / 2)); L = S.length / n
    for i in range(n):
        t = np.linspace(0, np.pi, 14)
        p = np.concatenate([[((i + .10) * L, h * .02)], np.stack([(i + .5) * L - np.cos(t) * L * .40, h * .55 + np.sin(t) * h * .38], 1), [((i + .90) * L, h * .02)]])
        d.fill(S(p), kinds[i % len(kinds)], .0115)
    return n // 2


def guilloche(d, S, a='white', b='ochre', pitch=1.45, eye='red'):
    """Two strands plaited; each passes over in turn, with a dark joint beside it."""
    h = S.width; n = 2 * max(1, round(S.length / (h * pitch) / 2)); L = S.length / n
    t = np.linspace(-.08, 1.08, 30)
    for i in range(n):
        for k, phase in ((b, 1), (a, 0)) if i % 2 else ((a, 0), (b, 1)):
            s = 1 if (i + phase) % 2 else -1
            y = h * (.5 + s * .29 * np.cos(np.pi * t))
            p = np.stack([(i + t) * L, y], 1)
            over = (k == a) == (i % 2 == 0)
            if over:
                d.fill(S(thick(p[4:-4], h * .46)), 'dark', .011)
            d.fill(S(thick(p if over else p[2:-2], h * .27)), k, .0115)
    for i in range(n):
        d.fill(circle(S(np.array([(i + .0) * L, h * .5])), h * .085), eye, .011)
    return n // 2


def laurel(d, S, kind='white', berry='red'):
    h = S.width; n = 4 * max(1, round(S.length / (h * 2.9))); L = S.length / n
    d.row(S(np.stack([np.linspace(0, S.length, 200), np.full(200, h / 2)], 1)), kind, .010)
    for i in range(n):
        for s in (-1, 1):
            u = (i + .5 + .22 * s) * L; tip = np.array([u + L * .95, h * (.5 + s * .44)]); base = np.array([u - L * .05, h * (.5 + s * .07)])
            leaf(d, S(base), S(tip), h * .115, kind)
        if berry and i % 2 == 0:
            d.fill(circle(S(np.array([(i + .1) * L, h * (.5 + .30 * (1 if i % 4 else -1))])), h * .07), berry, .010)
    return n // 4


def leaf(d, a, b, w, kind='white', vein=None):
    """A pointed leaf from a to b."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    t = np.linspace(0, 1, 12); n = np.array([-(b - a)[1], (b - a)[0]]); n /= max(np.linalg.norm(n), 1e-9)
    f = np.sin(np.pi * t ** .8) * w
    p = a + (b - a) * t[:, None]
    d.fill(np.concatenate([p + n * f[:, None], (p - n * f[:, None])[::-1]]), kind, .0105)
    if vein:
        d.row(a + (b - a) * np.linspace(.08, .8, 6)[:, None], vein, .009)


def ivyleaf(d, c, ang, r, kind='white', vein='line'):
    p = np.array(spline([(-.75, 0, 1), (-.62, .30), (-.80, .62), (-.35, .80), (.05, .55), (.45, .28), (1.05, 0, 1), (.45, -.28), (.05, -.55), (-.35, -.80), (-.80, -.62), (-.62, -.30)], True, 6)) * r
    k, s = np.cos(ang), np.sin(ang)
    q = np.stack([p[:, 0] * k - p[:, 1] * s, p[:, 0] * s + p[:, 1] * k], 1) + c
    d.fill(q, kind, .0105)
    if vein and r > .035:
        d.row(np.array([(-.6 * k * r + c[0], -.6 * s * r + c[1]), (.55 * k * r + c[0], .55 * s * r + c[1])]), vein, .008)


def ivy(d, S, kind='white', stem='white', berry='ochre', pitch=1.15):
    """A stem in long waves with a heart leaf in each hollow."""
    h = S.width; n = 2 * max(1, round(S.length / (h * pitch) / 2)); L = S.length / n
    u = np.linspace(0, S.length, 40 * n)
    d.row(S(np.stack([u, h * (.5 + .20 * np.sin(np.pi * u / L))], 1)), stem, .0105)
    for i in range(n):
        s = 1 if i % 2 else -1                         # hollow of the wave lies the other way
        c = np.array([(i + .5) * L, h * (.5 + s * .20)])
        a, b = S(c), S(c + [L * .3, s * h * .05])
        root = S(np.array([(i + .22) * L, h * (.5 - s * .12)]))
        d.row(spline([root, S(c + [-L * .22, s * h * .02])], n=6), stem, .009)
        ivyleaf(d, a, np.arctan2(*(b - a)[::-1]), h * .235, kind)
        for j in range(3):
            q = c + [L * (.36 + .07 * (j % 2)), s * h * (.05 + .09 * j)]
            d.fill(circle(S(q), .0075), berry, .013)
    return n // 2


def palmette(d, c, ang, r, kind='white', heart='red', leaves=7, scroll=True):
    c = np.asarray(c, float)
    k, s = np.cos(ang), np.sin(ang)
    rot = lambda p: np.stack([p[..., 0] * k - p[..., 1] * s, p[..., 0] * s + p[..., 1] * k], -1) * r + c
    for i in range(leaves):
        a = (i - (leaves - 1) / 2) / ((leaves - 1) / 2) * 1.62
        l = 1 - .34 * abs(a) / 1.62
        tip = np.array([np.cos(a), np.sin(a)]) * l
        base = np.array([.17 + .06 * np.cos(a), .10 * np.sin(a)]) + np.array([np.cos(a), np.sin(a)]) * .10
        bend = np.array([-np.sin(a), np.cos(a)]) * (-.05 * a)
        t = np.linspace(0, 1, 14)[:, None]
        mid = base + (tip - base) * t + bend * np.sin(np.pi * t)
        w = (.035 + .062 * t[:, 0] ** 1.4) * np.sqrt(np.clip(1.02 - ((t[:, 0] - .72) / .30).clip(0) ** 2, 0, 1))
        n = np.array([-(tip - base)[1], (tip - base)[0]]); n /= np.linalg.norm(n)
        d.fill(rot(np.concatenate([mid + n * w[:, None], (mid - n * w[:, None])[::-1]])), kind, .0108)
    t = np.linspace(-np.pi / 2, np.pi / 2, 12)
    d.fill(rot(np.stack([.02 + .15 * np.cos(t), .15 * np.sin(t)], 1)), heart, .011)
    if scroll:
        for m in (-1, 1):
            t = np.linspace(0, 3.9, 40); q = .15 * np.exp(-.34 * t)
            p = np.stack([-.10 - .02 * t + q * np.sin(t) * .9, m * (.30 - q * np.cos(t))], 1)
            d.row(rot(p), kind, .0105)


def lotus(d, c, ang, r, kind='white', heart='red'):
    c = np.asarray(c, float); k, s = np.cos(ang), np.sin(ang)
    rot = lambda p: np.stack([np.asarray(p)[..., 0] * k - np.asarray(p)[..., 1] * s, np.asarray(p)[..., 0] * s + np.asarray(p)[..., 1] * k], -1) * r + c
    for m in (-1, 1):
        d.fill(rot(spline([(0, 0, 1), (.10, .16 * m), (.42, .24 * m), (.78, .42 * m), (1.0, .66 * m, 1), (.74, .26 * m), (.42, .10 * m)], True, 6)), kind, .0108)
    d.fill(rot(spline([(.22, 0, 1), (.48, .085), (.96, 0, 1), (.48, -.085)], True, 6)), heart, .0108)


def anthemion(d, S, kind='white', heart='red', other='ochre'):
    """Palmettes and lotus in turn, joined by loops of single pebbles."""
    h = S.width; n = 2 * max(1, round(S.length / (h * .82) / 2)); L = S.length / n
    up = lambda u: np.arctan2(*(S(np.array([u, h])) - S(np.array([u, 0])))[::-1])
    for i in range(n):
        u = (i + .5) * L
        if i % 2:
            palmette(d, S(np.array([u, h * .16])), up(u), h * .78, kind, heart, 7, False)
        else:
            lotus(d, S(np.array([u, h * .10])), up(u), h * .84, kind, other)
        t = np.linspace(0, np.pi, 24)
        d.row(S(np.stack([u + L / 2 - np.cos(t) * L * .5, h * (.13 - .085 * np.sin(t))], 1)), kind, .0095)
    return n // 2


def tendril(d, p, ang, r, turns=1.35, hand=1, kind='white', size=.0115, flower=None):
    """A spiral shoot starting at p in direction ang."""
    t = np.linspace(0, 1, 60)
    a = ang + hand * turns * tau * t
    step = r * (1 - t) ** .85 * turns * tau / 60 * 1.05
    q = np.cumsum(np.stack([np.cos(a), np.sin(a)], 1) * step[:, None], 0) + p
    d.row(q, kind, size)
    if flower:
        rosette(d, q[-1], flower[1], flower[0], flower[2] if len(flower) > 2 else 'red')
    return q[-1]


def rosette(d, c, r, kind='white', heart='red', petals=6, turn=0):
    for i in range(petals):
        a = turn + i * tau / petals
        u = np.array([np.cos(a), np.sin(a)])
        leaf(d, c + u * r * .22, c + u * r, r * min(.27, 1.62 / petals), kind)
        if r > .09:
            d.row(np.array([c + u * r * .34, c + u * r * .72]), 'line', .0085)
    d.fill(circle(c, max(r * .20, .008)), heart, .011)


def star(d, c, r, points=8, kind='white', other='red', inner=.38, turn=0):
    for i in range(points):
        a = turn + i * tau / points; b = np.pi / points
        for side, k in ((-1, kind), (1, other)):
            d.fill(np.array([c, c + r * inner * np.array([np.cos(a + side * b), np.sin(a + side * b)]), c + r * np.array([np.cos(a), np.sin(a)])]), k, .0115)


def wheel(d, c, r, spokes=4, kind='white', quarter=True, hub='red'):
    """The four-spoked wheel of good luck: the spaces between the spokes in turn light and dark."""
    c = np.asarray(c, float)
    if quarter:
        for i in range(0, 4, 2):
            a = np.linspace(i * tau / 4, (i + 1) * tau / 4, 30)
            d.fill(np.concatenate([[c], c + r * np.stack([np.cos(a), np.sin(a)], 1)]), kind, .013)
    for i in range(spokes):
        a = i * tau / spokes; u = np.array([np.cos(a), np.sin(a)])
        d.row(np.array([c + u * r * .15, c + u * r]), 'grey' if quarter else kind, .013)
    if hub:
        d.disc(c, r * .13, hub, .012); d.row(circle(c, r * .15), 'white', .012, True)
