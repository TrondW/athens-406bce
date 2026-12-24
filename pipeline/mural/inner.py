"""Inner drawing: the lines a Greek painter put inside the outline. They are laid
once on the resting man and stay on the skin in every pose, and on every body,
because all bodies share one mesh. Coordinates: (x, y) seen from the front or the
back, (z, y) seen from the side; the man is 1.00 high. x > 0 is his left; most
lines are laid on both sides. w: breadth against the outline; tone: 1 full, 0 thin.
"""
import os
import numpy as np
from body import Body, tris, normals, ypr, CACHE
from raster import raster

# view, breadth, tone, mirrored, points
LINES = {
    'breast': ('f', .75, 1, 1, [(.112, .772), (.101, .746), (.084, .724), (.060, .7115), (.036, .7145), (.016, .725), (.004, .741)]),
    'breastbone': ('f', .5, .5, 0, [(0, .800), (.001, .77), (0, .742)]),
    'midline': ('f', .5, .6, 0, [(0, .712), (.001, .68), (.0, .65), (.001, .628)]),
    'ribs': ('f', .65, .8, 1, [(.003, .708), (.018, .700), (.036, .682), (.052, .660), (.061, .640)]),
    'belly1': ('f', .5, .4, 1, [(.004, .672), (.020, .670), (.036, .672)]),
    'belly2': ('f', .5, .4, 1, [(.004, .645), (.022, .643), (.041, .645)]),
    'belly-side': ('f', .5, .5, 1, [(.056, .632), (.053, .605), (.044, .575), (.032, .552)]),
    'navel': ('f', .7, 1, 0, [(-.004, .616), (0, .6195), (.004, .616), (.0025, .611)]),
    'groin': ('f', .8, 1, 1, [(.088, .612), (.078, .596), (.062, .578), (.044, .558), (.028, .538), (.016, .522)]),
    'collar': ('f', .6, .8, 1, [(.008, .832), (.024, .836), (.046, .842), (.072, .843), (.096, .838)]),
    'nipple': ('f', .55, .7, 1, [(.0505, .7265), (.0525, .7300), (.0560, .7305), (.0582, .7275), (.0570, .7242), (.0530, .7238)]),
    'shoulder': ('f', .5, .5, 1, [(.108, .812), (.119, .795), (.127, .776), (.129, .762)]),
    'serratus1': ('f', .45, .4, 1, [(.092, .722), (.083, .708), (.078, .700)]),
    'serratus2': ('f', .45, .4, 1, [(.086, .702), (.078, .690), (.073, .682)]),
    'spine': ('b', .7, .9, 0, [(0, .835), (.001, .79), (0, .74), (.001, .69), (0, .645)]),
    'blade': ('b', .65, .8, 1, [(.040, .806), (.041, .782), (.048, .757), (.063, .742), (.083, .744), (.101, .757)]),
    'blade-top': ('b', .5, .4, 1, [(.044, .806), (.066, .813), (.090, .816)]),
    'loin': ('b', .5, .5, 1, [(.012, .652), (.030, .640), (.050, .632), (.070, .632)]),
    'cleft': ('b', .75, 1, 0, [(0, .600), (0, .57), (0, .54), (0, .508)]),
    'buttock': ('b', .8, 1, 1, [(.006, .503), (.022, .496), (.042, .497), (.062, .506), (.074, .518)]),
    'hip-hollow': ('s', .5, .4, 1, [(.022, .585), (.010, .572), (.002, .553), (.006, .532)]),
    'thigh': ('s', .45, .45, 1, [(.030, .520), (.022, .47), (.016, .42), (.014, .37), (.018, .335)]),
    'thigh-front': ('f', .45, .4, 1, [(.060, .42), (.058, .385), (.052, .355), (.049, .335)]),
    'knee-top': ('f', .65, .8, 1, [(.052, .318), (.060, .330), (.074, .334), (.088, .330), (.097, .318)]),
    'knee-under': ('f', .65, .8, 1, [(.058, .300), (.066, .288), (.078, .284), (.090, .289), (.097, .300)]),
    'knee-side': ('s', .6, .6, 1, [(.036, .332), (.028, .318), (.026, .300), (.033, .285)]),
    'shin': ('f', .5, .5, 1, [(.082, .268), (.086, .23), (.093, .18), (.101, .13), (.106, .09)]),
    'calf': ('s', .55, .6, 1, [(.012, .285), (.004, .25), (-.001, .215), (-.008, .180), (-.014, .150)]),
    'calf-back': ('b', .5, .5, 1, [(.100, .285), (.105, .25), (.107, .215), (.108, .19)]),
    'hollow-knee': ('b', .55, .6, 1, [(.066, .322), (.078, .315), (.090, .318)]),
    'ankle': ('s', .75, 1, 1, [(.010, .040), (.004, .044), (-.002, .040), (-.001, .033)]),
    'heel': ('s', .5, .6, 1, [(-.012, .075), (-.009, .060), (-.011, .046)]),
    'elbow-front': ('f', .5, .5, 1, [(.176, .706), (.186, .700), (.196, .700)]),
    'biceps': ('f', .45, .4, 1, [(.150, .775), (.163, .752), (.174, .728), (.180, .714)]),
    'neck': ('s', .55, .7, 1, [(.028, .902), (.034, .880), (.043, .858), (.050, .840)]),
    'throat': ('s', .45, .4, 1, [(.050, .868), (.052, .858), (.050, .848)]),
}
FACE = {
    'lid': ('f', .95, 1, 1, [(.0078, .9330), (.0102, .9348), (.0135, .9366), (.0178, .9374), (.0220, .9366), (.0255, .9345), (.0290, .9322)]),
    'under-lid': ('f', .6, .9, 1, [(.0100, .9330), (.0135, .9320), (.0180, .9315), (.0222, .9322), (.0258, .9340)]),
    'lid-fold': ('f', .5, .7, 1, [(.0105, .9388), (.0145, .9404), (.0190, .9407), (.0235, .9396), (.0278, .9370)]),
    'brow': ('f', .95, 1, 1, [(.0055, .9425), (.0095, .9456), (.0150, .9476), (.0215, .9476), (.0275, .9455), (.0325, .9415)]),
    'wing': ('s', .75, 1, 1, [(.0868, .9190), (.0850, .9155), (.0848, .9120), (.0862, .9096), (.0885, .9090)]),
    'nostril': ('s', .7, 1, 1, [(.0885, .9102), (.0910, .9112), (.0940, .9106)]),
    'ridge': ('f', .55, .8, 0, [(-.0060, .9400), (-.0046, .9330), (-.0044, .9250), (-.0056, .9180)]),
    'mouth': ('f', .85, 1, 0, [(-.0142, .8948), (-.0100, .8954), (-.0050, .8960), (0, .8952), (.0050, .8960), (.0100, .8954), (.0142, .8948)]),
    'lip-under': ('f', .55, .7, 0, [(-.0065, .8893), (0, .8882), (.0065, .8893)]),
    'chin': ('f', .4, .4, 0, [(-.006, .8840), (0, .8852), (.006, .8840)]),
    'ear': ('s', .7, 1, 1, [(.0355, .9270), (.0350, .9335), (.0318, .9377), (.0272, .9387), (.0225, .9362), (.0204, .9310), (.0212, .9245), (.0245, .9185), (.0275, .9130), (.0308, .9100), (.0338, .9125), (.0350, .9175)]),
    'ear-in': ('s', .5, .7, 1, [(.0322, .9345), (.0280, .9352), (.0252, .9320), (.0256, .9265), (.0288, .9215), (.0312, .9180)]),
    'jaw': ('s', .45, .4, 1, [(.0360, .9050), (.0400, .8930), (.0480, .8820), (.0600, .8760)]),
}


