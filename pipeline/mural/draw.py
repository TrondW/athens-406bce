"""From forms to a painted figure: flat colour, first shading, then line on top.

Outlines are followed on the picture of the forms (where one thing ends before
another, or a limb passes before the body), smoothed and laid as brush strokes
that swell and thin. Inner lines, folds and faces come with the forms.
"""
import numpy as np
import cv2
from body import normals, rot, unit
from raster import raster, take

LIGHT = unit(np.array([-.55, .62, .56]))
hexa = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) / 255 if isinstance(c, str) else np.asarray(c, float)
# Earths, chalk and soot; Egyptian blue, malachite; madder and cinnabar for the dear parts.
INK, THIN = hexa('#33201a'), hexa('#8a5a38')


class Thing:
    def __init__(self, P, T, colour, name='', uv=None, paint=None, lines=(), shade=.8, ink=None, w=1., back=None, part=None, bias=0., gloss=0., edge=True, dark=None, thread=False, inner=None):
        self.P, self.T, self.colour, self.name, self.uv, self.paint = np.asarray(P, float), np.asarray(T, int), hexa(colour), name, uv, paint
        self.lines, self.shade, self.ink, self.w, self.back, self.part, self.bias, self.gloss, self.edge, self.dark, self.thread = list(lines), shade, ink, w, back, part, bias, gloss, edge, dark, thread; self.fills = []; self.inner = inner; self.mate = None


def smooth_line(p, s, closed=False):
    """Gaussian along a line; its ends stay where they are."""
    n = len(p); r = int(3 * s) + 1
    if n < 4: return p
    k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    q = np.vstack([p[-r - 1:-1], p, p[1:r + 1]]) if closed and n > r + 2 else np.vstack([2 * p[0] - p[np.minimum(np.arange(r, 0, -1), n - 1)], p, 2 * p[-1] - p[np.maximum(n - 1 - np.arange(1, r + 1), 0)]])
    return np.stack([np.convolve(q[:, i], k, 'valid') for i in range(p.shape[1])], 1)


def even(p, step):
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p[:, :2], axis=0), axis=1))]
    if l[-1] < 1e-6: return p[:1]
    s = np.linspace(0, l[-1], max(2, int(l[-1] / step) + 1)); return np.stack([np.interp(s, l, p[:, i]) for i in range(p.shape[1])], 1)


