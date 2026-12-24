"""Whole figures for the wall painter: body, hair, dress, arms and gear as forms.

figure(spec) gives a list of draw.Thing. Dress is hung once and kept in a cache,
so colours and lines can be tried again at once. Sources for the forms: white-
ground lekythoi, the Parthenon frieze, Argive shields and Attic helmets as on
vases of 460-410; nothing is copied from a single picture.
"""
import hashlib, json, os
import numpy as np
from scipy.spatial import cKDTree
import cloth, inner
from body import Body, CACHE, NB, AT, KEEP, dir_, rot, unit, tris, normals, frame, ypr
from draw import Thing, hexa, INK, THIN, smooth_line

LAID, FT = inner.lay()
RED, OCHRE, WHITE, BLACK, BLUE, GREEN, WINE, ROSE = '#a63a26', '#cf9a3f', '#f0e7d2', '#2b2320', '#3f6797', '#5f7f57', '#6e2233', '#c98a78'
MAN, YOUTH, WOMAN, PALE, BROWN = '#b4703f', '#bd7a48', '#f0dfc6', '#e3bf98', '#7d4a2b'
smooth = cloth.smooth


# ---------------------------------------------------------------- simple forms
def lathe(prof, n=48, centre=(0, 0, 0), axis=(0, 1, 0), up=None):
    """Turned form: prof = [(radius, height), ...] along the axis; uv = (turn 0..1, place along the profile 0..1)."""
    prof = np.asarray(prof, float); a = np.arange(n + 1) / n * 2 * np.pi; A = frame(np.asarray(axis, float), np.array([0, 0, 1.]) if up is None else np.asarray(up, float)); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]; l /= max(l[-1], 1e-9)
    P = np.array([[A[:, 0] * h + r * (np.cos(t) * A[:, 1] + np.sin(t) * A[:, 2]) for t in a] for r, h in prof]) + centre; uv = np.array([[(t / 2 / np.pi, q) for t in a] for q in l]); i = np.arange(len(prof) * (n + 1)).reshape(len(prof), n + 1)
    q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); return P.reshape(-1, 3), tris(q), uv.reshape(-1, 2)


def tube(path, radius, n=8):
    """A round bar along a path; radius may change along it."""
    p = np.asarray(path, float); r = np.broadcast_to(radius, len(p)).astype(float); t = unit(np.gradient(p, axis=0)); u = np.cross(t[0], [0, .2, 1.]); u = unit(u if np.linalg.norm(u) > .05 else np.cross(t[0], [1., 0, 0])); a = np.arange(n + 1) / n * 2 * np.pi; P = []
    for i in range(len(p)):
        u = unit(u - t[i] * (u @ t[i])); v = np.cross(t[i], u); P.append(p[i] + r[i] * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v))
    i = np.arange(len(p) * (n + 1)).reshape(len(p), n + 1); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); l = np.linspace(0, 1, len(p)); uv = np.array([[(x / 2 / np.pi, y) for x in a] for y in l]).reshape(-1, 2); return np.array(P).reshape(-1, 3), tris(q), uv


def plate(outline, at, A, thick=.0012):
    """A flat shape: outline (x, y) in the plane of A's first two axes."""
    o = np.asarray(outline, float); c = o.mean(0); P = np.vstack([[c], o]) @ A[:, :2].T + at; n = len(o); T = np.array([[0, i + 1, (i + 1) % n + 1] for i in range(n)]); return np.vstack([P - A[:, 2] * thick, P + A[:, 2] * thick]), np.vstack([T, T[:, ::-1] + n + 1])


def box(size, at, A=np.eye(3)):
    s = np.array(size) / 2; c = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * s; f = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]); P = c[f].reshape(-1, 3) @ A.T + at; return P, tris(np.arange(24).reshape(6, 4))


# ---------------------------------------------------------------- regions of the head, on the resting man
def _regions():
    b = Body('man'); X = b.S @ b.points[:NB]; x, y, z = X.T; ax = abs(x)
    line = np.interp(z, [-.03, -.015, 0, .012, .020, .028, .034, .040, .045, .060, .075, .085, .10], [.880, .884, .892, .905, .926, .942, .940, .915, .934, .957, .969, .973, .974])
    ear = (ax > .0425) & (y > .905) & (y < .9405) & (z > .017) & (z < .040); hair = y - line; hair[ear] = -.01; hair[z < -.05] = -1; hair[(y < .86)] = -1
    # Beard: jaw, chin, upper lip; free round the mouth.
    top = np.interp(z, [.030, .040, .050, .062, .074, .080, .11], [.90, .912, .905, .897, .8985, .901, .905]); low = np.interp(z, [.03, .045, .055, .07, .11], [.895, .872, .862, .858, .85]); beard = np.minimum(top - y, y - low); beard[(z < .034)] = -1; mouth = (ax < .0135) & (y < .9005) & (y > .8885) & (z > .078); beard[mouth] = -.01; beard[y < .845] = -1; beard[ear] = -1
    face = (z > .035) & (y > .855); return dict(X=X, hair=hair, beard=beard, ear=ear, N=normals(X, FT), face=face)


REG = _regions()


def patch(mask):
    """The part of the skin where all corners are in the mask."""
    t = FT[mask[FT].all(1)]; ids = np.unique(t); new = np.full(len(mask), -1); new[ids] = np.arange(len(ids)); return ids, new[t]


def clip(T, f, *carry):
    """The part of a surface where f > 0, cut clean through its triangles; carry: values per point, taken along."""
    f = np.where(np.abs(f) < 1e-9, 1e-9, f); s = f[T] > 0; n = s.sum(1); full = T[n == 3]; one = T[n == 1]; two = T[n == 2]
    def lead(t, k): i = np.argmax(k, 1); r = np.arange(len(t)); return np.stack([t[r, i], t[r, (i + 1) % 3], t[r, (i + 2) % 3]], 1)
    one = lead(one, f[one] > 0); two = lead(two, f[two] <= 0); pairs = np.vstack([one[:, [0, 1]], one[:, [0, 2]], two[:, [0, 1]], two[:, [0, 2]]]); lo, hi = pairs.min(1), pairs.max(1); key, inv = np.unique(lo * (len(f) + 1) + hi, return_inverse=True); a, b = key // (len(f) + 1), key % (len(f) + 1); w = (f[a] / (f[a] - f[b]))[:, None]; m = len(f) + inv.ravel(); k1, k2 = len(one), len(two); A, B, C, D = m[:k1], m[k1:2 * k1], m[2 * k1:2 * k1 + k2], m[2 * k1 + k2:]
    out = np.vstack([full, np.c_[one[:, 0], A, B], np.c_[C, two[:, 1], two[:, 2]], np.c_[C, two[:, 2], D]]).astype(int); ids = np.unique(out); new = np.full(len(f) + len(key), -1); new[ids] = np.arange(len(ids)); res = [new[out]]
    for c in carry: v = np.asarray(c, float); v2 = v.reshape(len(v), -1); q = np.vstack([v2, v2[a] * (1 - w) + v2[b] * w])[ids]; res.append(q if v.ndim > 1 else q[:, 0])
    return res


def _beard_field():
    x, y, z = REG['X'].T; ax = abs(x); top = np.interp(z, [.030, .040, .050, .062, .074, .080, .11], [.914, .915, .905, .897, .8985, .902, .906]); low = np.interp(z, [.03, .045, .055, .07, .11], [.893, .872, .862, .858, .85])
    mouth = .0078 * (1 - np.sqrt((ax / .0150) ** 2 + ((y - .8942) / .0064) ** 2)) * (z > .070); f = np.minimum.reduce([top - y, y - low, z - .034, -EAR * 1.2 + .0004]); return np.where(z > .070, np.minimum(f, -mouth), f)


EAR = np.minimum.reduce([abs(REG['X'][:, 0]) - .0425, REG['X'][:, 1] - .904, .9405 - REG['X'][:, 1], REG['X'][:, 2] - .0165, .0405 - REG['X'][:, 2]])


BRD = _beard_field()


class Posed:
    """A posed body with what hangs on it."""
    def __init__(self, kind, pose):
        self.body = b = Body(kind); self.pose = pose; r = b.pose(pose); self.X, self.R, self.pos, self.points = r['skin'], r['R'], r['pos'], r['points']; self.rest = b.S @ b.points[:NB]; self.N = normals(self.X, FT); self.k = b.tall
        self.head = lambda P: (np.asarray(P) - b.joints[AT['head']]) @ self.R[AT['head']].T + self.pos[AT['head']]
        # Man's head coordinates to this body's: same marks on both.
        m = Body('man'); eye = lambda q: q.points[np.r_[13606:13622]].mean(0); self.hs = np.ptp(self.rest[REG['hair'] > 0][:, 1]) / np.ptp(REG['X'][REG['hair'] > 0][:, 1]); self.e0, self.e1 = eye(m), eye(b)

    def on_head(self, P):
        """From the resting man's head to this body's posed head."""
        return self.head((np.asarray(P, float) - self.e0) * self.hs + self.e1)

    def hand(self, s):
        b = self.body; J = lambda n: self.pos[AT[f'{n}.{s}']]; H = self.R[AT[f'wrist.{s}']] @ b.hand[s]; palm = -H[:, 2] if s == 'R' else H[:, 2]; c = (J('finger3-1') + J('wrist')) / 2; mid = J('wrist') + (J('finger3-1') - J('wrist')) * .92; return dict(along=H[:, 0], thumb=H[:, 1], palm=palm, at=mid + palm * .013 * self.k)


def figure_lines(p, skin_tone=None, face=True, hide=()):
    out = []; R = p.R[AT['head']]; fwd = R @ np.array([0, 0, 1.]); profile = abs(fwd[0]) > .93 and abs(fwd[1]) < .5
    for name, v in LAID.items():
        n = name.split('.')[0]
        if n in hide: continue
        if v['face'] and not face: continue
        if profile and n in ('lid', 'under-lid', 'lid-fold', 'brow', 'ridge', 'mouth', 'lip-under', 'chin'): continue
        if v['face'] and n == 'ridge' and abs(fwd[0]) > .22: continue
        if n == 'ridge' and fwd[0] < 0: pass
        q = inner.on_skin(v, p.X, FT); out.append(dict(p=q + p.N[FT[v['tri'], 0]] * .0006, w=v['w'] * (.66 if not v['face'] else .5), tone=v['tone'], least=4, soft=3 if v['face'] else 2.5, deep=.004 if v['face'] else .008, name=n))
    if face and profile:
        s = 1 if fwd[0] * R[:, 0][2] < 0 else -1  # which side of the face looks at us
        s = 1 if (R @ np.array([1., 0, 0]))[2] > 0 else -1; E = lambda q: [(.0866 + (z - .0866) * 1.30, .9343 + (y - .9343) * 1.42) for z, y in q]; T = lambda q, x=.020: p.on_head([(s * x, y, z) for z, y in q])
        for n, w, tone, q in (('lid', .62, 1, [(.0858, .9368), (.0825, .9376), (.0785, .9362), (.0742, .9335), (.0705, .9318)]), ('under-lid', .42, 1, [(.0845, .9318), (.0815, .9314), (.0780, .9324), (.0752, .9340)]), ('brow', .55, 1, [(.0878, .9440), (.0840, .9468), (.0785, .9472), (.0725, .9445), (.0685, .9412)]), ('lid-fold', .3, .5, [(.0862, .9396), (.0825, .9408), (.0785, .9396), (.0745, .9366)]), ('iris', .5, 1, [(.0852, .9368), (.0862, .9343), (.0848, .9319)]), ('mouth', .5, 1, [(.0905, .8948), (.0875, .8953), (.0845, .8945), (.0825, .8938)]), ('lip-under', .3, .5, [(.0885, .8878), (.0865, .8872)])): out.append(dict(p=T(inner.curve(E(q) if n in ('lid', 'under-lid', 'iris', 'lid-fold') else [(z, y + .0016) for z, y in q] if n == 'brow' else q, step=.0006), .024), w=w, tone=tone, free=True, least=2, soft=1.2, name=n))
    return out, profile


def eyes(p, gaze=0, pupil='#1c1210'):
    """White of the eye and dark iris, cut by the lids. Returned as fills for the painter."""
    R = p.R[AT['head']]; fwd = R @ np.array([0, 0, 1.]); out = []
    if fwd[2] < -.15 and abs(fwd[0]) < .93: return out
    if abs(fwd[0]) > .93 and abs(fwd[1]) < .5:
        s = 1 if (R @ np.array([1., 0, 0]))[2] > 0 else -1; T = lambda q: p.on_head([(s * .024, .9343 + (y - .9343) * 1.42, .0866 + (z - .0866) * 1.30) for z, y in q])
        out.append(dict(poly=T(inner.curve([(.0852, .9368), (.0825, .9376), (.0785, .9362), (.0752, .9340), (.0780, .9324), (.0815, .9314), (.0848, .9319), (.0862, .9343), (.0852, .9368)], step=.0006)), colour='#f4ecdc', free=True)); out.append(dict(poly=T(inner.curve([(.0850, .9370), (.0826, .9374), (.0814, .9345), (.0828, .9317), (.0846, .9319), (.0861, .9343), (.0850, .9370)], step=.0006)), colour=pupil, free=True)); return out
    for s, sg in (('L', 1), ('R', -1)):
        a, b = LAID[f'lid.{s}'], LAID[f'under-lid.{s}']; A, B = inner.on_skin(a, p.X, FT), inner.on_skin(b, p.X, FT); n = len(A); A = A[int(n * .10):int(n * .88)]; poly = np.vstack([A, B[::-1]]); c = p.points[(13606 if sg > 0 else 13614):(13614 if sg > 0 else 13622)].mean(0); turn = np.clip(fwd[0] * 22 + gaze, -28, 28); g = unit(R @ rot((0, 1, 0), turn) @ np.array([0, .02, 1.])); u = unit(np.cross([0, 1., 0], g)); v = np.cross(g, u); r = .0088 * p.hs; t = np.linspace(0, 2 * np.pi, 22)
        out.append(dict(poly=poly, colour='#f4ecdc', at=poly.mean(0) + R @ np.array([0, 0, .004]))); out.append(dict(poly=np.array([c + g * .0125 * p.hs + (np.cos(q) * u + np.sin(q) * v) * r * .60 for q in t]), colour=pupil, clip=poly, at=poly.mean(0) + R @ np.array([0, 0, .004])))
    return out


