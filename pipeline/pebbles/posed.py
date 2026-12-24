"""People, horses and wings of the best floors, from the wall painters' posed figures.

pipeline/mural (branch murals) poses a body, hangs its dress and gives the lines
a painter would draw on it. Here the same forms are cut down to what a layer of
pebbles can say: one kind of stone for each surface, a greyer stone where it
turns from the light, and single rows of thin dark pebbles for folds, muscles,
faces and wherever one limb passes before another (Olynthos and Sikyon: Dunbabin,
Mosaics of the Greek and Roman World, 1999, 5-14). Compositions are our own.
"""
import os, sys
from pathlib import Path
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter
from lay import KINDS, NAMES, R, circle

HERE = Path(__file__).resolve().parent
for p in (HERE.parent / 'mural', Path('/Volumes/Loadstar/Code/athens-work/ground/pipeline/mural')):
    if p.exists():
        sys.path.append(str(p)); break
import draw, cast, figure as FG, horse as HS  # noqa: E402
from body import AT, normals, rot, unit      # noqa: E402
from raster import raster, take              # noqa: E402

lab = lambda c: cv2.cvtColor(np.asarray(c, np.float32).reshape(1, -1, 3), cv2.COLOR_RGB2LAB)[0]
STONE = [k for k in ('white', 'red', 'ochre', 'grey', 'tan', 'line')]
MEAN = lab([[np.mean([int(c[i:i + 2], 16) for c in KINDS[k]]) / 255 for i in (1, 3, 5)] for k in STONE])
# The painter's dear colours have no stone of their own.
SWAP = {FG.BLUE: 'grey', FG.GREEN: 'grey', FG.WINE: 'red', FG.BLACK: 'line', FG.ROSE: 'red'}
SWAPS = lab([draw.hexa(c) for c in SWAP]), [STONE.index(k) for k in SWAP.values()]


def kinds_of(c):
    q = lab(c); a = np.linalg.norm(q[:, None] - MEAN[None], axis=2); b = np.linalg.norm(q[:, None] - SWAPS[0][None], axis=2); k = a.argmin(1); j = b.argmin(1)
    return np.where(b.min(1) < 9, np.array(SWAPS[1])[j], k)


