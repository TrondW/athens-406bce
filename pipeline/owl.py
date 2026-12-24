"""Athena's owl, drawn once and set into four things: a tall tapestry, a long pennant, a round shield,
and the hangings on rods along the festival road.

    python3.11 pipeline/owl.py [--view DIR]

The bird follows the Athenian tetradrachms of about 450 to 410: body to the right in three-quarter view,
head turned full to us, olive sprig and small crescent behind the head, ΑΘΕ before it. Plumage after the
little owl (Athene noctua): white brows, a pale band under the beak, spots in rows on the crown, streaks on
the breast, barred quills. Tones are worked as weavers work them, light and dark wefts running into each
other like the teeth of combs. The coin type is attested. That cloths, pennants or shields with it hung on
walls and gates in 406 is OUR CONJECTURE (the owner's wish), as are their borders and colours.
"""
import sys
from pathlib import Path
import cv2
import numpy as np
from scipy.interpolate import splev, splprep
from scipy.ndimage import distance_transform_edt, gaussian_filter

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'pipeline')); sys.path.insert(0, str(ROOT / 'pipeline/pebbles'))
from lay import NAMES, R, Drawing, circle
from ornament import *
from weaves import WOOL, across, chequer, dots, ends, lozenges

WOOL.update(sea=(74, 34, 58), deep=(38, 50, 80), sun=(208, 146, 52), white=(236, 226, 204), ink=(36, 28, 27), iris=(222, 160, 48), leaf=(120, 128, 78), leafdark=(70, 82, 52),
            b0=(48, 35, 30), b1=(88, 62, 45), b2=(132, 98, 68), b3=(176, 141, 98), b4=(209, 182, 138), b5=(233, 219, 190))
RAMP = ['b0', 'b1', 'b2', 'b3', 'b4', 'b5']
OWN = ['ink', 'white', 'iris', 'umber']
WOOL['umber'] = (70, 46, 34)


def smooth(points, closed=True, n=240):
    p = np.array(points, float)
    if closed:
        p = np.vstack([p, p[:1]])
    t, _ = splprep(p.T, s=0, per=closed, k=min(3, len(p) - 1))
    return np.array(splev(np.linspace(0, 1, n), t)).T


