"""The woven picture: a sheet of dyes and tones, and the figures that are laid on it.

A figure is a posed model (pose.py) seen by ink.Shot. Cloth is shaded in steps from its own folds, with the
deep folds drawn; limbs keep a thin contour. Heads, hair, helmets, shields and arms are drawn here in the manner
of Attic painters of the last quarter of the fifth century: profile, straight nose, open eye."""
import sys
from pathlib import Path
import cv2
import numpy as np
from scipy.interpolate import splev, splprep
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ink

tau = 2 * np.pi
# Dyes as ramps from shade to light. Madder, shellfish purple, woad, weld, walnut, undyed wool.
DYES = {'white': [(120, 104, 86), (176, 158, 130), (214, 199, 168), (238, 227, 201)], 'saffron': [(120, 72, 28), (170, 108, 36), (208, 146, 52), (232, 182, 92)],
        'madder': [(74, 26, 24), (112, 36, 30), (150, 50, 40), (186, 84, 62)], 'purple': [(38, 18, 34), (62, 28, 50), (92, 42, 72), (128, 70, 100)],
        'woad': [(24, 32, 54), (36, 50, 84), (56, 78, 118), (96, 122, 154)], 'olive': [(46, 52, 32), (72, 82, 50), (104, 114, 68), (144, 150, 98)],
        'walnut': [(38, 26, 20), (62, 42, 30), (92, 62, 42), (130, 92, 62)], 'gold': [(110, 66, 22), (164, 104, 32), (214, 154, 56), (246, 210, 120)],
        'tan': [(112, 62, 40), (158, 96, 62), (190, 126, 84), (212, 154, 110)], 'fair': [(150, 112, 86), (196, 164, 132), (228, 206, 176), (244, 230, 206)],
        'ruddy': [(98, 48, 34), (138, 74, 50), (168, 98, 66), (194, 128, 90)], 'hair': [(28, 20, 18), (44, 30, 25), (66, 44, 33), (96, 66, 46)],
        'grey': [(70, 62, 58), (112, 102, 94), (156, 146, 132), (196, 188, 172)], 'red': [(96, 28, 24), (130, 40, 32), (158, 56, 42), (186, 84, 62)],
        'night': [(30, 37, 58), (36, 45, 72), (42, 54, 86), (50, 64, 98)], 'plum': [(58, 27, 45), (68, 32, 52), (78, 38, 60), (88, 46, 68)],
        'rose': [(146, 92, 66), (188, 134, 100), (214, 168, 130), (232, 196, 162)]}
NAMES = list(DYES)
LINES = {'seam': (44, 28, 23), 'pale': (238, 227, 201), 'soft': (118, 66, 44), 'gold': (222, 164, 66), 'madder': (140, 44, 36), 'fold': (0, 0, 0)}
LN = list(LINES)
lin = lambda c: (np.array(c, float) / 255) ** 2.2
rot = lambda a: np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])


def curve(p, closed=True, n=90):
    p = np.asarray(p, float)
    if closed:
        p = np.vstack([p, p[:1]])
    t, _ = splprep(p.T, s=0, per=closed, k=min(3, len(p) - 1))
    return np.array(splev(np.linspace(0, 1, n), t)).T