def lay_figure(d, things, at, H, flip=False, turn=0., hair='ochre', skin='white', size=.0088, line=.0056, gap=.017, tilt=4, tone=(.10, -.22), fine=(), swap={}, share=1.):
    """at: where the point under the feet falls in the drawing; H: height of a standing man in metres."""
    k = R * H * 2; things = [t for t in things if len(t.T)]; tl = rot((1, 0, 0), tilt); P, T, own, n = [], [], [], 0
    for i, t in enumerate(things):
        P.append(t.P @ tl.T + [0, 0, t.bias]); T.append(t.T + n); own.append(np.full(len(t.T), i)); n += len(t.P)
    P, T, own = np.vstack(P), np.vstack(T), np.concatenate(own); lo, hi = P[:, :2].min(0) - .05, P[:, :2].max(0) + .05
    W, Hh = int((hi[0] - lo[0]) * k) + 1, int((hi[1] - lo[1]) * k) + 1
    to = lambda q: np.c_[(q[:, 0] - lo[0]) * k, (hi[1] - q[:, 1]) * k, q[:, 2] * k]
    tri, U, Z = raster(to(P), T, W, Hh); hit = tri >= 0; obj = np.where(hit, own[np.maximum(tri, 0)], -1)
    nn = take(normals(P, T), T, tri, U); nn[~hit] = 0; behind = nn[..., 2] < 0; nn = np.where(behind[..., None], -nn, nn)
    kind = np.full((Hh, W), -1, int); at0 = 0
    for i, t in enumerate(things):
        m = obj == i; off = at0; at0 += len(t.P)
        if not m.any(): continue
        name = t.name or ''
        if name in swap: kind[m] = STONE.index(swap[name]); continue
        if name == 'skin': kind[m] = STONE.index(skin); continue
        if 'hair' in name or 'beard' in name or name in ('lock', 'curl', 'mane', 'tail', 'bun'): kind[m] = STONE.index(hair); continue
        c = np.empty((m.sum(), 3)); c[:] = t.colour
        if t.back is not None: c[behind[m]] = draw.hexa(t.back)
        if t.uv is not None and t.paint is not None:
            f = T[tri[m]] - off; u, v = U[m][:, :1], U[m][:, 1:]; c = t.paint(t.uv[f[:, 0]] * (1 - u - v) + t.uv[f[:, 1]] * u + t.uv[f[:, 2]] * v, c, behind[m])
        kind[m] = kinds_of(np.clip(c, 0, 1))
        if name in ('vase', 'pot', 'handle', 'cup', 'lip', 'foot') or name in FG.VASE: q = kind[m]; q[q == STONE.index('line')] = STONE.index('ochre'); kind[m] = q
        if name == 'horse': q = kind[m]; q[q == STONE.index('line')] = STONE.index('red'); kind[m] = q
    # The side away from the light in greyer stones, in patches no smaller than a few of them.
    s_ = .0055 * R * 2; a = hit.astype(np.float32); soft = lambda v: gaussian_filter(v.astype(np.float32) * a, s_) / np.maximum(gaussian_filter(a, s_), .02)
    l = soft(nn @ draw.LIGHT); w = kind == STONE.index('white')
    names = STONE + ['shade', 'deep']; kind[w & (l < tone[0])] = len(STONE); kind[w & (l < tone[1])] = len(STONE) + 1
    # Into the drawing: a turn, a mirror, one pixel to two.
    f = -1 if flip else 1; c, s = np.cos(turn), np.sin(turn)
    def place(q):
        x, y = np.asarray(q[..., 0], float) * f * H, -np.asarray(q[..., 1], float) * H
        return np.stack([x * c - y * s + at[0], x * s + y * c + at[1]], -1)
    corner = np.array([[0, 0], [W, 0], [0, Hh]], np.float32); back = np.stack([corner[:, 0] / k + lo[0], hi[1] - corner[:, 1] / k], 1)
    A = cv2.getAffineTransform(corner, d.px(place(back)).astype(np.float32)); best = np.full((d.H, d.W), .30, np.float32); out = np.full((d.H, d.W), -1, int)
    for i in range(len(names)):
        m = kind == i
        if m.sum() < 60: continue
        q = cv2.warpAffine(gaussian_filter(m.astype(np.float32), 2.0), A, (d.W, d.H), flags=cv2.INTER_LINEAR); b = q > best; best[b] = q[b]; out[b] = i
    body = out >= 0
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)); rim = (cv2.dilate(body.astype(np.uint8), k3) > 0) & ~body
    if hasattr(d, 'own'): d.put(rim & d.own, 'line', .0085)
    else: d.own = np.zeros((d.H, d.W), bool)
    for i, nme in enumerate(names):
        m = out == i
        if m.any(): d.put(m, {'deep': 'grey'}.get(nme, nme), size)
    d.own |= body
    # Lines. What passes before something else comes first, then what the painter drew, by weight.
    nz = np.maximum(nn[..., 2], .12); sx, sy = nn[..., 0] / nz, -nn[..., 1] / nz
    def edges(A_, B_, sl):
        oa, ob, za, zb = obj[A_], obj[B_], Z[A_], Z[B_]; both = (oa >= 0) & (ob >= 0)
        with np.errstate(invalid='ignore'):
            want = -np.where(abs(sl[A_]) < abs(sl[B_]), sl[A_], sl[B_]); jump = abs(np.where(both, za - zb, 0))
            return both & (((oa != ob) & ((jump > .006 * k) | (kind[A_] != kind[B_]))) | ((oa == ob) & (jump > .010 * k + 2.6 * abs(want))))
    eh = np.zeros((Hh, W), bool); ev = np.zeros((Hh, W), bool); eh[:-1] = edges(np.s_[:-1, :], np.s_[1:, :], sy); ev[:, :-1] = edges(np.s_[:, :-1], np.s_[:, 1:], sx)
    room = np.zeros((Hh, W), np.uint8); rows = 0; pix = k / H / 1.0   # pixels of the raster to a metre of floor
    unpx = lambda p: np.stack([p[:, 0] / k + lo[0], hi[1] - p[:, 1] / k], 1)
    def row(p, wide, need, reach, colour='line'):
        """Keep the parts of a line that have room, lay them as pebbles."""
        nonlocal rows
        p = draw.even(p, 2.); x, y = np.clip(p[:, 0].astype(int), 0, W - 1), np.clip(p[:, 1].astype(int), 0, Hh - 1); ok = (room[y, x] == 0) & hit[y, x]; i = 0
        while i < len(p):
            if not ok[i]: i += 1; continue
            j = i
            while j + 1 < len(p) and ok[j + 1]: j += 1
            if (j - i) * 2. > need * pix:
                d.row(place(unpx(p[i:j + 1])), colour, wide); rows += 1
                cv2.polylines(room, [np.round(p[i:j + 1]).astype(np.int32)], False, 255, max(1, int(reach * 2 * pix)))
            i = j + 1
    L = [draw.smooth_line(q, 5) for q in draw.join(draw.chains(eh, ev)) if len(q) > .016 * pix]
    for q in sorted(L, key=len, reverse=True): row(q, line, .014, .0062)
    zz = np.where(np.isfinite(Z), Z, -1e9); more, eyes = [], []
    for i, t in enumerate(things):
        for ln in t.lines:
            p = to(np.asarray(ln['p']) @ tl.T + [0, 0, t.bias]); weight = ln.get('w', .6) * ln.get('tone', 1) * (1.6 if ln.get('free') else 1)
            if weight < .22: continue
            x, y = np.clip(p[:, 0].astype(int), 0, W - 1), np.clip(p[:, 1].astype(int), 0, Hh - 1); see = (obj[y, x] == i) & (p[:, 2] > zz[y, x] - max(.012, ln.get('deep', .01)) * k)
            more.append((weight, i, p[:, :2], see, ln))
        for f_ in getattr(t, 'fills', []):
            if 'clip' in f_: continue
            q = to(f_['poly'] @ tl.T); q_ = q.mean(0); x, y = int(np.clip(q_[0], 0, W - 1)), int(np.clip(q_[1], 0, Hh - 1))
            if obj[y, x] == i and q_[2] > zz[y, x] - .01 * k: eyes.append(q_[:2])
    for weight, i, p, see, ln in sorted(more, key=lambda q: -q[0]):
        wide = 1.7 if things[i].name in ('chiton', 'himation', 'chlamys', 'skirt', 'overfold') else 1.
        a_ = 0
        while a_ < len(p):
            if not see[a_]: a_ += 1; continue
            b_ = a_
            while b_ + 1 < len(p) and see[b_ + 1]: b_ += 1
            if b_ - a_ > 1: row(draw.smooth_line(p[a_:b_ + 1], 1.5), line * (.86 if weight < .5 else 1), .018 * wide, gap / 2 * share * wide)
            a_ = b_ + 1
    # One dark stone for the eye.
    for e in eyes: d.put(d.mask(circle(place(unpx(np.array([e])))[0], .0060 * H)), 'line', .011)
    return dict(place=place, tilt=tl, rows=rows)