# ---------------------------------------------------------------- hair, beards, headgear
def hair(p, style='short', colour='#33201a', band=None, seed=0):
    rng = np.random.default_rng(seed); k = p.hs; H = REG['hair']; out = []; light = '#7c4d30' if colour in ('#33201a', BLACK) else '#5b3a22'
    if style is None: return out
    h0 = np.where(REG['ear'], .02, H); fld = np.minimum(np.maximum(h0, -.03), -EAR * 1.6 + .0006); t, Xc, Nc, base, Hc, Ec = clip(FT, fld, p.X, p.N, REG['X'], h0, -EAR * 1.6 + .0006); Nc = unit(Nc); Hc = np.maximum(Hc, 0); d = np.minimum(np.clip(Hc, 0, .05), np.maximum(Ec, 0) * 1.5 + .001); ang = np.arctan2(base[:, 0], base[:, 2] - .03)
    thick = {'short': .0075, 'cap': .006, 'bun': .0080, 'long': .0085, 'bald': 0, 'sakkos': .0095, 'loose': .009}[style]
    curl = .0016 * np.sin(base[:, 1] * 620 + 3 * np.sin(ang * 5)) * np.sin(ang * 22 + base[:, 1] * 160) if style == 'short' else .0011 * np.sin(ang * 26)
    h = (thick * smooth(-.001, .010, d) + curl * smooth(.0, .008, d)) * k; P = Xc + Nc * h[:, None]; crown = np.array([0, 1.0, .018]); lines = []
    tree = cKDTree(base); C = p.on_head
    for i in range(110 if style == 'short' else 74):
        # Strands: from the crown outwards, short and hooked on men, long and waving on women.
        a = rng.uniform(-np.pi, np.pi); r0 = rng.uniform(.012, .085) if style == 'short' else rng.uniform(.004, .03); L = rng.uniform(.008, .016) if style == 'short' else rng.uniform(.035, .075); q = []; bend = rng.choice([-1, 1]) * rng.uniform(.3, 1.)
        for s in np.linspace(0, 1, 9 if style == 'short' else 22):
            r = r0 + L * s; aa = a + (bend * s * s * .22 if style == 'short' else .05 * np.sin(s * 13 + i)); f = np.array([np.sin(aa) * np.sin(r * 19), np.cos(r * 19) - 1, np.cos(aa) * np.sin(r * 19) * 1.15]) * .062; g = crown + f; j = tree.query(g)[1]; q.append(P[j] * .6 + P[tree.query(g + [0, .0025, 0])[1]] * .4 + Nc[j] * .0012)
        lines.append(dict(p=np.array(q), w=.34 if style == 'short' else .30, ink=light, alpha=.85, least=3, soft=2.2, deep=.006, taper=(.3, .1)))
    if style != 'bald':
        if style == 'sakkos':
            back = base[:, 2] < .046 - .25 * (base[:, 1] - .95); out.append(Thing(P, t, colour, 'hair', lines=lines[:26], shade=.85, bias=.001)); tt = t[back[t].all(1)]; out.append(Thing(P + Nc * .003, tt, '#d9c49a', 'sakkos', shade=.8, bias=.002, uv=np.c_[ang, base[:, 1]], paint=lambda uv, c, b: np.where(((uv[:, 1] * 170) % 1 < .16)[:, None], hexa(RED), np.where((((uv[:, 1] * 170) % 1 > .5) & ((uv[:, 0] * 9 + np.floor(uv[:, 1] * 170) * .5) % 1 < .28))[:, None], hexa(BLUE), c))))
        else: out.append(Thing(P, t, colour, 'hair', lines=lines, shade=.85, bias=.001))
    if style in ('bun', 'sakkos'):
        c = np.array([0, .932, -.034]); u, v = np.meshgrid(np.linspace(0, np.pi, 13), np.linspace(0, 2 * np.pi, 21), indexing='ij'); q = np.stack([.026 * np.sin(u) * np.cos(v), .027 * np.cos(u), .027 * np.sin(u) * np.sin(v)], -1).reshape(-1, 3) @ rot((1, 0, 0), 20).T + c; i = np.arange(13 * 21).reshape(13, 21); f = tris(np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)); ls = [dict(p=C(c + (np.array([(.0265 * np.sin(s) * np.cos(w), .0275 * np.cos(s), .0275 * np.sin(s) * np.sin(w)) for s in np.linspace(.3, 2.8, 14)])) @ rot((1, 0, 0), 20).T), w=.3, ink=light, alpha=.85) for w in np.linspace(0, 2 * np.pi, 9)[:-1]]
        out.append(Thing(C(q), f, colour if style == 'bun' else '#d9c49a', 'bun', lines=ls, shade=.85))
    if style in ('long', 'loose'):
        # Locks fall over neck and shoulders and lie on them.
        body = cKDTree(p.X); n = 9 if style == 'long' else 13
        for a in np.linspace(-2.5, 2.5, n):
            s = C([.044 * np.sin(np.pi + a * .72) * 1.0, .912, .010 + .030 * np.cos(np.pi + a * .72)]); q = [s]; L = (.115 if style == 'long' else .15) * k * rng.uniform(.8, 1.1); sway = rng.uniform(0, 6)
            for j in range(15):
                w = q[-1] + np.array([0, -L / 15, 0]) + np.array([np.sin(sway + j * .9), 0, np.cos(sway + j * .9)]) * .0016; d, i = body.query(w); e = (w - p.X[i]) @ p.N[i]
                if e < .007: w = w + p.N[i] * (.007 - e)
                q.append(w)
            q = smooth_line(np.array(q), 1.2); P2, t2, _ = tube(q, np.interp(np.linspace(0, 1, len(q)), [0, .3, .8, 1], [.0075, .0070, .0050, .0008]) * k, 8); out.append(Thing(P2, t2, colour, 'lock', shade=.85, w=.7, lines=[dict(p=q + [0, 0, .008], w=.3, ink=light, deep=.02)]))
    if band:
        pts = []
        for a in np.linspace(-np.pi, np.pi, 90):
            y = .966 + .012 * np.cos(a) if style != 'bun' else .962 + .014 * np.cos(a); g = np.array([.050 * np.sin(a), y, .030 + .062 * np.cos(a)]); j = tree.query(g)[1]; pts.append(P[j] + Nc[j] * .0015)
        b = band if isinstance(band, dict) else dict(c=band); wide = b.get('w', 1.5)
        if b.get('leaves'):
            q = smooth_line(np.array(pts), 3); V = []; Tn = []; n = 0
            for i in range(2, len(q) - 2, 2):
                d = unit(q[i + 1] - q[i - 1]) * (1 if q[i][2] > p.pos[AT['head']][2] else 1); nn = unit(q[i] - C([0, .955, .03])); up = np.cross(d, nn)
                for sg in (1, -1):
                    ax = unit(d * .75 + up * .62 * sg); e = unit(np.cross(ax, nn)); L = b.get('size', .017) * k; o = [(0, 0), (.3, .2), (.6, .22), (1, 0), (.6, -.22), (.3, -.2)]; V.append(np.array([q[i] + nn * .003 + ax * L * x_ + e * L * y_ for x_, y_ in o])); Tn.append(np.array([[0, 1, 5], [1, 2, 5], [2, 4, 5], [2, 3, 4]]) + n); n += 6
            out.append(Thing(np.vstack(V), np.vstack(Tn), b['c'], 'wreath', shade=1, w=.55, bias=.004))
        else: out[0].lines.append(dict(p=smooth_line(np.array(pts), 3), w=wide, ink=b['c'], taper=(1, 1), deep=.007, soft=4)); out[0].lines.append(dict(p=smooth_line(np.array(pts), 3) + [0, .0022 * wide, 0], w=.22, tone=1, deep=.007)); out[0].lines.append(dict(p=smooth_line(np.array(pts), 3) - [0, .0022 * wide, 0], w=.22, tone=1, deep=.007))
    return out


def beard(p, length=.022, colour='#33201a', seed=0, wide=1.):
    rng = np.random.default_rng(seed + 9); t, Xc, Nc, base, Bc = clip(FT, np.maximum(BRD, -.03), p.X, p.N, REG['X'], BRD); Nc = unit(Nc); light = '#7c4d30' if colour in ('#33201a', BLACK) else '#8d8172'; R = p.R[AT['head']]; chin = np.exp(-((base[:, 0] / .022) ** 2)) * smooth(.045, .080, base[:, 2]) * smooth(.905, .880, base[:, 1])
    h = .0065 * smooth(0, .007, Bc) * wide; down = R @ np.array([0, -.80, .55]); P = Xc + (Nc * h[:, None] + np.outer(chin * length, down)) * p.hs; tr = cKDTree(base); lines = []
    for i in range(60):
        g = np.array([rng.uniform(-.034, .034), rng.uniform(.872, .905), 0]); g[2] = .086 - abs(g[0]) ** 1.5 * 6; q = []
        for s in np.linspace(0, 1, 7): j = tr.query(g + np.array([g[0] * .1 * s, -.016 * s, .001 * np.sin(s * 5 + i)]))[1]; q.append(P[j] + Nc[j] * .001 + down * s * .003)
        lines.append(dict(p=np.array(q), w=.32, ink=light, alpha=.85, deep=.006, soft=1.6, taper=(.3, .1)))
    return [Thing(P, t, colour, 'beard', lines=lines, shade=.88, bias=.0012)]


def crest(p, c1=RED, c2=WHITE, high=.040, tail=.11, lift=.010, tilt=0, M=None):
    """Horsehair on a ridge, from brow to nape."""
    a = np.linspace(-.62, 1.98, 44); c = np.array([0, .948, .028]); r = np.interp(a, [-.62, 0, .8, 1.6, 1.98], [.0585, .054, .056, .058, .062]) + lift; back = lambda q, x=0: np.stack([np.full(len(q), x), c[1] + q[:, 0] * 1, c[2] - q[:, 1] * 1], 1)
    d = np.stack([np.cos(a), np.sin(a)], 1); lo = d * r[:, None]; hh = high * np.interp(a, [-.62, -.35, .3, 1.2, 1.98], [.62, .95, 1, 1, .92]); hi = d * (r + hh)[:, None]; n = 14; end_lo, end_hi = lo[-1], hi[-1]; t = np.linspace(0, 1, n + 1)[1:, None]; dn = np.array([-1, .10]); lo = np.vstack([lo, end_lo + dn * tail * t * .80 + np.c_[0 * t, .010 * np.sin(t * 3)]]); hi = np.vstack([hi, end_hi + dn * tail * t * 1.02 + np.c_[0 * t, -.030 * t ** 1.5]]); N = len(lo); G = M or p.on_head
    A = [G(back(lo, x)) for x in (-.0035, .0035)]; B = [G(back(hi, x)) for x in (-.0050, .0050)]; mid = [G(back(lo * .82 + hi * .18, x)) for x in (-.0045, .0045)]; P = np.vstack([A[0], B[0], B[1], A[1]]); i = np.arange(4 * N).reshape(4, N); f = np.vstack([np.stack([i[j, :-1], i[j, 1:], i[j + 1, 1:], i[j + 1, :-1]], 1) for j in range(3)]); uv = np.vstack([np.c_[np.arange(N) / N, np.full(N, v)] for v in (0, 1, 1, 0)]); L = []
    for s in (0, 1):
        for j in range(1, N, 1): L.append(dict(p=np.linspace(mid[s][j], B[s][min(j + 1, N - 1)] * .93 + mid[s][j] * .07, 6), w=.26, ink='#5a1a12' if c1 == RED else '#4a3a34', deep=.006, taper=(.6, .1)))
        L.append(dict(p=mid[s], w=.4, tone=1, deep=.006))
    return [Thing(P, tris(f), c1, 'crest', uv=uv, shade=.9, lines=L, paint=lambda uv, c, b: np.where((uv[:, 1:] < .18), np.where(((uv[:, :1] * 30) % 1 < .5), hexa(c2), hexa(BLACK)), c))]