class Sheet:
    def __init__(s, w, h, ground='night'):
        s.w, s.h = w, h; s.dye = np.full((h, w), NAMES.index(ground), np.int8); s.tone = np.full((h, w), .37, np.float32); s.line = np.full((h, w), -1, np.int8)

    def mask(s, *polys):
        """Mask of polygons within their box only: (slices, mask)."""
        a = np.concatenate([np.asarray(p) for p in polys]); lo = np.floor(a.min(0)).astype(int) - 2; hi = np.ceil(a.max(0)).astype(int) + 3
        lo = np.clip(lo, 0, [s.w - 1, s.h - 1]); hi = np.clip(hi, lo + 1, [s.w, s.h]); m = np.zeros((hi[1] - lo[1], hi[0] - lo[0]), np.uint8)
        for p in polys:
            cv2.fillPoly(m, [np.round((np.asarray(p) - lo) * 16).astype(np.int32)], 1, shift=4)
        return np.s_[lo[1]:hi[1], lo[0]:hi[0]], m > 0

    def fill(s, p, dye, tone=.62, soft=0, edge=2.0, kind='seam', light=(-.5, -.75)):
        """A form in one dye. soft: pixels over which it rounds; edge: contour, heavier on the shaded side."""
        at, m = s.mask(p)
        if not m.any():
            return
        t = np.full(m.shape, tone, np.float32)
        if soft or edge:
            q = np.pad(m, 3); d = distance_transform_edt(q); gy, gx = np.gradient(gaussian_filter(d, 1.2)); l = np.maximum(np.hypot(gx, gy), 1e-6); lit = ((-gx * light[0] - gy * light[1]) / l)[3:-3, 3:-3] * -1; d = d[3:-3, 3:-3]
            if soft:
                t += .42 * lit * -1 * np.clip(1 - d / soft, 0, 1) * -1
        s.dye[at][m] = NAMES.index(dye); s.tone[at][m] = t[m]; s.line[at][m] = -1
        if edge:
            s.line[at][m & (d < edge * (.75 - .45 * lit))] = LN.index(kind)

    def stroke(s, p, w=2.0, kind='seam', taper=0.):
        p = np.asarray(p, float); d = np.gradient(p, axis=0); n = np.stack([-d[:, 1], d[:, 0]], 1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        t = np.linspace(0, 1, len(p)); r = (w / 2 * np.interp(t, [0, .12, .5, .88, 1], [1 - taper, 1 - taper * .3, 1, 1 - taper * .3, 1 - taper]))[:, None]
        at, m = s.mask(np.concatenate([p + n * r, (p - n * r)[::-1]])); s.line[at][m] = LN.index(kind)

    def lay(s, x, y, m, dye, tone, line):
        """Put a figure's fields down with its upper left corner at x, y."""
        x, y = int(round(x)), int(round(y)); h, w = m.shape; a, b = max(0, -y), max(0, -x); c, e = min(h, s.h - y), min(w, s.w - x)
        if c <= a or e <= b:
            return
        at = np.s_[y + a:y + c, x + b:x + e]; m = m[a:c, b:e]
        s.dye[at][m] = dye[a:c, b:e][m]; s.tone[at][m] = tone[a:c, b:e][m]; s.line[at][m] = line[a:c, b:e][m]

    def colours(s, seed=406, steps=4):
        ramp = np.array([[lin(c) for c in DYES[n]] for n in NAMES]); ink_ = np.array([lin(LINES[n]) for n in LN])
        yy, xx = np.mgrid[0:s.h, 0:s.w].astype(np.float32)
        comb = (np.abs(((yy // 2) % 4) - 1.5) - 1) * .16 + np.sin(xx * .13 + np.sin(yy * .017) * 2) * .05
        skin = np.isin(s.dye, [NAMES.index(n) for n in ('tan', 'fair', 'ruddy', 'rose')])
        q = np.clip(np.floor((s.tone + comb * np.where(skin, .28, .5)) * steps), 0, steps - 1).astype(int)
        c = ramp[s.dye, q]; fold = s.line == LN.index('fold')
        c = np.where(((s.line >= 0) & ~fold)[..., None], ink_[np.maximum(s.line, 0)], c); c[fold] = ramp[s.dye[fold], 0] * .72
        rng = np.random.default_rng(seed); lot = gaussian_filter(rng.normal(size=(s.h, len(NAMES))), (6, 0)) * 3.6 * .035 + rng.normal(size=(s.h, len(NAMES))) * .03
        c = c * (1 + lot[np.arange(s.h)[:, None], s.dye])[..., None]
        use = cv2.resize(gaussian_filter(rng.normal(size=(s.h // 8 + 1, s.w // 8 + 1)), 11).astype(np.float32), (s.w, s.h)); use /= use.std()
        return np.clip(c * (1 + .035 * use + rng.normal(size=(s.h, s.w)) * .045)[..., None], 0, 1).astype(np.float32)


class Figure:
    """One model from one side. `hand(side)` and `skull` give places in the sheet once it is laid down."""
    cache = {}

    def __init__(s, pose, yaw, px, skin='tan', dress='white', trim=None, pattern=None, under=None, bib=None, boots=None):
        z = np.load(ink.TMP / f'{pose}.npz'); s.z, s.px, s.yaw = z, px, yaw
        parts = [('body', z['body'], z['faces'], z['bind']), ('dress', z['dress'], z['dress_faces'], z['dress_bind'])]
        s.shot = k = ink.Shot(parts, yaw, px, pad=.10); names = [str(n) for n in z['names']]
        # Which bone a body pixel belongs to: head pixels go, the trunk and the upper thighs count as clad.
        W = z['weights']; pick = lambda *w: W[:, [i for i, n in enumerate(names) if any(q in n for q in w)]].sum(1)
        head = pick('Head', 'Jaw', 'Eye', 'Tongue', 'HeadNub', 'Ponytail'); trunk = pick('Spine', 'Pelvis', 'Clavicle') + pick('Thigh') * (z['bind'][:, 2] > z['bind'][:, 2].max() * .40)
        v = np.stack([head, trunk, np.zeros(len(head))], 1); g = ink.Shot([('body', z['body'], z['faces'], v), parts[1]], yaw, px, pad=.10).rest
        body, cloth = k.part == 0, k.part == 1
        head = body & (g[..., 0] > .5); clad = body & (g[..., 1] > .55) & ~head
        s.J = {str(n)[6:]: p for n, p in zip(z['joint_names'], z['joints'])}
        legs = np.zeros_like(body)
        if under:
            # A thin robe under the peplos: it clings to the legs and spans between them down to the ankles.
            low = pick('Thigh', 'Calf') - pick('Foot', 'Toe'); q = ink.Shot([('body', z['body'], z['faces'], np.stack([low, low, low], 1)), parts[1]], yaw, px, pad=.10).rest[..., 0]
            legs = body & (q > .35) & ~head & ~clad
        s.m = (body | cloth) & ~head; s.skin = body & ~clad & ~head & ~legs; s.cloth = cloth | clad
        n = np.stack([ink.smooth_in(k.normal[..., i], k.part >= 0, 1.6) for i in range(3)], -1); n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)
        l = np.array([-.50, -.58, -.64]); lit = (n * l).sum(-1)
        broad = np.stack([ink.smooth_in(k.normal[..., i], k.part >= 0, 9) for i in range(3)], -1); fine = lit - (broad * l).sum(-1)
        s.tone = np.where(s.skin, .30 + .52 * np.clip(lit, 0, 1) ** .8, .36 + .30 * np.clip(lit, -.2, 1) + .62 * fine).astype(np.float32)
        s.dye = np.where(s.skin, NAMES.index(skin), NAMES.index(dress)).astype(np.int8); s.line = np.full(s.m.shape, -1, np.int8)
        # Where the simulated cloth has slipped, and between the legs, the painter puts the robe back: folds that
        # fan out from the hip, the limbs showing through them as on the reliefs of these years.
        hip = k.at(s.J['Pelvis'])[:2]; yy, xx = np.mgrid[0:s.m.shape[0], 0:s.m.shape[1]]
        lower = (legs if under else clad & (yy > hip[1] + .06 * px)); robe = lower | (clad & ~cloth)
        if lower.sum() > 60:
            ys, xs = np.nonzero(lower | (cloth & (yy > hip[1]) if not under else lower)); pts = np.concatenate([np.stack([xs, ys], 1)[::5], np.array([hip + [-.10 * px, 0], hip + [.10 * px, 0]])]).astype(np.int32)
            h = np.zeros(s.m.shape, np.uint8); cv2.fillConvexPoly(h, cv2.convexHull(pts), 1); h = (h > 0) & ~s.m & ~head
        else:
            h = np.zeros_like(clad)
        dye2 = under or dress; g2 = (h | robe) & ~cloth; s.dye[g2] = NAMES.index(dye2)
        a = np.arctan2(xx - hip[0], yy - hip[1] + .10 * px); r = np.hypot(xx - hip[0], yy - hip[1]); down = yy > hip[1]
        w = np.where(down, np.sin(a * 34 + 1.6 * np.sin(a * 9)), np.sin(xx * 38 / px + 1.4 * np.sin(xx * 11 / px) + yy * 2 / px)); soft = np.clip(r / (.18 * px), 0, 1)
        s.tone[h] = (.40 + .24 * w)[h]; q = robe & ~cloth; s.tone[q] = (s.tone + .15 * w * soft + .05)[q]
        cut = down & (np.abs(np.sin(a * 17 + .8 * np.sin(a * 9))) < 14. / np.maximum(r, 14) / 2.2) & (r > .16 * px); s.line[g2 & cut] = LN.index('fold')
        s.m |= h; solid = (s.m | head).astype(np.uint8); e = h & ~cv2.erode(solid, np.ones((5, 5), np.uint8)).astype(bool); s.line[e] = LN.index('seam')
        if h.any() and trim:
            low = cv2.erode(solid, np.eye(1, dtype=np.uint8)); below = np.zeros_like(solid); d = int(.026 * px); below[:-d] = solid[d:]; t = h & ~(below > 0) & (s.line < 0); s.dye[t] = NAMES.index(trim[0][2])
        if boots:
            r = k.rest[..., 2]; t = s.skin & (r < .33); s.dye[t] = NAMES.index(boots); t = s.skin & (r > .285) & (r < .33); s.dye[t] = NAMES.index('gold')
        if bib:                              # a corselet: the cloth above the belt in another dye, a belt between
            r = k.rest[..., 2]; b = z['bind'][:, 2].max() * .585; t = s.cloth & (r > b); s.dye[t] = NAMES.index(bib); s.tone[t] = np.clip(s.tone[t], .42, .9); t = s.cloth & (np.abs(r - b) < .018); s.dye[t] = NAMES.index('gold')
        limb = ink.folds(k, s.skin, 4.0, .22, .7, 12); s.line[limb[0] & s.skin] = LN.index('soft')
        val, rid = ink.folds(k, cloth, 2.2, .5, 1.5, 11); grow = lambda m, i=1: binary_dilation(m, iterations=i)
        s.line[grow(val) & cloth] = LN.index('fold'); s.tone[grow(rid) & cloth & (s.line < 0)] += .14
        if trim:                             # a border along the hem and bands of another dye
            r = k.rest[..., 2]; lo = z['dress_bind'][:, 2].min(); u = r - lo
            for a, b, d in trim:
                t = cloth & (u > a) & (u < b); s.dye[t] = NAMES.index(d)
        if pattern:                          # small stars in a net over the cloth, bent with it
            d, step = pattern; r = k.rest; ang = np.arctan2(r[..., 1], r[..., 0]); U = ang * .20 / step; V = r[..., 2] / step
            f = np.floor(V); a, b = (U + .5 * (f % 2)) % 1 - .5, V % 1 - .5; t = cloth & ((np.abs(a) + np.abs(b) < .20)) & (s.line < 0); s.dye[t] = NAMES.index(d)
        part = k.part.copy(); part[s.cloth & (k.part >= 0)] = 1; part[legs] = 1; keep, k.part = k.part, part; c = ink.contour(k, .055) & s.m; k.part = keep; e = grow(c) & s.m
        s.line[e & ~((s.line >= 0) & cloth)] = LN.index('seam')
        R = z['skull'][:3, :3]; up, fwd = k.M @ R @ [0, 0, 1], k.M @ R @ [0, -1, 0]
        s.face = 1 if fwd[0] >= 0 else -1; s.tilt = np.arctan2(up[0], -up[1]); s.x = s.y = 0
        top = k.at(s.J['Head']); s.head0 = top[:2]
        s.foot = np.nonzero(s.m.any(1))[0].max()

    def place(s, x, y):
        """Pelvis at x, lowest point at y."""
        s.x, s.y = x - s.shot.at(s.J['Pelvis'])[0], y - s.foot; return s

    def at(s, joint):
        return s.shot.at(s.J[joint])[:2] + [s.x, s.y]

    def grip(s, side):
        return (s.at(f'{side} Finger2') + s.at(f'{side} Hand')) / 2 * 1.0

    def draw(s, sheet, head=None):
        if head:
            head.neck()
        sheet.lay(s.x, s.y, s.m, s.dye, s.tone, s.line); return s


class Head:
    """Local units: 1 = chin to crown, x forward, y up; the joint of skull and neck at the origin of the model's head."""
    def __init__(s, sheet, fig, size=.262, skin=None, tilt=0., scale=1., shift=(.02, .10)):
        s.c, s.k, s.f = sheet, size * fig.px * scale, fig.face; a = fig.tilt + tilt * fig.face; s.R = rot(a); s.o = fig.head0 + [fig.x, fig.y]; s.shift = np.array(shift); s.skin = skin

    def __call__(s, p):
        q = (np.asarray(p, float) + s.shift) * [s.f, -1] * s.k; return q @ s.R.T + s.o

    def fill(s, p, dye, tone=.62, soft=.10, edge=.020, smooth=True, **o):
        s.c.fill(s(curve(p) if smooth else p), dye, tone, soft * s.k, edge * s.k, **o)

    def line(s, p, w=.022, kind='seam', taper=.6, smooth=True):
        s.c.stroke(s(curve(p, False, 30) if smooth and len(p) > 2 else np.linspace(p[0], p[-1], 12)), max(1.4, w * s.k), kind, taper)

    def neck(s):
        """To be drawn before the figure, so that the cloth lies over it."""
        s.fill([(.04, -.18), (.12, -.44), (.17, -.66), (.02, -.78), (-.20, -.72), (-.24, -.46), (-.22, -.10)], s.skin, .56, .16, .016); return s

    def face(s, look=0., open_=.0, old=False):
        k = s.skin
        p = np.array([(.10, .52), (.27, .42), (.350, .27), (.376, .17), (.418, .06), (.468, -.050), (.448, -.082), (.402, -.092), (.424, -.140), (.386, -.172 + open_ * .02), (.410, -.215 - open_), (.372, -.252 - open_), (.392, -.315 - open_), (.340, -.392 - open_), (.235, -.375 - open_ * .7), (.06, -.27), (-.02, -.12), (-.14, 0), (-.18, .3)])
        s.fill(p, k, .74, .12, .018, smooth=False)
        s.line([(.150, .165), (.24, .225), (.372, .190)], .026, taper=.7)                                          # brow
        s.line([(.170, .080), (.245, .135), (.350, .112)], .028, taper=.5); s.line([(.185, .068), (.26, .040), (.330, .058)], .014, taper=.6)
        e = s.c; q = s(np.array([(.302 + look, .084)]))[0]; t = np.linspace(0, tau, 16); e.fill(np.stack([np.cos(t), np.sin(t)], 1) * .036 * s.k + q, 'hair', .1, 0, 0)
        s.line([(.405, -.078), (.385, -.050), (.402, -.030)], .014, 'soft'); s.line([(.396, -.172), (.35, -.176), (.315, -.186)], .020, taper=.8)
        if old:
            s.line([(.20, .28), (.28, .30), (.345, .275)], .012, 'soft')
        s.line([(-.03, .05), (-.01, .13), (-.075, .15), (-.10, .06), (-.06, -.05), (-.02, -.02)], .018, 'soft', 0)

    def curls(s, base, dye='hair', n=40, r=.055, seed=1, tone=.45):
        """A mass of hair whose outline is made of locks, with lines through it."""
        c = curve(base, True, n + 1)[:-1]; g = np.random.default_rng(seed)
        s.fill(base, dye, tone, .14, 0)
        for i, p in enumerate(c):
            q = p + g.normal(size=2) * .012; t = np.linspace(0, tau, 12); s.fill(np.stack([np.cos(t), np.sin(t)], 1) * r * g.uniform(.75, 1.2) + q, dye, tone + g.uniform(-.12, .12), .05, .010, smooth=False)
        lo, hi = c.min(0), c.max(0); m = c.mean(0)
        for i in range(int(n * .9)):
            a, b = g.uniform(0, tau), g.uniform(.1, .80) ** .6; p = m + (c[int(a / tau * len(c)) % len(c)] - m) * b; h = g.uniform(0, tau)
            t = np.linspace(0, 4.2, 10); s.c.stroke(s(p + np.stack([np.cos(t + h), np.sin(t + h)], 1) * r * .55), max(1.2, .012 * s.k), 'gold' if g.random() < .25 and dye != 'grey' else 'fold', .5)

    def hair_short(s, dye='hair', seed=1):
        s.curls([(.26, .43), (.20, .56), (.02, .66), (-.20, .60), (-.32, .42), (-.33, .20), (-.24, .0), (-.13, -.05), (-.10, .10), (-.02, .20), (.10, .24), (.19, .34)], dye, 30, .048, seed)

    def hair_long(s, dye='hair', seed=1):
        s.hair_short(dye, seed)
        for i, (x, w) in enumerate(((-.24, 0), (-.17, .02), (-.30, -.02))):
            t = np.linspace(0, 1, 26); s.c.stroke(s(np.stack([x - .10 * t + .035 * np.sin(t * 15 + i * 2), .02 - .66 * t + w], 1)), .075 * s.k, 'seam', .5); s.c.stroke(s(np.stack([x - .10 * t + .035 * np.sin(t * 15 + i * 2), .02 - .66 * t + w], 1)), .018 * s.k, 'soft', .5)

    def beard(s, dye='hair', long=1., seed=3):
        s.curls([(.02, .02), (.07, -.12), (.17, -.155), (.30, -.135), (.40, -.115), (.33, -.165), (.31, -.215), (.40, -.235), (.44, -.36), (.38, -.50 * long), (.26, -.56 * long), (.10, -.46), (-.02, -.26), (-.06, -.05)], dye, 26, .042, seed)
        s.line([(.392, -.176), (.345, -.182)], .026, 'madder', .3)

    def wreath(s, dye='olive', n=9):
        for i in range(n):
            t = i / (n - 1); a = np.array([-.30 + .60 * t, .16 + .26 * t + .075 * np.sin(np.pi * t)])
            for e in (-1, 1):
                d = np.array([.12, .055 + e * .055]); s.fill([a, a + d * .5 + [0, e * .030], a + d, a + d * .5 - [0, e * .012]], dye, .55 + .2 * (e > 0), .02, .010)

    def band(s, dye='gold', w=.055):
        t = np.linspace(0, 1, 24); a = np.stack([-.30 + .62 * t, .15 + .26 * t + .08 * np.sin(np.pi * t)], 1); s.fill(np.concatenate([a + [0, w / 2], (a - [0, w / 2])[::-1]]), dye, .75, .02, .012, smooth=False)

    def crest(s, dye, stand=.17, tail=.95, back=0., edge='white', band='gold'):
        """Horsehair on a ridge: it follows the dome and falls behind."""
        t = np.linspace(0, 1, 70); a = np.interp(t, [0, .62, 1], [np.radians(38), np.radians(150), np.radians(178)])
        base = np.stack([-.03 + back + .37 * np.cos(a), .24 + .42 * np.sin(a)], 1); fall = t > .62; u = np.clip((t - .62) / .38, 0, 1)
        base[:, 0] -= .16 * u + .05 * np.sin(u * np.pi); base[:, 1] -= tail * .62 * u ** 1.15
        n = np.gradient(base, axis=0); n = np.stack([n[:, 1], -n[:, 0]], 1) * -1; n /= np.linalg.norm(n, axis=1, keepdims=True); n *= np.sign((n[5] * [0, 1]).sum() or 1)
        w = stand * np.interp(t, [0, .06, .5, .8, 1], [.35, .8, 1.15, 1.05, .30])[:, None]
        s.fill(np.concatenate([base, (base + n * w)[::-1]]), dye, .55, .05, .014, smooth=False)
        for i in range(3, 68, 3):
            s.c.stroke(s(np.stack([base[i], base[i] + n[i] * w[i] * .95])), max(1.2, .013 * s.k), 'fold', .4)
        i0 = 48; s.fill(np.concatenate([base[:i0] - n[:i0] * .022, (base[:i0] + n[:i0] * .034)[::-1]]), band, .7, .01, .010, smooth=False)
        for i in range(2, i0 - 1, 4):
            s.c.stroke(s(np.stack([base[i] - n[i] * .012, base[i] + n[i] * .024])), max(1.2, .022 * s.k), 'madder', 0)

    def attic(s, dye='gold', crest='madder', **o):
        """Attic helmet: the face free, a frontlet, a guard for the nape, the cheek-piece."""
        s.crest(crest, **o)
        s.fill([(.335, .30), (.30, .50), (.12, .67), (-.10, .68), (-.28, .55), (-.35, .34), (-.33, .14), (-.40, -.06), (-.40, -.13), (-.24, -.10), (-.14, .02), (-.06, .20), (.12, .29)], dye, .66, .16, .020)
        s.fill([(.36, .28), (.30, .375), (.10, .385), (-.10, .28), (-.09, .20), (.12, .275)], 'white', .75, .03, .014); s.line([(-.32, .14), (-.24, .02), (-.33, -.05)], .016, 'soft', .3)
        s.fill([(-.10, .16), (.02, .22), (.12, .14), (.125, -.06), (.18, -.22), (.06, -.27), (-.06, -.14)], dye, .56, .07, .016)
        t = np.linspace(0, 8.4, 40); q = np.exp(-t * .22) * .10; s.c.stroke(s(np.stack([-.07 + q * np.cos(t), .47 + q * np.sin(t)], 1)), max(1.4, .018 * s.k), 'madder', .3)

    def corinthian(s, dye='gold', crest='white', **o):
        """Corinthian helmet pushed back from the face, its eyeholes looking at the sky."""
        s.hair_short(); s.crest(crest, back=-.05, **o)
        s.fill([(.40, .40), (.35, .56), (.14, .72), (-.12, .72), (-.32, .56), (-.41, .32), (-.43, .10), (-.34, .04), (-.20, .16), (.02, .30), (.20, .33), (.29, .28)], dye, .64, .16, .020)
        s.fill([(.30, .43), (.20, .50), (.10, .47), (.18, .41)], 'hair', .2, 0, .012); s.fill([(.40, .40), (.46, .455), (.33, .52), (.30, .47)], dye, .5, .02, .012); s.line([(-.42, .16), (-.2, .28), (.02, .38), (.24, .37)], .016, 'madder', .2)

    def petasos(s, dye='walnut'):
        s.fill([(-.30, .34), (-.18, .56), (.02, .64), (.18, .56), (.26, .40)], dye, .6, .10, .018); s.fill([(-.52, .24), (-.30, .37), (.10, .43), (.44, .42), (.50, .36), (.20, .33), (-.20, .26)], dye, .72, .04, .018)
        s.line([(-.20, .28), (-.10, .0), (.10, -.36)], .014, 'soft', .2)

    def pilos(s, dye='white'):
        s.fill([(.29, .36), (.22, .60), (.0, .84), (-.18, .64), (-.33, .36), (-.34, .20), (-.05, .28)], dye, .62, .14, .018)

    def sakkos(s, dye='madder', dots='gold'):
        """A woman's hair in a patterned kerchief, curls before the ear, a diadem."""
        s.curls([(.27, .42), (.18, .50), (.02, .46), (-.08, .30), (-.05, .10), (.03, .13), (.12, .24), (.20, .32)], 'hair', 20, .036, 5)
        s.fill([(.15, .52), (.02, .66), (-.20, .62), (-.40, .44), (-.48, .22), (-.38, .06), (-.22, -.02), (-.10, .06), (-.04, .26), (.05, .40)], dye, .60, .16, .018)
        for i, (x, y) in enumerate([(-.05, .50), (-.18, .46), (-.12, .30), (-.28, .30), (-.36, .20), (-.22, .14), (0, .60)]):
            t = np.linspace(0, tau, 9); s.fill(np.stack([np.cos(t), np.sin(t)], 1) * .026 + [x, y], dots, .8, 0, 0, smooth=False)
        a = np.array([(-.10, .22), (.04, .43), (.22, .50)]); s.line(a, .050, 'gold', .2); s.earring()

    def earring(s):
        t = np.linspace(0, tau, 12); s.fill(np.stack([np.cos(t), np.sin(t)], 1) * .032 + [-.055, -.10], 'gold', .9, 0, .010, smooth=False)

    def bun(s, band='white'):
        s.curls([(.26, .43), (.18, .55), (.0, .60), (-.18, .54), (-.28, .38), (-.24, .20), (-.12, .06), (-.03, .12), (.10, .24), (.19, .34)], 'hair', 28, .038, 7)
        s.curls([(-.26, .34), (-.42, .40), (-.50, .28), (-.42, .15), (-.28, .18)], 'hair', 14, .036, 9)
        for w in (0, .09):
            s.line([(-.24 - w, .20 + w * .3), (-.08 - w, .45), (.17 - w, .53)], .032, 'pale' if band == 'white' else 'gold', .1)
        s.earring()

    def polos(s, dye='gold'):
        s.fill([(.26, .42), (.29, .66), (.05, .74), (-.20, .66), (-.24, .40), (0, .46)], dye, .66, .08, .018); 
        for i in range(5):
            s.line([(-.17 + i * .10, .50), (-.17 + i * .105, .64)], .020, 'madder', .2)


def oval(c, r, squash=1., turn=0., n=80):
    t = np.linspace(0, tau, n, endpoint=False); return np.stack([np.cos(t) * r * squash, np.sin(t) * r], 1) @ rot(turn).T + c


def shield(sheet, c, r, squash=.8, turn=0., face='madder', rim='gold', device=None, inside=False, grip=None):
    o = lambda q, dx=0.: oval(np.asarray(c, float) + rot(turn) @ np.array([dx * r, 0]), r * q, squash, turn)
    sheet.fill(o(1), rim, .66, r * .10, 2.6); sheet.fill(o(.87), 'walnut' if inside else face, .42 if inside else .58, r * (.5 if inside else .24), 1.8)
    if inside:
        sheet.fill(o(.80), face, .30, r * .3, 0)
        if grip is not None:
            t = np.linspace(-1, 1, 16); f = lambda u, v: np.stack([u * r * squash * .8, v * r], 1) @ rot(turn).T + np.asarray(c)
            for e in (-.09, .09):
                sheet.stroke(f(e * np.ones(16) + .06 * (1 - t ** 2), t * .84), 2.4, 'gold', 0)
        return
    if device:
        f = lambda p: (np.asarray(p, float) * [r * squash * .78, -r * .78]) @ rot(turn).T + np.asarray(c); device(sheet, f, r)


def device_star(sheet, f, r, dye='white'):
    for i in range(8):
        a = i * tau / 8; q = rot(a) @ np.array([[1, .62, 0, .62], [0, .10, 0, -.10]]) * (.92 if i % 2 == 0 else .62); sheet.fill(f(q.T), dye, .7, 0, 1.2)
    sheet.fill(f(oval((0, 0), .16)), 'madder', .5, 0, 1.2)


def device_gorgon(sheet, f, r, dye='white'):
    for i in range(14):
        a = i * tau / 14; t = np.linspace(0, 1, 10); p = np.stack([.58 + .34 * t, .09 * np.sin(t * 7)], 1) @ rot(a).T; sheet.stroke(f(p), r * .06, 'gold', .5)
    sheet.fill(f(oval((0, 0), .66)), dye, .72, r * .1, 1.6)
    for e in (-1, 1):
        sheet.fill(f(curve([(e * .10, .16), (e * .28, .27), (e * .46, .14), (e * .28, .06)])), 'saffron', .8, 0, 1.4); sheet.fill(f(oval((e * .27, .16), .075)), 'hair', .1, 0, 0); sheet.stroke(f(curve([(e * .06, .28), (e * .28, .40), (e * .50, .26)], False, 16)), 2.2, 'seam', .5)
    sheet.fill(f(curve([(-.36, -.22), (0, -.12), (.36, -.22), (.20, -.44), (-.20, -.44)])), 'madder', .3, 0, 1.6); sheet.fill(f(curve([(-.12, -.32), (.12, -.32), (.09, -.66), (-.09, -.66)])), 'red', .7, 0, 1.4)
    sheet.fill(f([(-.08, .12), (.08, .12), (.13, -.08), (-.13, -.08)]), dye, .55, 0, 1.2)


def device_snake(sheet, f, r, dye='white'):
    t = np.linspace(0, 1, 60); p = np.stack([.42 * np.sin(t * 9.0) * (1 - .35 * t), -.78 + 1.5 * t], 1); sheet.stroke(f(p), r * .13, 'madder' if dye == 'madder' else 'pale', .5)
    sheet.fill(f(curve([(p[-1][0] - .10, .68), (p[-1][0], .86), (p[-1][0] + .22, .82), (p[-1][0] + .08, .68)])), dye, .75, 0, 1.4)


def device_triskeles(sheet, f, r, dye='white'):
    for i in range(3):
        a = i * tau / 3 + .3; p = np.array([(0, .08), (.44, .20), (.62, .02), (.70, -.40), (.98, -.46), (.92, -.56), (.58, -.56), (.44, -.04), (.02, -.09)]) * .86; sheet.fill(f(curve(p) @ rot(a).T), dye, .68, r * .05, 1.4)


def device_bull(sheet, f, r, dye='white'):
    sheet.fill(f(curve([(-.24, .30), (0, .40), (.24, .30), (.20, -.10), (.11, -.52), (-.11, -.52), (-.20, -.10)])), dye, .7, r * .08, 1.6)
    for e in (-1, 1):
        sheet.fill(f(curve([(e * .16, .30), (e * .52, .36), (e * .56, .74), (e * .40, .50), (e * .14, .42)])), dye, .6, 0, 1.4); sheet.fill(f(curve([(e * .22, .22), (e * .54, .12), (e * .30, .06)])), dye, .5, 0, 1.4); sheet.fill(f(oval((e * .11, .10), .04)), 'hair', .1, 0, 0)


def spear(sheet, hand, ang, front, back, w=5.0, kind='gold', butt=True):
    d = np.array([np.cos(ang), -np.sin(ang)]); n = np.array([-d[1], d[0]]); hand = np.asarray(hand)
    sheet.fill(np.array([hand + d * front + n * w * .4, hand - d * back + n * w * .4, hand - d * back - n * w * .4, hand + d * front - n * w * .4]), 'walnut', .75, 0, .9)
    t = hand + d * front; l = w * 6.5; sheet.fill(np.array([t - n * w * .5, t + d * l * .35 - n * w * 1.25, t + d * l, t + d * l * .35 + n * w * 1.25, t + n * w * .5]), 'grey', .85, w * .8, 1.4)
    if butt:
        t = hand - d * back; sheet.fill(np.array([t - n * w * .6, t - d * l * .7, t + n * w * .6]), 'gold', .7, 0, 1.2)


def sword(sheet, hand, ang, l, w=9):
    d = np.array([np.cos(ang), -np.sin(ang)]); n = np.array([-d[1], d[0]]); h = np.asarray(hand) + d * w
    sheet.fill(np.array([h - n * w * .42, h + d * l * .62 - n * w * .62, h + d * l, h + d * l * .62 + n * w * .62, h + n * w * .42]), 'grey', .8, w * .5, 1.5); sheet.stroke(np.array([h, h + d * l * .5, h + d * l * .92]), 1.6, 'seam')
    sheet.fill(np.array([h - n * w * 1.3 - d * 3, h - n * w * 1.3 + d * 4, h + n * w * 1.3 + d * 4, h + n * w * 1.3 - d * 3]), 'gold', .7, 0, 1.4); q = np.asarray(hand) - d * w * 1.7; sheet.fill(oval(q, w * .62), 'gold', .7, 3, 1.4)


def torch(sheet, a, ang, l, flame=1.):
    d = np.array([np.cos(ang), -np.sin(ang)]); n = np.array([-d[1], d[0]]); a = np.asarray(a); b = a + d * l
    sheet.fill(np.array([a - d * l * .35 - n * 4, b - n * 8, b + n * 8, a - d * l * .35 + n * 4]), 'saffron', .5, 4, 1.8)
    for q in (.2, .5, .8):
        c = a + d * l * q; sheet.stroke(np.stack([c - n * 7, c + n * 7]), 3, 'madder', 0)
    for w, dye, tone, k in ((1., 'madder', .7, 1.), (.66, 'saffron', .7, .78), (.30, 'white', .9, .5)):
        p = []
        for t in np.linspace(0, 1, 28):
            p.append(b + d * t * 62 * flame * k + n * w * 24 * np.sin(np.pi * t ** .7) * (1 + .25 * np.sin(t * 13)) + np.array([0, -1]) * t * t * 34)
        for t in np.linspace(1, 0, 28):
            p.append(b + d * t * 62 * flame * k - n * w * 24 * np.sin(np.pi * t ** .7) * (1 + .25 * np.cos(t * 12)) + np.array([0, -1]) * t * t * 34)
        sheet.fill(np.array(p), dye, tone, 6, 1.4 if w == 1. else 0)


def rock(sheet, c, r, seed=1):
    g = np.random.default_rng(seed); t = np.linspace(0, tau, 11, endpoint=False); p = np.stack([np.cos(t) * r * g.uniform(.85, 1.2, 11), np.sin(t) * r * .78 * g.uniform(.85, 1.15, 11)], 1) + c
    sheet.fill(curve(p), 'grey', .55, r * .5, 2.4)
    for i in range(5):
        a = g.uniform(0, tau); q = c + np.array([np.cos(a), np.sin(a)]) * r * g.uniform(.1, .5); sheet.stroke(curve([q, q + g.normal(size=2) * r * .2, q + g.normal(size=2) * r * .35], False, 12), 2, 'fold', .6)


def cape(sheet, neck, way, l, w, dye='madder', spots=None, seed=1, lining=None):
    """A cloak or a hide tied at the throat and streaming behind. way: angle it flies to."""
    g = np.random.default_rng(seed); d = np.array([np.cos(way), -np.sin(way)]); n = np.array([-d[1], d[0]]); neck = np.asarray(neck); t = np.linspace(0, 1, 60)
    mid = neck + d * (t * l)[:, None] + np.array([0, 1]) * (t ** 2 * l * .34)[:, None] + n * (np.sin(t * 5.2 + seed) * l * .05 * t)[:, None]
    half = w * (.16 + .84 * np.sin(np.pi * np.clip(t, 0, 1) * .52) ** 1.1)[:, None]
    e = np.gradient(mid, axis=0); e = np.stack([-e[:, 1], e[:, 0]], 1); e /= np.linalg.norm(e, axis=1, keepdims=True)
    k = np.arange(15) / 14; hem = np.stack([np.linspace(1, -1, 61)], 1); zig = .06 * l * np.abs(((np.linspace(0, 5, 61) % 1) - .5) * 2)
    end = mid[-1] + e[-1] * half[-1] * hem + d * zig[:, None]
    sheet.fill(np.concatenate([mid + e * half, end, (mid - e * half)[::-1]]), dye, .56, w * .35, 2.2)
    for i in range(-3, 4):
        u = i / 3.8; a = 6 + g.integers(0, 10); sheet.stroke(mid[a:-1] + e[a:-1] * half[a:-1] * u, 2.6, 'fold', .7)
    if spots:
        for i in range(26):
            a = g.integers(8, 58); q = mid[a] + e[a] * half[a] * g.uniform(-.85, .85); sheet.fill(oval(q, g.uniform(4, 7), .8), spots, .3, 0, 0)
    else:
        for u in (.86, -.86):
            sheet.stroke(mid[10:] + e[10:] * half[10:] * u, 3, 'gold', .3)
    return mid, e, half