def wing(root, ax, lift, span=.62, colour=FG.WHITE, c2=FG.OCHRE, c3=FG.RED, n=13, order=0):
    """A bird's wing for a horse: coverts and long feathers, each parted by a dark row."""
    l = np.radians(lift); X = unit(np.asarray(ax, float) * np.cos(l) + np.array([0, np.sin(l), 0])); Y = unit(np.array([0, 1., 0]) - X * X[1]); A = np.stack([X, Y, np.cross(X, Y)], 1); k = span / .62
    import inner
    sh = inner.curve([(0, 0), (.05, .10), (.17, .165), (.33, .15), (.50, .07), (.70, -.10), (.66, -.135), (.56, -.150), (.47, -.185), (.37, -.205), (.27, -.215), (.17, -.19), (.07, -.11), (0, 0)], 110) * k
    V, f = FG.plate(sh, root, A)
    lead = lambda t: np.array([np.interp(t, [0, .25, .5, .75, 1], [.015, .12, .27, .43, .60]), np.interp(t, [0, .25, .5, .75, 1], [.03, .115, .125, .075, -.03])])
    end = lambda t: np.array([np.interp(t, [0, .2, .4, .6, .8, 1], [.05, .15, .27, .40, .53, .69]), np.interp(t, [0, .2, .4, .6, .8, 1], [-.09, -.185, -.213, -.197, -.158, -.11])])
    at = lambda q: root + np.asarray(q) * k @ A[:, :2].T + A[:, 2] * .004 * (1 if A[2, 2] > 0 else -1); L = []
    for t in np.linspace(.03, .97, n): L.append(dict(p=at(np.linspace(lead(t) * .52 + end(t) * .48, end(t), 14)), w=.62, tone=1, deep=.05))
    L.append(dict(p=at([lead(t) * .52 + end(t) * .48 for t in np.linspace(0, 1, 26)]), w=.9, tone=1, deep=.05)); L.append(dict(p=at([lead(t) * .80 + end(t) * .20 for t in np.linspace(0, 1, 26)]), w=.8, tone=1, deep=.05))
    uv = (V - root) @ A[:, :2] / k
    g = np.linspace(0, 1, 60); lo_, hi_ = np.array([lead(t) * .52 + end(t) * .48 for t in g]), np.array([lead(t) * .80 + end(t) * .20 for t in g])
    def paint(uv, c, b):
        out = c.copy(); y1, y2 = np.interp(uv[:, 0], lo_[:, 0], lo_[:, 1]), np.interp(uv[:, 0], hi_[:, 0], hi_[:, 1]); out[uv[:, 1] > y1] = draw.hexa(c3); out[uv[:, 1] > y2] = draw.hexa(c2); return out
    # One triangle of the plate is as large as a feather: colour needs a finer mesh.
    P, T = V, f
    for _ in range(4):
        m = np.vstack([(P[T[:, i]] + P[T[:, (i + 1) % 3]]) / 2 for i in range(3)]); n0, q = len(P), len(T); P = np.vstack([P, m]); i0, i1, i2 = n0 + np.arange(q), n0 + q + np.arange(q), n0 + 2 * q + np.arange(q); T = np.vstack([np.c_[T[:, 0], i0, i2], np.c_[i0, T[:, 1], i1], np.c_[i2, i1, T[:, 2]], np.c_[i0, i1, i2]])
    return FG.Thing(P, T, colour, 'wing', uv=(P - root) @ A[:, :2] / k, paint=paint, shade=1, lines=L, w=.9)