def dome(low, grow=0., front=.0685, back=.0605, side=.0525, high=.066, nape=0., cols=120, rows=44):
    """Beaten bronze over the skull: a shell from the crown down to y = low(turn). Turn 0 is the brow, a half turn the nape."""
    c = np.array([0, .945, .028]); a = np.linspace(-np.pi, np.pi, cols + 1); s = np.linspace(0, 1, rows); P = np.zeros((rows, cols + 1, 3)); uv = np.zeros((rows, cols + 1, 2)); L = np.array([low(abs(t)) for t in a])
    f = np.where(np.cos(a) > 0, front, back) + grow; w = side + grow; r = 1 / np.sqrt((np.sin(a) / w) ** 2 + (np.cos(a) / f) ** 2); H = high + grow
    for i, q in enumerate(s):
        g = q * np.pi / 2 * 1.0; top = c[1] + H * np.cos(g); y = np.where(top > L, top, L); k = np.sin(g); over = q > .999
        # Below the widest part the shell runs on downwards, drawn in a little at the sides.
        y = c[1] + H - (c[1] + H - L) * q ** 1.0; k = np.where(y > c[1], np.sqrt(np.maximum(1 - ((y - c[1]) / H) ** 2, 0)), 1 - .9 * (c[1] - y) * (1 + 1.4 * abs(np.sin(a)))); k = k + np.where((abs(a) > 2.1) & (y < .915), nape * (.915 - y) * 14, 0); P[i] = np.stack([np.sin(a) * r * k, y, c[2] + np.cos(a) * r * k], 1); uv[i] = np.stack([a, y], 1)
    i = np.arange(rows * (cols + 1)).reshape(rows, cols + 1); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); return P.reshape(-1, 3), q, uv.reshape(-1, 2)


def helmet(p, kind='attic', colour=OCHRE, plume=RED, plume2=WHITE, up=False, seed=0, cheeks=True):
    X, N, H = REG['X'], REG['N'], REG['hair']; k = p.hs; x, y, z = X.T
    if kind in ('attic', 'corinthian'):
        full = kind == 'corinthian'
        if full: low = lambda t: np.interp(t, [0, .10, .55, .95, 1.35, 1.75, 2.3, 3.2], [.878, .872, .866, .874, .893, .897, .886, .880])
        else: low = lambda t: np.interp(t, [0, .5, .95, 1.22, 1.38, 1.62, 1.90, 2.15, 2.5, 3.2], [.976, .9735, .962, .950, .9445, .9445, .925, .898, .886, .884])
        V, q, uv = dome(low, .001 if full else 0, front=.074 if full else .0665, nape=.22); L = []; G = (lambda W: W) if not (full and up) else (lambda W: (np.asarray(W) - [0, .985, .0]) @ rot((1, 0, 0), -36).T + [0, 1.004, -.006]); A = p.on_head
        at = lambda t, h: (lambda f, w, r0: np.array([np.sin(t) * r0, h, .028 + np.cos(t) * r0]))(*((lambda f, w: (f, w, 1 / np.sqrt((np.sin(t) / w) ** 2 + (np.cos(t) / f) ** 2) * (np.sqrt(max(1 - ((h - .945) / .067) ** 2, 0)) if h > .945 else 1 - .9 * (.945 - h) * (1 + 1.4 * abs(np.sin(t))))))((.074 if full else .0665) + (.0022 if full else .0012) if np.cos(t) > 0 else .0617 + .0012, .0537 if full else .0537)))
        path = lambda pts, n=0: A(G(np.array([at(t, h) for t, h in inner.curve(pts, step=.012 if n == 0 else .012)])))
        if full:
            T_, Y = uv[:, 0], uv[:, 1]; hole = (((abs(T_) - .36) / .27) ** 2 + ((Y - .9350 - .012 * (abs(T_) - .36)) / .0072) ** 2 < 1) | ((abs(T_) < .055 + 1.3 * np.maximum(.912 - Y, 0)) & (Y < .914)); 
            if not up: q = q[~hole[q].all(1)]
            for s in (1, -1): L += [dict(p=path([(s * (.36 + .29 * np.cos(w)), .9350 + .0082 * np.sin(w) + .012 * .29 * np.cos(w)) for w in np.linspace(0, 6.28, 14)]), w=.55, tone=1, deep=.012, soft=2.5), dict(p=path([(s * .05, .926), (s * .06, .914), (s * .10, .895), (s * .13, .876)]), w=.45, tone=1, deep=.012, soft=2.5), dict(p=path([(s * .04, .953), (s * .30, .9530), (s * .62, .945), (s * .85, .930)]), w=.40, tone=.4, deep=.012, soft=2.5), dict(p=path([(s * .16, .872), (s * .55, .872), (s * .95, .880), (s * 1.35, .899), (s * 1.75, .903), (s * 2.4, .892), (s * 3.1, .886)]), w=.35, tone=.4, deep=.012, soft=2.5)]
        else:
            for s in (1, -1): L += [dict(p=path([(s * 0.02, .982), (s * .5, .9790), (s * .95, .967), (s * 1.25, .955), (s * 1.42, .950), (s * 1.62, .950), (s * 1.95, .930), (s * 2.2, .902), (s * 3.1, .889)]), w=.40, tone=.5, deep=.012, soft=2.5), dict(p=path([(s * .55, .984), (s * .95, .975), (s * 1.35, .965), (s * 1.75, .963), (s * 2.0, .975), (s * 1.85, .990), (s * 1.55, .990), (s * 1.42, .979), (s * 1.6, .973)]), w=.50, tone=1, deep=.012, soft=2.5)]
        out = [Thing(A(G(V)), np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), colour, 'helmet', uv=uv, shade=.68, gloss=.30, bias=.002, lines=L, back='#5a3a22', paint=(lambda uv, c, b: np.where(((((abs(uv[:, 0]) - .36) / .27) ** 2 + ((uv[:, 1] - .9350 - .012 * (abs(uv[:, 0]) - .36)) / .0072) ** 2 < 1) | ((abs(uv[:, 0]) < .055 + 1.3 * np.maximum(.912 - uv[:, 1], 0)) & (uv[:, 1] < .914)))[:, None], hexa('#2a1c16'), c)) if full and up else None)]
        if not full and cheeks:
            for s in (1, -1):
                o = inner.curve([(.030, .944), (.046, .951), (.058, .945), (.066, .930), (.079, .915), (.080, .897), (.071, .879), (.058, .872), (.048, .884), (.046, .902), (.036, .920), (.030, .944)], 50); q2 = np.array([(s * (np.interp(b_, [.87, .915, .95], [.0345, .0445, .0490]) - 9 * max(a_ - .052, 0) ** 2 + .0045), b_, a_) for a_, b_ in o])
                if up: q2 = (q2 - [0, .948, .046]) @ rot((1, 0, 0), -128).T + [s * .008, .955, .046]
                c = q2.mean(0); W = A(np.vstack([[c], q2])); n_ = len(q2); f = np.array([[0, i + 1, (i + 1) % n_ + 1] for i in range(n_)]); out.append(Thing(W, np.vstack([f, f[:, ::-1]]), colour, 'cheek', shade=.8, gloss=.2, bias=.003, lines=[dict(p=A(q2 * .84 + c * .16 + [s * .001, 0, 0]), w=.3, tone=.4, deep=.012, taper=(1, 1))]))
        if plume: out += crest(p, plume, plume2, lift=.0115, M=lambda W: A(G(W)))
        return out
    if kind in ('pilos', 'petasos', 'cap'):
        A = p.R[AT['head']]; c = p.on_head([0, .962, .026]); u = A @ rot((1, 0, 0), -8) @ np.array([0, 1., 0]); up_ = A @ np.array([0, 0, 1.])
        prof = {'pilos': [(.058, -.006), (.057, .006), (.050, .030), (.034, .056), (.016, .074), (.003, .080)], 'cap': [(.056, -.006), (.056, .008), (.050, .026), (.034, .042), (.012, .050), (.001, .051)], 'petasos': [(.098, -.004), (.094, .001), (.070, .002), (.056, .004), (.054, .018), (.044, .034), (.024, .043), (.001, .045)]}[kind]; P, t, uv = lathe(np.array(prof) * k, 40, c, u, up_); return [Thing(P, t, colour, kind, uv=uv, shade=.8, back=BROWN, bias=.002)]
    if kind == 'tiara':  # Persians, Scythians and Amazons: soft cap with lappets
        ids, t = patch((H > -.004) & ~REG['ear'] | ((abs(x) > .030) & (y > .862) & (z > .012) & (z < .052) & (y < .945))); q = X[ids]; d = .009 * smooth(-.004, .012, np.maximum(H[ids], 0) + .004) + .004; P = p.X[ids] + p.N[ids] * d[:, None] * k; tip = smooth(.965, 1.0, q[:, 1]); P = P + np.outer(tip ** 1.6, p.R[AT['head']] @ np.array([0, .030, .010])) * k; out = [Thing(P, t, colour, 'tiara', uv=q[:, 1:], shade=.8, bias=.002, paint=lambda uv, c, b: np.where((((uv[:, 0] * 95 + uv[:, 1] * 20) % 1 < .13))[:, None], hexa(plume or RED), c))]
        for s in (1, -1):
            a = [p.on_head(v) for v in ((s * .043, .895, .036), (s * .042, .872, .040), (s * .046, .850, .044), (s * .050, .828, .050))]; a = inner.curve(a, 10); w = np.outer(np.interp(np.linspace(0, 1, len(a)), [0, .7, 1], [.011, .010, .002]) * k, p.R[AT['head']] @ np.array([0, 0, 1.])); V = np.vstack([a - w, a + w]) + p.R[AT['head']] @ np.array([s * .006, 0, 0]); i = np.arange(len(a) - 1); f = np.stack([i, i + 1, i + 1 + len(a), i + len(a)], 1); out.append(Thing(V, tris(f), colour, 'lappet', shade=.85, bias=.004))
        return out
    raise ValueError(kind)


