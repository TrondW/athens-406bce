"""More things for the hands of painted people: twigs, ears of corn, trident, book roll,
spindle, mirror, tambourine, ribbons, meat hook. Forms from general knowledge of Attic
vases of 480-400 BC. Each takes the posed figure and gives a list of things to paint."""
import numpy as np
from body import unit, frame, dir_, tris
from draw import Thing
from inner import curve
from figure import tube, lathe, plate, RED, OCHRE, WHITE, BLACK, BLUE, GREEN, WINE, BROWN

Z = np.array([0, 0, 1.])
side = lambda a: unit(np.cross(a, Z))


def _leaf(at, d, L, wide, colour, w=.45):
    q = curve([(0, 0), (.35, wide), (.75, wide * .6), (1, 0), (.75, -wide * .6), (.35, -wide), (0, 0)], 22) * L; V, f = plate(q, at, frame(unit(d), side(unit(d)))); return Thing(V, f, colour, 'leaf', shade=1, w=w)


def _rod(p, s, length, grip, aim, colour, r):
    h = p.hand(s); a = h['thumb'] if aim is None else dir_(*aim); o = h['at'] - a * length * p.k * grip; e = o + a * length * p.k; P, t, _ = tube(np.linspace(o, e, 20), r * p.k, 8); return h, a, o, e, Thing(P, t, colour, 'rod', shade=.9, w=.55)


def sprig(p, s='R', length=.30, aim=None, colour=GREEN, berries=None, n=9):
    """A twig of laurel or myrtle, as people carry to an altar."""
    h, a, o, e, rod = _rod(p, s, length, .22, aim, '#5a3a22', .0026); out = [rod]; b = side(a)
    for i in range(n):
        u = .30 + .70 * i / (n - 1); c = o + (e - o) * u; g = 1 if i % 2 else -1; out.append(_leaf(c + Z * .004 * p.k, a * .75 + b * g * (.7 if i < n - 1 else 0), .060 * p.k * (1.1 - .35 * u), .24, colour))
        if berries and i % 3 == 1: P, t, _ = lathe(np.array([(.001, -.006), (.006, 0), (.001, .006)]) * p.k, 10, c + b * g * .014 * p.k + Z * .006); out.append(Thing(P, t, berries, 'berry', shade=.9, w=.4))
    return out


def ears(p, s='R', length=.26, aim=None, n=3):
    """Ears of corn, Demeter's gift."""
    h = p.hand(s); a0 = h['thumb'] if aim is None else dir_(*aim); out = []; k = p.k
    for j in range(n):
        t = (j - (n - 1) / 2) * .26; b = side(a0); a = unit(a0 + b * t); o = h['at'] - a0 * .05 * k; q = curve([o, o + a * length * .5 * k, o + a * length * k + b * t * .05 * k], 14); P, f, _ = tube(q, .0018 * k, 6); out.append(Thing(P, f, '#b98f3a', 'stalk', shade=1, w=.4))
        for i in range(6):
            c = q[-1] + a * (-.004 + .013 * i) * k
            for g in (1, -1): out.append(_leaf(c + Z * .003 * k, a + side(a) * g * .5, .024 * k, .30, OCHRE, .35))
        L = [dict(p=np.array([q[-1] + a * .06 * k, q[-1] + a * .13 * k + side(a) * g * .035 * k]), w=.3, tone=1, free=True, deep=.05) for g in (-1, 0, 1)]; out[-1].lines = list(out[-1].lines) + L
    return out


def trident(p, s='R', length=1.12, grip=.60, aim=None):
    h, a, o, e, rod = _rod(p, s, length, grip, aim, '#7a4d2b', .0048); k = p.k; b = side(a); out = [rod]
    for g in (-1, 0, 1): q = curve([e - a * .01 * k, e + (b * g * .040 + a * .018) * k, e + (b * g * .044 + a * .060) * k, e + (b * g * .040 + a * .105) * k], 16); P, t, _ = tube(q, np.interp(np.linspace(0, 1, 16), [0, .8, .82, 1], [.0050, .0044, .0095, .0008]) * k, 8); out.append(Thing(P, t, OCHRE, 'prong', shade=.85, w=.6))
    return out


def roll(p, s='R', open_=False, colour='#efe3cb', aim=None):
    """A book roll, shut in the hand or open between two hands."""
    k = p.k
    if not open_: h = p.hand(s); a = h['thumb'] if aim is None else dir_(*aim); P, t, _ = lathe(np.array([(.001, -.052), (.011, -.052), (.011, .052), (.001, .052)]) * k, 18, h['at'], a); return [Thing(P, t, colour, 'roll', shade=.85, w=.7, lines=[dict(p=np.array([h['at'] + a * u * k + Z * .012 * k for u in (-.045, .045)]) + side(a) * .004 * k, w=.35, tone=1, deep=.04)])]
    l, r = p.hand('L')['at'], p.hand('R')['at']; m = np.linspace(l, r, 16); up = np.array([0, 1., 0]); sag = np.sin(np.linspace(0, np.pi, 16))[:, None] * np.array([0, -.012, 0]) * k; V = np.vstack([m + sag + up * .055 * k, m + sag - up * .055 * k]) + Z * .012 * k; i = np.arange(15); f = np.stack([i, i + 1, i + 17, i + 16], 1); L = [dict(p=np.array([l * (1 - v) + r * v + up * (.040 - .014 * j) * k + Z * .018 * k for v in np.linspace(.12, .88 - .10 * (j % 3), 10)]), w=.28, ink='#5a4636', deep=.05, free=True) for j in range(6)]
    out = [Thing(V, tris(f), colour, 'page', shade=.95, w=.6, lines=L)]
    for c in (l, r): P, t, _ = lathe(np.array([(.001, -.062), (.009, -.062), (.009, .062), (.001, .062)]) * k, 14, c + Z * .012 * k, up); out.append(Thing(P, t, colour, 'roll', shade=.85, w=.6))
    return out