# ---- the company on the floor of the great dining room ----
W_, RED, OCH, GREY = FG.WHITE, FG.RED, FG.OCHRE, FG.BLUE
cup = lambda kind, **k: ('held', dict(kind=kind, colour=OCH, bands=RED, **k))
torch = lambda s='R', aim=(84, 8), length=.62: ('staff', dict(knob='torch', length=length, grip=.34, s=s, aim=aim))


def cloaked(pose, c, seed, trim=RED, kind='youth', chiton=None, **k):
    dress = [('chiton', chiton, dict(hem=.05, pat='line', c1=RED, count=26))] if chiton else []
    return dict(kind=kind, pose=cast.pose(pose), dress=dress + [('himation', c, dict(pat='line', c1=trim))], hair_=k.pop('hair_', 'short'), band=k.pop('band', OCH), feet='sandals', seed=seed, **k)


def gowned(pose, c, seed, over=None, trim=RED, **k):
    return dict(kind='woman', pose=cast.pose(pose), dress=[('chiton', c, dict(hem=.035, pat='line', c1=trim, count=26))] + ([('himation', over, dict(pat='line', c1=OCH))] if over else []), hair_='bun', band=k.pop('band', RED), feet='sandals', seed=seed, **k)


def company():
    """Sixteen at a revel after dinner, four to a side: pipes, lyres, cups, torches, dancers."""
    M = dict(kind='man', beard_=.028)
    return [
        [(gowned('pipes', W_, 1, over=RED, gear=[('pipes', {})]), 'ochre'), (cloaked('dance', W_, 4), 'red'), (cloaked('revel', RED, 2, OCH, gear=[cup('kylix')]), 'ochre'), (cloaked('lyre', OCH, 3, gear=[('lyre', {})], **M), 'red')],
        [(cloaked('walk', W_, 6, gear=[torch('R', (74, 10))]), 'ochre'), (gowned('dance', OCH, 5), 'red'), (cloaked('look-back', GREY, 8, W_, gear=[cup('oinochoe')]), 'ochre'), (cloaked('offer', RED, 7, OCH, gear=[cup('kantharos')], **M), 'red')],
        [(cloaked('staff', W_, 10, kind='elder', beard_=.034, gear=[('staff', {})]), 'ochre'), (gowned('maenad', W_, 9), 'red'), (cloaked('stand', RED, 12, W_, gear=[('lyre', {})]), 'ochre'), (cloaked('revel', OCH, 11, gear=[cup('kylix')], **M), 'red')],
        [(cloaked('point', GREY, 21, W_), 'red'), (gowned('lyre', RED, 22, trim=OCH, gear=[('lyre', {})]), 'ochre'), (cloaked('dance', OCH, 23), 'red'), (cloaked('speak', W_, 24, gear=[torch('L', (98, 8))], **M), 'ochre')],
    ]