# ---------------------------------------------------------------- shields and their signs
def _sign(name):
    """Shield devices as masks in the disc's own plane, u to the right, v up, radius 1."""
    import cv2
    n = 512; im = np.zeros((n, n), np.uint8); P = lambda q: np.round((np.asarray(q, float) * [1, -1] * .78 + 1) * n / 2 * 16).astype(np.int32); C = lambda q, s=.02: inner.curve(q, step=s)
    fill = lambda q, v=255: cv2.fillPoly(im, [P(q)], v, cv2.LINE_AA, 4); line = lambda q, w, v=255: cv2.polylines(im, [P(q)], False, v, max(1, int(w * n / 2)), cv2.LINE_AA, 4); T = np.linspace(0, 2 * np.pi, 60)
    if name == 'star':
        for i in range(8): a = i * np.pi / 4; fill([(0, 0), (.16 * np.cos(a + .4), .16 * np.sin(a + .4)), (.9 * np.cos(a), .9 * np.sin(a)), (.16 * np.cos(a - .4), .16 * np.sin(a - .4))])
    elif name == 'triskeles':
        for i in range(3):
            r = lambda q: np.asarray(q) @ np.array([[np.cos(i * 2.094), np.sin(i * 2.094)], [-np.sin(i * 2.094), np.cos(i * 2.094)]]); fill(r(C([(-.12, -.06), (-.14, .20), (-.02, .46), (.12, .56), (.30, .54), (.50, .74), (.62, .92), (.74, .94), (.88, .82), (.84, .76), (.72, .76), (.62, .62), (.48, .38), (.30, .26), (.20, .06), (.14, -.10)])))
    elif name == 'snake': line(C([(-.75, -.45), (-.55, -.62), (-.32, -.40), (-.42, -.05), (-.20, .12), (.05, -.12), (.28, -.02), (.22, .30), (.0, .42), (.10, .66), (.36, .66), (.50, .50)]), .085); fill(C([(.44, .60), (.62, .62), (.74, .48), (.60, .40), (.46, .44)])); line([(.74, .47), (.88, .42)], .02)
    elif name == 'owl':
        fill(C([(-.22, .62), (0, .56), (.22, .62), (.34, .40), (.34, .05), (.24, -.40), (.10, -.70), (-.10, -.70), (-.24, -.40), (-.34, .05), (-.34, .40), (-.22, .62)])); [cv2.circle(im, tuple(int(v) for v in P([(s * .15, .38)])[0]), int(.105 * n / 2 * 16), 0, int(.03 * n / 2), cv2.LINE_AA, 4) for s in (1, -1)]; [cv2.circle(im, tuple(int(v) for v in P([(s * .15, .38)])[0]), int(.03 * n / 2 * 16), 0, -1, cv2.LINE_AA, 4) for s in (1, -1)]; fill([(-.04, .32), (.04, .32), (0, .18)], 0); [line([(s * .05, -.70), (s * .12, -.84)], .04) for s in (1, -1)]; [line([(x, y), (x + .04, y - .05), (x + .08, y)], .012, 0) for y in np.arange(.08, -.5, -.12) for x in np.arange(-.22, .16, .10)]
    elif name == 'cock':
        fill(C([(.30, .58), (.40, .50), (.44, .30), (.40, -.05), (.20, -.30), (-.10, -.36), (-.36, -.20), (-.52, .10), (-.80, .42), (-.62, .52), (-.40, .30), (-.18, .10), (.06, .12), (.18, .36), (.20, .54), (.30, .58)])); fill([(.40, .50), (.58, .44), (.42, .40)]); [line(C([(-.44, .06 + .1 * i), (-.72, .22 + .12 * i), (-.84, .10 + .10 * i)]), .05) for i in range(3)]; [line([(s, -.32), (s + .02, -.62), (s + .16, -.68)], .035) for s in (-.02, .16)]; fill(C([(.20, .58), (.24, .74), (.34, .70), (.42, .60), (.30, .56)]))
    elif name == 'lion':
        fill(C([(-.62, .10), (-.30, .22), (.10, .22), (.30, .46), (.54, .50), (.72, .34), (.68, .16), (.50, .10), (.52, -.10), (.66, -.44), (.78, -.50), (.60, -.54), (.44, -.40), (.34, -.16), (.0, -.12), (-.30, -.08), (-.36, -.34), (-.24, -.52), (-.44, -.54), (-.54, -.30), (-.66, -.08)])); line(C([(-.62, .08), (-.80, .22), (-.70, .46), (-.52, .48)]), .045); [line([(.30 + .07 * i, .44 - .04 * i), (.34 + .05 * i, .20 - .02 * i)], .015, 0) for i in range(5)]
    elif name == 'bull': fill(C([(-.30, .30), (0, .36), (.30, .30), (.26, .0), (.16, -.40), (.0, -.56), (-.16, -.40), (-.26, .0), (-.30, .30)])); [line(C([(s * .26, .30), (s * .52, .40), (s * .58, .66), (s * .44, .80)]), .07) for s in (1, -1)]; [fill(C([(s * .28, .22), (s * .56, .24), (s * .50, .08), (s * .28, .10)])) for s in (1, -1)]; [cv2.circle(im, tuple(int(v) for v in P([(s * .15, .08)])[0]), int(.035 * n / 2 * 16), 0, -1, cv2.LINE_AA, 4) for s in (1, -1)]
    elif name == 'gorgon':
        fill(np.c_[np.cos(T) * .66, np.sin(T) * .62]); [line(C([(np.cos(a) * .64, np.sin(a) * .60), (np.cos(a + .10) * .78, np.sin(a + .10) * .76), (np.cos(a - .02) * .90, np.sin(a - .02) * .88)]), .06) for a in np.arange(0, 6.28, .42)]; [fill(np.c_[s * .24 + .13 * np.cos(T), .14 + .085 * np.sin(T)], 0) for s in (1, -1)]; [fill(np.c_[s * .24 + .045 * np.cos(T), .14 + .05 * np.sin(T)]) for s in (1, -1)]; fill(C([(-.34, -.18), (0, -.12), (.34, -.18), (.24, -.36), (0, -.42), (-.24, -.36), (-.34, -.18)]), 0); fill([(-.08, -.26), (.08, -.26), (.07, -.48), (0, -.54), (-.07, -.48)]); [fill([(x - .035, -.17), (x + .035, -.17), (x, -.30)]) for x in (-.22, -.12, .12, .22)]; line(C([(-.08, .10), (-.10, -.04), (0, -.07), (.10, -.04), (.08, .10)]), .025, 0); line(C([(-.42, .30), (-.24, .36), (-.06, .28)]), .03, 0); line(C([(.42, .30), (.24, .36), (.06, .28)]), .03, 0)
    elif name == 'dolphin': fill(C([(-.74, -.10), (-.40, .26), (.10, .34), (.46, .14), (.70, -.12), (.80, -.20), (.60, -.22), (.30, -.06), (-.10, -.02), (-.44, -.14), (-.62, -.34), (-.70, -.60), (-.80, -.36), (-.96, -.24), (-.74, -.10)])); fill([(-.02, .30), (.02, .54), (.20, .28)])
    elif name == 'crescent': fill(np.c_[np.cos(T) * .7, np.sin(T) * .7]); fill(np.c_[np.cos(T) * .62 + .26, np.sin(T) * .62], 0)
    elif name == 'whirl': [fill([(0, 0)] + [(r * np.cos(i * 1.047 + r * 1.5), r * np.sin(i * 1.047 + r * 1.5)) for r in np.linspace(.0, .95, 14)] + [(.95 * np.cos(i * 1.047 + 1.425 + .5), .95 * np.sin(i * 1.047 + 1.425 + .5))] + [(r * np.cos(i * 1.047 + r * 1.5 + .52), r * np.sin(i * 1.047 + r * 1.5 + .52)) for r in np.linspace(.95, 0, 14)]) for i in range(6)]
    elif name == 'tripod': [line([(s * .34, .28), (s * .44, -.62)], .05) for s in (1, -1)]; line([(0, .20), (0, -.62)], .05); fill(C([(-.40, .28), (.40, .28), (.30, .04), (0, -.06), (-.30, .04), (-.40, .28)])); [cv2.circle(im, tuple(int(v) for v in P([(s * .26, .44)])[0]), int(.13 * n / 2 * 16), 255, int(.035 * n / 2), cv2.LINE_AA, 4) for s in (1, -1)]
    elif name == 'hound': fill(C([(-.70, .18), (-.40, .22), (.10, .20), (.38, .34), (.52, .46), (.62, .38), (.84, .26), (.62, .18), (.46, .06), (.44, -.14), (.60, -.44), (.46, -.46), (.30, -.18), (.0, -.06), (-.30, -.02), (-.44, -.24), (-.30, -.48), (-.50, -.46), (-.62, -.18), (-.66, .06)])); line(C([(-.66, .14), (-.86, .26), (-.92, .46)]), .035)
    return im.astype(np.float32) / 255


_S = {}
def sign(name, uv):
    if name not in _S: _S[name] = _sign(name)
    im = _S[name]; n = im.shape[0]; x = np.clip(((uv[:, 0] + 1) / 2 * (n - 1)).astype(int), 0, n - 1); y = np.clip(((1 - uv[:, 1]) / 2 * (n - 1)).astype(int), 0, n - 1); return im[y, x]


def shield(p, s='L', face=None, colour=RED, device='star', dev=WHITE, rim=OCHRE, radius=.262, at=None, back='#8a4a2a'):
    k = p.k; el, wr = p.pos[AT[f'lowerarm01.{s}']], p.pos[AT[f'wrist.{s}']]; arm = unit(wr - el); n = dir_(*face) if face else None
    if n is None: n = np.cross(arm, [0, 1., 0]); n = unit(n * (1 if n[2] > 0 else -1) + np.array([0, 0, .2]))
    c = (el * .55 + wr * .45) + n * .020 * k if at is None else np.asarray(at, float); R = radius * k; up = unit(np.array([0, 1., 0]) - n * n[1]); right = np.cross(up, n); prof = [(0, .24), (.15, .235), (.35, .215), (.55, .175), (.72, .12), (.83, .06), (.88, .02), (.89, .035), (1., .030), (1., .010), (.88, .000)]; n_ = 72; a = np.arange(n_ + 1) / n_ * 2 * np.pi; V = []; uv = []
    for r, h in prof:
        for t in a: V.append(c + n * h * R + R * r * (np.cos(t) * right + np.sin(t) * up)); uv.append((r * np.cos(t), r * np.sin(t)))
    i = np.arange(len(V)).reshape(len(prof), n_ + 1); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); q = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    def pat(uv, col, b):
        r = np.hypot(uv[:, 0], uv[:, 1]); out = np.where((r > .885)[:, None], hexa(rim), col); m = sign(device, uv / .885)[:, None] if device else np.zeros((len(uv), 1)); out = out * (1 - m) + hexa(dev) * m; an = np.arctan2(uv[:, 1], uv[:, 0]); g = (r > .925) & (r < .965) & ((an * 14) % 1 < .55); out = np.where(g[:, None], hexa(BLACK), out); return np.where(b[:, None], hexa(back), out)
    L = [dict(p=np.array([c + n * .05 * R + R * r * (np.cos(t) * right + np.sin(t) * up) for t in a]), w=w, tone=1, deep=.02) for r, w in ((.885, .55),)]
    if device: pass
    inside = [dict(p=np.linspace(c - arm * R * .8 - n * .01, c + arm * R * .8 - n * .01, 12), w=.5, tone=1, deep=.03), dict(p=np.array([c - n * .012 + arm * R * .05 + np.cross(n, arm) * t * R * .24 for t in np.linspace(-1, 1, 9)]), w=1.4, ink=OCHRE, deep=.03)] if n[2] < 0 else []
    return [Thing(np.array(V), q, colour, 'shield', uv=np.array(uv), paint=pat, back=back, shade=.80, gloss=.1, lines=L + inside)]


# ---------------------------------------------------------------- things in the hand
def spear(p, s='R', length=1.32, grip=.45, colour='#8a5a30', head=True, aim=None):
    h = p.hand(s); a = h['thumb'] * (-1 if p.pose.get('over') else 1) if aim is None else dir_(*aim); L = length * p.k; o = h['at'] - a * L * grip; e = o + a * L; P, t, _ = tube(np.linspace(o, e, 24), .0042 * p.k, 8); out = [Thing(P, t, colour, 'shaft', shade=.9, w=.55)]
    if head:
        A = frame(a, np.array([.1, .2, 1.])); A = np.stack([A[:, 0], unit(np.cross([0, 0, 1.], a)), a * 0 + unit(np.cross(a, np.cross([0, 0, 1.], a)))], 1); k = p.k; q = np.array([(0, .004), (.012, .005), (.030, .0125), (.052, .011), (.086, 0), (.052, -.011), (.030, -.0125), (.012, -.005), (0, -.004)]) * k; V, f = plate(q, e, A); out.append(Thing(V, f, '#b9b3a2', 'point', shade=1, w=.7, lines=[dict(p=np.linspace(e, e + a * .08 * k, 5) + [0, 0, .003], w=.3, tone=1, deep=.02)])); V, f = plate(np.array([(0, .005), (-.05, 0), (0, -.005)]) * k, o, A); out.append(Thing(V, f, '#b9b3a2', 'butt', shade=1, w=.6))
    return out


def sword(p, s='R', length=.34, flip=1):
    h = p.hand(s); a = h['thumb'] * flip; k = p.k; side = unit(np.cross(a, [0, 0, 1.])); A = np.stack([a, side, np.cross(a, side)], 1); q = np.array([(-.030, .005), (-.034, .010), (-.040, .006), (-.040, -.006), (-.034, -.010), (-.030, -.005), (.018, -.005), (.020, -.018), (.026, -.018), (.030, -.0085), (length * .6, -.0125), (length * .82, -.0115), (length, 0), (length * .82, .0115), (length * .6, .0125), (.030, .0085), (.026, .018), (.020, .018), (.018, .005)]) * k; V, f = plate(q, h['at'], A); return [Thing(V, f, '#c9c4b4', 'sword', shade=1, w=.7, lines=[dict(p=np.linspace(h['at'] + a * .03 * k, h['at'] + a * length * .95 * k, 8) + [0, 0, .003], w=.3, tone=1, deep=.02)])]


def staff(p, s='R', length=.92, grip=.72, colour='#7a4d2b', knob=None, aim=None, r=.0046):
    h = p.hand(s); a = h['thumb'] if aim is None else dir_(*aim); L = length * p.k; o = h['at'] - a * L * grip; e = o + a * L; P, t, _ = tube(np.linspace(o, e, 20), r * p.k, 8); out = [Thing(P, t, colour, 'staff', shade=.9, w=.6)]
    if knob == 'thyrsos':
        P, t, _ = lathe(np.array([(.002, 0), (.012, .010), (.019, .030), (.016, .052), (.007, .072), (.001, .080)]) * p.k, 20, e, a); out.append(Thing(P, t, GREEN, 'cone', shade=.8, w=.7, lines=[dict(p=np.array([e + a * p.k * (.012 + .055 * u) + np.array([0, 0, .02]) + unit(np.cross(a, [0, 0, 1.])) * p.k * (.014 * (1 - u * .7)) * np.sin(u * 9 + w) for u in np.linspace(0, 1, 12)]), w=.3, tone=1, deep=.03) for w in (0, 2, 4)]))
        for u in (.12, .2): c = e - a * u * p.k * .5; V, f = plate(np.array([(0, 0), (.012, .012), (.034, .006), (.022, 0), (.034, -.006), (.012, -.012)]) * p.k, c, frame(unit(np.cross(a, [0, 0, 1.]) * (1 if u < .15 else -1)), a)); out.append(Thing(V, f, GREEN, 'ivy', shade=1, w=.5))
    if knob == 'sceptre': P, t, _ = lathe(np.array([(.002, 0), (.010, .008), (.005, .016), (.013, .030), (.004, .050), (.001, .056)]) * p.k, 16, e, a); out.append(Thing(P, t, OCHRE, 'finial', shade=.8, w=.7))
    if knob == 'torch': P, t, _ = lathe(np.array([(.006, -.08), (.013, 0), (.017, .02), (.002, .022)]) * p.k, 16, e, a); out.append(Thing(P, t, BROWN, 'torch', shade=.8, w=.7)); u = np.array([0, 1., 0]); q = inner.curve([(-.012, 0), (-.018, .022), (-.008, .040), (-.012, .066), (.002, .088), (.004, .058), (.016, .046), (.018, .020), (.010, 0)], 40) * p.k; V, f = plate(q, e + a * .02 * p.k, np.stack([np.cross(u, [0, 0, 1.]), u, [0, 0, 1.]], 1)); out.append(Thing(V, f, '#d98a2b', 'flame', shade=1, w=.6))
    if knob == 'kerykeion':
        for c, r in ((.028, .018), (.062, .015)): P, t, _ = tube([e + a * c * p.k + (np.cos(w) * a + np.sin(w) * unit(np.cross(a, [0, 0, 1.]))) * r * p.k for w in np.linspace(0.3, 6.0, 26)], .0028 * p.k, 6); out.append(Thing(P, t, OCHRE, 'wand', shade=1, w=.5))
    return out


def club(p, s='R', length=.42):
    h = p.hand(s); a = h['thumb']; k = p.k; P, t, _ = lathe(np.array([(.002, -.05), (.009, -.045), (.008, 0), (.012, length * .4), (.022, length * .75), (.024, length * .9), (.012, length), (.001, length + .003)]) * k, 16, h['at'], a); rng = np.random.default_rng(3); return [Thing(P, t, '#8a5b33', 'club', shade=.8, lines=[dict(p=np.array([h['at'] + a * k * u + unit(np.cross(a, [0, 0, 1.])) * .008 * k * w + np.array([0, 0, .03]) for u in np.linspace(v, v + .03, 4)]), w=.35, tone=1, deep=.05) for v, w in zip(rng.uniform(.1, length - .05, 12), rng.uniform(-1.4, 1.4, 12))])]