def chains(edge_h, edge_v):
    """Cracks between unlike pixels, joined into long lines on the lattice of corners."""
    y, x = np.where(edge_h); a = np.c_[y + 1, x, y + 1, x + 1]; y, x = np.where(edge_v); b = np.c_[y, x + 1, y + 1, x + 1]; E = np.vstack([a, b])
    if not len(E): return []
    w = edge_h.shape[1] + 2; p, q = E[:, 0] * w + E[:, 1], E[:, 2] * w + E[:, 3]; near = {}
    for i, (s, t) in enumerate(zip(p.tolist(), q.tolist())): near.setdefault(s, []).append((t, i)); near.setdefault(t, []).append((s, i))
    used = np.zeros(len(E), bool); out = []; at = lambda n: (n % w, n // w)
    def walk(start, first):
        line = [start]; n, e = first
        while True:
            used[e] = True; line.append(n); go = near[n]
            if len(go) != 2: break
            nx = go[0] if go[1][1] == e else go[1]
            if used[nx[1]]: break
            n, e = nx
        return line
    ends = [n for n, g in near.items() if len(g) != 2]
    for n in ends:
        for g in near[n]:
            if not used[g[1]]: out.append(walk(n, g))
    for i in range(len(E)):
        if not used[i]: out.append(walk(int(p[i]), (int(q[i]), i)))
    return [np.array([at(n) for n in l], float) for l in out]


def join(lines, reach=1.5):
    """At a crossing, let the two lines run on into each other that turn least."""
    ends = {}
    for i, l in enumerate(lines):
        for e in (0, -1): ends.setdefault((int(l[e][0]), int(l[e][1])), []).append((i, e))
    link = {}
    for k, es in ends.items():
        if len(es) < 2 or (len(es) == 2 and es[0][0] == es[1][0]): continue
        d = []
        for i, e in es:
            l = lines[i]; m = min(len(l) - 1, 9); v = l[m] - l[0] if e == 0 else l[-1 - m] - l[-1]; d.append(v / max(np.linalg.norm(v), 1e-9))
        pairs = sorted((d[a] @ d[b], a, b) for a in range(len(es)) for b in range(a + 1, len(es)) if es[a][0] != es[b][0]); done = set()
        for c, a, b in pairs:
            if c < -.55 and a not in done and b not in done: link[es[a]] = es[b]; link[es[b]] = es[a]; done |= {a, b}
    seen, out = set(), []
    for i in range(len(lines)):
        if i in seen: continue
        # Go back to a free end, then forwards.
        j, e, g = i, 0, 0
        while (j, e) in link and g < 400:
            j2, e2 = link[j, e]
            if j2 == i: break
            j, e = j2, -1 if e2 == 0 else 0; g += 1
        run, j, e = [], j, e; g = 0
        while j not in seen and g < 400:
            seen.add(j); l = lines[j] if e == 0 else lines[j][::-1]; run.append(l if not run else l[1:]); far = (j, -1 if e == 0 else 0)
            if far not in link: break
            j, e = link[far]; g += 1
        if run: out.append(np.vstack(run))
    return out


class Brush:
    def __init__(self, h, w, rng, ss):
        self.h, self.w, self.rng, self.ss = h, w, rng, ss; self.layers = {}

    def stroke(self, p, breadth, colour=INK, alpha=1., taper=(.5, .5), swell=.26, out=None):
        """p: points in canvas pixels; breadth in canvas pixels; out: per point, how much it faces the shadow side."""
        p = even(p, 1.6)
        if len(p) < 2: return
        n = len(p); L = np.linalg.norm(np.diff(p[:, :2], axis=0), axis=1).sum()
        if L < .8: return  # a closed scrap of a pixel or two
        s = np.linspace(0, L, n); lead = min(L * .45, breadth * 6 + 4)
        w = np.full(n, float(breadth)); f = np.minimum(taper[0] + (1 - taper[0]) * np.clip(s / lead, 0, 1) ** .7, taper[1] + (1 - taper[1]) * np.clip((L - s) / lead, 0, 1) ** .7); k = max(3, int(L / 45)); noise = np.interp(s, np.linspace(0, L, k), self.rng.uniform(-1, 1, k)); w *= f * (1 + swell * noise)
        if p.shape[1] > 2: w *= p[:, 2]
        t = np.gradient(p[:, :2], axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); m = np.stack([-t[:, 1], t[:, 0]], 1) * w[:, None] / 2
        poly = np.vstack([p[:, :2] + m, (p[:, :2] - m)[::-1]]); key = (tuple(np.round(colour, 3)), round(alpha, 2)); lay = self.layers.setdefault(key, np.zeros((self.h, self.w), np.uint8))
        cv2.fillPoly(lay, [np.round(poly * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        for e, r in ((p[0], w[0]), (p[-1], w[-1])): cv2.circle(lay, (int(e[0] * 16), int(e[1] * 16)), int(max(r / 2, .3) * 16), 255, -1, cv2.LINE_AA, 4)

    def dot(self, c, r, colour=INK, alpha=1.):
        lay = self.layers.setdefault((tuple(np.round(colour, 3)), round(alpha, 2)), np.zeros((self.h, self.w), np.uint8)); cv2.circle(lay, (int(c[0] * 16), int(c[1] * 16)), int(r * 16), 255, -1, cv2.LINE_AA, 4)


def noise2(h, w, cell, rng, octaves=1):
    out = np.zeros((h, w), np.float32); a = 1; t = 0
    for o in range(octaves):
        c = max(2, cell / 2 ** o); g = rng.uniform(-1, 1, (int(h / c) + 3, int(w / c) + 3)).astype(np.float32); out += a * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); t += a; a *= .5
    return out / t


def paint(things, scale, ss=2, tilt=7, seed=0, line=.0038, flat=False, pad=.03):
    """Paint the forms. scale: pixels per figure height in the finished picture; line: breadth of the outline in figure heights.

    Returns premultiplied RGBA (float) and the picture position (x, y in heights) of its upper left corner."""
    rng = np.random.default_rng(seed); S = scale * ss; tl = rot((1, 0, 0), tilt); P = []; T = []; own = []; n = 0
    things = [t for t in things if len(t.T)]
    for k, t in enumerate(things):
        P.append(t.P @ tl.T + [0, 0, t.bias]); T.append(t.T + n); own.append(np.full(len(t.T), k)); n += len(t.P)
    P, T, own = np.vstack(P), np.vstack(T), np.concatenate(own); lo, hi = P[:, :2].min(0) - pad, P[:, :2].max(0) + pad; W, H = int((hi[0] - lo[0]) * scale + 1) * ss, int((hi[1] - lo[1]) * scale + 1) * ss
    to = lambda q: np.c_[(q[:, 0] - lo[0]) * S, (hi[1] - q[:, 1]) * S, q[:, 2] * S]; Q = to(P); tri, U, Z = raster(Q, T, W, H); hit = tri >= 0; obj = np.where(hit, own[np.maximum(tri, 0)], -1)
    N = normals(P, T); nn = take(N, T, tri, U); nn[~hit] = 0; behind = nn[..., 2] < 0; nn = np.where(behind[..., None], -nn, nn)
    # Colour.
    im = np.zeros((H, W, 3), np.float32); wob = noise2(H, W, 26 * ss, rng, 3); grain = noise2(H, W, 5 * ss, rng, 2); at = 0
    for k, t in enumerate(things):
        if not len(t.T): continue
        m = obj == k; off = at; at += len(t.P)
        if not m.any(): continue
        c = np.empty((m.sum(), 3)); c[:] = t.colour
        if t.back is not None: c[behind[m]] = hexa(t.back)
        if t.uv is not None:
            f = T[tri[m]] - off; u, v = U[m][:, :1], U[m][:, 1:]; uv = t.uv[f[:, 0]] * (1 - u - v) + t.uv[f[:, 1]] * u + t.uv[f[:, 2]] * v
            if t.paint is not None: c = t.paint(uv, c, behind[m])
        if t.shade < 1:
            l = nn[m] @ LIGHT; e = wob[m] * .08; d = hexa(t.dark) / np.maximum(t.colour, .02) if t.dark is not None else np.array([.93, 1, 1.02]) * 0 + t.shade * np.array([1.03, 1, .97])
            if t.thread and t.uv is not None:
                # First shading as brush strokes laid along the threads, closer together in the depth of a fold.
                h = (uv[:, 0] * 74 + wob[m] * .10) % 1; a = np.clip((.42 - l) / .80, 0, 1); dark = np.clip((a * 1.25 - abs(h - .5) * 2 + .02) / .30, 0, 1) * .72 + np.clip((-.05 - l) / .2, 0, 1) * .28
            else: dark = np.clip((.22 - l + e) / .16, 0, 1) * .7 + np.clip((-.10 - l + e) / .12, 0, 1) * .3
            c = c * (1 - dark[:, None] * (1 - d)); hi_ = np.clip((l - .93 + e) / .05, 0, 1)[:, None] * (.04 + t.gloss); c = c + (1 - c) * hi_ * .7
        im[m] = c * (1 + wob[m] * .045 + grain[m] * .03)[:, None]
    # Colour is laid by hand and does not quite keep to the line.
    amp = 1.1 * ss; dx, dy = noise2(H, W, 30 * ss, rng, 2) * amp, noise2(H, W, 30 * ss, rng, 2) * amp; gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); alpha = hit.astype(np.float32)
    # Fill colour outwards under the line first, so nothing dark bleeds in.
    grown = im.copy(); a = alpha.copy(); k3 = np.ones((3, 3), np.float32)
    for _ in range(2 * ss):
        b = cv2.filter2D(a, -1, k3); g = cv2.filter2D(grown * a[..., None], -1, k3); new = (a == 0) & (b > 0); grown[new] = (g[new] / b[new][:, None]); a[new] = 1
    im = cv2.remap(grown, gx + dx, gy + dy, cv2.INTER_LINEAR); alpha = cv2.remap(alpha, gx + dx, gy + dy, cv2.INTER_LINEAR)
    br = Brush(H, W, rng, ss); bw = line * S
    if not flat:
        # Where one thing ends before another.
        nz = np.maximum(nn[..., 2], .12); sx, sy = nn[..., 0] / nz, -nn[..., 1] / nz; part = np.zeros((H, W), int)
        off = 0
        for k, t in enumerate(things):
            if not len(t.T): continue
            if t.part is not None: m = obj == k; part[m] = t.part[tri[m] - off]
            off += len(t.T)
        def edges(A, B):
            oa, ob = obj[A], obj[B]; za, zb = Z[A], Z[B]; e = oa != ob; axis = 0 if A[0] == np.s_[:-1] else 1; sl = sy if axis == 0 else sx
            with np.errstate(invalid='ignore'):
                want = -(np.where(abs(sl[A]) < abs(sl[B]), sl[A], sl[B])); jump = abs(np.where(np.isfinite(za) & np.isfinite(zb), za - zb, 0)); inner = (oa == ob) & (oa >= 0) & (jump > .0055 * S + 2.6 * abs(want)); fingers = (oa == ob) & (part[A] != part[B]) & (part[A] > 0) & (part[B] > 0)
            return e | inner | fingers
        eh = np.zeros((H, W), bool); ev = np.zeros((H, W), bool); eh[:-1] = edges(np.s_[:-1, :], np.s_[1:, :]); ev[:, :-1] = edges(np.s_[:, :-1], np.s_[:, 1:])
        L = join(chains(eh, ev)); zz = np.where(np.isfinite(Z), Z, -1e9)
        for l in L:
            if len(l) < 5 * ss: continue
            closed = np.linalg.norm(l[0] - l[-1]) < 2; p = even(smooth_line(l, 2.6 * ss / 2 + 1.2, closed), 1.6)
            if len(p) < 3: continue
            t = np.gradient(p, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); m = np.stack([-t[:, 1], t[:, 0]], 1); g = lambda d: (np.clip((p[:, 1] + m[:, 1] * d).astype(int), 0, H - 1), np.clip((p[:, 0] + m[:, 0] * d).astype(int), 0, W - 1)); a, b = g(2.2), g(-2.2); front = zz[a] > zz[b]; owner = np.where(front, obj[a], obj[b]); other = np.where(front, obj[b], obj[a]); o = np.bincount(owner[owner >= 0], minlength=len(things)).argmax() if (owner >= 0).any() else -1
            if o < 0: continue
            th = things[o]
            if not th.edge: continue
            q = np.bincount(other[other >= 0], minlength=len(things)).argmax() if (other >= 0).mean() > .5 else -1
            if q >= 0 and th.mate is not None and things[q].mate == th.mate and np.median(np.abs(zz[a] - zz[b])) < .035 * S: continue  # man and horse of one flesh
            shadow = (np.where(front, -1, 1)[:, None] * m) @ np.array([.55, .62]); outer = (other < 0).mean(); f = (1 + .38 * np.clip(shadow, -1, 1)) * (1. if outer > .5 else .72) * th.w
            f = smooth_line(f[:, None], 4)[:, 0]; within = th.inner is not None and (obj[a] == obj[b]).mean() > .6; br.stroke(np.c_[p, f * (.72 if within else 1)], bw, hexa(th.inner) if within else INK if th.ink is None else hexa(th.ink), taper=(1, 1) if closed else (.45, .3))
        # Whites and dark of the eyes, cut by the lids.
        for k, t in enumerate(things):
            for f in getattr(t, 'fills', []):
                q = to(f['poly'] @ tl.T); c = to((np.atleast_2d(f['at']) if 'at' in f else f['poly'].mean(0, keepdims=True)) @ tl.T + [0, 0, .003])[0]; cx, cy = int(np.clip(c[0], 0, W - 1)), int(np.clip(c[1], 0, H - 1))
                if not (f.get('free') and obj[cy, cx] == k) and (obj[cy, cx] != k or c[2] < zz[cy, cx] - .004 * S): continue
                m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(smooth_line(q[:, :2], 1.2, True) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
                if 'clip' in f: m2 = np.zeros((H, W), np.uint8); cv2.fillPoly(m2, [np.round(to(f['clip'] @ tl.T)[:, :2] * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); m = np.minimum(m, m2)
                m = m.astype(np.float32)[..., None] / 255 * (obj == k)[..., None]; im = im * (1 - m) + hexa(f['colour']).astype(np.float32) * m
        # Lines that come with the forms.
        room = np.zeros((H // 2 + 2, W // 2 + 2), np.uint8)
        for k, t in enumerate(things):
            for ln in t.lines:
                p = to(ln['p'] @ tl.T + [0, 0, t.bias]); p = np.c_[smooth_line(p[:, :2], ln.get('soft', 2.)), p[:, 2]]; x, y = np.clip(p[:, 0].astype(int), 0, W - 1), np.clip(p[:, 1].astype(int), 0, H - 1); see = np.ones(len(p), bool) if ln.get('free') and obj[y[len(y) // 2], x[len(x) // 2]] == k or ln.get('free') == 'always' else (p[:, 2] > zz[y, x] - ln.get('deep', .010) * S) & np.isin(obj[y, x], [k] + ln.get('on', []))
                gap = ln.get('gap', 0)
                if gap: see &= room[y // 2, x // 2] == 0
                i = 0
                while i < len(p):
                    if not see[i]: i += 1; continue
                    j = i
                    while j + 1 < len(p) and see[j + 1]: j += 1
                    if j - i >= ln.get('least', 3):
                        q = p[i:j + 1, :2]; col = ln.get('ink'); col = (INK if ln.get('tone', 1) > .55 else THIN) if col is None else hexa(col); br.stroke(q, bw * ln.get('w', .6), col, ln.get('alpha', 1), taper=ln.get('taper', (.35, .2)))
                        if gap: cv2.polylines(room, [np.round(q / 2).astype(np.int32)], False, 255, max(1, int(gap * S / 2)))
                    i = j + 1
    for (col, al), lay in br.layers.items():
        m = lay.astype(np.float32) / 255 * al * (1 + .10 * np.minimum(grain, 0)); im = im * (1 - m[..., None]) + np.array(col, np.float32) * m[..., None]; alpha = np.maximum(alpha, m)
    out = np.dstack([im * alpha[..., None], alpha]); out = cv2.resize(out, (W // ss, H // ss), interpolation=cv2.INTER_AREA); return out, (lo[0], hi[1])


def lay(canvas, sprite, x, y, flip=False, fade=1.):
    """Lay a painted figure on the picture; x, y: upper left corner in pixels."""
    if flip: sprite = sprite[:, ::-1]
    h, w = sprite.shape[:2]; x, y = int(round(x)), int(round(y)); x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, canvas.shape[1]), min(y + h, canvas.shape[0])
    if x1 <= x0 or y1 <= y0: return
    s = sprite[y0 - y:y1 - y, x0 - x:x1 - x]; canvas[y0:y1, x0:x1] = canvas[y0:y1, x0:x1] * (1 - s[..., 3:] * fade) + s[..., :3] * fade