def bellerophon():
    """On Pegasos, the spear drawn back over the Chimaira (Iliad 6.179-183; Pindar, Olympian 13.63-92)."""
    pose = dict(cast.pose('ride-spear')); pose.update(gripR=(122, 0), head=(80, 22, 0), chest=(50, 20, 0))
    rider = dict(kind='youth', pose=pose, dress=[('chiton', RED, dict(hem=.42, pat='line', c1=OCH)), ('chlamys', OCH, dict(pat='line', c1=RED, blow=(-9, 2, 0)))], hair_='short', gear=[('spear', dict(length=1.75, grip=.36))], feet='sandals', seed=4)
    m = dict(mane='locks', bridle='#a63a26'); q = dict(HS.H['gallop']); q['pitch'] = 21; q['neck'] = (10, 12); q['head'] -= 14
    th, p = FG.mounted(rider, q, True, 'white', m); _, h = HS.horse(q, True, 'white', 1., **m); s = h.near
    for side, lift, far in ((s, 17, False), (-s, 36, True)):
        root = h.on(1, [side * (.02 if far else .17), 1.0, .20 if far else .12])[0]; w = wing(root, (-1, 0, -.12 if far else .12), lift, span=.90 if far else .96, c2=W_, c3=RED)
        if not far: w.P = w.P + [0, 0, .02]
        th.append(w)
    return th


def hunters():
    """One drives the spear at the lion from before, the other swings an axe behind it."""
    spear = dict(kind='youth', pose=cast.pose('thrust'), dress=[('chiton', RED, dict(hem=.42, pat='line', c1=OCH)), ('chlamys', OCH, dict(pat='line', c1=RED, blow=(-7, 2, 0)))], hair_='short', gear=[('spear', dict(length=.86, grip=.62))], feet='sandals', seed=31)
    axe = dict(kind='man', beard_=.03, pose=cast.pose('strike'), dress=[('chiton', W_, dict(hem=.42, pat='line', c1=RED)), ('chlamys', GREY, dict(pat='line', c1=W_, blow=(-6, 2, 0)))], hair_='short', gear=[('axe', {})], feet='sandals', seed=32)
    return [(axe, -.545, False), (spear, .61, True)]


def goatskin(pose, seed, gear=(), c=W_, **k):
    """A satyr with a goatskin about the hips, as the chorus of a satyr play wore it."""
    return dict(kind='man', beard_=.030, pose=cast.pose(pose), dress=[('skirt', c, dict(hem=.455, top=.565, pat='dots line', c1=RED, c2=RED, count=9, cols=120, amp=.006, flare=.012))], hair_='short', band=W_, gear=[('grown', {})] + list(gear), seed=seed, **k)


def thiasos():
    """The company of Dionysos, four to a side: maenads in long dress, satyrs in goatskins."""
    thyrsos = lambda s='R', aim=(72, 8): ('staff', dict(knob='thyrsos', length=.86, grip=.42, s=s, aim=aim)); S, M = dict(skin='tan', hair='red'), dict(hair='ochre')
    return [
        [(gowned('maenad', W_, 41, gear=[thyrsos()]), M), (goatskin('pipes', 42, gear=[('pipes', {})]), S), (gowned('dance', RED, 43, trim=OCH), M), (goatskin('revel', 44, gear=[cup('kantharos')]), S)],
        [(goatskin('dance', 45), S), (gowned('revel', OCH, 46, gear=[torch('R', (74, 10))]), M), (goatskin('offer', 47, gear=[cup('oinochoe')]), S), (gowned('look-back', W_, 48, over=RED), M)],
        [(gowned('lyre', GREY, 49, trim=W_, gear=[('lyre', {})]), M), (goatskin('run-arms', 50), S), (gowned('maenad', RED, 51, trim=W_, gear=[thyrsos('R', (64, 10))]), M), (goatskin('look-back', 52, gear=[torch('R', (78, 8))]), S)],
        [(goatskin('revel', 53, gear=[cup('kylix')]), S), (gowned('dance', W_, 54), M), (goatskin('walk', 55, gear=[thyrsos()]), S), (gowned('offer', OCH, 56, gear=[cup('oinochoe')]), M)],
    ]


def dionysos():
    """Standing in the car, the reins in one hand and the thyrsos in the other."""
    pose = dict(cast.pose('drive')); pose.update(pelvis=(86, 14, 0), chest=(82, 24, 0), head=(88, 10, 0), uaR=(-58, 40), faR=(38, 22), gripR=(82, 6))
    return dict(kind='man', beard_=.042, pose=pose, dress=[('chiton', RED, dict(hem=.05, pat='dots line', c1=OCH, c2=OCH, count=28)), ('himation', W_, dict(pat='line', c1=RED))], hair_='long', band=W_, gear=[('staff', dict(knob='thyrsos', length=1.02, grip=.50, s='R', aim=(82, 6)))], feet='boots', seed=60)