def bow(p, s='L', size=.52, drawn=0., string_hand='R', arrow=True, aim=None):
    h = p.hand(s); a = h['thumb']; f = unit(h['along']) if aim is None else dir_(*aim); f = unit(f - a * (f @ a)); k = p.k; H = size * k / 2; c = h['at']; out = []
    q = [c + a * y * H + f * x * H for x, y in inner.curve([(-.16, -1.06), (-.05, -.98), (-.20, -.80), (-.10, -.45), (.10, -.20), (0, 0), (.10, .20), (-.10, .45), (-.20, .80), (-.05, .98), (-.16, 1.06)], 60)]; P, t, _ = tube(q, np.interp(np.linspace(0, 1, 60), [0, .2, .5, .8, 1], [.002, .0052, .0042, .0052, .002]) * k, 8); out.append(Thing(P, t, BROWN, 'bow', shade=.9, w=.6)); nock = p.hand(string_hand)['at'] if drawn else c - f * .18 * H; L = [dict(p=np.vstack([np.linspace(q[3], nock, 8), np.linspace(nock, q[-4], 8)]), w=.3, tone=1, free=True)]; out[0].lines += L
    if arrow and drawn: P, t, _ = tube(np.linspace(nock, c + f * .06 * k, 12), .0024 * k, 6); out.append(Thing(P, t, '#6a4a2c', 'arrow', shade=1, w=.45))
    return out


VASE = {
    'kantharos': [(.001, 0), (.022, .001), (.022, .004), (.005, .010), (.005, .026), (.018, .034), (.026, .044), (.030, .072), (.031, .074)],
    'skyphos': [(.018, 0), (.020, .004), (.030, .026), (.034, .050), (.034, .052)],
    'kylix': [(.001, 0), (.026, .001), (.026, .004), (.005, .009), (.005, .024), (.022, .030), (.044, .042), (.050, .054)],
    'phiale': [(.001, .004), (.012, .002), (.038, .010), (.044, .017), (.043, .018)],
    'oinochoe': [(.016, 0), (.020, .003), (.034, .030), (.036, .050), (.026, .072), (.013, .086), (.012, .100), (.020, .108)],
    'hydria': [(.024, 0), (.028, .004), (.058, .060), (.066, .100), (.058, .136), (.028, .156), (.022, .186), (.032, .196)],
    'amphora': [(.022, 0), (.026, .004), (.052, .060), (.062, .118), (.052, .160), (.024, .186), (.022, .216), (.032, .226)],
    'krater': [(.045, 0), (.046, .010), (.020, .022), (.022, .036), (.060, .060), (.084, .110), (.088, .170), (.098, .186)],
    'basket': [(.030, 0), (.034, .01), (.040, .05), (.052, .085), (.054, .088)],
    'lekythos': [(.016, 0), (.018, .006), (.018, .060), (.014, .072), (.006, .080), (.005, .102), (.012, .114)],
    'jar': [(.030, 0), (.050, .05), (.056, .09), (.040, .13), (.034, .14)],
}


def vase(kind, at, k=1, colour='#2a201c', axis=(0, 1, 0), bands=RED, handles=True):
    prof = np.array(VASE[kind]) * k; axis = np.asarray(axis, float); P, t, uv = lathe(prof, 40, at, axis); top, wide = prof[-1, 1], prof[:, 0].max(); side = unit(np.cross(axis, [0, 0, 1.])); A = lambda q, s: np.array([np.asarray(at) + unit(axis) * y + side * s * x for x, y in q]); out = [Thing(P, t, colour, kind, uv=uv, shade=.72, gloss=.3, back='#3a2a22', paint=(lambda uv, c, b: np.where((((uv[:, 1] > .47) & (uv[:, 1] < .50)) | ((uv[:, 1] > .70) & (uv[:, 1] < .72)))[:, None], hexa(bands), c)) if bands else None)]
    H = {'kantharos': [(.024, .040), (.052, .058), (.054, .100), (.034, .106), (.030, .074)], 'skyphos': [(.033, .046), (.050, .046), (.050, .036), (.032, .034)], 'kylix': [(.046, .046), (.066, .054), (.068, .062), (.050, .054)], 'hydria': [(.062, .100), (.082, .118), (.080, .132), (.060, .128)], 'amphora': [(.030, .218), (.050, .212), (.056, .170), (.050, .160)], 'oinochoe': [(.018, .108), (.040, .124), (.044, .080), (.034, .058)], 'krater': [(.086, .110), (.108, .120), (.108, .080), (.066, .066)], 'lekythos': [(.008, .108), (.026, .100), (.022, .072), (.016, .070)]}.get(kind)
    if handles and H:
        for s in ((1, -1) if kind not in ('oinochoe', 'lekythos') else (-1,)): P2, t2, _ = tube(A(inner.curve(np.array(H) * k, 18), s), .0032 * k, 6); out.append(Thing(P2, t2, colour, 'handle', shade=.9, w=.6))
    return out


def held(p, kind, s='R', axis=(0, 1, 0), k=None, dy=-.02, colour='#2a201c', bands=RED):
    h = p.hand(s); return vase(kind, h['at'] + np.array([0, dy * p.k, 0]) + unit(h['along']) * .012 * p.k, (k or 1.0) * p.k, colour, axis, bands)


def lyre(p, s='L', size=.30, lean=8, kithara=False):
    """Tortoise-shell lyre held upright on the arm."""
    h = p.hand(s); k = p.k * size / .30; c = h['at'] + np.array([0, -.02, .012]) * k; A = rot((0, 0, 1), lean); at = lambda q, z=0: np.array([c + A @ np.array([x, y, z]) * k for x, y in q]); out = []; r = []
    if kithara: V, f = plate(inner.curve([(-.075, -.10), (.075, -.10), (.085, .0), (.075, .05), (.02, .035), (-.02, .035), (-.075, .05), (-.085, 0), (-.075, -.10)], 60) * k, c, np.stack([A[:, 0], A[:, 1], [0, 0, 1.]], 1), .010); out.append(Thing(V, f, OCHRE, 'kithara', shade=.8))
    else: t = np.linspace(0, 2 * np.pi, 40); V, f = plate(np.c_[np.cos(t) * .060, np.sin(t) * .052 - .055] * k, c, np.stack([A[:, 0], A[:, 1], [0, 0, 1.]], 1), .012); out.append(Thing(V, f, '#a5682f', 'shell', shade=.8, lines=[dict(p=at([(x * .9, -.055 + y * .8) for x, y in [(.02 * i * np.cos(w), .02 * i * np.sin(w)) for w in np.linspace(0, 6.28, 7)]], .02), w=.35, tone=1, deep=.05) for i in (1, 2.4)]))
    for sg in (1, -1): P, t, _ = tube(at(inner.curve([(sg * .048, -.030), (sg * .072, .040), (sg * .066, .110), (sg * .040, .165), (sg * .046, .196)], 22)), np.linspace(.0062, .0040, 22) * k, 8); out.append(Thing(P, t, '#e6dcc0', 'horn', shade=.85, w=.7))
    P, t, _ = tube(at([(-.070, .170), (0, .172), (.070, .170)]), .0036 * k, 8); out.append(Thing(P, t, '#6a4326', 'yoke', shade=.9, w=.6)); out[0].lines += [dict(p=at([(x, .170), (x * .6, -.075)], .016), w=.24, tone=1, free=True, taper=(1, 1)) for x in np.linspace(-.026, .026, 7)]; return out


def pipes(p):
    """Double pipe, one in each hand, from the mouth."""
    m = p.on_head([0, .894, .094]); out = []
    for s in 'LR': h = p.hand(s)['at']; e = m + unit(h - m) * .24 * p.k; P, t, _ = tube(np.linspace(m, e, 14), np.linspace(.0036, .0056, 14) * p.k, 8); out.append(Thing(P, t, '#c79a5a', 'pipe', shade=.9, w=.6))
    return out


# ---------------------------------------------------------------- dress
def pattern(kind, c1, c2, S):
    """Woven patterns by thread: uv = (column length, row from the hem)."""
    a, b = hexa(c1), hexa(c2)
    def f(uv, c, back):
        u, v = uv[:, 0], uv[:, 1]; o = c.copy()
        def put(m, q): o[m] = q
        if 'line' in kind: put((v > .008) & (v < .012), a)
        if 'lines' in kind: put((v > .017) & (v < .020), a)
        if 'band' in kind: put((v > .004) & (v < .026), a)
        if 'wide' in kind: put((v > .004) & (v < .044), a)
        if 'teeth' in kind: w = (u * 42) % 1; put((v > .026) & (v < .026 + .012 * np.minimum(w, 1 - w) * 2), a)
        if 'wave' in kind: w = u * 150; put(abs(v - .018 - .005 * np.sin(w)) < .0018, b); put((v > .029) & (v < .031), a)
        if 'key' in kind: q = (u * 46) % 1; y = (v - .010) / .026; m = (y > 0) & (y < 1); put(m & ((y < .16) | (y > .84) | ((q < .16) & (y < .84)) | ((y > .58) & (y < .74) & (q < .66)) | ((q > .50) & (q < .66) & (y > .30) & (y < .74))), b)
        if 'dots' in kind: q = ((u * 24) % 1 - .5, (v * 24) % 1 - .5); put((q[0] ** 2 + q[1] ** 2 < .010) & (v > .05), a)
        if 'stars' in kind: r = np.floor(v * 15); q = ((u * 15 + r * .5) % 1 - .5, (v * 15) % 1 - .5); an = np.arctan2(q[1], q[0]); d = np.hypot(*q); put((d < .10 + .09 * np.cos(4 * an)) & (v > .05), a)
        if 'zigzag' in kind: w = (u * 26) % 1; put(((v * 26 - np.minimum(w, 1 - w) * 1.2) % 1 < .26), a); 
        if 'check' in kind: put(((np.floor(u * 40) + np.floor(v * 40)) % 2 == 0), a)
        if 'stripe' in kind: put(((u * 30) % 1 < .22), a)
        return o
    return f


WAY = {}


def wear(p, spec, i, seed, below=None, armour=False):
    """One garment, hung and painted. spec: (kind, colour, options)."""
    kind, colour, o = spec[0], spec[1], dict(spec[2]) if len(spec) > 2 else {}; b = p.body; F = cloth.Form(b); sim = {k: o.pop(k) for k in ('settle', 'iters', 'thick', 'stiff', 'drag', 'gravity', 'lead', 'blow', 'arms') if k in o}; look = {k: o.pop(k) for k in ('pat', 'c1', 'c2', 'ink', 'back', 'folds', 'shade', 'belt', 'dark') if k in o}
    key = hashlib.md5(json.dumps([kind, o, sim, p.pose, b.kind, b.tall, seed + i * 13, 'v10', below], sort_keys=True, default=str).encode()).hexdigest()[:16]; path = f'{CACHE}hang-{key}.npz'; make = {'chiton': cloth.chiton, 'skirt': cloth.skirt, 'overfold': cloth.overfold, 'himation': cloth.himation, 'chlamys': cloth.chlamys}[kind]; S = make(F, seed=seed + i * 13, **o)
    if os.path.exists(path): S.X = np.load(path)['X'].astype(float); p.last = key, None
    else:
        arms = sim.pop('arms', kind == 'chlamys'); blow = sim.pop('blow', None); wind = None
        if blow: w = np.array(blow, float); wind = lambda t, P: w * (1 + .35 * np.sin(7 * t + P[..., 1:2] * 9 + P[..., :1] * 5)) * (F.shoulder[1] + .05 - P[..., 1:2]).clip(.05, .5) / .3
        sim.setdefault('thick', .0055 + .0015 * i); cloth.hang(S, cloth.frames(b, p.pose), np.where(~F.hand)[0] if arms else np.where(~F.arm)[0], cloth.anchors(F, S.P), wind=wind, legs=F.limbs() if blow and kind in ('chiton', 'skirt', 'himation') else None, seed=seed, under=WAY.get(below), keep_way=kind in ('chiton', 'overfold'), **sim); np.savez_compressed(path, X=S.X.astype(np.float32)); WAY[key] = S.way or None
    p.key = key; R, N = S.keep.shape; w = S.wave; rng = np.random.default_rng(seed + i); nx = np.roll(w, -1); pv = np.roll(w, 1); valley = np.where((w < pv) & (w <= nx))[0]; ridge = np.where((w > pv) & (w >= nx))[0]; ink = look.get('ink') or mix(colour, '#24120e', .62); L = []; folds = look.get('folds', 1.)
    for c in valley:
        q = S.X[:, c][S.keep[:, c]]; r = rng.integers(0, 5) if not S.belt else 0; e = len(q) - rng.integers(0, 3); L.append(dict(p=q[r:e], w=.50 * folds, ink=ink, gap=.0042, least=6, deep=.012, taper=(.5, .5)))
    for c in ridge[::2]:
        q = S.X[:, c][S.keep[:, c]]; n = len(q); r = rng.integers(0, max(1, n // 2)); e = min(n, r + rng.integers(max(6, n // 5), max(8, n // 2))); L.append(dict(p=q[r:e], w=.28 * folds, ink=mix(colour, '#24120e', .45), gap=.0042, least=6, deep=.010, taper=(.2, .2)))
    if S.belt is not None: L.append(dict(p=np.vstack([S.X[S.belt], S.X[S.belt][:1]]) + [0, .001, 0], w=1.1, ink=look.get('belt') or look.get('c1', '#5a3018'), deep=.03, soft=3, taper=(1, 1)))
    u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S.P[-1], axis=0), axis=1))]; v = np.r_[np.cumsum(S.rest['v'][::-1, 0])[::-1], 0]; uv = np.stack(np.meshgrid(u, v), -1).reshape(-1, 2); pt = pattern(look['pat'], look.get('c1', RED), look.get('c2', WHITE), S) if look.get('pat') else None
    if armour and kind == 'chiton': q = S.P; S.keep = S.keep & ~((q[..., 1] > F.waist - .088 * p.k) & ((abs(q[..., 0]) < F.shoulder[0] * .86) | (q[..., 1] < F.shoulder[1] - .06)))
    if hasattr(S, 'top'):
        # The far half of the shoulder seam would show its inside above the near one.
        fr = (p.R[AT['spine01']] @ np.array([0, 0, 1.]))[2] > 0; a = np.arange(N) / N * 2 * np.pi; S.keep[:3, (np.cos(a) < 0) if fr else (np.cos(a) > 0)] = False
    return Thing(S.X.reshape(-1, 3), S.grid(), colour, kind, uv=uv, paint=pt, lines=L, thread=True, inner=mix(colour, '#24120e', .72), dark=look.get('dark') or (shade_of(colour)), shade=look.get('shade', .76), back=look.get('back') or mix(colour, '#24120e', .30), bias=.007 * i)