class Owl:
    """Units: the bird is about 100 wide and 132 high; y down. k: pixels to the unit."""
    W, H = 104, 136

    def __init__(s, k):
        s.k, s.w, s.h = k, int(Owl.W * k), int(Owl.H * k)
        s.tone = np.zeros((s.h, s.w), np.float32); s.on = np.zeros((s.h, s.w), bool)
        s.own = np.full((s.h, s.w), -1, np.int8)
        s.draw()

    def mask(s, *polys):
        m = np.zeros((s.h, s.w), np.uint8)
        for p in polys:
            cv2.fillPoly(m, [np.round(np.asarray(p) * s.k * 16).astype(np.int32)], 1, shift=4)
        return m > 0

    def stroke(s, p, w, within=None, taper=False):
        """A line of width w (or w0..w1..w2 along it)."""
        p = np.asarray(p, float); m = np.zeros((s.h, s.w), np.uint8)
        d = np.gradient(p, axis=0); n = np.stack([-d[:, 1], d[:, 0]], 1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        t = np.linspace(0, 1, len(p)); r = np.interp(t, np.linspace(0, 1, len(np.atleast_1d(w))), np.atleast_1d(w)) / 2
        if taper:
            r = r * np.sin(np.pi * np.clip(t * .94 + .03, 0, 1)) ** .5
        cv2.fillPoly(m, [np.round(np.concatenate([p + n * r[:, None], (p - n * r[:, None])[::-1]]) * s.k * 16).astype(np.int32)], 1, shift=4)
        for q, a in ((p[0], r[0]), (p[-1], r[-1])):
            cv2.circle(m, tuple(np.round(q * s.k * 16).astype(int)), max(1, int(a * s.k * 16)), 1, -1, shift=4)
        m = m > 0
        return m if within is None else m & within

    def round(s, m, depth, light=(.55, -.55, .62)):
        """Light on a swelling form as far in as `depth` units."""
        d = np.minimum(distance_transform_edt(m) / s.k, depth) / depth
        h = np.sqrt(np.clip(1 - (1 - d) ** 2, 0, 1)) * depth
        h = gaussian_filter(h, s.k * .5)
        gy, gx = np.gradient(h, 1 / s.k); n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        l = np.array(light) / np.linalg.norm(light)
        return np.clip((n * l).sum(-1), 0, 1)

    def lay(s, m, tone):
        s.tone[m] = (np.zeros_like(s.tone) + tone)[m]; s.on |= m; s.own[m] = -1

    def ink(s, m, tone=None, own='ink'):
        if tone is None:
            s.own[m] = OWN.index(own)
        else:
            s.tone[m] = tone; s.own[m] = -1
        s.on |= m

    def edge(s, m, w=1.1):
        """A contour in dark brown that swells on the shaded side, thins towards the light and is lost in places."""
        ys, xs = np.nonzero(m); p = int(w * s.k * 2) + 3
        cut = np.s_[max(0, ys.min() - p):min(s.h, ys.max() + p + 1), max(0, xs.min() - p):min(s.w, xs.max() + p + 1)]
        q = m[cut]; out, inn = distance_transform_edt(~q) / s.k, distance_transform_edt(q) / s.k
        f = gaussian_filter(out - inn, s.k * .8); gy, gx = np.gradient(f); l = np.maximum(np.hypot(gx, gy), 1e-9)
        y, x = np.mgrid[cut] / s.k
        drift = .5 * np.sin(x * .21 + y * .13 + 1.7) + .5 * np.sin(y * .29 - x * .17 + w * 3)      # a hand that presses and lets go
        wide = w * np.clip(.50 + .62 * (-gx * .60 + gy * .80) / l + .34 * drift, 0, 1.25); wide[wide < w * .16] = 0
        z = np.zeros_like(m); z[cut] = (~q & (out < wide * .85)) | (q & (inn < wide * .42))
        s.ink(z, own='umber')

    def draw(s):
        k = s.k; Y, X = np.mgrid[0:s.h, 0:s.w] / k
        # ---- tail: three barred quills under the wing tip ----
        for i, (a, b) in enumerate([((36, 104), (22, 131)), ((41, 107), (28, 133)), ((46, 109), (34.5, 133))]):
            a, b = np.array(a, float), np.array(b, float); d = b - a; n = np.array([-d[1], d[0]]) / np.hypot(*d)
            q = np.concatenate([[a - n * 3.4], [a + (b - a) * .85 - n * 3.6], [b - n * 1.8], [b + n * 1.8], [a + (b - a) * .85 + n * 3.6], [a + n * 3.4]])
            m = s.mask(q); t = ((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / (d @ d)
            s.lay(m, .50 + .22 * s.round(m, 2.5)); s.ink(m & (((t * 5.2 + .25) % 1) < .32) & (t < .93), .86)
            s.ink(s.stroke(np.linspace(a, b, 20), .5, m), .14); s.edge(m, .8)
        # ---- legs in white down, feet with bare toes ----
        for far, hip, foot in ((True, (69, 101), (77.5, 124)), (False, (57, 104), (60, 126.5))):
            hx, hy = hip; fx, fy = foot
            m = s.mask(smooth([(hx - 7.5, hy - 5), (hx + 7, hy - 6), (hx + 7.2, hy + 4), (fx + 3.6, fy - 8), (fx + 3.0, fy - 1), (fx - 2.6, fy - 1), (fx - 3.4, fy - 8), (hx - 6.8, hy + 5)]))
            s.lay(m, (.60 if far else .74) + .30 * s.round(m, 5))
            for j in range(4):
                for i in range(3):
                    c = np.array([fx - 2 + 2.1 * i + (1 if j % 2 else 0) + (hx - fx) * (.18 * (3 - j)), fy - 4.2 - 3.6 * (3 - j) * .95])
                    s.ink(s.stroke(np.array([c, c + [.25, 1.7]]), (.9, .45), m), .36)
            s.edge(m, .9)
            toes = [(-6.6, 3.2), (.4, 5.0), (7.2, 3.6)] if not far else [(-4.6, 3.6), (2.0, 5.0), (8.2, 3.2)]
            for tx, ty in toes:
                a, b = np.array([fx + tx * .15, fy - 1.4]), np.array([fx + tx, fy + ty])
                mid = (a + b) / 2 + [tx * .10, -1.7]
                p = smooth([a, mid, b], False, 26); toe = s.stroke(p, (2.6, 2.9, 2.3))
                s.lay(toe, .62 + .26 * s.round(toe, 1.4)); 
                for q in (.35, .55, .75):
                    c = p[int(q * 25)]; d = p[min(25, int(q * 25) + 1)] - p[int(q * 25) - 1]; n = np.array([-d[1], d[0]]) / np.hypot(*d)
                    s.ink(s.stroke(np.array([c - n * 1.2, c + n * 1.2]), .32, toe), .26)
                s.edge(toe, .7)
                d = (b - mid) / np.hypot(*(b - mid)); claw = smooth([b, b + d * 2.0 + [0, .5], b + d * 3.0 + [0, 2.0]], False, 14)
                s.ink(s.stroke(claw, (1.9, 1.3, .35)))
        # ---- body: one full egg leaning back, the breast forward ----
        body = s.mask(smooth([(45, 40), (74, 42), (82.5, 56), (85, 71), (82, 86), (75, 99), (64, 109), (52, 113), (42, 112), (33, 106), (29, 92), (30, 74), (35, 56)]))
        s.lay(body, .40 + .56 * s.round(body, 24))
        # Streaks run with the down: from the throat out over the breast and in to the belly.
        rng = np.random.default_rng(7)
        for j in range(13):
            v = j / 12; y0 = 50 + v * 57
            left, right = 50 + 7 * np.sin(v * 2.6) - 8 * v ** 2, 83.5 - 1.5 * abs(v - .38) * 4 - 20 * max(0, v - .45) ** 1.35 * 1.6
            n = max(3, round((right - left) / 5.0))
            for i in range(n + 1):
                q = (i + (.5 if j % 2 else 0)) / n
                if q > 1.0:
                    continue
                c = np.array([left + (right - left) * q, y0 + 4.5 * np.sin(np.pi * q) - 1.5 + rng.normal() * .25])
                lean = (q - .45) * 1.5 - 1.2 * v; l = 2.4 + 1.3 * np.sin(np.pi * (v * .85 + .1))
                p = smooth([c, c + [lean * .4, l * .5], c + [lean * 1.0 - .2, l]], False, 12)
                s.ink(s.stroke(p, (.45, 1.55, .35), body), .20 if q < .75 else .30)
                s.ink(s.stroke(np.array([c + [-1.1, .2], c + [-1.0 + lean * .3, l * .7]]), (.5, .3), body & (s.own < 0)), .97)
        s.edge(body, 1.0)
        # ---- wing: coverts in scales, then the quills, each a step longer ----
        F = smooth([(46, 48), (56, 54), (61.5, 65), (61, 79), (54.5, 93), (43, 107), (24, 124)], False, 200)
        B = smooth([(37, 47), (30.5, 57), (26.5, 71), (23.5, 86), (20.5, 101), (18, 114), (16.5, 126)], False, 200)
        at = lambda t, b: (F[(np.clip(t, 0, 1) * 199).astype(int)] * (1 - np.asarray(b))[..., None] + B[(np.clip(t, 0, 1) * 199).astype(int)] * np.asarray(b)[..., None]) if np.ndim(t) else F[int(np.clip(t, 0, 1) * 199)] * (1 - b) + B[int(np.clip(t, 0, 1) * 199)] * b
        wing = s.mask(np.concatenate([F, B[::-1]]))
        N = 8
        for i in range(N):
            b0, b1 = i / N, (i + 1.30) / N; end = .70 + .30 * ((i + .6) / N) ** .8
            t = np.linspace(.30, end, 50); b1 = min(b1, 1)
            one, two = at(t, np.full(50, b0)), at(t, np.full(50, b1)); tip = at(end + .045, (b0 + b1) / 2)
            q = smooth(np.concatenate([one[::5], [tip], two[::-5]]), True, 160) if False else np.concatenate([one, [at(end + .03, b0 * .7 + b1 * .3), tip, at(end + .025, b0 * .3 + b1 * .7)], two[::-1]])
            m = s.mask(q); s.lay(m, .34 + .20 * s.round(m, 2.4, (.7, -.3, .6)) + .10 * i / N)
            for j in range(9):                             # pale bars on the outer web, as on every owl's quill
                t0 = .345 + j * .078 + .018 * (i % 2)
                if t0 + .03 > end:
                    break
                p = np.array([at(t0 + .012 * np.sin(q * np.pi), b0 + (b1 - b0) * (.10 + .50 * q)) for q in np.linspace(0, 1, 8)])
                s.ink(s.stroke(p, (1.1, 1.9, 1.4), m), .92 if i > 1 else .80)
            s.ink(s.stroke(at(t, np.full(50, b0 + (b1 - b0) * .60)), .42, m), .10); s.edge(m, .75)
        rows = [(.02, 7), (.095, 8), (.175, 8), (.26, 8), (.345, 8)]
        for j, (t0, n) in reversed(list(enumerate(rows))):
            for i in range(-1, n + 1):
                b = (i + (.5 if j % 2 else 0)) / n; w = .56 / n; L = .105 + .012 * j
                if b + w < -.02 or b - w > 1.02:
                    continue
                e = np.linspace(-1, 1, 15)
                p = np.array([at(t0 + L * (1 - abs(u) ** 2.6), np.clip(b + u * w, 0, 1)) for u in e])
                top = np.array([at(max(0, t0 - .05), np.clip(b + u * w, 0, 1)) for u in e[::-1]])
                m = s.mask(np.concatenate([p, top])); s.lay(m, .44 + .24 * s.round(m, 3) + .07 * (4 - j) / 4)
                c = np.array([at(t0 + L * .62, np.clip(b + u * w * .42, 0, 1)) for u in np.linspace(-1, 1, 6)])
                s.ink(s.stroke(c, (1.3, 2.3, 1.3), m), .97)
                s.ink(s.stroke(p, (.34, .72, .34)), .08)
        cap = s.mask(np.concatenate([at(np.linspace(0, .06, 10), np.zeros(10)), at(np.linspace(.06, 0, 10), np.ones(10))]))
        s.lay(cap & wing, .60)
        s.ink(s.stroke(F[6:138], (.3, 1.3, 1.5, .9, .4)), own='umber'); s.ink(s.stroke(B[30:185], (.2, .9, 1.1, .7)), own='umber')
        # ---- head: broad and low, a little tilted, looking straight at us ----
        c, tilt = np.array([61.5, 29.5]), np.radians(-3.5); ct, st = np.cos(tilt), np.sin(tilt)
        P = lambda p: np.asarray(p, float) @ np.array([[ct, st], [-st, ct]]) + c
        head = s.mask(P(smooth([(0, -20.5), (13, -20), (22, -14.5), (26.5, -4), (26, 8), (19.5, 17.5), (8, 22), (-8, 22), (-20, 17.5), (-26.5, 8), (-27, -4), (-22, -14.5), (-13, -20)])))
        s.lay(head, .30 + .46 * s.round(head, 13, (.35, -.6, .72)))
        for r, n in ((1.0, 15), (.80, 12), (.60, 9), (.41, 7), (.22, 4)):     # spots of the crown, in arcs as the die-cutters set their dots
            for i in range(n):
                a = np.pi * (1.06 + .88 * (i + .5) / n); q = P((np.cos(a) * 23.5 * r ** .8, np.sin(a) * 18.2 * r - 1.0 + (1 - r) * -3))
                d = np.array([np.cos(a), np.sin(a)])
                s.ink(s.stroke(np.array([q - d * .8, q + d * .9]), (1.3, 1.7), head), .97)
        # two pale patches on the throat, open in the middle under the beak
        for sg in (-1, 1):
            s.ink(s.stroke(P(smooth([(sg * 5.2, 17.2), (sg * 9.5, 17.4), (sg * 14.6, 15.0), (sg * 19.4, 10.2)], False, 40)), (1.2, 3.4, 3.0, .6), head), .97)
            for u, v in ((3.0, 19.6), (7.6, 20.2), (12.2, 18.6), (16.2, 15.8), (1.6, 17.0)):
                q = P((sg * u, v)); s.ink(s.stroke(np.array([q, q + P((sg * .3, 1.7)) - c]), (1.1, .5), head), .14)
        eyes = [np.array([-11.2, 1.2]), np.array([11.2, 1.2])]
        for e in eyes:
            sg = np.sign(e[0]); d = np.hypot((X - P(e)[0]), (Y - P(e)[1])); a = np.arctan2(Y - P(e)[1], X - P(e)[0])
            disc = s.mask(P(smooth([e + (np.cos(q) * (12.2 + 1.6 * max(0, sg * np.cos(q))), np.sin(q) * 11.6) for q in np.linspace(0, tau, 24, False)]))) & head
            s.lay(disc, .74 + .22 * np.clip((d - 6) / 6, 0, 1))
            ray = (np.abs(((a / tau * 40) % 1) - .5) < .15 + .012 * d) & (d > 8.0) & (d < 11.7)
            s.ink(disc & ray, .46)
            s.ink(cv2.morphologyEx(disc.astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((max(3, int(.7 * k) | 1),) * 2, np.uint8)) > 0, .16)
        # brows: two white strokes that meet over the beak and give the look
        for sg in (-1, 1):
            s.ink(s.stroke(P(smooth([(sg * .4, 1.5), (sg * 3.4, -5.6), (sg * 9.5, -10.2), (sg * 17.0, -11.0), (sg * 22.6, -7.6)], False, 50)), (2.6, 4.2, 4.0, 3.0, .8), head), 1.0)
            s.ink(s.stroke(P(smooth([(sg * 2.6, -1.0), (sg * 5.6, -5.2), (sg * 11.4, -7.6), (sg * 17.4, -6.6), (sg * 20.8, -2.8)], False, 50)), (.8, 1.7, 1.9, 1.5, .4), head))
        for e in eyes:
            q = P(e); d = np.hypot(X - q[0], Y - q[1])
            # Eye: dark rim, golden iris that pales below, round pupil; the upper lid cuts the circle.
            s.ink(d < 7.3); s.ink(d < 6.3, own='iris'); s.ink((d < 6.3) & (d > 5.0) & (Y > q[1] + 1.4), .93)
            s.ink((d < 6.3) & (Y < q[1] - 3.9 + .05 * (X - q[0]) ** 2 * .6)); s.ink(np.hypot(X - q[0], Y - q[1] + .1) < 3.35)
        # beak with its cere, whiskers beside it
        for sg in (-1, 1):
            for j in range(4):
                s.ink(s.stroke(P(smooth([(sg * 2.2, 4.0 + j * 1.7), (sg * (4.4 + .3 * j), 7.6 + j * 1.9), (sg * (5.0 + .2 * j), 11.4 + j * 1.3)], False, 14)), (1.1, .9, .3), head), 1.0 if j % 2 == 0 else .55)
        beak = s.mask(P(smooth([(0, 1.0), (2.1, 3.6), (2.6, 7.0), (1.6, 10.6), (0, 13.8), (-1.6, 10.6), (-2.6, 7.0), (-2.1, 3.6)])))
        s.lay(beak, .48 + .42 * s.round(beak, 3)); s.ink(beak & (np.abs((X - c[0]) * ct + (Y - c[1]) * st) < .32) & (Y > c[1] + 3), .95)
        s.edge(beak, .6); s.edge(head, 1.0)
        s.on |= s.own >= 0


def sprig(d, at, r, kinds=('leaf', 'leafdark'), berry='red', stem='line', turn=0):
    """Two olive leaves and a fruit on a short twig, as on the coin."""
    c, q = np.cos(turn), np.sin(turn); f = lambda p: np.asarray(p, float) @ np.array([[c, q], [-q, c]]) * r + at
    d.fill(f(thick(spline([(-1.0, -.62), (-.45, -.30), (.05, .12), (.30, .72)], n=10), .075)), stem)
    for a, b, w in (((-.40, -.27), (-.62, .74), .165), ((.02, .08), (.92, -.52), .165), ((-.80, -.52), (-.12, -1.0), .12)):
        a, b = np.array(a), np.array(b); t = np.linspace(0, 1, 26); v = b - a; n = np.array([-v[1], v[0]]) / np.hypot(*v); bow = .07 * np.sin(np.pi * t)[:, None] * n
        g = (np.sin(np.pi * t ** .85) ** .85 * w)[:, None] * n; m = a + v * t[:, None] + bow
        d.fill(f(np.concatenate([m + g, (m - g)[::-1]])), kinds[0]); d.fill(f(np.concatenate([m, (m - g)[::-1]])), kinds[1])
        d.fill(f(thick(m[1:-3], .022)), stem)
    d.fill(f(circle(np.array([.12, .50]) + [.24, .02], .185)), berry)


def crescent(d, at, r, kind, turn=-.5):
    """Small waning moon, horns away from the bird: two arcs through the same tips."""
    e, c = 1.95, .46; tip = np.array([np.cos(e), np.sin(e)]); q = np.hypot(tip[0] + c, tip[1]); f = np.arctan2(tip[1], tip[0] + c)
    t = np.linspace(-e, e, 40); u = np.linspace(f, -f, 40)
    p = np.concatenate([np.stack([np.cos(t), np.sin(t)], 1), np.stack([q * np.cos(u) - c, q * np.sin(u)], 1)]) * [-1, 1]
    k, z = np.cos(turn), np.sin(turn); d.fill(p @ np.array([[k, z], [-z, k]]) * r + at, kind)


def palmettes(d, S, n, kind, heart, other):
    """n palmettes with a lotus between each two, so that the band ends as it begins."""
    m = 2 * n - 1; h = S.width; L = S.length / m; up = lambda u: np.arctan2(*(S(np.array([u, h])) - S(np.array([u, 0])))[::-1])
    for i in range(m):
        u = (i + .5) * L
        if i % 2:
            lotus(d, S(np.array([u, h * .10])), up(u), h * .80, kind, other)
        else:
            palmette(d, S(np.array([u, h * .16])), up(u), h * .78, kind, heart, 7, False)
        if i < m - 1:
            t = np.linspace(0, np.pi, 24); d.row(S(np.stack([u + L / 2 - np.cos(t) * L * .5, h * (.13 - .085 * np.sin(t))], 1)), kind, .0095)


def letters(d, x, y, h, step, kind, cell=3.4):
    """ΑΘΕ as the die-cutters of about 430 to 410 set it: thin strokes that widen a little at the ends, no two
    of one size or quite upright, theta small and dotted. The edges climb in steps of `cell` texels, as weft must."""
    was = d.kind.copy(); rng = np.random.default_rng(449)
    for i, (g, size, lean, dx) in enumerate((('Α', 1.0, .05, .02), ('Θ', .80, -.03, -.05), ('Ε', .95, -.075, .03))):
        c, q = np.cos(lean), np.sin(lean); o = np.array([x + dx * h, y + i * step]); f = lambda p: np.asarray(p, float) @ np.array([[c, q], [-q, c]]) * h * size + o

        def stroke(a, b, w=.098, end=1.6, bow=.012):
            t = np.linspace(0, 1, 24); a, b = np.array(a, float), np.array(b, float); v = b - a; n = np.array([-v[1], v[0]]) / np.hypot(*v)
            r = (w / 2 * (1 + (end - 1) * (np.exp(-t / .075) + np.exp(-(1 - t) / .075))) * (1 + .06 * rng.normal()))[:, None]
            m = a + v * t[:, None] + n * (np.sin(np.pi * t) * bow * rng.normal())[:, None]
            d.fill(f(np.concatenate([m + n * r, (m - n * r)[::-1]])), kind)
        if g == 'Α':
            stroke((-.37, .5), (.02, -.5)); stroke((.36, .49), (-.02, -.5)); stroke((-.24, .20), (.25, .13), .07, 1.25)
        elif g == 'Θ':
            t = np.linspace(0, tau, 70); r = 1 + .025 * np.sin(2 * t + .6); d.fill(f(thick(np.stack([.45 * np.cos(t) * r, .49 * np.sin(t) * r], 1), .098)), kind); d.fill(f(circle(np.array([.01, -.01]), .085)), kind)
        else:
            stroke((-.27, -.5), (-.25, .5)); stroke((-.27, -.45), (.27, -.49), .08); stroke((-.26, .01), (.20, -.02), .075); stroke((-.25, .45), (.29, .42), .08)
    m = d.kind != was; d.kind[:] = was; n = int(cell * PX); r = max(2, int(cell * PX * .66)); H, W = m.shape
    yy = np.minimum(np.arange(H) // r * r + r // 2, H - 1); xx = np.minimum(np.arange(W) // n * n + n // 2, W - 1)
    m = m[yy][:, xx]; d.kind[m] = ALL.index(kind)


PX = 2                                       # drawing pixels to the texel
EXTRA = ['leaf', 'leafdark']
ALL = NAMES + EXTRA


class Cloth(Drawing):
    def lines(s):
        for pts, k, size, closed in s.rows:
            cv2.polylines(s.kind, [np.round(s.px(pts) * 16).astype(np.int32)], closed, ALL.index(k), max(2, int(size * R * .62)), cv2.LINE_8, 4)
        s.rows.clear()

    def clip(s, was, x0, y0, x1, y1):
        """Whatever ran over the edge of a band is woven under again."""
        s.lines(); a, b = [np.round(s.px(np.array(p))).astype(int) for p in ((x0, y0), (x1, y1))]
        keep = np.zeros(s.kind.shape, bool); keep[a[1]:b[1], a[0]:b[0]] = True; s.kind[~keep] = was[~keep]

    def put(s, m, kind, size=None):
        s.kind[m] = ALL.index(kind)

    def picture(s, dye, birds, grain=.045):
        """Colours in linear light. birds: [(Owl, its top left in metres of the drawing)]."""
        s.lines()
        lin = lambda n: (np.array(WOOL[n], float) / 255) ** 2.2
        pal = np.array([lin(dye.get(k, k if k in WOOL else next(iter(dye.values())))) for k in ALL])
        rng = np.random.default_rng(406); H, W = s.kind.shape
        lot = gaussian_filter(rng.normal(size=(H, 1, len(ALL))), (7, 0, 0)) * 4.0 * .030 + rng.normal(size=(H, 1, len(ALL))) * .028
        c = pal[s.kind]; c *= 1 + lot[np.arange(H)[:, None], 0, s.kind][..., None]
        # Combs of weft between two tones: threshold rises and falls along each group of picks.
        ramp = np.array([lin(n) for n in RAMP]); own = np.array([lin(n) for n in OWN])
        for owl, at in birds:
            x0, y0 = [int(round(v)) for v in s.px(np.array(at))]; yy, xx = np.mgrid[0:owl.h, 0:owl.w]
            comb = (np.abs(((yy // 2) % 4) - 1.5) - 1) * .10 + (np.sin(xx * .11 + np.sin(yy * .013) * 2) * .045)
            body = ramp[np.clip(np.floor((owl.tone + comb * .55) * 6), 0, 5).astype(int)]
            body = np.where((owl.own >= 0)[..., None], own[np.maximum(owl.own, 0)], body)
            t, l = max(0, -y0), max(0, -x0); q, r = min(owl.h, H - y0), min(owl.w, W - x0)
            body, on = body[t:q, l:r] * (1 + lot[y0 + t:y0 + q, :, :1]), owl.on[t:q, l:r]
            c[y0 + t:y0 + q, x0 + l:x0 + r][on] = body[on]
        use = gaussian_filter(rng.normal(size=(H // 8 + 1, W // 8 + 1)), 9); use = cv2.resize((use / use.std()).astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
        return np.clip(c * (1 + .03 * use + rng.normal(size=(H, W)) * grain)[..., None], 0, 1)



class Mm:
    """Draws on a cloth in millimetres from its top left corner."""
    def __init__(s, w, h, wide):
        s.q = wide * PX / R / w; s.w, s.h = w, h; s.d = Cloth(w * s.q, h * s.q, 'red')

    def at(s, x, y):
        return np.array([(x - s.w / 2) * s.q, (y - s.h / 2) * s.q])

    def band(s, x0, y0, x1, y1, kind):
        s.d.rect(*s.at(x0, y0), *s.at(x1, y1), kind)

    def row(s, x0, y1, x1, h):               # a strip that stands on y1
        return Strip(tuple(s.at(x0, y1)), 0, (x1 - x0) * s.q, h * s.q, True)

    def side(s, x, y0, y1, w):
        return Strip(tuple(s.at(x, y0)), np.pi / 2, (y1 - y0) * s.q, w * s.q, True)

    def bird(s, tail, ground, unit):
        """The owl with the tip of its tail at `tail`, its claws on `ground`; `unit` mm to a unit."""
        return Owl(unit * s.q * R), s.at(tail - 16.5 * unit, ground - (Owl.H - 2.4) * unit)


def net(m, x0, y0, x1, y1, nx, ny, light, line):
    """Rosettes in a net of lozenges, the same from above and below (the embroidered linen of Koropi has such a net)."""
    d = m.d; dx, dy = (x1 - x0) / nx, (y1 - y0) / ny
    for i in range(-ny, nx + 1):
        for u in ((1, 1), (1, -1)):
            p = [m.at(x0 + i * dx, y0 if u[1] > 0 else y1), m.at(x0 + (i + ny) * dx, y1 if u[1] > 0 else y0)]
            d.fill(thick(np.array(p), 7 * m.q), line)
    for j in range(2 * ny + 1):
        for i in range(nx + 1):
            c = m.at(x0 + (i + .5 * (j % 2)) * dx, y0 + j * dy / 2)
            if j % 2 == 0:
                star(d, c, 15 * m.q, 4, 'white', 'white', .5)
    for j in range(2 * ny):
        for i in range(nx + 1):
            c = m.at(x0 + (i + (0 if j % 2 else .5)) * dx, y0 + (j + 1) * dy / 2 - (0 if j % 2 else dy / 2) + (0 if j % 2 else dy / 2))
            rosette(d, c, min(dx, dy) * .20 * m.q, 'white' if (i + j) % 2 else light, 'red', 8, .39)


def hanging(dye, light, dark):
    """The cloth of 1.25 by 3 m. The gates cut wide cloths, pennants and shields from it: rows and columns
    in millimetres are fixed in src/data/gate-hangings.js (SHEET)."""
    m = Mm(1250, 3000, 1024); d = m.d
    # Upper edge: palmettes.
    m.band(0, 14, 1250, 26, light); palmettes(d, m.row(40, 146, 1210, 112), 7, 'white', 'dark' if dark else 'ochre', light)
    d.lines(); m.band(0, 150, 1250, 157, light); m.band(0, 157, 1250, 180, 'white')
    # Sides: the key, from the upper edge to the hem.
    for x in (0, 1250 - 150):
        m.band(x, 180, x + 150, 1778, 'red'); m.band(x, 1978, x + 150, 2588, 'red')
    for y0, y1 in ((190, 1770), (1986, 2582)):
        meander(d, m.side(38, y0, y1, 100), light); meander(d, m.side(1112, y0, y1, 100), light)
    for x in (18, 1222):
        m.band(x, 180, x + 10, 1778, light); m.band(x, 1978, x + 10, 2588, light)
    d.lines()
    # The bird's own field.
    m.band(150, 180, 1100, 1778, light); m.band(162, 192, 1088, 1766, 'red'); m.band(170, 200, 1080, 1758, 'dark')
    unit = 10.2; birds = [m.bird(196, 1758, unit)]
    twig, stem = ('red', 'line') if dark else ('ochre', 'ochre')
    sprig(d, m.at(312, 368), 104 * m.q, ('leaf', 'leafdark'), twig, stem); crescent(d, m.at(262, 640), 42 * m.q, 'red' if dark else 'white')
    letters(d, *m.at(985, 960), 152 * m.q, 206 * m.q, 'red' if dark else 'white')
    # Laurel, its white rule above.
    m.band(0, 1778, 1250, 1800, 'white'); m.band(0, 1800, 1250, 1965, 'red'); laurel(d, m.row(30, 1956, 1220, 148), 'white', light); d.lines(); m.band(0, 1965, 1250, 1978, light)
    # The lower field.
    m.band(150, 1978, 1100, 2588, light); m.band(162, 1978, 1088, 2588, 'dark'); was = d.kind.copy()
    net(m, 170, 1978, 1080, 2588, 6, 4, light, 'red' if dark else light); d.clip(was, *m.at(162, 1978), *m.at(1088, 2588))
    # Hem: a wave, a madder stripe, tongues.
    m.band(0, 2588, 1250, 2600, light); m.band(0, 2600, 1250, 2612, 'white'); m.band(0, 2612, 1250, 2780, 'red')
    wave(d, m.row(-10, 2770, 1290, 138), 'white'); m.band(0, 2780, 1250, 2796, light); m.band(0, 2796, 1250, 2850, 'grey'); m.band(0, 2850, 1250, 2862, light); m.band(0, 2862, 1250, 3000, 'red')
    tongues(d, Strip(tuple(m.at(0, 2862)), 0, 1250 * m.q, 116 * m.q, False), ('white', light))
    return d.picture(dye, birds)


def pennant(dye):
    """.95 by 3.9 m under a short yard: owl, moon and sprig, the letters below one another, laurel, two tails."""
    m = Mm(950, 3900, 250); d = m.d
    m.band(0, 0, 950, 3900, 'dark'); m.band(0, 0, 950, 130, 'red'); m.band(0, 130, 950, 160, 'ochre'); m.band(0, 172, 950, 186, 'white')
    for x in (0, 890):
        m.band(x, 160, x + 60, 3900, 'ochre')
    for x in (74, 866):
        m.band(x, 186, x + 10, 3060, 'white')
    birds = [m.bird(120, 1500, 9.6)]; sprig(d, m.at(225, 345), 88 * m.q, ('leaf', 'leafdark'), 'ochre', 'ochre'); crescent(d, m.at(190, 600), 44 * m.q, 'white')
    m.band(60, 1500, 890, 1530, 'ochre'); m.band(60, 1540, 890, 1552, 'white')
    letters(d, *m.at(475, 1790), 350 * m.q, 440 * m.q, 'white', 2.5)
    m.band(60, 2900, 890, 2930, 'ochre'); m.band(60, 2930, 890, 3060, 'red'); m.band(60, 3060, 890, 3090, 'ochre'); m.band(0, 3090, 950, 3900, 'red')
    for x in (225, 725):
        leaf(d, m.at(x, 3800), m.at(x, 3150), 150 * m.q, 'ochre', 'red')
    return d.picture(dye, birds)


def shield(dye):
    """Painted, not woven: the round face of a hoplite's shield, the rim in its wall."""
    m = Mm(890, 890, 744); d = m.d; c = m.at(445, 445); r = 445 * m.q
    d.rect(*m.at(0, 0), *m.at(890, 890), 'line'); d.fill(circle(c, r * .985), 'dark')
    d.fill(circle(c, r * .885), 'white'); d.fill(circle(c, r * .868), 'dark')
    tongues(d, Ring(tuple(c), r * .885, r * .965), ('white', 'ochre'), .55)
    birds = [m.bird(196, 764, 4.78)]
    sprig(d, m.at(212, 272), 66 * m.q, ('leaf', 'leafdark'), 'ochre', 'line'); crescent(d, m.at(186, 438), 26 * m.q, 'white')
    letters(d, *m.at(694, 400), 102 * m.q, 128 * m.q, 'white', 3)
    return d.picture(dye, birds, .012)


def skyphos(dye):
    """The owl between two olive sprays, as on the cups that every house had: a strip of 1.1 by .4 m."""
    m = Mm(1100, 400, 744); d = m.d; m.band(0, 0, 1100, 400, 'dark'); m.band(0, 0, 1100, 14, 'ochre'); m.band(0, 386, 1100, 400, 'ochre'); m.band(0, 366, 1100, 376, 'white')
    birds = [m.bird(462, 366, 2.44)]
    for e in (-1, 1):
        x = 550 + e * 190
        d.fill(thick(spline([m.at(x, 352), m.at(x + e * 26, 250), m.at(x + e * 20, 140), m.at(x - e * 6, 52)], n=12), 7 * m.q), 'ochre')
        for i, y in enumerate((300, 240, 180, 122)):
            for f in (-1, 1):
                q = m.at(x + e * 20, y + 12 * f); leaf(d, q, q + np.array([f * 92, -52]) * m.q, 25 * m.q, 'leaf' if f > 0 else 'white')
        rosette(d, m.at(550 + e * 420, 190), 62 * m.q, 'white', 'red', 8)
    return d.picture(dye, birds)


CLOTHS = {'indigo': dict(dark='deep', white='white', red='sea', ochre='sun', line='ink', grey='madder', plain='deep'),
          'saffron': dict(dark='sun', white='white', red='sea', ochre='sun', line='ink', grey='madder', plain='sun', leaf='leafdark', leafdark='b0')}


def main():
    from PIL import Image
    small = lambda c: cv2.resize(c.astype(np.float32), None, fx=1 / PX, fy=1 / PX, interpolation=cv2.INTER_AREA)
    pic = lambda c: Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255).round().astype(np.uint8))
    out = ROOT / 'src/data/textiles'; view = sys.argv[sys.argv.index('--view') + 1] if '--view' in sys.argv else None
    cloths = pic(np.concatenate([small(hanging(CLOTHS['indigo'], 'ochre', False)), small(hanging(CLOTHS['saffron'], 'white', True))], 1))
    cloths.save(out / 'owl-hangings.webp', quality=88, method=6)
    S = 1024; sheet = np.zeros((S, S, 3), np.float32); at = {}
    for name, c, x, y, size in (('shield', shield(dict(dark='madder', white='white', red='sea', ochre='sun', line='ink', plain='ink', grey='rose')), 0, 0, (.89, .89)),
                                ('pennant', pennant({**CLOTHS['indigo'], 'red': 'madder'}), 768, 0, (.95, 3.9)), ('skyphos', skyphos({**CLOTHS['indigo'], 'dark': 'madder'}), 0, 752, (1.1, .4))):
        c = small(c)[:S - y, :S - x]; h, w = c.shape[:2]; at[name] = ([x / S, 1 - (y + h) / S, w / S, h / S], size)
        sheet[y:min(S, y + h + 6), x:min(S, x + w + 6)] = c[-1, -1]; sheet[y + h:y + h + 6, x:x + w] = c[-1:]; sheet[y:y + h, x + w:x + w + 6] = c[:, -1:]; sheet[y:y + h, x:x + w] = c
    devices = pic(sheet); devices.save(out / 'owl-devices.webp', quality=90, method=6)
    rows = ',\n  '.join(f"{n}:{{at:[{','.join(f'{v:.6f}' for v in u)}],size:[{z[0]},{z[1]}]}}" for n, (u, z) in at.items())
    (out / 'owl-devices.js').write_text(f"// Written by pipeline/owl.py. Places on owl-devices.webp. at: u, v, width and height, v from below; size in metres.\nexport const owlDevices={{\n  {rows},\n}};\n")
    if view:
        cloths.save(view + '/owl-hangings.png'); devices.save(view + '/owl-devices.png')


if __name__ == '__main__':
    if '--bird' in sys.argv:
        d = Cloth(1.1, 1.4, 'dark'); o = Owl(5.0); c = d.picture(CLOTHS['indigo'], [(o, (-.52, -.68))])
        cv2.imwrite(sys.argv[sys.argv.index('--bird') + 1], ((c ** (1 / 2.2)) * 255).astype(np.uint8)[..., ::-1])
    else:
        main()