def _larger(lines, names, c, f):
    for n in names: v = lines[n]; lines[n] = (*v[:4], [(c[0] + (x - c[0]) * f, c[1] + (y - c[1]) * (f + .12)) for x, y in v[4]])


_larger(FACE, ('lid', 'under-lid'), (.0180, .9342), 1.16)
_larger(FACE, ('lid-fold',), (.0180, .9330), 1.12)


def curve(p, n=0, step=.0022):
    """Catmull-Rom through the given points, evenly stepped."""
    p = np.asarray(p, float)
    if len(p) < 3: q = p
    else:
        e = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); q = []
        for i in range(1, len(e) - 2):
            a, b, c, d = e[i - 1], e[i], e[i + 1], e[i + 2]
            for t in np.linspace(0, 1, 9)[:-1]: q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        q = np.array(q + [p[-1]])
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; m = n or max(3, int(l[-1] / step) + 1); s = np.linspace(0, l[-1], m)
    return np.stack([np.interp(s, l, q[:, k]) for k in range(q.shape[1])], 1)


def lay():
    """Every line as points on the subdivided mesh: triangle and weights."""
    path = CACHE + 'inner.npz'; stamp = repr((LINES, FACE))
    if os.path.exists(path):
        z = np.load(path, allow_pickle=True)
        if str(z['stamp']) == stamp: return z['lines'].item(), z['tris']
    b = Body('man'); X = b.S @ b.points[:13380]; T = tris(b.Q); s = 3200; W = int(.70 * s); H = int(1.03 * s); look = {}
    for v, yaw in (('f', 0), ('b', 180), ('s', 90), ('r', -90)):
        q = X @ ypr(yaw).T; t, U, _ = raster(np.c_[(q[:, 0] + .35) * s, (1.02 - q[:, 1]) * s, q[:, 2] * s], T, W, H); look[v] = (t, U)
    out = {}
    def find(v, x, y):
        t, U = look[v]; px, py = int((x + .35) * s), int((1.02 - y) * s)
        for r in range(0, 40, 2):
            for dx, dy in ((0, 0), (r, 0), (-r, 0), (0, r), (0, -r)):
                if t[py + dy, px + dx] >= 0: return t[py + dy, px + dx], U[py + dy, px + dx]
        return None
    for name, (v, w, tone, two, pts) in {**LINES, **FACE}.items():
        c = curve(pts, step=.0007 if name in FACE else .0025)
        for side in ((1, -1) if two else (1,)):
            if v == 'f': hits = [find('f', side * x, y) for x, y in c]
            elif v == 'b': hits = [find('b', -side * x, y) for x, y in c]
            else: hits = [find('s' if side < 0 else 'r', x if side < 0 else -x, y) for x, y in c]
            # Seen from the side with yaw 90 the man's right side is in front.
            hits = [h for h in hits if h]
            if len(hits) > 2: out[f'{name}.{"L" if side > 0 else "R"}' if two else name] = dict(tri=np.array([h[0] for h in hits]), uv=np.array([h[1] for h in hits]), w=w, tone=tone, face=name in FACE)
    np.savez(path, lines=np.array(out, dtype=object), tris=T, stamp=stamp); return out, T


def on_skin(line, X, T):
    t, uv = T[line['tri']], line['uv']; u, v = uv[:, :1], uv[:, 1:]
    return X[t[:, 0]] * (1 - u - v) + X[t[:, 1]] * u + X[t[:, 2]] * v