def shade_of(c):
    """Colour of the first shading: chalk whites go to a grey blue, the rest to a deeper self."""
    q = hexa(c); return mix(c, '#8f9a98', .55) if q.min() > .70 else q * np.array([.72, .66, .70])


def mix(a, b, t): return hexa(a) * (1 - t) + hexa(b) * t


def limbs(p, colour, pat, arms=True, legs=True):
    """Close-fitting sleeves and trousers, as Persians and Amazons wear them: the skin itself in pattern."""
    W = p.body.S @ p.body.W[:NB]; A = W[:, [i for i, b in enumerate(KEEP) if b.startswith(('upperarm', 'lowerarm'))]].sum(1); H = W[:, [i for i, b in enumerate(KEEP) if b.startswith(('wrist', 'finger'))]].sum(1); G = W[:, [i for i, b in enumerate(KEEP) if b.startswith(('upperleg', 'lowerleg'))]].sum(1); F = W[:, [i for i, b in enumerate(KEEP) if b.startswith(('foot', 'toe'))]].sum(1); m = np.zeros(len(W), bool)
    fa = np.minimum(A - .5, .4 - H); fl = np.minimum(G - .35, .5 - F); t, Xc, Nc, X = clip(FT, np.maximum(fa if arms else -1, fl if legs else -1) * .1, p.X, p.N, p.rest); ids = np.arange(len(X)); c = p.body.joints; uv = np.zeros((len(ids), 2))
    for s in 'LR':
        for a, b in (('upperarm01', 'wrist'), ('upperleg01', 'foot')):
            o, e = c[AT[f'{a}.{s}']], c[AT[f'{b}.{s}']]; ax = unit(e - o); h = (X - o) @ ax; r = X - o - h[:, None] * ax; near = (np.linalg.norm(r, axis=1) < .10) & (h > -.08) & (np.sign(X[:, 0]) == (1 if s == 'L' else -1)) & ((X[:, 1] > .50 * p.k) == (a == 'upperarm01')); f = frame(ax, np.array([0, 0, 1.])); uv[near] = np.c_[np.arctan2(r @ f[:, 1], r @ f[:, 2]) * .042, h][near]
    return Thing(Xc + unit(Nc) * .0024, t, colour, 'limbs', uv=uv, paint=pattern(pat, RED, BLUE, None), shade=.84, w=.9, bias=.0004)


def cuirass(p, colour=WHITE, c1=RED, c2=BLUE, scales=False):
    """Linen corslet with shoulder pieces and flaps."""
    F = cloth.Form(p.body); k = p.k; X = p.rest; W = p.body.S @ p.body.W[:NB]; arm = W[:, cloth.ARM].sum(1); y = X[:, 1]; low = F.waist - .045 * k; top = F.shoulder[1] + .030 * k; neck = np.hypot(X[:, 0] / 1.10, X[:, 2] + .012 * k) - .058 * k; f = np.minimum.reduce([y - low, top - y, (.40 - arm) * .10, np.where(y > F.shoulder[1] - .05 * k, neck, 1), np.where(abs(X[:, 0]) > .30 * k, -1, 1)]); t, Xc, Nc, q = clip(FT, f, p.X, p.N, X); Nc = unit(Nc); uv = np.c_[np.arctan2(q[:, 0], q[:, 2]), (q[:, 1] - low) / k, q[:, 0] / k]; hi_ = (F.shoulder[1] - low) / k
    def f(uv, c, b):
        a, v, x = uv[:, 0], uv[:, 1], abs(uv[:, 2]); o = c.copy(); z = (a * 8 / np.pi) % 1; band = (v > .012) & (v < .046); o[band & (abs((v - .012) / .034 - np.minimum(z, 1 - z) * 2) < .26)] = hexa(c2)
        for h in (.004, .050): o[(v > h) & (v < h + .0055)] = hexa(c1)
        if scales: s_ = ((a * 22 / np.pi + np.floor(v * 58) * .5) % 1 - .5, (v * 58) % 1); m = (v > .062) & (v < hi_ - .055) & (abs(np.hypot(*s_) - .62) < .16); o[m] = hexa(c1)
        front = abs(a) < np.pi / 2; yoke = np.where(front, hi_ - .062, hi_ - .075); strap = front & (x > .032) & (x < .088) & (v > hi_ - .105); edge = np.where(front, np.minimum(abs(x - .032), abs(x - .088)) * strap, 1) < .0035; o[strap & edge] = hexa(c1); o[strap & (abs(v - hi_ + .105) < .006)] = hexa(c1); r = np.hypot(x - .060, v - hi_ + .088); o[strap & (r < .012)] = hexa(OCHRE); o[strap & (abs(r - .012) < .0022)] = hexa(BLACK); o[~front & (abs(v - yoke) < .0035)] = hexa(c1); return o
    out = [Thing(Xc + Nc * .0125 * k, t, colour, 'corslet', uv=uv, paint=f, shade=.80, dark=shade_of(colour), bias=.012, lines=[])]
    # Two rows of flaps, hung like a short stiff skirt and cut into strips.
    for j, (hem, seed) in enumerate(((F.waist / k - .125, 71), (F.waist / k - .105, 72))):
        S = cloth.skirt(F, hem=hem, top=(low + .008 * k) / k, count=9, cols=160, amp=.0015, flare=.016 + .004 * j, seed=seed); key = hashlib.md5(json.dumps(['flap3', p.pose, p.body.kind, j, k], sort_keys=True, default=str).encode()).hexdigest()[:16]; path = f'{CACHE}hang-{key}.npz'
        if os.path.exists(path): S.X = np.load(path)['X'].astype(float)
        else: cloth.hang(S, cloth.frames(p.body, p.pose), np.where(~F.arm)[0], cloth.anchors(F, S.P), settle=22, thick=.010 + .003 * j, stiff=.8); np.savez_compressed(path, X=S.X.astype(np.float32))
        R, N = S.keep.shape; col = np.arange(N); U = np.stack(np.meshgrid((col + 4 * j) / 8, np.linspace(0, 1, R)), -1).reshape(-1, 2); L = [dict(p=S.X[1:, c], w=.45, tone=1, deep=.012) for c in range((8 - 4 * j) % 8, N, 8)]; out.append(Thing(S.X.reshape(-1, 3), S.grid(), colour, 'flaps', uv=U, lines=L, shade=.82, bias=.010 + .0015 * j, paint=lambda uv, c, b: np.where((uv[:, 1:] > .84), hexa(c1), np.where((abs((uv[:, :1] % 1) - .5) < .10) & (uv[:, 1:] > .2) & (uv[:, 1:] < .7), hexa(c2), c)), back=BROWN))
    return out


def greaves(p, colour=OCHRE):
    W = p.body.S @ p.body.W[:NB]; G = W[:, [i for i, b in enumerate(KEEP) if b.startswith('lowerleg')]].sum(1); y = p.rest[:, 1]; k = p.k; z = p.rest[:, 2]; t, Xc, Nc = clip(FT, np.minimum.reduce([.312 * k + .25 * (z - .02) - y, y - .060 * k - .25 * (z - .01), (G + 1. * (y > .10 * k) * (y < .30 * k) - .5) * .1]), p.X, p.N); return Thing(Xc + unit(Nc) * .0042, t, colour, 'greaves', shade=.72, gloss=.2, w=.9, bias=.0004, lines=[dict(p=inner.on_skin(LAID[n], p.X, FT) + p.N[FT[LAID[n]['tri'], 0]] * .005, w=.45, tone=.4, deep=.006) for n in LAID if n.split('.')[0] in ('shin', 'calf-in', 'calf-out')])


def shoes(p, colour='#5b3420', high=.0):
    W = p.body.S @ p.body.W[:NB]; F = W[:, [i for i, b in enumerate(KEEP) if b.startswith(('foot', 'toe'))]].sum(1); y = p.rest[:, 1]; f = np.maximum((F - .5) * .05, .050 * p.k - y) if not high else high * p.k - y
    t, Xc, Nc = clip(FT, np.where(y < .4, f, -1), p.X, p.N); return Thing(Xc + unit(Nc) * .0026, t, colour, 'shoes', shade=.85, w=.9, bias=.0004)


def sandals(p):
    out = []; b = p.body
    for s in 'LR':
        a, t_ = p.pos[AT[f'foot.{s}']], p.pos[AT[f'toe1-1.{s}']]; tr = cKDTree(p.X); f = unit(t_ - a); up = p.R[AT[f'foot.{s}']] @ np.array([0, 1., 0]); sd = np.cross(up, f)
        for c, d in ((a + f * .012, up), (a * .5 + t_ * .5, up), (a - up * .004, f)):
            q = []
            for w in np.linspace(-2.2, 2.2, 22): g = c + (np.cos(w) * d + np.sin(w) * sd) * .045; j = tr.query(c + (np.cos(w) * d + np.sin(w) * sd) * .020)[1]; q.append(p.X[j] + p.N[j] * .0015)
            out.append(dict(p=np.array(q), w=.55, ink='#6a2f1c', deep=.006, soft=2.5))
    return out


def _frame(p, s, face):
    """Middle of a shield on this arm, its face, right and up."""
    k = p.k; el, wr = p.pos[AT[f'lowerarm01.{s}']], p.pos[AT[f'wrist.{s}']]; n = dir_(*face); c = el * .5 + wr * .5 + n * .020 * k; up = unit(np.array([0, 1., 0]) - n * n[1]); return c, n, np.cross(up, n), up


def panel(p, shape, s='L', face=(0, 40), colour=OCHRE, paint=None, bulge=.03, back='#8a5a38', size=1., turn=0, lines=(), name='shield', grid=26):
    """A light shield of any outline: shape(u, v) > 0 inside, u and v in -1..1 of the size given."""
    c, n, right, up = _frame(p, s, face); w, h, f = shape; k = p.k * size; g = np.linspace(-1, 1, grid * 2 + 1); U, V = np.meshgrid(g, g); uv = np.c_[U.ravel(), V.ravel()]; ca, sa = np.cos(np.radians(turn)), np.sin(np.radians(turn)); i = np.arange(len(uv)).reshape(U.shape); T = tris(np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)); x, y = uv[:, 0] * w * k, uv[:, 1] * h * k; P = c + np.outer(x * ca - y * sa, right) + np.outer(x * sa + y * ca, up) + np.outer(bulge * k * (1 - (uv ** 2).sum(1) / 2), n); t, P, uv = clip(T, f(uv[:, 0], uv[:, 1]), P, uv); return [Thing(P, t, colour, name, uv=uv, paint=paint, back=back, shade=.85)]


def pelta(p, s='L', face=(0, 40), colour=OCHRE, dev=RED, device='star', turn=0):
    """The crescent shield of Amazons, Thracians and Scythians."""
    f = lambda u, v: np.minimum(1 - np.hypot(u, v), np.hypot(u, v - .95) - .62); return panel(p, (.20, .17, f), s, face, colour, lambda uv, c, b: np.where(b[:, None], c, np.where((f(uv[:, 0], uv[:, 1]) < .10)[:, None], hexa(dev), np.where((sign(device, np.c_[uv[:, 0] * 1.9, (uv[:, 1] + .38) * 1.9]) * ((abs(uv[:, 0]) < .5) & (abs(uv[:, 1] + .38) < .5)))[:, None] > .5, hexa(dev), c))), turn=turn)


def gerrhon(p, s='L', face=(0, 40), colour='#cf9a3f', turn=0):
    """Persian shield of rods and hide."""
    f = lambda u, v: np.minimum(1 - abs(u), 1 - abs(v) - .12 * u ** 2)
    def pt(uv, c, b): u, v = uv[:, 0], uv[:, 1]; o = c.copy(); o[(u * 7) % 1 < .13] = hexa('#8a5a30'); z = (v * 5) % 1; o[abs((u + 1) / 2 - np.minimum(z, 1 - z) * 2) < .13] = hexa(RED); o[(abs(u) > .88) | (abs(v) > .93)] = hexa(BLUE); return o
    return panel(p, (.135, .30, f), s, face, colour, pt, bulge=.05, turn=turn)


