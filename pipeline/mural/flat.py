"""Brush and colour on a flat picture: everything that is not a figure.

A Flat is a sheet in metres, y up, that holds premultiplied colour. Shapes are
laid one over the other as a painter does it: first the field of colour, then
the line. Ships, trees, rocks, furniture and buildings are drawn here by hand
from general knowledge of vases and reliefs of 480-400 BC; no picture is copied.
"""
import numpy as np, cv2
from draw import hexa, smooth_line, even, noise2, INK, THIN
from inner import curve
import figure as fg

# Old Attic letters, after src/arch/attic-lettering.js, with a zeta added (an I with two bars, as on vases).
# Strokes of the letters on a grid from 1 to 9, across and up; ~ marks a bent one.
LET = {'Α': '1135597591 3575', 'Β': '1119 ~1959775515 ~1565836111', 'Γ': '115991', 'Δ': '11599111', 'Ε': '8919151181 1565', 'Ζ': '5159 2989 2181', 'Η': '111519 919599 1595', 'Θ': '~598895825122152859 4555', 'Ι': '5159', 'Κ': '111519 991591', 'Λ': '191184', 'Μ': '1119549991', 'Ν': '11199199', 'Ο': '~598895825122152859', 'Π': '11199991', 'Ρ': '1119 ~1959875515', 'Σ': '9919551191', 'Τ': '195999 5159', 'Υ': '195599 5551', 'Φ': '5159 ~588795835223152758', 'Χ': '115599 195591'}
# One hand for each painter. A sigma of three strokes, a rho with a tail and an
# upsilon like a V are the older way at Athens, usual down to the 440s (R. Meiggs,
# "The dating of fifth-century Attic inscriptions", JHS 86, 1966): the pictures of
# about 460 have them. Polygnotos came from Thasos and gets the four strokes of the
# islands. How any of these men wrote is not known; the hands are conjectural.
OLD = {'Σ': '89268421', 'Ρ': '11198715 3571', 'Υ': '195199', 'Ν': '11198389', 'Α': '115991 3474'}
HANDS = {
    'Panainos': dict(forms=OLD, lean=.10, wide=1.0, weight=1.05, loose=.022, gap=.88),
    'Mikon': dict(forms={**OLD, 'Ε': '1911 1987 1564 1182', 'Ο': '~587785735233253758'}, lean=-.05, wide=.84, weight=1.35, loose=.040, gap=.80, taper=(1., .25), colour='#6e2418'),
    'Polygnotos': dict(wide=1.16, weight=.80, loose=.010, gap=1.0, taper=(.8, .8), colour='#4a2a1c'),
    'Oinoe': dict(forms={k: OLD[k] for k in 'ΣΡ'}, wide=.96, weight=.72, loose=.014, gap=1.12, taper=(.9, .9), colour='#9a3a22'),
    'gate': dict(lean=.17, wide=.86, weight=.80, loose=.020, gap=.82, taper=(.35, .25), colour='#3c2318'),
    'victory': dict(wide=1.24, weight=1.30, loose=.010, gap=1.10, taper=(.9, .7), colour='#8a2f1e'),
    'Timainetos': dict(lean=-.10, wide=.95, weight=.95, loose=.024, gap=.90, colour='#5a2a1c'),
    'theatre': dict(lean=.04, wide=1.04, weight=.70, loose=.010, gap=1.20, taper=(.8, .6), colour='#2e1c16'),
    'street': dict(wide=1.10, weight=1.45, loose=.050, gap=.92, taper=(.9, .8), colour='#7a2a1c')}

OPEN = .15  # the lambda of Athens lies open to the right: what follows moves in


def _letter(c, hand=None): return (HANDS.get(hand, {}).get('forms', {}).get(c) or LET.get(c, '55')).split(' ')


def written(s, size, hand=None, gap=.86):
    """How long a name is when written."""
    h = HANDS.get(hand, {}); free = h.get('gap', gap) - .5; wd = .66 / 8 * h.get('wide', 1.); n = 0.
    for c in s: u = [int(q[k]) for q in _letter(c, hand) for q in [q.strip('~')] for k in range(0, len(q), 2)]; n += .5 if c == ' ' else (max(u) - min(u)) * wd + free - (OPEN if c == 'Λ' else 0)
    return size * (n - free)



def ribbon(p, breadth, rng, taper=(.4, .3), swell=.22, step=1.4):
    """The body of one brush stroke, as a polygon."""
    p = even(np.asarray(p, float), step)
    if len(p) < 2: return None
    n = len(p); L = np.linalg.norm(np.diff(p[:, :2], axis=0), axis=1).sum()
    if L < .6: return None
    s = np.linspace(0, L, n); lead = min(L * .45, breadth * 6 + 4); w = np.full(n, float(breadth)) * np.minimum(taper[0] + (1 - taper[0]) * np.clip(s / lead, 0, 1) ** .7, taper[1] + (1 - taper[1]) * np.clip((L - s) / lead, 0, 1) ** .7); k = max(3, int(L / 45)); w *= 1 + swell * np.interp(s, np.linspace(0, L, k), rng.uniform(-1, 1, k)); t = np.gradient(p[:, :2], axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); m = np.stack([-t[:, 1], t[:, 0]], 1) * np.maximum(w, .5)[:, None] / 2; return np.vstack([p[:, :2] + m, (p[:, :2] - m)[::-1]])


LINE = .0042  # breadth of a brush line, in units of the sheet; small boards ask for more