def spindle(p, s='L', other='R', wool='#efe3cb'):
    """Distaff in the raised hand, the spindle hanging on its thread from the other."""
    h, a, o, e, rod = _rod(p, s, .24, .30, (88, 6), '#7a4d2b', .0028); k = p.k; P, t, _ = lathe(np.array([(.002, -.075), (.022, -.050), (.026, -.015), (.014, .015), (.002, .024)]) * k, 20, e, a); out = [rod, Thing(P, t, wool, 'wool', shade=.9, w=.6, lines=[dict(p=np.array([e + (a * v + side(a) * .020 * np.sin(v * 60 + j) ) * k + Z * .028 * k for v in np.linspace(-.05, .01, 12)]), w=.3, tone=1, deep=.05) for j in (0, 2)])]
    q = p.hand(other)['at']; down = q + np.array([0, -.30, 0]) * k; P, t, _ = tube(np.linspace(q, down, 12), .0008 * k, 5); out.append(Thing(P, t, '#cbbd9c', 'thread', shade=1, w=.45)); P, t, _ = lathe(np.array([(.001, -.085), (.003, -.05), (.013, -.045), (.013, -.038), (.004, -.034), (.011, -.012), (.002, .03)]) * k, 14, down, (0, 1, 0)); out.append(Thing(P, t, '#8a5a30', 'spindle', shade=.85, w=.6)); return out


def mirror(p, s='R', aim=None):
    h, a, o, e, rod = _rod(p, s, .12, .2, aim, OCHRE, .0040); k = p.k; t = np.linspace(0, 2 * np.pi, 40)[:-1]; V, f = plate(np.c_[np.cos(t), np.sin(t)] * .042 * k, e + a * .040 * k, np.eye(3)); V2, f2 = plate(np.c_[np.cos(t), np.sin(t)] * .033 * k, e + a * .040 * k + Z * .003 * k, np.eye(3)); return [rod, Thing(V, f, OCHRE, 'mirror', shade=1, w=.7), Thing(V2, f2, '#e9cf95', 'glass', shade=1, w=.3)]


def drum(p, s='L', colour='#e9d6ae', face=None):
    """The tambourine of the maenads: skin on a hoop, painted with a ray pattern."""
    h = p.hand(s); k = p.k; n = dir_(*(face or (0, 52))); u = unit(np.cross([0, 1., 0], n)); A = np.stack([u, np.cross(n, u), n], 1); t = np.linspace(0, 2 * np.pi, 48)[:-1]; c = h['at'] + n * .010 * k; q = np.c_[np.cos(t), np.sin(t)] * .098 * k; V, f = plate(q, c, A, .006 * k)
    L = [dict(p=np.array([c + A[:, :2] @ (np.array([np.cos(x), np.sin(x)]) * r * k) + n * .010 * k for x in np.linspace(0, 2 * np.pi, 40)]), w=.55, ink=RED, deep=.05, taper=(1, 1)) for r in (.082, .030)] + [dict(p=np.array([c + A[:, :2] @ (np.array([np.cos(x), np.sin(x)]) * r * k) + n * .010 * k for r in (.034, .076)]), w=.55, ink=RED, deep=.05) for x in np.arange(0, 6.28, .524)]; return [Thing(V, f, colour, 'drum', shade=.95, w=.9, lines=L)]


def ribbon(p, s='R', colour=RED, length=.34):
    """A fillet hanging from the hand, for a tomb or a victor."""
    h = p.hand(s)['at']; k = p.k; out = []
    for g in (1, -1): q = curve([h, h + np.array([g * .016, -.05, .004]) * k, h + np.array([g * .030, -length * .55, .004]) * k, h + np.array([g * .020, -length, .004]) * k], 20); d = np.c_[np.ones(20), np.zeros(20), np.zeros(20)] * .0065 * k; V = np.vstack([q - d, q + d]) + Z * .004 * k; i = np.arange(19); out.append(Thing(V, tris(np.stack([i, i + 1, i + 21, i + 20], 1)), colour, 'ribbon', shade=1, w=.45)); [out.append(Thing(*tube([q[-1] + np.array([x, 0, .004]) * k, q[-1] + np.array([x * 1.6, -.030, .004]) * k], .0009 * k, 5)[:2], colour, 'fringe', shade=1, w=.3)) for x in (-.005, 0, .005)]
    return out


def rod(p, s='R', length=.62, grip=.14, aim=None, colour='#7a4d2b', fork=False):
    """A plain stick: the trainer's switch, the stoker's rake, a pole for the olives."""
    h, a, o, e, t = _rod(p, s, length, grip, aim, colour, .0040); out = [t]
    if fork: b = side(a); [out.append(Thing(*tube([e - a * .02 * p.k, e + (a * .045 + b * g * .028) * p.k], .0034 * p.k, 6)[:2], colour, 'fork', shade=.9, w=.55)) for g in (1, -1)]
    return out


def fruit(p, s='R', colour='#a63a26', r=.017):
    h = p.hand(s); P, t, _ = lathe(np.array([(.001, -1), (.6, -.8), (.95, -.3), (.95, .3), (.6, .8), (.001, 1)]) * r * p.k, 20, h['at'] + unit(h['along']) * .014 * p.k); return [Thing(P, t, colour, 'fruit', shade=.8, w=.6)]


GEAR = dict(sprig=sprig, ears=ears, trident=trident, roll=roll, spindle=spindle, mirror=mirror, drum=drum, ribbon=ribbon, rod=rod, fruit=fruit)