def axe(p, s='R', length=.66, grip=.30, double=False, flip=1):
    h = p.hand(s); a = h['thumb'] * flip; L = length * p.k; o = h['at'] - a * L * grip; e = o + a * L; side = unit(np.cross(a, [0, 0, 1.])); k = p.k; P, t, _ = tube(np.linspace(o, e, 16), .0044 * k, 8); out = [Thing(P, t, '#7a4d2b', 'shaft', shade=.9, w=.6)]; q = inner.curve([(-.012, 0), (-.030, .030), (-.052, .078), (-.010, .088), (.030, .076), (.020, .030), (.012, 0), (-.012, 0)], 36) * k; A = np.stack([a, side, np.cross(a, side)], 1); V, f = plate(q, e - a * .035 * k, A); out.append(Thing(V, f, '#b9b3a2', 'axe', shade=1, w=.7))
    if double: V, f = plate(q * [1, -1], e - a * .035 * k, A); out.append(Thing(V, f, '#b9b3a2', 'axe', shade=1, w=.7))
    else: V, f = plate(np.array([(-.008, 0), (0, -.060), (.008, 0)]) * k, e - a * .035 * k, A); out.append(Thing(V, f, '#b9b3a2', 'spike', shade=1, w=.7))
    return out


def ploughshare(p):
    """Echetlos fought with the stilt of a plough."""
    a, b = p.hand('R')['at'], p.hand('L')['at']; d = unit(b - a); u = np.linspace(-.35, 1, 24); L = .62 * p.k; q = a + d * (u[:, None] * L); q[:, 1] += .10 * np.maximum(u - .45, 0) ** 1.5 * 0; P, t, _ = tube(q, .0085 * p.k, 8); e = q[-1]; side = np.array([d[1], -d[0], 0]); V, f = plate(inner.curve([(0, .010), (.05, .024), (.13, .070), (.215, .160), (.170, .060), (.09, -.010), (0, -.012), (0, .010)], 40) * p.k, e - d * .02, np.stack([d, side, np.cross(d, side)], 1)); return [Thing(P, t, '#8a5a30', 'stilt', shade=.9, w=.7), Thing(V, f, '#8a5a30', 'share', shade=1, w=.8)]


def baldric(p, colour='#6a2f1c', scabbard=True):
    """Sword belt over the right shoulder, scabbard at the left hip."""
    b = p.body; tr = cKDTree(p.rest); k = p.k; a = np.linspace(0, 2 * np.pi, 60); C0 = np.array([0, .705, .0]) * k; F = cloth.Form(b); s0 = np.array([-F.shoulder[0] * .52, F.shoulder[1] + .02 * k, 0]); e0 = np.array([F.shoulder[0] * .62, F.waist - .03 * k, .02]); ax = unit(s0 - e0); q = []
    for t in np.linspace(0, 1, 26): g = s0 * (1 - t) + e0 * t + np.array([0, 0, .16 * k]); j = tr.query(g)[1]; q.append(p.X[j] + p.N[j] * .017 * k)
    q = smooth_line(np.array(q), 2); g = unit(np.cross(np.gradient(q, axis=0), p.R[AT['spine02']] @ np.array([0, 0, 1.]))); w = .0062 * k; P = np.vstack([q - g * w, q + g * w]); i = np.arange(len(q) - 1); f = np.stack([i, i + 1, i + 1 + len(q), i + len(q)], 1); out = [Thing(P, tris(f), colour, 'baldric', shade=1, w=.6, bias=.022)]
    if scabbard: H = p.R[AT['spine05']]; c = q[-1] + H @ np.array([.012, 0, .0]) * k; d = unit(H @ np.array([-.10, -.55, -.62])); up = unit(np.cross(d, [0, 0, 1.])); V, f = plate(np.array([(-.11, .008), (-.115, .015), (-.125, .008), (-.125, -.008), (-.115, -.015), (-.11, -.008), (-.02, -.008), (-.015, -.020), (.0, -.020), (.0, -.0125), (.27, -.0125), (.30, -.022), (.315, 0), (.30, .022), (.27, .0125), (0, .0125), (0, .020), (-.015, .020), (-.02, .008)]) * k, c, np.stack([d, up, np.cross(d, up)], 1)); out.append(Thing(V, f, '#7a4d2b', 'scabbard', shade=1, w=.7, bias=.02))
    return out