class Flat:
    def __init__(self, w, h, scale, seed=0, x0=0., y0=0., line=None):
        self.w, self.h, self.s, self.x0, self.y0, self.b = w, h, scale, x0, y0, line or LINE; self.W, self.H = int(round(w * scale)), int(round(h * scale)); self.im = np.zeros((self.H, self.W, 4), np.float32); self.rng = np.random.default_rng(seed); self._n = None

    def px(self, p): p = np.asarray(p, float); return np.c_[(p[:, 0] - self.x0) * self.s, (self.y0 + self.h - p[:, 1]) * self.s]

    def _put(self, polys, colour, alpha=1., clip=None, paint=None):
        q = np.vstack(polys); x0, y0 = np.floor(q.min(0)).astype(int) - 2; x1, y1 = np.ceil(q.max(0)).astype(int) + 3; x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, self.W), min(y1, self.H)
        if x1 <= x0 or y1 <= y0: return
        m = np.zeros((y1 - y0, x1 - x0), np.uint8)
        for p in polys: cv2.fillPoly(m, [np.round((p - [x0, y0]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        if clip is not None: c = np.zeros_like(m); [cv2.fillPoly(c, [np.round((self.px(p) - [x0, y0]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4) for p in (clip if isinstance(clip, list) else [clip])]; m = np.minimum(m, c)
        a = m.astype(np.float32)[..., None] / 255 * alpha; col = np.broadcast_to(hexa(colour).astype(np.float32), (*m.shape, 3))
        if paint is not None: gx, gy = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); col = paint(np.stack([gx / self.s + self.x0, self.y0 + self.h - gy / self.s], -1), col.copy()).astype(np.float32)
        r = self.im[y0:y1, x0:x1]; r[..., :3] = r[..., :3] * (1 - a) + col * a; r[..., 3:] = r[..., 3:] * (1 - a) + a

    def fill(self, p, colour, alpha=1., clip=None, paint=None): self._put([self.px(p)], colour, alpha, clip, paint)

    def line(self, p, w=1., colour=INK, alpha=1., taper=(.4, .3), clip=None, soft=0):
        q = self.px(p); q = smooth_line(q, soft) if soft else q; r = ribbon(q, max(self.b * w * self.s, .7), self.rng, taper)
        if r is not None: self._put([r], colour, alpha, clip)

    def shape(self, p, colour, w=1., ink=INK, alpha=1., paint=None, clip=None):
        p = np.asarray(p, float); self.fill(p, colour, alpha, clip, paint)
        if w: self.line(np.vstack([p, p[:1]]), w, ink, taper=(1, 1), clip=clip)

    def dot(self, c, r, colour=INK, alpha=1., clip=None): t = np.linspace(0, 2 * np.pi, 26)[:-1]; self.fill(np.c_[c[0] + r * np.cos(t), c[1] + r * np.sin(t)], colour, alpha, clip)

    def hatch(self, p, colour, lines, w=.4, alpha=.8):
        """Lines cut by an outline."""
        for l in lines: self.line(l, w, colour, alpha, clip=p)

    def text(self, s, x, y, size=.04, colour='#7a2a1c', back=False, w=None, slope=0., gap=.86, hand=None):
        """Names beside the figures. back: written from right to left. A dot stands between words.

        Each letter takes its own width, so that I and L leave no hole in a name. hand: whose, see HANDS."""
        h = HANDS.get(hand, {}); d = -1 if back else 1; pen = -.25 * size; free = (h.get('gap', gap) - .5) * size; wd = .66 / 8 * h.get('wide', 1.); lean = h.get('lean', 0.) / 8; colour = h.get('colour', colour)
        for c in s:
            if c == ' ': pen += size * .5; continue
            path = _letter(c, hand); u = [int(q[k]) for q in path for q in [q.strip('~')] for k in range(0, len(q), 2)] if c != ':' else [5]
            at = pen - (min(u) - 5) * wd * size; pen += (max(u) - min(u)) * wd * size + free - (OPEN * size if c == 'Λ' else 0); ox = x + d * at; oy = y + slope * at
            if c == ':': [self.dot((ox, oy + size * k), size * .06, colour) for k in (.3, .6)]; continue
            loose = h.get('loose', .02); jx, jy, js, ja = self.rng.normal(0, size * loose), self.rng.normal(0, size * loose), self.rng.normal(1, loose * 1.5), self.rng.normal(0, loose * 1.2)
            for q in path:
                bent = q[0] == '~'; q = q.strip('~')
                q = np.array([((int(q[k]) - 5) * wd * d + (lean * d + ja / 8) * (int(q[k + 1]) - 1), (int(q[k + 1]) - 1) / 8) for k in range(0, len(q), 2)]) * size * js + [ox + jx, oy + jy]
                self.line(even(C(q, 44) if bent else q, size * .04), (w or size * .11 / self.b) * h.get('weight', 1.), colour, .92, taper=h.get('taper', (.8, .7)))

    def grain(self, amount=1.):
        """Colour laid by hand is never even."""
        n = noise2(self.H, self.W, 26 * self.s / 500, self.rng, 3) * .045 + noise2(self.H, self.W, 5 * self.s / 500, self.rng, 2) * .03; self.im[..., :3] *= (1 + n * amount)[..., None]; return self

    def sprite(self): self.grain(); return self.im, (self.x0, self.y0 + self.h)


C = lambda p, n=None, step=.01: curve(p, n, step) if n else curve(p, step=step)
mix = lambda a, b, t: hexa(a) * (1 - t) + hexa(b) * t


# ---------------------------------------------------------------- growing things
def leaf(f, x, y, a, L, wide=.30, colour='#5f7f57', w=.45, vein=True):
    c, s = np.cos(a), np.sin(a); o = C([(0, 0), (.30, wide * .8), (.62, wide * .75), (1, 0), (.62, -wide * .75), (.30, -wide * .8), (0, 0)], 22) * L; p = np.c_[x + o[:, 0] * c - o[:, 1] * s, y + o[:, 0] * s + o[:, 1] * c]; f.shape(p, colour, w)
    if vein: f.line([(x, y), (x + c * L * .8, y + s * L * .8)], w * .6, mix(colour, '#24120e', .4))


def tree(kind='olive', h=1.6, scale=500, seed=0):
    """olive, laurel, pine, palm, cypress, plane, vine."""
    w = h * (.95 if kind not in ('cypress', 'palm') else .7); f = Flat(w, h * 1.06, scale, seed, -w / 2, -.02); r = f.rng; bark = '#7d5636'
    if kind == 'palm':
        t = C([(-.02, 0), (.01, h * .3), (-.01, h * .55), (.02, h * .72)], 40); wd = np.linspace(.045, .032, 40) * h / 1.6; f.shape(np.vstack([t + np.c_[wd, 0 * wd], (t - np.c_[wd, 0 * wd])[::-1]]), '#a5774a', 1)
        for i in range(2, 39, 2): f.line(C([(t[i, 0] - wd[i], t[i, 1] + .012), (t[i, 0], t[i, 1] - .008), (t[i, 0] + wd[i], t[i, 1] + .012)], 10), .5)
        top = t[-1]
        for a in np.radians([92, 60, 122, 34, 148, 8, 172, -18, 198]):
            L = h * r.uniform(.26, .32); sp = C([top, top + np.array([np.cos(a), np.sin(a)]) * L * .55 + [0, .05 * h], top + np.array([np.cos(a) * 1.0, np.sin(a) * .72 - .28]) * L], 26); f.line(sp, .9, '#3f5a35')
            for i in range(3, 26, 1): d = sp[i] - sp[i - 1]; g = np.arctan2(d[1], d[0]); [f.line([sp[i], sp[i] + np.array([np.cos(g + s * .75), np.sin(g + s * .75)]) * L * .20 * (1 - (i / 30) ** 2)], .75, '#5f7f45' if s > 0 else '#4d6a3b') for s in (1, -1)]
        for s in (-1, 1): [f.dot((top[0] + s * .035 * h / 1.6 + r.normal(0, .010), top[1] - .035 - .012 * k), .011, '#a63a26') for k in range(4)]
        return f.sprite()
    if kind == 'cypress':
        o = C([(0, h), (.055 * h, h * .72), (.085 * h, h * .40), (.060 * h, h * .14), (0, h * .09), (-.060 * h, h * .14), (-.085 * h, h * .40), (-.055 * h, h * .72), (0, h)], 60); f.shape([(-.016, 0), (.016, 0), (.012, h * .12), (-.012, h * .12)], bark); f.shape(o, '#47664a', 1)
        for i in range(70): y = r.uniform(.14, .95) * h; x = r.uniform(-.075, .075) * h; f.line(C([(x, y), (x * .8, y + .03 * h), (x * .5, y + .06 * h)], 8), .5, '#2c4231', clip=o)
        return f.sprite()
    # Trunk and boughs, leaf by leaf.
    lean = r.uniform(-.06, .06) * h; forks = []; tr = C([(0, 0), (lean * .6 + .02, h * .18), (lean - .015, h * .34), (lean, h * .46)], 40); thick = (.050 if kind == 'olive' else .034) * h / 1.6
    def bough(a, L, p, t0, deep):
        q = [np.array(p)]; b = a
        for i in range(12): b += r.normal(0, .09) + (.02 if np.cos(b) < 0 else -.02); q.append(q[-1] + np.array([np.cos(b), np.sin(b)]) * L / 12)
        q = np.array(q); wd = np.linspace(t0, t0 * .35, 13); n = np.gradient(q, axis=0); n = np.c_[-n[:, 1], n[:, 0]] / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); forks.append((q, wd, n, deep))
        if deep: [bough(a + s * r.uniform(.45, .85), L * r.uniform(.55, .75), q[r.integers(6, 11)], t0 * .5, deep - 1) for s in (1, -1)]
    for a in np.radians([90, 48, 132, 15, 165]) + r.normal(0, .1, 5): bough(a, h * r.uniform(.26, .36), tr[-1] - [0, r.uniform(0, .06) * h], thick * .62, 1)
    n = np.gradient(tr, axis=0); n = np.c_[-n[:, 1], n[:, 0]] / np.linalg.norm(n, axis=1, keepdims=True); wd = thick * np.interp(np.linspace(0, 1, 40), [0, .15, .6, 1], [1.7, 1.05, .85, .8]); out = np.vstack([tr + n * wd[:, None], (tr - n * wd[:, None])[::-1]])
    for q, w_, m, d in forks: f.shape(np.vstack([q + m * w_[:, None], (q - m * w_[:, None])[::-1]]), bark, .8)
    f.shape(out, bark, 1)
    for i in range(7): u = r.uniform(-.7, .7); a, b = sorted(r.integers(2, 38, 2)); f.line(tr[a:b + 1] + n[a:b + 1] * wd[a:b + 1, None] * u, .5, '#4a2f1d')
    if kind == 'olive': f.shape(C([(lean - .02, h * .22), (lean + .02, h * .25), (lean + .015, h * .19), (lean - .015, h * .18), (lean - .02, h * .22)], 16), '#4a2f1d', .6)
    cols = {'olive': ('#7f9068', '#5e7450', '#93a27c'), 'laurel': ('#4f7a4c', '#3d6341', '#66905a'), 'pine': ('#4b6b43', '#3b5638', '#5d7d4d'), 'plane': ('#6f8f4a', '#567540', '#86a35c'), 'vine': ('#6f8f4a', '#567540', '#86a35c')}[kind]
    for q, w_, m, d in forks:
        if d == 0 or True:
            for i in range(3, 13):
                for s in (1, -1):
                    if r.uniform() < .92:
                        g = np.arctan2(*(q[i] - q[i - 1])[::-1]) + s * r.uniform(.4, 1.1); c = cols[r.integers(0, 3)]; L = h * (.062 if kind in ('olive',) else .072)
                        if kind == 'pine': [f.line([q[i], q[i] + np.array([np.cos(g + e), np.sin(g + e)]) * L * 1.1], .5, c) for e in (-.5, -.25, 0, .25, .5)]
                        elif kind in ('plane', 'vine'): lobed(f, *(q[i] + np.array([np.cos(g), np.sin(g)]) * L * .3), g, L * 1.1, c)
                        else: leaf(f, *q[i], g, L * r.uniform(.8, 1.2), .20 if kind == 'olive' else .30, c)
            if kind == 'olive' and r.uniform() < .8: e = q[r.integers(5, 12)]; f.dot(e + [0, -.012], .0085, '#3a2a3a')
            if kind == 'pine': e = q[-1]; f.shape(C([e + [-.014, 0], e + [0, .030], e + [.014, 0], e + [0, -.012], e + [-.014, 0]], 16), '#8a5a33', .6)
            if kind == 'vine' and d == 0: grapes(f, *(q[-1] + [0, -.02]), .03 * h / 1.2)
    return f.sprite()


def lobed(f, x, y, a, L, colour):
    o = C([(0, 0), (.12, .36), (.36, .50), (.42, .26), (.72, .34), (.66, .10), (1, 0), (.66, -.10), (.72, -.34), (.42, -.26), (.36, -.50), (.12, -.36), (0, 0)], 40) * L; c, s = np.cos(a), np.sin(a); f.shape(np.c_[x + o[:, 0] * c - o[:, 1] * s, y + o[:, 0] * s + o[:, 1] * c], colour, .5); [f.line([(x, y), (x + np.cos(a + e) * L * .5, y + np.sin(a + e) * L * .5)], .3, '#2f4527') for e in (-.6, 0, .6)]


def grapes(f, x, y, r):
    for j, n in enumerate((3, 4, 3, 2, 1)): [(f.dot((x + (i - (n - 1) / 2) * r * .62, y - j * r * .55), r * .40, '#2b1a22'), f.dot((x + (i - (n - 1) / 2) * r * .62, y - j * r * .55), r * .33, '#6b2a4a')) for i in range(n)]


def reeds(w=1.2, h=.55, scale=500, seed=0):
    f = Flat(w, h, scale, seed, 0, 0); r = f.rng
    for i in range(int(w * 34)):
        x = r.uniform(.02, w - .02); H = h * r.uniform(.45, .92); b = r.normal(0, .05); p = C([(x, 0), (x + b * .4, H * .5), (x + b * 1.6, H)], 14); c = ('#7f8d4e', '#66793f', '#93a05e')[r.integers(0, 3)]; f.line(p, 1.6, '#33401f', taper=(.9, .1)); f.line(p, 1.0, c, taper=(.9, .1))
        if r.uniform() < .22: e = p[-1]; f.shape(C([e + [-.008, -.03], e + [-.009, .02], e + [0, .04], e + [.009, .02], e + [.008, -.03], e + [-.008, -.03]], 20), '#8a5a33', .6)
    return f.sprite()


def rock(w=.8, h=.35, scale=500, seed=0, colour='#c9ad84', plants=True):
    f = Flat(w, h + .1, scale, seed, 0, 0); r = f.rng; n = 9; x = np.linspace(0, w, n); y = h * np.sin(np.linspace(0, np.pi, n)) ** .6 * r.uniform(.72, 1.0, n); y[0] = y[-1] = 0; o = C(np.c_[x, y], 120); o = np.vstack([o, [[w, 0], [0, 0]]]); f.shape(o, colour, 1)
    for i in range(int(6 + 7 * w)): a = r.uniform(.08, .92) * w; b = r.uniform(.08, .8) * np.interp(a, x, y); L = r.uniform(.05, .14); f.line(C([(a, b), (a + L * .4, b + r.uniform(-.02, .035)), (a + L, b - r.uniform(0, .06))], 14), .6, '#7d5c3c', clip=o)
    f.fill(np.vstack([C(np.c_[x, y * .42], 60), [[w, 0], [0, 0]]]), '#9c7d58', .35)
    if plants:
        for i in range(int(3 + 4 * w)): a = r.uniform(.06, .94) * w; b = np.interp(a, x, y) - .004; [f.line(C([(a, b), (a + e * .3, b + .03), (a + e, b + r.uniform(.035, .07))], 8), .7, '#66793f', taper=(.9, .1)) for e in (-.03, -.012, .010, .028)]
    return f.sprite()


def ground(w, seed=0, scale=500, depth=.16, colour='#d2b88c', amp=.05, tufts=1., shade=True, ends=(0, 0)):
    """A rolling ground line in the manner told of Polygnotos; the colour runs out below it. ends: metres over which it runs out left and right."""
    f = Flat(w, depth + amp + .09, scale, seed, 0, -depth); r = f.rng; n = max(4, int(w / .38)); y = r.uniform(-.2, 1, n + 1) * amp; x = np.linspace(0, w, n + 1); o = C(np.c_[x, y], int(w * 90))
    f.fill(np.vstack([o, [[w, -depth], [0, -depth]]]), colour); gx = f.x0 + (np.arange(f.W) + .5) / scale; gy = f.y0 + f.h - (np.arange(f.H) + .5) / scale; top = np.interp(gx, o[:, 0], o[:, 1]); low = depth * (.62 + .38 * noise2(1, f.W, .30 * scale, r, 3)[0]); t = np.clip((top[None] - gy[:, None]) / np.maximum(low, .02)[None], 0, 1)
    side = np.clip(gx / ends[0], 0, 1) if ends[0] else 1; side = side * (np.clip((w - gx) / ends[1], 0, 1) if ends[1] else 1); f.im *= ((1 - t ** 1.7) * side)[..., None].astype(np.float32); f.line(o, 1.05, '#4a2f1d', taper=(.15, .15))
    if shade:
        for i in range(int(w * 16)): a = r.uniform(0, w); b = np.interp(a, o[:, 0], o[:, 1]) - r.uniform(.015, .07); f.line(C([(a, b), (a + .03, b + r.uniform(-.006, .008)), (a + r.uniform(.05, .10), b - .004)], 8), .45, '#8f6d47', .7)
    for i in range(int(w * 3.2 * tufts)):
        a = r.uniform(.02, w - .02); b = np.interp(a, o[:, 0], o[:, 1]) - r.uniform(0, .05)
        if r.uniform() < .7: [f.line(C([(a, b), (a + e * .3, b + .025), (a + e, b + r.uniform(.03, .06))], 8), .65, ('#66793f', '#7f8d4e')[r.integers(0, 2)], taper=(.9, .1)) for e in (-.026, -.010, .010, .026)]
        else: f.line([(a, b), (a, b + .05)], .5, '#66793f'); [f.dot((a + .010 * np.cos(q), b + .055 + .010 * np.sin(q)), .006, ('#f0e7d2', '#c9603f', '#e3b64a')[r.integers(0, 3)]) for q in np.linspace(0, 6.28, 6)[:-1]]
    return f.sprite()


def sea(w, h=.35, scale=500, seed=0, colour='#4f7f93', fish=3, shore=(0, 0), ink='#1f3440'):
    """Water with a crest above. shore: how far the land runs in below, left and right (0: the picture's edge)."""
    f = Flat(w, h + .06, scale, seed, 0, -h); r = f.rng; n = int(w / .16); x = np.linspace(0, w, n * 8 + 1); top = .016 * abs(np.sin(x / .16 * np.pi)) ** .6; v = np.linspace(0, 1, 40); bend = lambda s: s * (v ** 1.4) + (.035 * np.sin(v * 9 + seed) + .02 * np.sin(v * 23)) * (s > 0)
    L, R = np.c_[np.maximum(bend(shore[0]), 0), -h * v], np.c_[w - np.maximum(bend(shore[1]), 0), -h * v]; o = np.vstack([np.c_[x, top], R[1:], L[::-1][:-1]]); f.fill(o, colour); f.line(np.c_[x, top], 1.0, ink, taper=(.5, .5))
    for s, e in ((shore[0], L), (shore[1], R)):
        if s: f.line(e, 1.0, '#4a2f1d'); f.line(e + [.022 if e is L else -.022, 0], 1.3, '#dfe6da', .8, clip=o)
    for j in range(1, int(h / .055)):
        y = -j * .055; a = r.uniform(0, 6)
        for k in range(int(w / .30)): c = r.uniform(0, w); q = np.linspace(c, c + r.uniform(.10, .22), 14); f.line(np.c_[q, y + .009 * np.sin(q / .05 + a)], .7, '#dfe6da' if r.uniform() < .55 else '#2b4a59', .9, clip=o)
    for i in range(fish): dolphin(f, r.uniform(.25 + shore[0] * .6, w - .25), r.uniform(-h * .62, -h * .3), r.uniform(.16, .24), r.choice([-1, 1]), r.uniform(-.3, .3)) if r.uniform() < .5 else small_fish(f, r.uniform(.15 + shore[0], w - .15), r.uniform(-h * .85, -h * .3), r.uniform(.07, .12), r.choice([-1, 1]))
    return f.sprite()


def pool(w=1.6, h=.4, scale=500, seed=0, colour='#7f9a86', fish=1):
    """Standing water in low ground."""
    f = Flat(w, h, scale, seed, 0, -h); r = f.rng; t = np.linspace(0, 2 * np.pi, 15)[:-1]; o = C(np.c_[w / 2 + w * .485 * np.cos(t) * r.uniform(.90, 1, 14), -h / 2 + h * .47 * np.sin(t) * r.uniform(.84, 1, 14)][list(range(14)) + [0]], 160); f.shape(o, colour, .9, '#2f3d2c')
    for j in range(1, int(h / .05)):
        for k in range(int(w / .34)): c = r.uniform(0, w); q = np.linspace(c, c + r.uniform(.08, .20), 12); f.line(np.c_[q, -j * .05 + .006 * np.sin(q / .045)], .6, '#dfe6da' if r.uniform() < .6 else '#3f5a4c', .85, clip=o)
    for i in range(fish): small_fish(f, r.uniform(.3, .7) * w, r.uniform(-.6, -.35) * h, r.uniform(.07, .10), r.choice([-1, 1]))
    return f.sprite()


def dolphin(f, x, y, L, s=1, a=0.):
    o = C([(1, -.02), (.86, .06), (.55, .20), (.10, .24), (-.35, .10), (-.72, -.06), (-1, .12), (-.90, -.10), (-1.02, -.30), (-.72, -.18), (-.30, -.06), (.20, -.08), (.62, -.08), (.88, -.06), (1, -.02)], 70) * L / 2; c, q = np.cos(a), np.sin(a); R = lambda p: np.c_[x + s * (p[:, 0] * c - p[:, 1] * q), y + p[:, 0] * q + p[:, 1] * c]; f.shape(R(o), '#30424f', .8); f.fill(R(C([(.86, -.03), (.40, .02), (-.1, .0), (-.5, -.06), (-.1, -.05), (.4, -.07), (.86, -.05)], 40) * L / 2), '#d8d6c4'); f.shape(R(C([(.02, .22), (-.10, .42), (-.20, .17)], 10) * L / 2), '#30424f', .7); f.shape(R(C([(.36, -.06), (.22, -.28), (.16, -.05)], 10) * L / 2), '#30424f', .7); f.dot(R(np.array([[.72, .055]]) * L / 2)[0], .0035 * L / .2, '#f0e7d2')


def small_fish(f, x, y, L, s=1, colour='#c98a5a'):
    o = C([(1, 0), (.5, .34), (-.2, .30), (-.62, .06), (-1, .30), (-.86, 0), (-1, -.30), (-.62, -.06), (-.2, -.28), (.5, -.30), (1, 0)], 50) * L / 2; R = lambda p: np.c_[x + s * p[:, 0], y + p[:, 1]]; f.shape(R(o), colour, .7); f.dot(R(np.array([[.68, .06]]) * L / 2)[0], L * .035); f.line(R(C([(.42, .28), (.34, 0), (.42, -.24)], 8) * L / 2), .5); [f.line(R(C([(u, .16), (u - .06, 0), (u, -.16)], 6) * L / 2), .35) for u in (.12, -.08, -.28)]


# ---------------------------------------------------------------- ships
def ship(L=2.6, scale=500, seed=0, view='whole', sail=False, right=True, hull='#2b2320', band='#a63a26', oars=True, awning=False):
    """A war ship: ram and eye before, curved stern ornament behind. view 'stern': only the after part, as ships lie on a beach."""
    H = L * (.68 if sail else .44); f = Flat(L * 1.12, H * 1.02 + .05, scale, seed, -.02 * L, -.05 * L); r = f.rng; s = L
    keel = [(.985, .055), (.90, .060), (.80, .020), (.55, .004), (.30, .012), (.17, .040), (.09, .100), (.045, .170), (.050, .235), (.100, .270)]; gun = [(.118, .262), (.085, .225), (.095, .175), (.14, .128), (.22, .110), (.50, .102), (.78, .108), (.86, .124), (.885, .165), (.905, .170), (.905, .118), (.925, .092), (.985, .078), (1.0, .066), (.985, .055)]
    o = np.vstack([C(keel, 90), C(gun, 110)]) * s; f.shape(o, hull, 1.1)
    # Ram, wale, painted band and the eye.
    f.fill(np.vstack([C([(.20, .078), (.50, .066), (.80, .074), (.90, .088)], 40), C([(.90, .100), (.80, .088), (.50, .080), (.20, .094)], 40)]) * s, band, clip=o); f.line(C([(.13, .104), (.30, .060), (.55, .048), (.82, .058), (.97, .070)], 60) * s, .8, '#cf9a3f', clip=o); f.line(C([(.16, .066), (.30, .036), (.55, .026), (.80, .040)], 60) * s, .5, '#7a5a40', clip=o); f.shape(np.array([(.930, .086), (.990, .078), (1.002, .066), (.990, .056), (.930, .062)]) * s, '#b98a3a', .8, clip=None)
    e = np.array([.872, .100]) * s; k = .020 * s; f.shape(e + C([(-1, 0), (0, .62), (1.1, .05), (0, -.55), (-1, 0)], 24) * k, '#f0e7d2', .8); f.dot(e + [.1 * k, .02 * k], k * .36, '#2a1a14')
    # The plumes of the stern.
    for i, b in enumerate((0, .30, .60, .92)): f.line(C([(.070, .200), (.050 + .010 * i, .270 + .006 * i), (.085 + .022 * i, .325 - .004 * i), (.135 + .022 * i, .318 - .016 * i)], 24) * s, 2.2 - .2 * i, '#33201a', taper=(1, .35)); f.line(C([(.070, .200), (.050 + .010 * i, .270 + .006 * i), (.085 + .022 * i, .325 - .004 * i), (.135 + .022 * i, .318 - .016 * i)], 24) * s, 1.1 - .1 * i, band if i % 2 else '#cf9a3f', taper=(1, .3))
    f.shape(np.array([(.105, .255), (.110, .355), (.114, .355), (.114, .255)]) * s, '#8a5a30', .6)  # flagstaff
    # Rail and steering oars.
    f.line(np.array([(.18, .152), (.80, .150)]) * s, 1.0, '#8a5a30', taper=(1, 1)); [f.line(np.array([(x, .108), (x, .152)]) * s, .8, '#8a5a30', taper=(1, 1)) for x in np.linspace(.18, .80, 16)]
    for dx in (0, .022): f.line(np.array([(.150 + dx, .175), (.090 + dx, .020)]) * s, 1.6, '#6a4326', taper=(1, 1)); f.shape(np.array([(.108 + dx, .062), (.092 + dx, .064), (.066 + dx, -.022), (.082 + dx, -.026)]) * s, '#8a5a30', .7)
    if oars:
        for x in np.linspace(.22, .80, 24): a = np.array([x, .060]) * s; b = np.array([x - .052, -.040]) * s; f.line([a, b], 1.0, '#33201a', taper=(1, 1)); f.line([a, b], .55, '#c49a63', taper=(1, 1)); f.line([a + (b - a) * .78, b], 1.7, '#c49a63', taper=(.6, .9))
    if sail:
        f.line(np.array([(.50, .10), (.50, .60)]) * s, 2.4, '#6a4326', taper=(1, .7)); f.line(np.array([(.28, .565), (.72, .565)]) * s, 1.8, '#6a4326', taper=(.7, .7)); q = np.vstack([np.array([(.29, .560), (.71, .560)]), C([(.71, .560), (.735, .420), (.700, .270)], 20), C([(.700, .270), (.50, .235), (.300, .270)], 24), C([(.300, .270), (.270, .420), (.29, .560)], 20)]) * s; f.shape(q, '#efe3cb', 1); [f.line(C([(x, .560), (x + (x - .5) * .10, .42), (x + (x - .5) * -.02, .262)], 20) * s, .45, '#9a8a6c', clip=q) for x in np.linspace(.33, .67, 8)]; [f.line(np.array([(x, .262), (.5 + (x - .5) * .5, .15)]) * s, .4, '#5a4030') for x in (.31, .42, .58, .69)]; f.line(np.array([(.50, .60), (.88, .165)]) * s, .4, '#5a4030'); f.line(np.array([(.50, .60), (.13, .24)]) * s, .4, '#5a4030')
    im, (x0, y1) = f.sprite()
    if view == 'stern': im = im[:, :int((.62 * s - f.x0) * f.s)]
    if not right: im = im[:, ::-1]; x0 = -(x0 + im.shape[1] / f.s)
    return im, (x0, y1)


# ---------------------------------------------------------------- furniture and buildings
def couch(L=1.15, h=.36, scale=500, seed=0, cloth='#6e2233', c2='#cf9a3f', cushions=True, wood='#8a5a30', footboard=False):
    """A dining couch with turned or cut-out legs, mattress and striped pillows. Lying surface at y = h."""
    f = Flat(L + .1, h + .30, scale, seed, -.05, -.01); r = f.rng; y = h - .055
    for x, s in ((.035, 1), (L - .035, -1)):
        o = np.array([(-.030, 0), (.030, 0), (.026, .045), (.012, .075), (.024, .115), (.010, .150), (.026, .185), (.030, y), (-.030, y), (-.026, .185), (-.010, .150), (-.024, .115), (-.012, .075), (-.026, .045)]) * [1, 1] ; f.shape(o + [x, 0], wood, .9); f.dot((x, y - .035), .012, '#efe3cb'); f.line([(x - .02, .012), (x + .02, .012)], .6)
    f.shape([(0, y - .040), (L, y - .040), (L, y), (0, y)], wood, .9); f.line([(.06, y - .020), (L - .06, y - .020)], .5, '#efe3cb')
    m = np.vstack([C([(-.012, y), (-.018, y + .030), (.02, h), (L * .5, h + .004), (L - .02, h), (L + .018, y + .030), (L + .012, y)], 70)]); f.shape(m, cloth, .9); [f.line([(x, y + .004), (x, h)], .5, c2, clip=m) for x in np.linspace(.03, L - .03, 26)]
    d = C([(.10, y), (.12, y - .10), (.30, y - .085), (.48, y - .115), (.66, y - .080), (.84, y - .105), (L - .10, y)], 80); f.shape(d, cloth, .8); f.line(d[6:-6] + [0, .014], .7, c2)
    [f.line(C([(x, y), (x + .012, y - .05), (x + .004, y - .085)], 8), .45, '#24120e', .7, clip=d) for x in np.linspace(.16, L - .16, 11)]
    if cushions:
        for i, (dy, c) in enumerate(((0, '#efe3cb'), (.075, '#3f6797'))): o = C([(.005, h + dy), (-.012, h + .045 + dy), (.02, h + .085 + dy), (.14, h + .088 + dy), (.19, h + .05 + dy), (.17, h + .004 + dy), (.005, h + dy)], 44); f.shape(o, c, .9); [f.line(C([(x, h + dy - .01), (x + .012, h + .04 + dy), (x, h + .10 + dy)], 10), .7, '#a63a26' if i == 0 else '#efe3cb', clip=o) for x in (.045, .075, .115)]
    if footboard: f.shape([(L - .05, y), (L + .01, y), (L + .01, h + .10), (L - .05, h + .10)], wood, .9)
    return f.sprite()


def table(L=.62, h=.27, scale=500, seed=0, food=True):
    """A low table on three legs with meat strips, loaves and cups; it goes under the couch when they drink."""
    f = Flat(L + .08, h + .14, scale, seed, -.04, -.01); w = '#8a5a30'
    for x, s in ((.04, 1), (L - .10, 1), (L - .04, -1)): f.shape(C([(x - .016, 0), (x + .020 * s, 0), (x + .010, .03), (x + .016, h * .5), (x + .014, h - .02), (x - .014, h - .02), (x - .010, h * .5), (x - .016, 0)], 30), w, .8)
    f.shape([(0, h - .024), (L, h - .024), (L, h), (0, h)], w, .9)
    if food:
        for x in np.linspace(.07, L - .20, 3): f.shape(C([(x - .035, h), (x - .030, h + .022), (x, h + .032), (x + .030, h + .022), (x + .035, h), (x - .035, h)], 20), '#d9a75e', .7); f.line([(x - .015, h + .012), (x + .015, h + .024)], .4)
        [f.line(C([(x, h - .024), (x + .008, h - .07), (x - .004, h - .12)], 10), 1.6, '#8c3a2a', taper=(1, .5)) for x in np.linspace(.12, L - .16, 5)]
        kyl(f, L - .09, h, .055)
    return f.sprite()


def kyl(f, x, y, r, colour='#2a201c'): f.shape(C([(x - r * .45, y), (x + r * .45, y), (x + r * .10, y + r * .22), (x + r * .10, y + r * .45), (x + r * .7, y + r * .70), (x + r, y + r * 1.05), (x - r, y + r * 1.05), (x - r * .7, y + r * .70), (x - r * .10, y + r * .45), (x - r * .10, y + r * .22), (x - r * .45, y)], 60), colour, .5); [f.line(C([(x + s * r * .85, y + r * .85), (x + s * r * 1.35, y + r * .95), (x + s * r * 1.3, y + r * 1.15), (x + s * r * .98, y + r * 1.02)], 14), 1.0, colour) for s in (1, -1)]


def seat(kind='stool', w=.34, h=.44, scale=500, seed=0, cloth='#a63a26', wood='#8a5a30', d=0.):
    """stool, folding stool, chair (its back to the left), throne, rock. Sitting height h."""
    f = Flat(w * 2.4, h * 2.5, scale, seed, -w * .8, -.01); y = h - .03
    if kind == 'stool':
        for x in (.02, w - .02): f.shape(np.array([(x - .012, 0), (x + .012, 0), (x + .020, y * .45), (x + .010, y * .52), (x + .022, y), (x - .022, y), (x - .010, y * .52), (x - .020, y * .45)]), wood, .8)
        f.shape([(-.015, y - .03), (w + .015, y - .03), (w + .015, y), (-.015, y)], wood, .8)
    if kind == 'folding': [f.line(C([(a, 0), ((a + b) / 2 + .01, y * .5), (b, y)], 14), 4.0, INK, taper=(1, 1)) or f.line(C([(a, 0), ((a + b) / 2 + .01, y * .5), (b, y)], 14), 2.6, wood, taper=(1, 1)) for a, b in ((0, w), (w, 0))]
    if kind == 'chair':
        for p in (C([(-.10, 0), (-.03, y * .55), (.0, y)], 16), C([(w + .08, 0), (w + .02, y * .55), (w, y)], 16)): f.line(p, 6.4, INK, taper=(.7, 1)); f.line(p, 4.4, wood, taper=(.7, 1))
        b = C([(.0, y), (-.03, y + .22), (-.14, y + .46)], 20); f.line(b, 6.4, INK, taper=(1, .8)); f.line(b, 4.4, wood, taper=(1, .8)); f.shape(C([(-.20, y + .34), (-.14, y + .44), (-.06, y + .50), (-.04, y + .47), (-.11, y + .40), (-.16, y + .32), (-.20, y + .34)], 24), wood, .8); f.shape([(-.01, y - .03), (w + .01, y - .03), (w + .01, y), (-.01, y)], wood, .8)
    if kind == 'throne':
        f.shape([(0, y - .035), (w, y - .035), (w, y), (0, y)], wood, .9)
        for x in (.02, w - .02): f.shape(np.array([(x - .022, 0), (x + .022, 0), (x + .016, y * .3), (x + .026, y * .4), (x + .014, y * .5), (x + .022, y), (x - .022, y), (x - .014, y * .5), (x - .026, y * .4), (x - .016, y * .3)]), wood, .8); f.dot((x, y * .72), .010, '#efe3cb')
        f.shape(np.array([(-.01, y), (.03, y), (.02, y + .52), (-.03, y + .52)]), wood, .9); f.shape(C([(-.05, y + .50), (0, y + .58), (.05, y + .52), (.03, y + .50), (-.05, y + .50)], 20), '#cf9a3f', .8); f.line([(.02, y + .20), (w - .02, y + .20)], 3.4, INK, taper=(1, 1)); f.line([(.02, y + .20), (w - .02, y + .20)], 2.2, wood, taper=(1, 1)); f.line([(w - .02, y), (w - .02, y + .20)], 2.6, wood, taper=(1, 1)); f.shape([(.03, y * .52), (w - .03, y * .52), (w - .03, y * .52 + .02), (.03, y * .52 + .02)], wood, .6)
    if kind != 'rock':
        c = C([(-.02, y), (-.015, y + .035), (w * .5, y + .042), (w + .015, y + .035), (w + .02, y)], 30); f.shape(c, cloth, .8); [f.line([(x, y), (x, y + .04)], .5, '#efe3cb', clip=c) for x in np.linspace(.02, w - .02, 8)]
    return f.sprite()


def altar(w=.46, h=.48, scale=500, seed=0, fire=True, blood=True, colour='#efe6d2'):
    f = Flat(w + .3, h + .55, scale, seed, -.15, -.01); r = f.rng; f.shape([(-.03, 0), (w + .03, 0), (w + .03, .05), (-.03, .05)], colour); f.shape([(0, .05), (w, .05), (w, h - .07), (0, h - .07)], colour); f.shape([(-.03, h - .07), (w + .03, h - .07), (w + .04, h), (-.04, h)], colour)
    for s, x in ((1, -.04), (-1, w + .04)): t = np.linspace(0, 5.2, 30); f.line(np.c_[x + s * (.03 + .026 * (1 - t / 7) * np.cos(t + 1.6)), h + .022 + .024 * (1 - t / 7) * np.sin(t + 1.6)], .9)
    f.line([(-.03, h - .045), (w + .03, h - .045)], .6, '#a63a26'); [f.fill([(x, h - .066), (x + .022, h - .066), (x + .011, h - .048)], '#3f6797') for x in np.arange(-.02, w + .01, .036)]
    if blood: [f.line(C([(x, h - .07), (x + r.normal(0, .004), h - .07 - L * .5), (x + r.normal(0, .004), h - .07 - L)], 10), 1.3, '#8c2a1c', .85, taper=(1, .3)) for x, L in zip(r.uniform(.04, w - .04, 6), r.uniform(.05, .20, 6))]
    if fire:
        for i in range(6): x = w * .5 + r.uniform(-.13, .13); f.line([(x - .07, h + .012 * (i % 3)), (x + .07, h + .014 + .012 * (i % 3))], 3.0, '#5a3a22', taper=(.9, .9))
        for d, c in ((1, '#c9472a'), (.68, '#e0902f'), (.38, '#f0cf6a')): f.fill(C([(w * .5 - .13 * d, h + .02), (w * .5 - .15 * d, h + .10 * d), (w * .5 - .07 * d, h + .17 * d), (w * .5 - .08 * d, h + .26 * d), (w * .5 + .01 * d, h + .19 * d), (w * .5 + .04 * d, h + .33 * d), (w * .5 + .08 * d, h + .16 * d), (w * .5 + .14 * d, h + .12 * d), (w * .5 + .12 * d, h + .02)], 60), c, .95)
    return f.sprite()


def column(h=1.7, w=.13, scale=500, seed=0, order='doric', colour='#efe6d2'):
    f = Flat(w * 2.4, h + .03, scale, seed, -w * 1.2, -.01); q = lambda y: w / 2 * (1 - .16 * y / h); y1 = h - .10
    if order == 'doric': f.shape([(-q(0), 0), (q(0), 0), (q(y1), y1), (-q(y1), y1)], colour); f.shape(C([(-q(y1), y1), (-w * .72, y1 + .05), (w * .72, y1 + .05), (q(y1), y1), (-q(y1), y1)], 30), colour); f.shape([(-w * .8, y1 + .05), (w * .8, y1 + .05), (w * .8, h), (-w * .8, h)], colour)
    else:
        f.shape([(-w * .75, 0), (w * .75, 0), (w * .75, .02), (-w * .75, .02)], colour); f.shape(C([(-w * .62, .02), (-w * .70, .035), (-w * .55, .055), (w * .55, .055), (w * .70, .035), (w * .62, .02), (-w * .62, .02)], 30), colour); f.shape([(-q(0), .055), (q(0), .055), (q(y1), y1), (-q(y1), y1)], colour); f.shape(C([(-w * .7, y1 + .05), (w * .7, y1 + .05), (w * .62, y1), (-w * .62, y1), (-w * .7, y1 + .05)], 30), colour)
        for s in (1, -1): t = np.linspace(0, 11, 60); f.line(np.c_[s * (w * .72 + .030 * (1 - t / 12.5) * np.cos(t)), y1 + .010 + .030 * (1 - t / 12.5) * np.sin(t)], .8)
        f.shape([(-w * .8, h - .035), (w * .8, h - .035), (w * .8, h), (-w * .8, h)], colour)
    for u in np.linspace(-.8, .8, 7): f.line([(u * q(0) * .98, .06 if order != 'doric' else .005), (u * q(y1), y1)], .4, '#9a8a6c')
    return f.sprite()


def wall(w=1.6, h=1.4, scale=500, seed=0, gate=None, battlements=True, colour='#dcc9a2', tower=0):
    f = Flat(w + .1, h + .22, scale, seed, -.05, 0); r = f.rng; f.shape([(0, 0), (w, 0), (w, h), (0, h)], colour)
    if battlements: n = max(2, int(w / .20)); [f.shape([(i * w / n + .01, h), ((i + .55) * w / n, h), ((i + .55) * w / n, h + .11), (i * w / n + .01, h + .11)], colour, .9) for i in range(n)]
    for j in range(1, int(h / .13)):
        f.line([(0, j * .13), (w, j * .13 + r.normal(0, .003))], .5, '#8f7650')
        [f.line([(x, j * .13), (x + r.normal(0, .003), j * .13 - .13)], .45, '#8f7650') for x in np.arange((j % 2) * .16 + .08, w, .32) + r.normal(0, .02)]
    if gate: a, b, t = gate; f.shape([(a, 0), (b, 0), (b, t), (a, t)], '#4a2f1d'); f.shape([(a - .05, t), (b + .05, t), (b + .05, t + .07), (a - .05, t + .07)], '#c9ad7c'); f.line([((a + b) / 2, 0), ((a + b) / 2, t)], .8, '#1c120c'); [f.dot((x, y), .010, '#cf9a3f') for x in np.linspace(a + .04, b - .04, 6) for y in np.linspace(.12, t - .08, 5)]
    return f.sprite()


def front(w=1.3, h=1.5, scale=500, seed=0, n=4, red='#a63a26'):
    """A little temple seen from the front, as painters set one behind a scene."""
    f = Flat(w + .12, h, scale, seed, -.06, 0); c = '#efe6d2'; hc = h * .62; [f.shape([(-.03 + .015 * i, .03 * i), (w + .03 - .015 * i, .03 * i), (w + .03 - .015 * i, .03 * i + .03), (-.03 + .015 * i, .03 * i + .03)], c, .7) for i in range(3)]; f.shape([(.06, .09), (w - .06, .09), (w - .06, hc), (.06, hc)], '#7a4a34', .5)
    for x in np.linspace(.07, w - .07, n): im, (x0, y1) = column(hc - .09, .09, scale, seed, 'doric'); f.stamp(im, x + x0, y1 + .09)
    f.shape([(-.01, hc), (w + .01, hc), (w + .01, hc + .06), (-.01, hc + .06)], c, .8); f.shape([(-.01, hc + .06), (w + .01, hc + .06), (w + .01, hc + .14), (-.01, hc + .14)], c, .8); k = n * 2 - 1; [f.shape([(x - .018, hc + .062), (x + .018, hc + .062), (x + .018, hc + .138), (x - .018, hc + .138)], '#3f6797', .5) for x in np.linspace(.03, w - .03, k)]
    a = hc + .14; f.shape([(-.05, a), (w + .05, a), (w / 2, h - .06)], c, .9); f.shape([(.10, a + .02), (w - .10, a + .02), (w / 2, h - .11)], '#3f6797', .5); f.shape(C([(w / 2 - .035, h - .065), (w / 2 - .02, h - .02), (w / 2, h - .005), (w / 2 + .02, h - .02), (w / 2 + .035, h - .065), (w / 2 - .035, h - .065)], 24), red, .7)
    return f.sprite()


def _stamp(self, im, x, y1):
    """Lay another sheet on this one: its upper left corner at x, y1."""
    h, w = im.shape[:2]; a = int(round((x - self.x0) * self.s)); b = int(round((self.y0 + self.h - y1) * self.s)); x0, y0, x1, y2 = max(a, 0), max(b, 0), min(a + w, self.W), min(b + h, self.H)
    if x1 <= x0 or y2 <= y0: return
    s = im[y0 - b:y2 - b, x0 - a:x1 - a]; r = self.im[y0:y2, x0:x1]; r[:] = r * (1 - s[..., 3:]) + s


Flat.stamp = _stamp


def pot(kind='krater', size=1., scale=500, seed=0, colour='#a9532b', dark='#2a201c', wreath=True):
    """A clay or bronze vessel standing on the ground."""
    P = np.array(fg.VASE[kind]) * size; w, h = P[:, 0].max(), P[:, 1].max(); f = Flat(w * 3.2, h * 1.12 + .02, scale, seed, -w * 1.6, -.01); q = C(P, 60); o = np.vstack([q, (q * [-1, 1])[::-1]]); f.shape(o, colour, 1)
    for a, b in ((0, .10), (.86, 1.01)): f.fill([(-w, a * h), (w, a * h), (w, b * h), (-w, b * h)], dark, clip=o)
    if wreath: [leaf(f, x, h * .78, (0.5 if i % 2 else -.5), h * .10, .3, dark, .2, False) for i, x in enumerate(np.linspace(-w, w * .9, 16)) if abs(x) < w]; f.line([(-w, h * .35), (w, h * .35)], .8, dark, clip=o)
    H = {'krater': [(.086, .110), (.112, .124), (.112, .080), (.066, .062)], 'hydria': [(.062, .100), (.082, .118), (.080, .132), (.060, .128)], 'amphora': [(.030, .218), (.050, .212), (.056, .170), (.050, .160)]}.get(kind)
    if H: [f.line(C(np.array(H) * size * [s, 1], 20), 2.4, dark) for s in (1, -1)]
    f.line(np.vstack([o, o[:1]]), 1, INK, taper=(1, 1)); return f.sprite()


def herm(h=1.05, scale=500, seed=0):
    """A herm: pillar with a bearded head and arm stumps (the plain sort)."""
    f = Flat(.5, h + .05, scale, seed, -.25, -.01); c = '#efe6d2'; y = h - .24; f.shape([(-.12, 0), (.12, 0), (.12, .06), (-.12, .06)], c); f.shape([(-.085, .06), (.085, .06), (.095, y), (-.095, y)], c); f.shape([(-.14, y - .10), (.14, y - .10), (.14, y - .05), (-.14, y - .05)], c, .8); f.shape(C([(-.05, y), (-.045, y + .05), (.05, y + .05), (.05, y), (-.05, y)], 20), c, .8)
    head = C([(-.055, y + .20), (-.01, y + .235), (.045, y + .215), (.062, y + .165), (.078, y + .115), (.062, y + .105), (.058, y + .08), (.080, y + .02), (.050, y - .02), (.012, y + .03), (-.030, y + .05), (-.070, y + .02), (-.075, y + .12), (-.055, y + .20)], 80); f.shape(head, c); f.shape(C([(-.055, y + .20), (-.01, y + .235), (.045, y + .215), (.050, y + .185), (.0, y + .175), (-.02, y + .13), (-.035, y + .05), (-.070, y + .02), (-.075, y + .12), (-.055, y + .20)], 60), '#8a5a38', .8); f.shape(C([(.020, y + .10), (.058, y + .082), (.080, y + .02), (.050, y - .02), (.012, y + .03), (.0, y + .075), (.020, y + .10)], 40), '#8a5a38', .8); f.dot((.048, y + .150), .006); f.line(C([(.035, y + .165), (.050, y + .170), (.060, y + .162)], 8), .6); return f.sprite()


def tripod(h=.72, scale=500, seed=0, colour='#cf9a3f'):
    f = Flat(.5, h + .02, scale, seed, -.25, -.01)
    for x, b in ((-.14, -.17), (.14, .17), (0, .02)): f.line([(x, h * .72), (b, 0)], 4.2, INK, taper=(1, 1)); f.line([(x, h * .72), (b, 0)], 2.7, colour, taper=(1, 1))
    f.shape(C([(-.16, h * .74), (-.13, h * .58), (0, h * .52), (.13, h * .58), (.16, h * .74), (-.16, h * .74)], 40), colour)
    for s in (1, -1): t = np.linspace(0, 6.28, 30); f.line(np.c_[s * .105 + .058 * np.cos(t), h * .86 + .058 * np.sin(t)], 3.0, INK, taper=(1, 1)); f.line(np.c_[s * .105 + .058 * np.cos(t), h * .86 + .058 * np.sin(t)], 1.7, colour, taper=(1, 1))
    f.line(C([(-.12, h * .30), (0, h * .26), (.13, h * .30)], 14), 1.3, colour); return f.sprite()


def garland(w=.8, drop=.14, scale=500, seed=0, c=('#4f7a4c', '#66905a'), berries='#a63a26', ribbons=True):
    f = Flat(w + .1, drop + .22, scale, seed, -.05, -drop - .12); r = f.rng; p = C([(0, 0), (w * .25, -drop * .75), (w * .5, -drop), (w * .75, -drop * .75), (w, 0)], int(w * 70))
    for i in range(1, len(p) - 1): d = p[i + 1] - p[i - 1]; a = np.arctan2(d[1], d[0]); [leaf(f, *p[i], a + s * .6, .045, .30, c[r.integers(0, len(c))], .4) for s in (1, -1)]; (r.uniform() < .22) and f.dot(p[i] + r.normal(0, .008, 2), .007, berries)
    if ribbons: [f.line(C([(x, 0), (x + .012, -.05), (x - .008, -.10)], 10), 1.8, '#a63a26', taper=(1, .5)) for x in (0, w)]; [f.dot((x, .004), .008, '#cf9a3f') for x in (0, w)]
    return f.sprite()


def dog(L=.6, kind='run', scale=500, seed=0, colour='#8a5a34', belly='#d9b98a'):
    """A Laconian hound, lean and long in the snout, looking right. L: nose to rump."""
    f = Flat(L * 1.75, L * 1.05, scale, seed, -L * .55, -.02); s = L; P = lambda q, n=60: C(np.array(q) * s, n)
    def leg(pts, back=False): c = tuple(hexa(colour) * (.80 if back else 1)); q = P(pts, 24); w = np.linspace(.105, .038, len(q))[:, None] * s; t = np.gradient(q, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); m = np.c_[-t[:, 1], t[:, 0]] * w / 2; f.shape(np.vstack([q + m, (q - m)[::-1]]), c, .7)
    legs = {'run': ([(.72, .44), (.90, .34), (1.05, .30), (1.12, .31)], [(.12, .46), (-.02, .30), (-.20, .26), (-.36, .16), (-.42, .15)], [(.68, .42), (.80, .26), (.98, .20), (1.05, .20)], [(.10, .46), (.02, .26), (-.16, .18), (-.30, .06), (-.36, .05)]),
            'stand': ([(.74, .44), (.76, .24), (.75, .04), (.81, .01)], [(.20, .46), (.22, .28), (.13, .20), (.17, .03), (.23, .01)], [(.66, .42), (.66, .22), (.64, .04), (.70, .01)], [(.10, .46), (.10, .28), (.00, .20), (.04, .03), (.10, .01)]),
            'sit': ([(.72, .50), (.74, .26), (.72, .04), (.78, .01)], [(.24, .20), (.40, .14), (.30, .03), (.44, .01)], [(.64, .46), (.64, .24), (.61, .04), (.68, .01)], [(.16, .22), (.34, .16), (.22, .03), (.36, .01)])}[kind]
    leg(legs[0], True); leg(legs[1], True)
    tail = {'run': [(.06, .56), (-.14, .62), (-.32, .60), (-.46, .70)], 'stand': [(.06, .56), (-.10, .50), (-.20, .38), (-.30, .42)], 'sit': [(.08, .10), (-.10, .05), (-.28, .06), (-.40, .14)]}[kind]; f.line(P(tail, 24), 4.6, INK, taper=(1, .4)); f.line(P(tail, 24), 3.2, colour, taper=(1, .4))
    body = [(1.14, .66), (1.10, .70), (.99, .74), (.92, .81), (.86, .80), (.76, .70), (.62, .64), (.42, .60), (.24, .62), (.10, .58), (.03, .48), (.08, .40), (.20, .42), (.36, .44), (.52, .38), (.66, .34), (.76, .38), (.82, .52), (.90, .60), (1.02, .61), (1.12, .62), (1.14, .66)]
    if kind == 'sit': body = [(1.06, .86), (1.02, .90), (.91, .93), (.84, 1.00), (.78, .98), (.68, .88), (.54, .74), (.36, .54), (.18, .34), (.08, .14), (.12, .02), (.30, .02), (.42, .18), (.54, .30), (.66, .42), (.74, .60), (.82, .78), (.94, .81), (1.04, .82), (1.06, .86)]
    o = P(body, 110); f.shape(o, colour, .9); up = .24 if kind == 'sit' else 0; dx = -.08 if kind == 'sit' else 0
    f.fill(P([(.76, .40), (.60, .38), (.40, .46), (.22, .44), (.40, .42), (.56, .37), (.70, .35), (.76, .40)], 40), belly, .8, clip=o) if kind != 'sit' else None
    for q in ([(.24, .60), (.18, .52), (.20, .43)], [(.70, .60), (.66, .50), (.70, .40)], [(.40, .57), (.38, .50), (.42, .46)], [(.48, .56), (.46, .49), (.50, .44)]):
        if kind != 'sit': f.line(P(q, 12), .6, '#4a2a18')
    e = [(.90 + dx, .79 + up), (.83 + dx, .84 + up), (.76 + dx, .76 + up), (.80 + dx, .69 + up), (.87 + dx, .72 + up), (.90 + dx, .79 + up)]; f.shape(P(e, 26), tuple(hexa(colour) * .72), .7); f.dot((np.array([.99 + dx, .705 + up]) * s), .011 * s, INK); f.dot((np.array([1.135 + dx, .672 + up]) * s), .016 * s, INK); f.line(P([(1.12 + dx, .64 + up), (1.03 + dx, .645 + up)], 8), .6)
    b = [(.80, .66), (.77, .58), (.80, .53)]; f.line(P([(x + dx * 1.4, y + up * .8) for x, y in b], 10), 2.4, '#a63a26', taper=(1, 1)); leg(legs[2]); leg(legs[3]); return f.sprite()