def wings(p, colour='#efe3cb', c2=BLUE, c3=RED, span=.62, lift=35, back=False):
    """Two wings from the shoulder blades, feather by feather."""
    out = []; T = p.R[AT['spine02']]; o0 = p.pos[AT['spine02']]; k = p.k * span / .62
    for s in (1, -1):
        root = o0 + T @ np.array([s * .045, .06, -.075]) * p.k; ax = unit(T @ np.array([s * .55, 0, -.85])); ax = unit(np.array([ax[0], 0, ax[2] * .35])); 
        if abs(ax[0]) < .45: ax = unit(np.array([-(np.sign((T @ np.array([0, 0, 1.]))[0]) or 1) * 1., 0, .15 * s]))
        l = np.radians(lift + (12 if s < 0 else 0)); X = unit(ax * np.cos(l) + np.array([0, np.sin(l), 0])); Y = unit(np.array([0, 1., 0]) - X * X[1]); A = np.stack([X, Y, np.cross(X, Y)], 1)
        sh = inner.curve([(0, 0), (.06, .09), (.20, .135), (.36, .10), (.52, .02), (.66, -.13), (.62, -.16), (.50, -.17), (.38, -.20), (.26, -.21), (.15, -.17), (.05, -.09), (0, 0)], 90) * k; V, f = plate(sh, root, A); lead = lambda t: np.array([np.interp(t, [0, .25, .5, .75, 1], [.02, .13, .27, .42, .56]), np.interp(t, [0, .25, .5, .75, 1], [.02, .085, .085, .035, -.04])]); L = []
        at = lambda q: root + np.asarray(q) * k @ A[:, :2].T + A[:, 2] * .004 * (1 if A[2, 2] > 0 else -1)
        for t in np.linspace(.04, 1, 15): a = lead(t); e = np.array([np.interp(t, [0, .3, .6, 1], [.05, .24, .44, .655]), np.interp(t, [0, .3, .6, 1], [-.085, -.205, -.180, -.135])]); L.append(dict(p=at(np.linspace(a, e, 10)), w=.45, tone=1, free='always' if False else True, deep=.05, taper=(1, .6)))
        L.append(dict(p=at([lead(t) - [.0, .012] for t in np.linspace(0, 1, 24)]), w=.6, tone=1, deep=.05)); 
        for u, row in ((.30, 20), (.55, 17)): L += [dict(p=at([(lead(t) * (1 - u) + np.array([np.interp(t, [0, .3, .6, 1], [.05, .24, .44, .655]), np.interp(t, [0, .3, .6, 1], [-.085, -.205, -.180, -.135])]) * u) + np.array([.010 * np.cos(w), -.014 * np.sin(w)]) for w in np.linspace(0, np.pi, 7)]), w=.4, tone=1, deep=.05) for t in np.linspace(.05, .98, row)]
        uv = (np.vstack([V[:len(V) // 2], V[len(V) // 2:]]) - root) @ A[:, :2] / k
        out.append(Thing(V, f, colour, 'wing', uv=uv, paint=lambda uv, c, b: np.where((uv[:, 1:] > np.interp(uv[:, 0], [0, .13, .27, .42, .56], [-.015, .040, .035, -.02, -.09])[:, None]), hexa(c2), np.where((uv[:, 1:] > np.interp(uv[:, 0], [0, .13, .27, .42, .6], [-.045, -.02, -.03, -.075, -.115])[:, None]), hexa(c3), c)), shade=1, lines=L, w=.9))
    return out


def aegis(p, colour='#5f7f57', long=False):
    """Athena's goatskin: scales, a gorgon's head, snakes along the hem."""
    F = cloth.Form(p.body); k = p.k; X = p.rest; W = p.body.S @ p.body.W[:NB]; arm = W[:, cloth.ARM].sum(1); r = np.hypot(X[:, 0] / 1.15, X[:, 2] * .9); low = F.waist + .035 * k - (0 if not long else .10 * k); f = np.minimum.reduce([X[:, 1] - low - .5 * abs(X[:, 0]) * .8, F.shoulder[1] + .035 * k - X[:, 1], (.75 - arm) * .1, np.where(X[:, 1] > F.shoulder[1] - .06 * k, np.hypot(X[:, 0] / 1.1, X[:, 2] + .012 * k) - .060 * k, 1)]); t, Xc, Nc, q, fc = clip(FT, f, p.X, p.N, X, f); Nc = unit(Nc); uv = np.c_[q[:, 0], q[:, 1]] / k; c0 = (F.waist / k + .115)
    def pt(uv, c, b):
        u, v = uv[:, 0], uv[:, 1]; o = c.copy(); row = np.floor(v * 60); s = ((u * 60 + row * .5) % 1 - .5, (v * 60) % 1); o[abs(np.hypot(*s) - .60) < .14] = hexa(OCHRE); m = np.hypot(u, v - c0) < .050; g = sign('gorgon', np.c_[u, v - c0] / .058); o[(g > .5) & (np.hypot(u, v - c0) < .058)] = hexa(WHITE); return o
    out = [Thing(Xc + Nc * .017 * k, t, colour, 'aegis', uv=uv, paint=pt, shade=.85, bias=.016)]
    e = np.sort(np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, n = np.unique(e, axis=0, return_counts=True); rim = np.unique(u[n == 1]); rim = rim[q[rim, 1] < F.shoulder[1] - .02 * k]; last = []
    for i in rim[np.argsort(-q[rim, 1])]:
        if all(np.linalg.norm(q[i] - q[j]) > .040 * k for j in last): last.append(i)
    for n_, i in enumerate(last): o = Xc[i] + Nc[i] * .018 * k; d = unit(np.array([np.sign(q[i, 0]) * .5 + .1, -1, .1])); sd = np.cross(d, [0, 0, 1.]); w = np.linspace(0, 1, 14); P, t2, _ = tube([o + d * u * .050 * k + sd * np.sin(u * 7 + n_) * .011 * k for u in w], np.interp(w, [0, .8, 1], [.0034, .0034, .0052]) * k, 6); out.append(Thing(P, t2, OCHRE, 'snake', shade=1, w=.5, bias=.02))
    return out


def lionskin(p, colour='#c98f45'):
    """The lion's mask as a hood, its paws knotted on the breast."""
    X, H = REG['X'], REG['hair']; k = p.hs; x, y, z = X.T; f = np.where(REG['face'] & (H < 0), np.maximum(H + .004, np.minimum(abs(x) - .036, .030 - abs(z - .030))), np.where(y > .885, .02, -.02 + (y - .845) * .5)); f = np.minimum(f, np.where((z > .035) & (y < .93), .036 - z, 1)); t, Xc, Nc, q = clip(FT, f, p.X, p.N, X); Nc = unit(Nc); rng = np.random.default_rng(4); d = .013 + .004 * np.sin(q[:, 1] * 300 + q[:, 0] * 200); hood = Thing(Xc + Nc * d[:, None] * k, t, colour, 'lionskin', shade=.82, bias=.003); tr = cKDTree(q); 
    for i in range(46): g = np.array([rng.uniform(-.055, .055), rng.uniform(.875, .985), rng.uniform(-.06, .05)]); j = tr.query(g)[1]; a = [hood.P[tr.query(q[j] + [0, -.016 * u, -.004 * u])[1]] + Nc[j] * .001 for u in np.linspace(0, 1, 5)]; hood.lines.append(dict(p=np.array(a), w=.35, ink='#7a4a24', deep=.008))
    out = [hood]
    for s in (1, -1):
        ear = [p.on_head(v) for v in [(s * .034, .990, .020), (s * .058, 1.022, .012), (s * .062, .992, .0)]]; V = np.array(ear); out.append(Thing(np.vstack([V, V]), np.array([[0, 1, 2], [5, 4, 3]]), colour, 'ear', shade=1, bias=.004)); out.append(Thing(*lathe(np.array([(.001, 0), (.006, .004), (.006, .008), (.001, .011)]) * k, 12, p.on_head([s * .024, .992, .080]), p.R[AT['head']] @ np.array([s * .3, .5, .8]))[:2], '#1c1210', 'eye', shade=1, w=.4, bias=.004))
        for a in (.008, .016, .024): tp = p.on_head([(s * a, .984, .099), (s * a + .003, .984, .099), (s * (a + .0015), .974, .1005)]); out.append(Thing(np.vstack([tp, tp]), np.array([[0, 1, 2], [5, 4, 3]]), '#f0e7d2', 'tooth', shade=1, w=.35, bias=.006))
    return out


def grown(p, ears=True, tail=True, colour='#33201a'):
    """Horse's ears and tail of a satyr."""
    out = []
    if ears:
        for s in (1, -1): a, b, c = p.on_head([(s * .044, .938, .020), (s * .070, .972, .006), (s * .048, .916, .012)]); V = np.array([a, (a + b) / 2 + [0, .006, 0], b, (b + c) / 2, c]); out.append(Thing(np.vstack([V, V]), np.vstack([[[0, 1, 4], [1, 2, 3], [1, 3, 4]], np.array([[4, 1, 0], [3, 2, 1], [4, 3, 1]]) + 5]), YOUTH, 'ear', shade=1, bias=.004, w=.8))
    if tail: import horse as H_; o = p.pos[AT['spine05']] + p.R[AT['root']] @ np.array([0, .01, -.10]) * p.k; bk = p.R[AT['root']] @ np.array([0, 0, -1.]); s = np.sign(bk[0]) or 1; q = [o + np.array([s * (.10 * np.sin(u * 1.5) + .05 * u), .03 * np.sin(u * 3) - .30 * u ** 1.6, 0]) * p.k for u in np.linspace(0, 1, 18)]; out.append(H_._lock(q, np.interp(np.linspace(0, 1, 18), [0, .3, .8, 1], [.010, .026, .022, .002]) * p.k, colour, 3))
    return out


def crown(p, colour='#cf9a3f'):
    q = [p.on_head([.056 * np.sin(a), .975 + .012 * np.cos(a), .030 + .068 * np.cos(a)]) for a in np.linspace(-np.pi, np.pi, 50)]; up = p.R[AT['head']] @ np.array([0, 1., 0]); h = np.array([.012 + .014 * (i % 5 == 2) for i in range(50)]) * p.hs; V = np.vstack([q, np.array(q) + up * h[:, None]]); i = np.arange(49); return [Thing(V, tris(np.stack([i, i + 1, i + 51, i + 50], 1)), colour, 'crown', shade=1, w=.6, bias=.004)]


def moved(things, shift, R=None):
    for t in things:
        f = (lambda q: np.asarray(q, float) @ R.T + shift) if R is not None else (lambda q: np.asarray(q, float) + shift); t.P = f(t.P)
        for l in t.lines: l['p'] = f(l['p'])
        for l in t.fills:
            for k in ('poly', 'at', 'clip'):
                if k in l: l[k] = f(l[k])
    return things


# ---------------------------------------------------------------- the whole figure
def figure(kind='man', pose={}, dress=(), hair_=None, beard_=None, head=None, gear=(), skin=None, armour=None, trousers=None, sleeves=None, feet=None, seed=0, gaze=0, tint='#33201a', band=None, lips=True, greave=None, hide=(), bare=False):
    pose = dict(pose); ang = lambda v: (float(np.degrees(np.arctan2(v[1], v[0]))), float(np.degrees(np.arcsin(np.clip(v[2], -1, 1))))); names = [g[0] for g in gear]
    for g in gear:
        o = g[1] if len(g) > 1 else {}; s_ = o.get('s', 'L' if g[0] in ('shield', 'pelta', 'gerrhon', 'bow', 'lyre') else 'R')
        if g[0] in ('shield', 'pelta', 'gerrhon') and 'face' in o:  # the forearm lies along the shield
            n = dir_(*o['face']); f = dir_(*pose.get(f'fa{s_}', (60, 0))); f = unit(f - n * (f @ n)); pose[f'fa{s_}'] = ang(f); pose[f'palm{s_}'] = ang(-n); pose[f'fingers{s_}'] = 'fist'; pose.pop(f'grip{s_}', None)
        if g[0] in ('spear', 'staff') and o.get('aim'): pose[f'grip{s_}'] = tuple(o['aim'])
    if kind in ('man', 'youth', 'elder', 'boy', 'woman', 'girl') and not any(d[0] in ('chiton', 'skirt', 'himation') for d in dress) and armour is None and not bare: dress = [('skirt', WHITE, dict(hem=.41, top=.560, count=9, cols=120, amp=.004, flare=.006)), *dress]
    p = Posed(kind, pose); skin = skin or {'man': MAN, 'youth': YOUTH, 'elder': MAN, 'boy': YOUTH, 'woman': WOMAN, 'girl': WOMAN}[kind]; female = kind in ('woman', 'girl'); shut = head and head[0] == 'corinthian' and not head[1].get('up')
    hide = set(hide) | ({'ribs', 'belly1', 'belly2', 'belly-side', 'serratus1', 'serratus2', 'biceps', 'thigh', 'thigh-front', 'shin', 'calf-back', 'blade-top', 'midline', 'loin', 'shoulder', 'nipple'} if female or kind == 'boy' else set())
    L, profile = figure_lines(p, hide=hide | ({'mouth', 'lip-under', 'wing', 'nostril', 'brow'} if shut else set()) | ({'ear', 'ear-in'} if hair_ in ('sakkos', 'loose', 'long') else set()) | ({'jaw', 'throat'} if female or beard_ or kind == 'boy' else set()))
    if feet == 'sandals': L += sandals(p)
    part = np.zeros(len(FT), int); W = p.body.S @ p.body.W[:NB]; top = W.argmax(1)
    for i, b in enumerate(KEEP):
        if b.startswith('finger'): part[(top[FT] == i).any(1)] = int(b[6]) + (10 if b.endswith('R') else 0)
    body = Thing(p.X, FT, skin, 'skin', lines=L, shade=.84 if not female else .90, part=part); body.fills = eyes(p, gaze)
    if lips and not shut:
        if not profile: q = [inner.on_skin(LAID['mouth'], p.X, FT), inner.on_skin(LAID['lip-under'], p.X, FT)]; body.lines.insert(0, dict(p=q[0] * .55 + inner.curve(q[1], len(q[0])) * .45, w=.75, ink='#a8432f', alpha=.8, deep=.006, soft=2))
        if female and not profile: pass
    out = [body]
    if trousers or sleeves:
        c, pat = trousers or sleeves; out.append(limbs(p, c, pat, arms=bool(sleeves), legs=bool(trousers)))
    if greave: out.append(greaves(p, greave))
    if feet and feet != 'sandals': out.append(shoes(p, feet if isinstance(feet, str) and feet.startswith('#') else '#5b3420', .14 if feet == 'boots' else 0))
    p.key = None
    for i, d in enumerate(dress): out.append(wear(p, d, i, seed, p.key, armour is not None))
    if armour is not None: out += cuirass(p, **(armour if isinstance(armour, dict) else {}))
    if head: out += helmet(p, head[0], **head[1])
    if hair_ and not shut and not any(g[0] == 'lionskin' for g in gear): out += hair(p, hair_, tint, band, seed) if not (head and head[0] in ('attic', 'tiara')) else []
    if beard_ and not shut: out += beard(p, beard_ if isinstance(beard_, float) else .022, tint, seed)
    from hold import GEAR
    F = dict(GEAR, pelta=pelta, gerrhon=gerrhon, axe=axe, ploughshare=ploughshare, baldric=baldric, wings=wings, aegis=aegis, lionskin=lionskin, grown=grown, crown=crown, shield=shield, spear=spear, sword=sword, staff=staff, club=club, bow=bow, held=held, lyre=lyre, pipes=pipes)
    for g in gear: out += F[g[0]](p, **(g[1] if len(g) > 1 else {})) if not callable(g[0]) else g[0](p, **(g[1] if len(g) > 1 else {}))
    return out, p


def mounted(rider, ride='canter', right=True, coat='bay', mount=None, size=1.):
    """A rider and his horse as one form. The rider holds the reins in his left hand; no saddle, no stirrups."""
    import horse as H_
    hs, h = H_.horse(ride, right, coat, size, **(mount or {})); th, p = figure(**rider); c = p.pos[AT['root']] + p.R[AT['root']] @ np.array([0, -.045, 0]) * p.k; moved(th, h.seat() - c); p.pos = p.pos + (h.seat() - c); r = H_.reins(h, p.hand('L')['at']); P, t, _ = tube(r, .0021, 6); hs.append(Thing(P, t, RED, 'rein', shade=1, w=.35)); return hs + th, p


def chariot(driver=None, ride='canter', right=True, coats=('bay', 'white', 'chestnut', 'black'), size=1., car='#a63a26', second=None, wheel='#cf9a3f'):
    """Two or four horses abreast with a light car of bent wood: rail, floor, wheel of four spokes."""
    import horse as H_
    n = len(coats); out = []; hs = []; s = 1 if right else -1
    for i in range(n):
        g = [ride, 'canter', 'prance', 'canter'][i % 4] if n > 2 else ride; q = dict(H_.H[g]); q['pitch'] += (i % 2) * 3; q['neck'] = (q['neck'][0] + (4, -6, 6, -3)[i % 4], q['neck'][1]); q['head'] += (0, 6, -5, 3)[i % 4]; t, h = H_.horse(q, right, coats[i], size, at=(s * .055 * i, .0, -.17 * i), seed=i); out += t; hs.append(h)
    ax = np.array([-s * .92, 0, -.085 * (n - 1)]); R = .175; fl = R + .035; wood = lambda q, r=.0065, c=car: out.append(Thing(*tube(q, r, 8)[:2], c, 'car', shade=.9, w=.7))
    for z in (.17, -.17):
        t = np.linspace(0, 2 * np.pi, 49); out.append(Thing(*tube([ax + np.array([R * np.cos(a), R + R * np.sin(a) * 1., z]) for a in t], .0085, 8)[:2], wheel, 'wheel', shade=.9, w=.8)); [wood([ax + np.array([R * np.cos(a), R + R * np.sin(a), z]), ax + np.array([-R * np.cos(a), R - R * np.sin(a), z])], .0055, wheel) for a in (.4, .4 + np.pi / 2)]; out.append(Thing(*lathe(np.array([(.001, -.03), (.020, -.02), (.020, .02), (.001, .03)]), 16, ax + np.array([0, R, z]), (0, 0, 1))[:2], wheel, 'hub', shade=.9, w=.8))
    P, t = box((.40, .02, .30), ax + np.array([s * .02, fl, 0])); out.append(Thing(P, t, '#8a5a30', 'floor', shade=.9))
    for z in (.145, -.145): wood(inner.curve([ax + [s * -.17, fl, z], ax + [s * -.16, fl + .20, z], ax + [s * -.02, fl + .34, z], ax + [s * .17, fl + .40, z * .8], ax + [s * .22, fl + .20, z * .8], ax + [s * .22, fl, z * .8]], 40), .0075)
    q = np.vstack([ax + [s * .215, fl + .38, .115], ax + [s * .24, fl + .39, 0], ax + [s * .215, fl + .38, -.115]]); wood(inner.curve(q, 16), .0075); g = np.array([[ax + np.array([s * (.215 + .02 * (1 - (z / .115) ** 2)), y, z]) for z in np.linspace(.115, -.115, 9)] for y in np.linspace(fl, fl + .38, 8)]); i = np.arange(72).reshape(8, 9); out.append(Thing(g.reshape(-1, 3), tris(np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)), car, 'breast', shade=.85, back='#8a5a30')); wood(inner.curve([ax + [s * .2, fl, 0], ax + [s * .45, fl + .02, 0], ax + [s * .80, .50, 0], ax + [s * 1.12, .72, 0]], 30), .009, '#8a5a30')
    who = [d for d in (driver, second) if d]; ps = []
    for j, d in enumerate(who):
        th, p = figure(**d); f = min(p.X[:, 1]); mid = np.array([p.pos[AT['root']][0], f, p.pos[AT['root']][2]]); sh = ax + [s * (.05 - .20 * j), fl + .012, .05 - .10 * j] - mid; moved(th, sh); p.pos = p.pos + sh; out += th; ps.append(p)
    if who and driver:
        for i, h in enumerate(hs): r = H_.reins(h, ps[0].hand('LR'[i % 2])['at'], sag=.02); P, t, _ = tube(r, .0019, 6); out.append(Thing(P, t, '#6a2f1c', 'rein', shade=1, w=.3))
    return out, ps


def centaur(man, ride='gallop', right=True, coat='bay', size=1.0):
    """Man to the hips, then a horse; no hips are drawn, the fur begins at the waist."""
    import horse as H_
    hs, h = H_.horse(ride, right, coat, size * 1.02, mane='none', bridle=None); b = hs[0]; neck = H_.HW[:, 2:5].sum(1); f = .40 - neck - .8 * smooth(.32, .60, H_.HP[:, 2]) * (H_.HP[:, 1] > .95); t, P, uv = clip(H_.HT[~((H_.HP[:, 2] < -.690) & (H_.HP[:, 1] < .955))[H_.HT].any(1)], f, h.P, b.uv); b.P, b.T, b.uv = P, t, uv; b.lines = [l for l in b.lines if l.get('free') is None and l['p'][:, 1].max() < h.on(1, [0, 1.12, .2])[0][1]]; b.fills = []; keep = [x for x in hs if x.name in ('horse',) or (x.name == 'lock' and x.P[:, 0].mean() * (1 if right else -1) < h.on(1, [0, 1, 0])[0][0] * (1 if right else -1) - .1)]
    th, p = figure(**{'hide': {'groin', 'thigh', 'thigh-front', 'knee', 'shin', 'calf-back', 'calf-in', 'calf-out', 'loin', 'ankle', 'kneecap'}, 'dress': [], **man, 'bare': True}); s = th[0]; k = p.k; f2 = p.rest[:, 1] - .575 * k + .35 * p.rest[:, 2]; t, P, N2 = clip(FT, f2, p.X, p.N); s.P, s.T, s.part = P, t, None; s.lines = [l for l in s.lines if True]; hip = p.pos[AT['spine05']] + p.R[AT['root']] @ np.array([0, .055, 0]) * k; tgt = h.on(1, [0, 1.055, .235])[0]; moved(th, tgt - hip); p.pos = p.pos + (tgt - hip); low = tgt[1] - .06
    s.lines = [l for l in s.lines if l['p'][:, 1].min() > low]; b.mate = s.mate = 'centaur'; return keep + th, p
