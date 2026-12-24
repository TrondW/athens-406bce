"""Hair and beards for the heads of build_kin.py, grown lock by lock on their mean head.

Run: athens-work/bin/fast python3.11 -u pipeline/build_hair.py [style ...]      (all styles are always written)
     SEE=1 also draws every style from three sides into athens-work/tmp/figures/hair/.

A lock starts at a root in the skin, rises to its own height over the skull and follows the
combing of its style; what is longer than the head falls and rests on neck and shoulders. A lock
is drawn as a narrow ribbon of many hairs (pipeline/strand_picture.py): wide dense ribbons below,
narrow ones above them, single hairs on top. Nothing is thicker than some three millimetres of
combed hair, so no lock looks like a lump of paint.

Output: generated/people/hair.bin, read by src/living/hair.js. A ribbon is a chain of pieces with
four points each. The styles and where they are seen are listed at STYLES.
"""
import functools, gzip, json, os, struct, sys, time
import numpy as np
from scipy.spatial import ConvexHull, cKDTree
from scipy.ndimage import map_coordinates, gaussian_filter, minimum_filter, distance_transform_edt
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMP = os.environ.get('HAIR_TMP', os.path.join(os.path.dirname(ROOT), 'tmp/figures/hair')) + '/'
os.makedirs(TMP, exist_ok=True)
START = time.time()
say = lambda *a: print(f'{time.time() - START:6.1f}s', *a, flush=True)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
dot = lambda a, b: (a * b).sum(-1, keepdims=True)
V = lambda *a: np.array(a, float)
np.seterr(divide='ignore', over='ignore', invalid='ignore')  # this Mac's matrix product raises these flags on sound numbers; write() checks every point


def read(path):
    raw = open(path, 'rb').read(); n = struct.unpack('<I', raw[:4])[0]; meta = json.loads(raw[4:4 + n])
    return meta, {k: np.frombuffer(raw, '<' + kind if kind[1] != '1' else kind, size, 4 + n + at) for k, (at, size, kind) in meta['arrays'].items()}


META, KIN = read(ROOT + '/generated/people/kin.bin')
SKIN = KIN['ref'].reshape(-1, 3).astype(float); KIND = KIN['kind']; TRI = KIN['near'].reshape(-1, 3).astype(int); TRI = TRI[(KIND[TRI] != 1).all(1)]
ZONE = {'m': KIN['scalp'] / 327670., 'w': KIN['scalpW'] / 327670., 'b': KIN['beard'] / 327670.}
AXIS = META['axis']


def round_head(p): return np.degrees(np.arctan2(np.abs(p[..., 0]), p[..., 2] - AXIS)), p[..., 1]
def edge(p, line):
    """Signed metres above a line round the head, as in build_kin.py."""
    a, y = round_head(p); X, Y = np.array(line).T; r = np.hypot(p[:, 0], p[:, 2] - AXIS); slope = (np.interp(a + 1, X, Y) - np.interp(a - 1, X, Y)) / (np.radians(2) * np.maximum(r, .03)); return (y - np.interp(a, X, Y)) / np.sqrt(1 + np.clip(slope, -3, 3) ** 2)
# The brow of women as vases and marbles have it: a low triangle that opens from the parting to the temples
# (e.g. the Karyatids' heads, the gravestone of Hegeso), without the corners of a man's hairline.
WOMAN = [(0, .0655), (10, .0640), (20, .0605), (30, .0555), (40, .0480), (48, .0395), (56, .0280), (64, .0125), (71, -.004), (77, -.015), (81, -.015), (83.5, .004), (88, .0095), (98, .0095), (106, .000), (113, -.015), (121, -.034), (135, -.054), (155, -.066), (180, -.069)]
ZONE['w'] = edge(SKIN, WOMAN)
TREE = cKDTree(np.where((KIND == 1)[:, None], 9., SKIN))


# ------------------------------------------------------------ the head and what hair rests on
class Solid:
    """Signed distance to head, neck and shoulders on a grid of four millimetres, and the way out."""
    LOW, STEP = V(-.236, -.480, -.320), .004
    SIZE = (119, 171, 121)

    def __init__(self, sex):
        path = f'{TMP}solid-{sex}.npz'
        if not os.path.exists(path) or os.path.getmtime(path) < os.path.getmtime(ROOT + '/generated/people/kin.bin') - 9e9: self.make(sex, path)
        d = np.load(path); self.d = d['d'].astype(np.float32); self.g = np.stack(np.gradient(gaussian_filter(self.d, .8), self.STEP), 0)

    def make(self, sex, path):
        sys.path.insert(0, ROOT + '/pipeline'); import build_cast as B
        R = B.RB['woman_a' if sex == 'w' else 'man_a']; p = R['p'] - R['eye']; t = R['t']; low = p[t][:, :, 1].max(1); t = t[(low < -.10) & (low > -.62)]
        ear = np.abs(SKIN[TRI][:, :, 0]).max(1); a = SKIN[TRI]; b = p[t]; S, N = [], []
        for q in (a, b):
            e, f = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; n = unit(np.cross(e, f)); k = np.ceil(np.maximum(np.linalg.norm(e, axis=1), np.linalg.norm(f, axis=1)) / .0025).astype(int).clip(1, 40)
            for m in np.unique(k):
                w = np.array([(i / m, j / m) for i in range(m + 1) for j in range(m + 1 - i)]); o = k == m; S.append((q[o, None, 0] + e[o, None] * w[None, :, :1] + f[o, None] * w[None, :, 1:]).reshape(-1, 3)); N.append(np.repeat(n[o], len(w), 0))
        S, N = np.concatenate(S), np.concatenate(N); g = np.stack(np.meshgrid(*[self.LOW[i] + np.arange(self.SIZE[i]) * self.STEP for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
        far, i = cKDTree(S).query(g, k=6, workers=-1); side = ((g[:, None] - S[i]) * N[i]).sum(2); w = 1 / (far + .001) ** 2; s = np.sign((side * w).sum(1)); np.savez(path, d=(far[:, 0] * s).reshape(self.SIZE).astype(np.float32)); say('solid', sex, len(S), 'points')

    def at(self, p):
        q = ((p - self.LOW) / self.STEP).reshape(-1, 3).T; d = map_coordinates(self.d, q, order=1, mode='nearest'); g = np.stack([map_coordinates(k, q, order=1, mode='nearest') for k in self.g], -1); return d.reshape(p.shape[:-1]), unit(g).reshape(p.shape)


SOLID = {}
def solid(sex):
    if sex not in SOLID: SOLID[sex] = Solid(sex)
    return SOLID[sex]


# ------------------------------------------------------------ roots
def scatter(rng, zone, gap, where=None):
    """Points on the skin no closer than gap. zone: metres inside the hair for every point of the head."""
    p, z = SKIN[TRI], zone[TRI]; area = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1) / 2; ok = (z.max(1) > 0); area = area * ok; g = np.min(gap) if np.ndim(gap) else gap; n = int(area.sum() / g ** 2 * 9) + 10
    i = rng.choice(len(area), n, p=area / area.sum()); u, v = rng.uniform(size=(2, n)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; w = np.stack([1 - u - v, u, v], 1); q = (p[i] * w[..., None]).sum(1); d = (z[i] * w).sum(1); keep = d > 0; q, d = q[keep], d[keep]
    if where is not None: s = np.asarray(where(q, d)); q, d, s = q[s > 0], d[s > 0], s[s > 0]
    else: s = np.ones(len(q))
    taken = np.zeros(len(q), bool); dead = np.zeros(len(q), bool); tree = cKDTree(q)
    for k in range(len(q)):
        if dead[k]: continue
        taken[k] = True; dead[tree.query_ball_point(q[k], g / np.sqrt(s[k]))] = True
    return q[taken], d[taken]


# ------------------------------------------------------------ growing
class Style:
    """All ribbons of one style. Lengths in metres; a ribbon is a line of points with a width at each end."""
    def __init__(self, name, sex, seed):
        self.name, self.sex, self.rng, self.solid, self.lines, self.cover = name, sex, np.random.default_rng(seed), solid('w' if sex == 'w' else 'm'), [], None; self.zone = ZONE[sex]

    def comb(self, roots, way, length, height, rise=.012, lift=.6, step=.004, sag=0., stiff=.55, rest=.003, press=1., bend=None, stop=None):
        """Grows a line from each root. way(p, s, i): where the comb goes. height(p, s, i): how far off the skin the lock lies,
        s metres from its root. press: 1 follows that height, 0 only never sinks below it. sag: how much weight pulls."""
        n = len(roots); length = np.broadcast_to(np.asarray(length, float), n).copy(); m = int(np.ceil(length.max() / step)) + 1; out = np.zeros((m + 1, n, 3)); ids = np.arange(n); d, g = self.solid.at(roots); p = roots - g * .0015; out[0] = p; run = unit(way(roots, np.zeros(n), ids)); run = unit(run - g * dot(run, g)); run = unit(run + g * lift); alive = np.ones(n, bool); s = np.zeros(n)
        for k in range(m):
            q = p + run * step; s = s + step; d, g = self.solid.at(q); h = height(q, s, ids) * (1 - np.exp(-s / rise)); off = np.where(d < h, h - d, (h - d) * press); q = q + g * (off * .55)[:, None]
            low, g2 = self.solid.at(q); q = q + g2 * np.maximum(0, np.minimum(h, rest) + .016 * smooth(-.125, -.185, q[:, 1]) * (self.sex != 'b') - low)[:, None]
            if stop is not None: alive &= ~stop(q, s, ids)
            q = np.where(alive[:, None], q, p); now = unit(q - p + run * 1e-6); want = unit(way(q, s, ids)); hug = np.clip(1 - (d - h) / .02, 0, 1)[:, None] * press; want = unit(want - g * dot(want, g) * hug); want = unit(want + V(0, -1, 0) * (sag if np.ndim(sag) == 0 else np.asarray(sag)[:, None]))
            run = unit(now * stiff + want * (1 - stiff)); p = q; out[k + 1] = p
        return out.transpose(1, 0, 2), length

    def lay(self, lines, length, width, kind, pieces, step=.004, tip=.55, start=0., seed=None, spread=0., curl=None, clump=None, normal=None, tone=None, taper=True, thin=None):
        """Turns grown lines into ribbons. curl(line, s, n, b): moves the points; clump: (which lock, how far together)."""
        rng = self.rng; n = len(lines); m = 3 * pieces + 1; width = np.broadcast_to(np.asarray(width, float), n); kinds = rng.choice(kind, n); tone = rng.uniform(size=n) if tone is None else tone; total = np.linalg.norm(np.diff(lines, axis=1), axis=2); run = np.concatenate([np.zeros((n, 1)), np.cumsum(total, 1)], 1); ends = np.minimum(length, run[:, -1])
        s = np.linspace(0, 1, m)[None] * ends[:, None]; P = np.stack([[np.interp(s[i], run[i] + np.arange(run.shape[1]) * 1e-9, lines[i, :, c]) for c in range(3)] for i in range(n)]).transpose(0, 2, 1)
        if clump is not None:
            who, pull = clump; mean = np.zeros((who.max() + 1, m, 3)); c = np.bincount(who, minlength=who.max() + 1); np.add.at(mean, who, P); mean /= np.maximum(c, 1)[:, None, None]; P = P + (mean[who] - P) * (pull * smooth(.05, .9, np.linspace(0, 1, m)))[None, :, None]
        d, g = self.solid.at(P); T = unit(np.gradient(P, axis=1)); N = g if normal is None else normal(P); N = unit(N - T * dot(N, T)); B = np.cross(N, T)
        if curl is not None: P = curl(P, s, N, B); d, g2 = self.solid.at(P); P = P + g2 * np.maximum(0, .0015 * smooth(0, .008, s) - d)[..., None]; T = unit(np.gradient(P, axis=1)); N = unit(N - T * dot(N, T))
        if spread: a = rng.normal(0, spread, (n, 1, 1)); N = unit(N * np.cos(a) + np.cross(T, N) * np.sin(a))
        w = width[:, None] * (1 - (1 - tip) * smooth(.45, 1., np.linspace(0, 1, m)))[None] if taper else np.repeat(width[:, None], m, 1)
        w = w if thin is None else w * thin(P)
        # Towards its edge the hair thins out into fine locks, so that no broad ribbon ends on the bare skin.
        d, k = TREE.query(P.reshape(-1, 3)); w = w * np.where(d < .020, .26 + .74 * smooth(-.004, .015, self.zone[k]), 1).reshape(w.shape)
        long = ends / .096; v1 = np.ones(n) if tip < .98 else np.minimum(1, start + long); v0 = np.maximum(0, v1 - np.maximum(long * 2.2, .62)) if start == 0 else np.full(n, start)
        for i in range(n):
            if ends[i] > .003: self.lines.append(dict(p=P[i], n=N[i], w=w[i], v=v0[i] + (v1[i] - v0[i]) * np.linspace(0, 1, m), kind=int(kinds[i]), tone=float(tone[i]), pieces=pieces))

    def tube(self, path, radius, count, width, kind, pieces, twist=0., tone=None, flat=None, inner=.55):
        """Hair bound to a rope: ribbons side by side round a path. radius(s) for s from 0 to 1."""
        rng = self.rng; m = 3 * pieces + 1; u = np.linspace(0, 1, m); run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]); run /= run[-1]; C = np.stack([np.interp(u, run, path[:, c]) for c in range(3)], 1); T = unit(np.gradient(C, axis=0)); A = np.zeros_like(C); a = unit(np.cross(T[0], V(.13, .2, 1)))
        for k in range(m): a = unit(a - T[k] * (a @ T[k])); A[k] = a
        Bn = np.cross(T, A); f = flat if flat is not None else np.ones(m)
        for ring, share in ((1., 1.), (inner, .45)):
            for j in range(int(count * share)):
                b = (j + rng.uniform(-.2, .2)) / (count * share) * 2 * np.pi + twist * u * 2 * np.pi; r = radius(u) * ring * rng.uniform(.94, 1.05); out = A * np.cos(b)[:, None] + Bn * (np.sin(b) * f)[:, None]; P = C + out * np.atleast_1d(r)[:, None] if np.ndim(r) else C + out * r
                self.lines.append(dict(p=P, n=unit(out), w=np.full(m, width) * rng.uniform(.85, 1.15), v=np.linspace(0, 1, m) * min(1, run[-1] * len(path) / len(path)), kind=int(rng.choice(kind)), tone=float(rng.uniform() if tone is None else tone), pieces=pieces))


# ------------------------------------------------------------ light among the hairs
def shaded(style, directions=28):
    """How much of the sky reaches every point of every ribbon, through the other hair and past the head."""
    P = np.concatenate([l['p'] for l in style.lines]); W = np.concatenate([l['w'] * np.gradient(np.r_[0, np.cumsum(np.linalg.norm(np.diff(l['p'], axis=0), axis=1))]) for l in style.lines]); low, step = P.min(0) - .02, .0035; size = np.ceil((P.max(0) + .02 - low) / step).astype(int) + 1
    mass = np.zeros(size);
    for a in np.linspace(-.5, .5, 3):  # a ribbon has width
        i = np.concatenate([l['p'] + np.cross(l['n'], unit(np.gradient(l['p'], axis=0))) * (l['w'] * a)[:, None] for l in style.lines]); i = np.clip(((i - low) / step).round().astype(int), 0, size - 1); np.add.at(mass, tuple(i.T), W / 3)
    mass = gaussian_filter(mass, .75) / step ** 2; k = np.arange(directions) + .5; z = 1 - 2 * k / directions; a = k * 2.399963; r = np.sqrt(1 - z * z); D = np.stack([r * np.cos(a), r * np.sin(a), z], 1); seen = np.zeros(len(P)); n = np.concatenate([l['n'] for l in style.lines]); weight = np.zeros(len(P))
    for d in D:
        c = .35 + .65 * np.clip(n @ d, 0, 1); q = P + n * .001; deep = np.zeros(len(P)); free = np.ones(len(P))
        for s in np.arange(1, 17):
            x = q + d * s * step * 1.15; deep += map_coordinates(mass, ((x - low) / step).T, order=1, mode='constant'); free *= smooth(-.004, .002, style.solid.at(x)[0])
        seen += c * np.exp(-.62 * deep) * free; weight += c
    seen /= weight; o = 0
    top = np.percentile(seen, 92); seen = np.clip(seen / max(top, 1e-3), 0, 1) ** .8
    for l in style.lines: l['o'] = seen[o:o + len(l['p'])] * l.get('dim', 1.); o += len(l['p'])


# ------------------------------------------------------------ packing
def octa(n):
    n = n / np.abs(n).sum(-1, keepdims=True); x, y = n[..., 0], n[..., 1]; low = n[..., 2] < 0; sx, sy = np.where(x >= 0, 1, -1), np.where(y >= 0, 1, -1); x, y = np.where(low, (1 - np.abs(y)) * sx, x), np.where(low, (1 - np.abs(x)) * sy, y)
    return (np.clip(np.round(x * 127) + 128, 1, 255).astype(int) << 8 | np.clip(np.round(y * 127) + 128, 1, 255).astype(int))
two = lambda a, b: (np.clip(np.round(a), 0, 255).astype(int) << 8 | np.clip(np.round(b), 0, 255).astype(int))
signed = lambda v: (np.asarray(v).astype(int) & 0xffff).astype('<u2').view('<i2')
REACH = .5  # metres in 32767

def packed(lines):
    """Five texels a piece: widths, places in the picture, light, column and tone; then four points with their normals."""
    out = []
    for l in lines:
        k = l['pieces']; far = l['p'].copy()
        for j in range(k):
            a, b = 3 * j, 3 * j + 3; flags = (1 if j else 0) | (2 if j < k - 1 else 0); t = np.zeros((5, 4), '<i2')
            t[0] = [signed(two(l['w'][a] / .00015, l['w'][b] / .00015)), signed(two(l['v'][a] * 255, l['v'][b] * 255)), signed(two(l['o'][a:a + 2].mean() * 255, l['o'][b - 1:b + 1].mean() * 255)), signed(l['kind'] << 10 | flags << 8 | int(l['tone'] * 255))]
            t[1:, :3] = np.clip(np.round(far[a:b + 1] / REACH * 32767), -32767, 32767); t[1:, 3] = signed(octa(l['n'][a:b + 1])); out.append(t)
    return np.array(out).reshape(-1, 5, 4)


def lighter(style, pieces):
    """The same head of hair with fewer, wider ribbons, for a few paces away."""
    rng = np.random.default_rng(7); have = [l for l in style.lines if l['kind'] not in (5, 6)]; mass = np.array([l['w'].mean() * l['pieces'] for l in have]); order = rng.permutation(len(have)); out, n = [], 0; area = sum((l['w'] * 1).mean() * np.linalg.norm(np.diff(l['p'], axis=0), axis=1).sum() for l in have)
    pick = [i for i, l in enumerate(have) if l['kind'] == 8]; mean = np.array([l['p'].mean(0) for l in have]); taken = sum(int(np.ceil(have[i]['pieces'] * .5)) for i in pick)
    # Farthest first, so the head stays evenly covered.
    far = np.full(len(have), 9.); i = int(order[0])
    while taken < pieces and len(pick) < len(have):
        pick.append(i); taken += max(1, int(np.ceil(have[i]['pieces'] * .5))); far = np.minimum(far, np.linalg.norm(mean - mean[i], axis=1) / (.4 + have[i]['o'].mean())); far[pick] = -1; i = int((far * (.35 + np.array([l['o'].mean() for l in have]))).argmax())
    keep = [have[i] for i in pick]; kept = sum(l['w'].mean() * np.linalg.norm(np.diff(l['p'], axis=0), axis=1).sum() for l in keep); grow = np.clip(np.sqrt(area / max(kept, 1e-9)) * 1.02, 1, 2.3)
    for l in keep:
        k = max(1, int(np.ceil(l['pieces'] * .5))); m = 3 * k + 1; u = np.linspace(0, 1, m) * (len(l['p']) - 1); f = lambda a: np.stack([np.interp(u, np.arange(len(l['p'])), a[:, c]) for c in range(a.shape[1])], 1) if a.ndim > 1 else np.interp(u, np.arange(len(l['p'])), a)
        out.append(dict(p=f(l['p']), n=unit(f(l['n'])), w=f(l['w']) if l['kind'] == 8 else np.minimum(f(l['w']) * grow, .036), v=f(l['v']), o=f(l['o']), kind=min(l['kind'], 4) if l['kind'] < 7 else l['kind'], tone=l['tone'], pieces=k))
    return out


def see(style, size=560):
    """A quick drawing: far ribbons first, brighter where more light arrives."""
    import cv2; views = []
    for yaw in (0, 55, 90, 180):
        a = np.radians(yaw); R = np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]); k = size / .40; img = np.full((size, size, 3), 235, np.uint8); to = lambda p: (lambda q: np.stack([size / 2 + q[:, 0] * k, size * .42 - q[:, 1] * k, q[:, 2]], 1))((p - [0, 0, AXIS]) @ R.T); jobs = []
        q = to(SKIN); f = q[TRI]; nz = np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0])[:, 2]
        for i in np.where(nz < 0)[0]: jobs.append((f[i, :, 2].mean(), 0, f[i, :, :2], 150 + 60 * min(1, -nz[i] / 60)))
        for l in style.lines:
            q = to(l['p']); T = unit(np.gradient(l['p'], axis=0) @ R.T); up = np.abs(np.sin(np.arccos(np.clip(T[:, 1] * .75 + T[:, 2] * .5, -1, 1)))) ** 12
            for j in range(len(q) - 1): jobs.append((q[j:j + 2, 2].mean() + .002, 1, q[j:j + 2, :2], (l['w'][j], (40 + 85 * l['tone']) * (.25 + .75 * l['o'][j]) * .75 + 90 * up[j] * l['o'][j])))
        for _, kind, xy, c in sorted(jobs, key=lambda j: j[0]):
            xy = np.round(xy * 8).astype(np.int32)
            if kind: cv2.line(img, tuple(int(v) for v in xy[0]), tuple(int(v) for v in xy[1]), (c[1] * .55, c[1] * .75, c[1]), max(1, int(c[0] * k * .55)), cv2.LINE_AA, 3)
            else: cv2.fillConvexPoly(img, xy, (c * .72, c * .82, c), cv2.LINE_AA, 3)
        views.append(img)
    cv2.imwrite(f'{TMP}{style.name}.png', np.hstack(views))


# ------------------------------------------------------------ the styles
WHORL = V(.010, .104, -.150)
MIDDLE = V(0, .015, AXIS)
def away(p, W=WHORL, swirl=.35, wide=.055):
    """Hair that grows from the whorl at the crown outward, turning a little on the way."""
    v = p - W; r = np.linalg.norm(v, axis=-1, keepdims=True); o = unit(p - MIDDLE); return unit(v) + np.cross(o, unit(v)) * swirl * np.exp(-r / wide)
def noise(p, scale, seed):
    """Slow waves over the head, about -1 to 1: what is near moves together."""
    r = np.random.default_rng(seed); k = r.normal(size=(6, 3)); k = unit(k) * r.uniform(.6, 1.4, (6, 1)) * scale; f = r.uniform(0, 6.283, 6); return np.sin(p @ k.T + f).sum(-1) / 2.6
def locks(rng, roots, gap):
    """Which lock a root belongs to: the nearest of a few seeds."""
    pick = rng.permutation(len(roots)); seeds = []; tree = cKDTree(roots); dead = np.zeros(len(roots), bool)
    for i in pick:
        if not dead[i]: seeds.append(i); dead[tree.query_ball_point(roots[i], gap)] = True
    return cKDTree(roots[seeds]).query(roots)[1], roots[seeds]


def crop(name='crop', sex='m', seed=1, length=(.017, .027), high=.0085, lock=.017, zone=None, gap=(.0070, .0088), wide=(.0125, .0085), comma=.9, thin=1., front=.0, press=.85, fringe=.55):
    """Short hair in small locks that lie over one another like leaves, each with a turn at its tip."""
    st = Style(name, sex, seed); rng = st.rng; z = ZONE[sex] if zone is None else zone; st.zone = z
    for layer, (g, w, lam) in enumerate(((gap[0], wide[0], .50), (gap[1], wide[1], 1.))):
        roots, deep = scatter(rng, z, g / np.sqrt(thin)); who, seeds = locks(rng, roots, lock); side = rng.choice([-1, 1], len(seeds)) * rng.uniform(.4, 1., len(seeds)); turn = noise(seeds, 40, seed)[who] * .5; n = len(roots)
        a, y = round_head(roots); brow = (1 - smooth(34, 62, a)) * smooth(.040, .060, y) * (1 - smooth(.012, .040, deep))  # the front locks fall on the forehead
        L = rng.uniform(*length, n) * (.66 + .34 * smooth(0, .020, deep)) * (.85 + .30 * rng.uniform(size=len(seeds))[who]) * (1 + fringe * brow)
        def way(p, s, i, side=side, who=who, turn=turn, L=L):
            v = away(p); o = unit(p - MIDDLE); b = np.cross(o, unit(v)); a, y = round_head(p); fore = (1 - smooth(30, 70, a)) * smooth(.045, .085, y); v = unit(v) + V(front, 0, .35) * fore[:, None]
            return unit(v) + b * (turn[i] + comma * side[who[i]] * smooth(.35, 1.1, s / L[i]) * 1.6)[:, None]
        tall = lam * high * rng.uniform(.75, 1.2, n) * (.55 + .45 * smooth(0, .016, deep))
        lines, L = st.comb(roots, way, L, lambda p, s, i: tall[i], rise=.007, lift=1.0, step=.0025, press=press, stiff=.45)
        st.lay(lines, L, w * rng.uniform(.8, 1.2, n), [0, 1, 2] if layer == 0 else [1, 2, 3, 3, 4], 1 if L.max() < .03 else 2, tip=.36, clump=(who, .46), spread=.16, tone=np.clip(rng.uniform(size=len(seeds))[who] * .7 + rng.uniform(size=n) * .3, 0, 1))
    return st


STYLES = {}
def style(number, name, where):
    def add(f): STYLES[name] = (number, where, f); return f
    return add
def line(points):
    X, Y = np.array(points, float).T; return lambda p: np.interp(round_head(p)[0], X, Y)
def waved(st, roots, amp=.0020, long=.024, deep=.0012, seed=5, late=.012):
    """Waves that neighbours share, as hot irons or plaits leave them, and as the sculptors cut them."""
    f = noise(roots, 26, seed) * 1.3
    return lambda P, s, N, B: P + (B * (amp * np.sin(6.283 * s / long + f[:, None]))[..., None] + N * (deep * np.sin(6.283 * s / long + f[:, None] + 1.3))[..., None]) * smooth(0, late, s)[..., None]
def mixed(rng, who, n, share=.65): return np.clip(rng.uniform(size=who.max() + 1)[who] * share + rng.uniform(size=n) * (1 - share), 0, 1)


def drawn(st, knot, zone=None, layers=((.0125, .0175, .35), (.0105, .0115, .75), (.0125, .0075, 1.)), high=.0085, wave=(.0022, .026, .0014), part=0., near=.020, pieces=3, over=.40, down=.55, thin=1., keep=None, front=(38, 100), kinds=([0, 1, 2], [0, 1, 2, 3], [3, 4, 5]), lead=1.):
    """Long hair parted in the middle and drawn along the forehead and over the ears to a knot."""
    rng, z = st.rng, ZONE['w'] if zone is None else zone; K = V(*knot)
    def way(p, s, i):
        a, y = round_head(p); side = np.where(np.abs(p[:, 0] - part) < 1e-4, 1, np.sign(p[:, 0] - part)); o = unit((p - MIDDLE) * [1, .25, 1]); round_ = np.stack([o[:, 2], 0 * a, -o[:, 0]], 1) * side[:, None]
        k = 1 - smooth(*front, a); k = k * (1 - .75 * smooth(.095, .120, p[:, 1])); to = unit(K - p); return (round_ + V(0, -down, 0)) * k[:, None] * lead + to * (1 - k)[:, None]
    for g, w, lam in layers:
        roots, deep = scatter(rng, z, g / np.sqrt(thin), None if keep is None else lambda p, d: keep(p)); n = len(roots); who, _ = locks(rng, roots, .020); tall = high * lam * rng.uniform(.8, 1.15, n) * (.55 + .45 * smooth(0, .020, deep))
        lines, L = st.comb(roots, way, .30, lambda p, s, i: tall[i] * (.45 + .55 * smooth(near, .06, np.linalg.norm(p - K, axis=1))), rise=.012, lift=.35, step=.004, stiff=.62, stop=lambda q, s, i: np.linalg.norm(q - K, axis=1) < near)
        L = np.linalg.norm(np.diff(lines, axis=1), axis=2).sum(1); edge = smooth(.012, .002, deep) * (round_head(roots)[0] < 100); fine = edge > .5; st.lay(lines[~fine], L[~fine], (w * rng.uniform(.8, 1.2, n))[~fine], kinds[layers.index((g, w, lam))], pieces, tip=.8, clump=(who[~fine], .25), curl=waved(st, roots[~fine], *wave), spread=.10, tone=mixed(rng, who, n)[~fine]); fine.any() and st.lay(lines[fine], L[fine], (w * .62 * rng.uniform(.8, 1.2, n))[fine], [3, 4, 4, 5], pieces, tip=.6, curl=waved(st, roots[fine], *wave), spread=.10, tone=mixed(rng, who, n)[fine])
    # the youngest hairs at forehead and temple are short and stand by themselves
    roots, deep = scatter(rng, np.minimum(z + .0015, .0065 - z), .0062, lambda p, d: (round_head(p)[0] < 95) * (keep(p) if keep else 1.)); n = len(roots); L = rng.uniform(.014, .034, n)
    lines, L = st.comb(roots, way, L, lambda p, s, i: .0008 + .10 * s * (1 - s / .05) * 0 + .0022 * smooth(0, .012, s), rise=.006, lift=.2, step=.003, stiff=.5); st.lay(lines, L, .0075, [5, 6, 6, 5], 1, tip=.5, spread=.2)


# ------------------------------------------------------------ women's hair as a sculptor sees it
# Parted in the middle, combed down over the temples and the upper ear and back to the nape, in waves that run
# across the locks: the korai of the Erechtheion, Hegeso's gravestone, the maidens of the Parthenon's east frieze.
# The hair is one waved, furrowed surface over each half of the head; ribbons are laid along it in three depths.
# u: 0 for the lock along the face, 1 for the last one behind; v: 0 at the parting, 1 at the knot. Ways are given
# as directions from the middle of the head: degrees round it from the brow, degrees above the eyes' height.
CENTRE = V(0, .020, -.078)
def ray(a, e): a, e = np.radians(a), np.radians(e); return np.stack([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)], -1)
TO_NAPE = {0.: [(0, 24), (16, 20), (32, 12), (47, 1), (61, -10), (75, -20), (89, -26), (106, -31), (128, -33), (152, -33), (178, -30)],
    .14: [(0, 36), (22, 31), (42, 19), (60, 5), (76, -7), (92, -16), (112, -23), (134, -28), (156, -31), (178, -30)],
    .34: [(0, 56), (32, 51), (58, 36), (76, 17), (92, 0), (112, -13), (134, -21), (156, -26), (178, -28)],
    .56: [(180, 84), (96, 72), (92, 52), (98, 32), (108, 13), (124, -3), (142, -14), (160, -21), (178, -26)],
    .78: [(180, 58), (158, 52), (147, 39), (145, 24), (149, 8), (157, -6), (167, -16), (178, -24)],
    1.: [(180, 32), (179, 25), (178, 15), (178, 5), (178, -5), (178, -15), (179, -22)]}
# What grows behind the ear and on the nape goes up to the knot: drawn-up hair has no hem there, only a soft hairline.
FROM_NAPE = {0.: [(103, -13), (113, -24), (127, -31), (145, -33), (162, -32), (178, -30)],
    .3: [(116, -32), (127, -37), (142, -38), (158, -36), (170, -33), (178, -31)],
    .65: [(136, -47), (145, -46), (156, -42), (167, -37), (178, -32)],
    1.: [(177, -50), (177.5, -46), (178, -42), (178.5, -37), (179, -33)]}


class Combed:
    """One half of the head's hair as a grid of points, its furrows and waves cut in, with the way out at every point."""
    def __init__(self, st, keys=TO_NAPE, base=.0040, temple=.0145, wave=(.0290, .0030, .0030), furrows=13, groove=.0030, seed=0, ear=(16, 46, 74, 112), top=(4, 46), roll=.10, grow=0., hang=0.):
        from scipy.interpolate import CubicSpline, PchipInterpolator
        U, N = 97, 193; rows = []
        for k in sorted(keys):
            q = ray(*np.array(keys[k], float).T); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; rows.append(CubicSpline(s / s[-1], q)(np.linspace(0, 1, N)))
        u = np.linspace(0, 1, U); D = unit(PchipInterpolator(sorted(keys), np.array(rows), axis=0)(u)); D[..., 0] = np.maximum(D[..., 0], .004 if grow else .012)
        D = unit(D); t = np.arange(.056, .150, .0015); r = np.zeros((U, N))
        for i in t: r = np.where(st.solid.at(CENTRE + D * i)[0] < 0, i, r)
        d = st.solid.at(CENTRE + D * r[..., None])[0]; r = r - np.clip(d, -.0015, .0015)
        if hang: c = np.sqrt(1 - D[..., 1] ** 2); r = np.maximum(r, np.maximum.accumulate(r * c * smooth(30, 0, np.degrees(np.arcsin(D[..., 1]))), axis=1) * hang / c)
        soft = lambda a, w: gaussian_filter(a, w, mode='nearest'); skin = soft(r, 1); swell = soft(np.maximum(skin, soft(r, (5, 9))), (3, 5)); swell = np.maximum(swell, skin + .0008)
        a, e = np.degrees(np.arctan2(D[..., 0], D[..., 2])), np.degrees(np.arcsin(D[..., 1])); body = base + temple * smooth(ear[0], ear[1], a) * (1 - smooth(ear[2], ear[3], a)) * (1 - smooth(*top, e)); body = body + .0032 * smooth(100, 130, a) * (1 - smooth(20, 50, e)); body = body * (1 - .55 * smooth(66, 84, a) * (1 - smooth(100, 122, a)) * smooth(2, -20, e))  # the ear carries it out already
        edge = (np.sqrt(1 - (1 - np.minimum(u / roll, 1)) ** 2) if roll else np.ones(U))[:, None]; calm = (smooth(.02, .20, u) if roll else np.ones(U))[:, None]; P = CENTRE + D * swell[..., None]; run = np.concatenate([np.zeros((U, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); v = np.linspace(0, 1, N)[None]
        rng = np.random.default_rng(seed + 11); slow = lambda k, w: soft(rng.normal(size=(U, N)), w) * k; long, out, side = wave
        # crests lie at the same way from the parting, so they run on from lock to lock; no two are quite alike
        body = body * (.16 + .84 * smooth(0, grow, run)) if grow else body
        self.phase = 6.283 * run / long + slow(26., (9, 16)); near = smooth(.006, .030, run) * (1 - smooth(.90, 1., v)) * calm; crest = np.sin(self.phase); crest = crest + .22 * np.sin(2 * self.phase + 1.2)
        way = u[:, None] * furrows + slow(9., (5, 22)) + .22 * np.sin(self.phase + 1.1) * near; cut = np.abs(np.sin(np.pi * way)) ** .55; self.lock = np.floor(way).astype(int); self.lock -= self.lock.min()
        self.high = body * edge + .0012; self.out = out * near * edge * (.5 + .5 * smooth(.006, .014, body)); self.cut = groove * edge * (.25 + .75 * calm) * smooth(.004, .03, run); self.side = side * near
        self.roll, self.grow = roll, grow; self.st, self.U, self.N, self.D, self.skin, self.swell, self.crest, self.depth, self.run, self.edge = st, U, N, D, skin, swell, crest, cut, run, edge
        top_ = self.surface(1.); self.dim = 1 - (.17 * (1 - np.clip(crest, -1, 1)) * near + .30 * (1 - cut)) * edge; self.P = top_; a, b = np.gradient(top_, axis=0), np.gradient(top_, axis=1); n = unit(np.cross(a, b)); self.normal = n * np.sign((n * D).sum(-1, keepdims=True)); self.across = unit(a)
        cell = np.linalg.norm(np.cross(a, b), axis=2); cell[:, :2] = 0; cell[:, -4:] = 0; self.area = cell; self.total = cell.sum()

    def surface(self, share):
        """share: 1 for the outermost hair, 0 for the skin."""
        base = self.skin + (self.swell - self.skin) * self.edge; return CENTRE + self.D * (base + self.high * share + (self.out * self.crest - self.cut * (1 - self.depth)) * (.35 + .65 * share))[..., None]

    def at(self, grid, u, v): c = np.stack([np.clip(u, 0, 1) * (self.U - 1), np.clip(v, 0, 1) * (self.N - 1)]); return np.stack([map_coordinates(grid[..., k], c, order=1, mode='nearest') for k in range(3)], -1) if grid.ndim == 3 else map_coordinates(grid, c, order=1, mode='nearest')

    def border(self, sense, at=(.010, .028, .050, .078), width=.0112, pieces=9, share=(1., .97, 1., 1.)):
        """The hair along the free edge: whole locks from the parting over the ear to the knot, side by side, no end among them."""
        st, rng = self.st, self.st.rng; m = 3 * pieces + 1; v = np.linspace(.0, .985, m)
        for u0, k in zip(at, share):
            f = rng.uniform(0, 6.283); u = np.maximum(u0 + .006 * np.sin(4 * v + f), .004); p = self.at(self.surface(k), u, v); n = unit(self.at(self.normal, u, v)); T = unit(np.gradient(p, axis=0)); n = unit(n - T * dot(n, T)); mirror = V(sense, 1, 1)
            st.lines.append(dict(p=p * mirror, n=n * mirror, w=width * (.55 + .45 * smooth(0, .08, v)) * (1 - .35 * smooth(.8, 1, v)), v=np.linspace(.04, .62, m), kind=int(rng.choice([0, 1, 2])), tone=float(rng.uniform(.3, .7)), dim=self.at(self.dim, u, v), pieces=pieces))

    def seam(self, sense, at=(.030, .085), width=.0150, pieces=5):
        """What closes the ground along the parting, where the locks begin and are thin: seen only as shade between them."""
        st = self.st; m = 3 * pieces + 1; u = np.linspace(.04, 1., m); mirror = V(sense, 1, 1)
        for v0 in at: v = np.full(m, v0); p = self.at(self.surface(.35), u, v); n = unit(self.at(self.normal, u, v)); T = unit(np.gradient(p, axis=0)); n = unit(n - T * dot(n, T)); st.lines.append(dict(p=p * mirror, n=n * mirror, w=np.full(m, width), v=np.linspace(.05, .5, m), kind=0, tone=.3, dim=np.full(m, .40), pieces=pieces))

    def lay(self, share, gap, length, width, kind, pieces, wander=.010, rise=.0012, tip=.45, dip=.0035, where=None, tilt=.10, both=(1, -1), loose=0., tone=.6, ends=False):
        """Ribbons of one depth, no closer to one another than gap across the locks, each along its own way."""
        st, rng = self.st, self.st.rng; surface = self.surface(share); m = 3 * pieces + 1
        for sense in both:
            k = int(self.total / (gap * length * .55) * 7) + 20; c = rng.choice(self.area.size, k, p=(self.area / self.total).ravel()); u0, v0 = (c // self.N + rng.uniform(-.5, .5, k)) / (self.U - 1), (c % self.N + rng.uniform(-.5, .5, k)) / (self.N - 1); q = self.at(surface, u0, v0)
            along = unit(self.at(surface, u0, np.clip(v0 + .01, 0, 1)) - self.at(surface, u0, np.clip(v0 - .01, 0, 1))); taken, dead = [], np.zeros(k, bool); tree = cKDTree(q)
            for i in range(k):
                if dead[i]: continue
                taken.append(i); j = np.array(tree.query_ball_point(q[i], length * .55)); d = q[j] - q[i]; a = np.abs(d @ along[i]); b = np.sqrt(np.maximum((d * d).sum(1) - a * a, 0)); dead[j[(a / (length * .55)) ** 2 + (b / gap) ** 2 < 1]] = True
            for i in taken:
                L = length * rng.uniform(.75, 1.25); s0 = self.at(self.run, u0[i:i + 1], v0[i:i + 1])[0] - L * .35; row = self.run[int(round(np.clip(u0[i], 0, 1) * (self.U - 1)))]; s = np.linspace(max(s0, 0), min(max(s0, 0) + L, row[-1]), m)
                if ends and row[-1] - s[-1] < .030: s = np.linspace(s[0], row[-1] - rng.uniform(0, .014), m)  # it runs out in a point
                if s[-1] - s[0] < .012: continue
                open_ = ends and row[-1] - s[-1] < .015
                v = np.interp(s, row, np.linspace(0, 1, self.N)); w = np.linspace(0, 1, m); f = rng.uniform(0, 6.283); u = u0[i] + wander * (np.sin(f + 5.2 * w) - np.sin(f + 1.8)) * rng.uniform(.4, 1.3) * (self.roll == 0 or float(smooth(.02, .16, u0[i]))); u = np.maximum(np.abs(u), .035 if self.roll else 0); p = self.at(surface, u, v); n = unit(self.at(self.normal, u, v)); o = self.at(self.D, u, v)
                if where is not None and not where(p[m // 2]): continue
                # A ribbon comes out from under its neighbours and goes back in among them.
                free = loose * rng.uniform(0, 1) * np.sin(np.pi * w) ** 2; p = p + o * (rng.uniform(-rise, rise) - (0 if s0 <= 0 else dip) * (1 - smooth(0, .10, w)) - dip * .6 * smooth(.88, 1., w) + free)[:, None]; T = unit(np.gradient(p, axis=0)); a = rng.normal(0, tilt); n = unit(n - T * dot(n, T)); n = unit(n * np.cos(a) + np.cross(T, n) * np.sin(a)); lock = int(self.at(self.lock.astype(float), u[m // 2:m // 2 + 1], v[m // 2:m // 2 + 1])[0] + .5)
                dim = self.at(self.dim, u, v); W = width * rng.uniform(.8, 1.2) * (.55 + .45 * smooth(0, .12, w) if s0 > 0 else .30 + .70 * smooth(0, .45, w) if self.grow else np.full(m, .9)) * (1 - (1 - (.12 if open_ else tip)) * smooth(.45 if open_ else .6, 1., w)); v1 = .98 if open_ else min(.92, .10 + L / .16); mirror = V(sense, 1, 1); st.lines.append(dict(p=p * mirror, n=n * mirror, w=W, v=np.linspace(.04, v1, m), kind=int(rng.choice(kind)), tone=float(np.clip(tone * ((lock * .61803) % 1) + (1 - tone) * rng.uniform(), 0, 1)), dim=dim, pieces=pieces))


def under_combed(keys, below=None, soft=(0., 7.), sex='w'):
    """The skin's colour under drawn-up hair begins only under the hair, soft: degrees above its edge. The points of the skin
    lie a centimetre apart there, so one dark point outside the hair would already show as a patch."""
    q = SKIN - CENTRE; a = np.degrees(np.arctan2(np.abs(q[:, 0]), q[:, 2])); e = np.degrees(np.arcsin(q[:, 1] / np.linalg.norm(q, axis=1))); front = np.array(keys[0.], float); f = front[front[:, 0] <= 103]
    back = np.array([below[k][0] for k in sorted(below)][1:], float) if below else np.array([(116, -90), (178, -90)], float); edge_ = np.interp(a, np.r_[f[:, 0], back[:, 0]], np.r_[f[:, 1], back[:, 1]]); return np.minimum(covered(ZONE[sex]), smooth(*soft, e - edge_))


def combed(st, keys=TO_NAPE, where=None, fine=1., nape=True, edges=True, below=FROM_NAPE, knot=(0, -.036, -.166), seed_=0, **how):
    """The whole head, both sides alike but never the same. fine: how many ribbons, 1 for all."""
    for sense in (1, -1):
        c = Combed(st, keys, seed=5 * (sense < 0) + 10 * seed_, **how); lay = lambda *a, **k: c.lay(*a, both=(sense,), where=where, **k)
        if edges and where is None: c.border(sense)
        if where is None: c.seam(sense)
        lay(.30, .0155 / fine, .110, .0205, [0, 1, 2], 2, wander=.006, dip=.001)
        lay(.66, .0118 / fine, .100, .0150, [0, 1, 2, 3], 3, dip=.002)
        lay(1.0, .0086 / fine, .092, .0112, [0, 1, 2, 3, 3], 4)
        lay(1.06, .0140 / fine, .080, .0074, [3, 4, 4, 5], 4, wander=.020, tip=.3)
        lay(1.10, .0330 / fine, .070, .0080, [5, 6, 6], 3, wander=.040, tip=.3, loose=.0035, tone=.2)
        if nape:
            c = Combed(st, below, base=.0075, temple=0., wave=(.0290, .0011, .0010), furrows=8, groove=.0018, seed=70 + 5 * (sense < 0) + 10 * seed_, roll=0, grow=.050); lay = lambda *a, **k: c.lay(*a, both=(sense,), where=where, **k)
            lay(.45, .0120, .070, .0165, [0, 1, 2], 2, wander=.006, dip=.0005, tip=.7); lay(1.0, .0082, .068, .0100, [0, 1, 2, 3, 3], 2, wander=.020, dip=.0008, rise=.0007, tip=.6); lay(1.08, .0170, .060, .0070, [3, 4, 5], 2, wander=.03, dip=.0008, tip=.4)
    rng, z = st.rng, ZONE[st.sex]
    if nape:  # and below them stands a little down, too short to be taken up
        roots, deep = scatter(rng, np.minimum(z + .0060, .0035 - z), .0100, lambda p, d: (round_head(p)[0] > 104) * 1.); n = len(roots); L = rng.uniform(.010, .021, n); K = V(*knot); lines, L = st.comb(roots, lambda p, s, i: unit(K - p) * 1. + V(0, .25, 0) + noise(p, 90, 5)[:, None] * V(.5, 0, 0), L, lambda p, s, i: .0012 * smooth(0, .010, s), rise=.006, lift=.15, step=.0025, stiff=.5); st.lay(lines, L, .0056, [5, 6, 6, 4], 1, tip=.4, spread=.15)
    if where is None: st.cover = under_combed(keys, below if nape else None, sex=st.sex)


def along(path, m):
    """m even points of a path, the way it runs, and a frame that turns no more than it must."""
    path = np.asarray(path, float); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; u = np.linspace(0, 1, m); C = np.stack([np.interp(u, run / run[-1], path[:, k]) for k in range(3)], 1); C = gaussian_filter(C, (2, 0), mode='nearest') if m > 40 else C; T = unit(np.gradient(C, axis=0)); a = unit(np.cross(T[0], V(.13, .2, 1))); A = np.zeros_like(C)
    for k in range(m): a = unit(a - T[k] * (a @ T[k])); A[k] = a
    return u, C, T, A, np.cross(T, A), run[-1]


def rope(st, path, radius, twist=.060, strands=2, width=.0092, length=.050, cover=3.2, pieces=2, groove=.34, kind=(0, 1, 2, 3), seen=None, uneven=.06, tone=None, ends=(.0, .0)):
    """A tress wound on itself: strands of hair laid round one another along a path, a furrow between them.
    radius(u): metres. twist: metres for one turn. seen(point, outward): which ribbons can be seen at all."""
    rng = st.rng; M = 400; u, C, T, A, B, long = along(path, M); R = radius(u); around = lambda i, b: (A[i] * np.cos(b)[..., None] + B[i] * np.sin(b)[..., None])
    k = max(2, int(np.ceil(long / .036))); i = np.round(np.linspace(0, 1, 3 * k + 1) * (M - 1)).astype(int)
    for j in range(3): b = np.full(len(i), 1.047 * j); st.lines.append(dict(p=C[i], n=around(i, b), w=R[i] * 1.62, v=np.linspace(.05, .6, len(i)), kind=int(rng.choice([0, 1, 2])), tone=.25, pieces=k))
    for ring, share, w, kinds in ((1., 1., 1., kind),):
        n = int(np.ceil(6.283 * R.mean() * ring * long * cover * share / (width * w * length))); m = 3 * pieces + 1; order = rng.permutation(n)
        for j in range(n):
            s0 = ((order[j] + rng.uniform()) / n) * (1 + length / long) - length / long * .8; b0 = 6.283 * ((j * .61803 + rng.uniform(-.04, .04)) % 1); f = np.clip(np.linspace(s0, s0 + length / long * rng.uniform(.8, 1.2), m), 0, 1)
            if (f[-1] - f[0]) * long < .010: continue
            i = np.round(f * (M - 1)).astype(int); b = b0 + f * long / twist * 6.283; c = b0 * strands / 2; furrow = 1 - groove * (1 - np.abs(np.sin(c)) ** .55); o = around(i, b); t = np.linspace(0, 1, m); r = R[i] * ring * furrow * (1 + rng.uniform(-uneven, uneven) - .16 * (1 - smooth(0, .16, t)) - .10 * smooth(.84, 1, t)); P = C[i] + o * r[:, None]
            if seen is not None and not seen(P[m // 2], o[m // 2]): continue
            lean = np.cos(c) * np.sign(np.sin(c)) * .55; n_ = unit(o + np.cross(T[i], o) * -lean); W = np.maximum(R[i] / R.max(), .30) * width * w * rng.uniform(.8, 1.2) * (1 - .45 * smooth(.55, 1, t)) * (.6 + .4 * smooth(0, .15, t)); k = int((b0 * strands / 6.283) % strands)
            st.lines.append(dict(p=P, n=n_, w=W, v=np.linspace(.04, .66, m), kind=int(rng.choice(kinds)), tone=float(rng.uniform() if tone is None else np.clip(tone + .16 * k + rng.uniform(-.14, .14), 0, 1)), pieces=pieces))


def fishtail(st, path, half, out, thick=.62, pitch=.46, width=.0105, over=2, tone=.42):
    """The fishtail plait: fine tresses taken from the outer edges in turn and laid over to the middle, so that they
    meet in a row of points. So plaited is the hair on the backs of the Erechtheion's korai (Rose and Schwab,
    "Fishtail Braids and the Caryatid Hairstyling Project", Catwalk 4.2, 2015). half(u): half the breadth in metres;
    out(points): away from the back it lies on."""
    rng = st.rng; M = 600; u, C, T, A, B, long = along(path, M); H = half(u); O = out(C); O = unit(O - T * dot(O, T)); S = np.cross(T, O); at, k = 0., 0; m = 7
    while at < 1:
        i0 = int(at * (M - 1)); h = H[i0]
        for side in (1, -1):
            tress = rng.uniform(-.10, .10)
            for j in range(over):
                q = np.linspace(1.62, -.16, m) + rng.uniform(-.03, .03); slip = (j - (over - 1) / 2) * h * .30 / long + rng.normal(0, .0008); f = np.clip(at + (0 if side > 0 else .5 * pitch * h / long) + slip + (1.62 - q) / 1.78 * h * 1.75 / long, 0, 1); i = np.round(f * (M - 1)).astype(int); hh = H[i]
                x = np.sin(np.clip(q, -1.57, 1.57)) * hh; y = np.cos(np.clip(q, -2, 1.95)) * hh * thick * (1 + .05 * (j % 2)); y = y - hh * thick * .30 * smooth(.30, -.16, q)  # it dips under the next one at the middle
                P = C[i] + S[i] * (side * x)[:, None] + O[i] * y[:, None]; t_ = unit(np.gradient(P, axis=0)); n = unit(S[i] * (side * np.sin(q) * thick)[:, None] + O[i] * np.maximum(np.cos(q), -.1)[:, None]); cross = np.cross(n, t_); n = unit(n + cross * (.34 * (j - (over - 1) / 2) * 2 * side)); n = unit(n - t_ * dot(n, t_))
                st.lines.append(dict(p=P, n=n, w=width * hh / H.max() * rng.uniform(.9, 1.12) * (.72 + .28 * np.sin(np.linspace(.3, 2.9, m))), v=np.linspace(.05, .55, m), kind=int(rng.choice([0, 1, 2, 3])), tone=float(np.clip(tone + tress + rng.uniform(-.16, .16) + .10 * (k % 2), 0, 1)), pieces=2))
        at += pitch * h / long; k += 1
    for j in range(7):  # the body under it
        q = -1.2 + 2.4 * j / 6; i = np.round(np.linspace(0, 1, 22) * (M - 1)).astype(int); st.lines.append(dict(p=C[i] + S[i] * (np.sin(q) * H[i] * .72)[:, None] + O[i] * (np.cos(q) * H[i] * thick * .62)[:, None], n=unit(S[i] * np.sin(q) + O[i] * np.cos(q)), w=H[i] * .62, v=np.linspace(.05, .6, 22), kind=int(j % 3), tone=.3, pieces=7))


def band(st, path, width, out, tone=.5, step=.012):
    """A woven ribbon laid over the hair. Kind 8: hair.js gives it the colour of the wearer's borders instead of hair."""
    path = np.asarray(path, float); long = np.linalg.norm(np.diff(path, axis=0), axis=1).sum(); k = max(1, int(np.ceil(long / (3 * step)))); u, C, T, *_ = along(path, 3 * k + 1); n = out(C); n = unit(n - T * dot(n, T)); st.lines.append(dict(p=C, n=n, w=np.full(len(C), width), v=np.linspace(0, 1, len(C)), kind=8, tone=tone, pieces=k))


def coiled(st, at=(0, -.036, -.168), out=(0, -.10, -1), size=1.16, turns=1.72, start=-.4, seed=0, cover=3.4, squash=.90):
    """The full knot: the whole length of the hair turned into a rope and wound on itself, about a fist in size. The
    inner turn lies on the outer one a little to one side, and its end is pushed in under it."""
    rng = np.random.default_rng(seed + 3); O = unit(V(*out)); A = unit(np.cross(O, V(0, 1, 0))); U = unit(np.cross(A, O)); U = U if U[1] > 0 else -U; t = np.linspace(0, 1, 90); a = start + turns * 6.283 * t; shift = noise(np.stack([np.cos(a), np.sin(a), t * 3], 1), 1.6, seed + 5)
    rho = (.0270 - .0205 * smooth(.38, 1.0, t)) * (1 + .07 * shift) * size; lift = (.0060 + .0200 * smooth(.36, .86, t) - .0075 * smooth(.90, 1., t)) * size; aside = (A * .0035 + U * .0030) * size
    path = V(*at) + A * (rho * np.cos(a))[:, None] + U * (rho * np.sin(a) * squash)[:, None] + O * lift[:, None] + aside * smooth(.45, .9, t)[:, None]; thick = lambda u: (.0138 - .0032 * smooth(.35, 1, u) - .003 * (1 - smooth(0, .08, u)) + .0007 * np.sin(9 * u)) * size
    rope(st, path, thick, twist=.105, strands=3, width=.0090, length=.044, cover=cover, seen=lambda p, o: o @ O > -.45, groove=.20, tone=.32); return path

def bun(st, knot, out, size=(.034, .027, .024), count=46, width=.0115, swirl=2.6, seed=0, flat=False):
    """Hair wound into a knot: ribbons that come up from the rim and turn in to the middle."""
    rng = st.rng; O = unit(V(*out)); A = unit(np.cross(O, V(0, 1, .001))); U = np.cross(A, O) * -1 if np.cross(A, O)[1] < 0 else np.cross(A, O); C = V(*knot)
    for ring, share, w in ((.80, .6, 1.35), (1., 1., 1.)):
        for j in range(int(count * share)):
            a0 = (j + rng.uniform(-.3, .3)) / (count * share) * 6.283; u = np.linspace(0, 1, 10); polar = np.radians(118 - 104 * u ** .9 * rng.uniform(.82, 1.02)); a = a0 + swirl * u ** 1.2 * rng.uniform(.9, 1.1); r = ring * rng.uniform(.95, 1.05) * (1 + .030 * np.sin(5 * a0 + 6 * u))
            d = np.stack([np.sin(polar) * np.cos(a), np.sin(polar) * np.sin(a), np.cos(polar)], 1); P = C + (A * d[:, :1] * size[0] + U * d[:, 1:2] * size[1] + O * d[:, 2:] * size[2]) * r[:, None]; n = unit(A * d[:, :1] / size[0] + U * d[:, 1:2] / size[1] + O * d[:, 2:] / size[2])
            st.lines.append(dict(p=P, n=n, w=np.full(10, width * w) * rng.uniform(.8, 1.2) * (1 - .45 * u ** 3), v=np.linspace(0, .80, 10), kind=int(rng.choice([0, 1, 2, 0, 1, 3] if ring == 1 else [0, 1, 2])), tone=float(rng.uniform()), pieces=3))


def roll(st, path, radius, count, width=.0115, turns=.86, sense=1, start=-1.9):
    """Hair rolled inward over a band: every ribbon goes once round the roll."""
    rng = st.rng; path = np.asarray(path); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; run /= run[-1]
    for ring, share, w in ((.82, .5, 1.3), (1., 1., 1.)):
        for j in range(int(count * share)):
            u = np.clip((j + rng.uniform(0, 1)) / (count * share), 0, 1); c = np.array([np.interp(u, run, path[:, k]) for k in range(3)]); c2 = np.array([np.interp(min(1, u + .02), run, path[:, k]) for k in range(3)]); c1 = np.array([np.interp(max(0, u - .02), run, path[:, k]) for k in range(3)]); T = unit(c2 - c1); O = unit((c - MIDDLE) * [1, 0, 1]); O = unit(O - T * (O @ T)); U = np.cross(T, O); U = U if U[1] > 0 else -U
            a = start + np.linspace(0, turns * 6.283, 10) * sense; a = np.pi / 2 - (a - start) + .25; r = radius(u) * ring * rng.uniform(.92, 1.08); d = O * np.cos(a)[:, None] + U * np.sin(a)[:, None]; P = c + d * r * (1 - .10 * np.linspace(0, 1, 10))[:, None] + T * (np.linspace(-.5, .5, 10) * .010 * rng.uniform(.4, 1.4))[:, None]
            st.lines.append(dict(p=P, n=d, w=np.full(10, width * w) * rng.uniform(.8, 1.2), v=np.linspace(.05, .75, 10), kind=int(rng.choice([0, 1, 2, 3] if ring == 1 else [0, 1])), tone=float(rng.uniform()), pieces=3))


def plait(st, path, radius, waves, around=4, width=.0085, pieces_per=1.):
    """Three strands laid over one another along a path."""
    path = np.asarray(path); m = 400; run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; run /= run[-1]; u = np.linspace(0, 1, m); C = np.stack([np.interp(u, run, path[:, k]) for k in range(3)], 1); T = unit(np.gradient(C, axis=0)); O = st.solid.at(C)[1]; O = unit(O - T * dot(O, T)); A = np.cross(T, O); rng = st.rng
    for k in range(3):
        f = 6.283 * (waves * u + k / 3); r = radius(u); P = C + A * (np.sin(f) * r * .95)[:, None] + O * (np.sin(2 * f) * r * .42)[:, None]; t = unit(np.gradient(P, axis=0)); o = unit(O - t * dot(O, t)); b = np.cross(t, o)
        for j in range(around):
            q = np.radians(-78 + 156 * (j + .5) / around + rng.uniform(-8, 8)); n = o * np.cos(q) + b * np.sin(q); lift = P + n * (r * .56)[:, None]; pieces = int(np.ceil(waves * 1.35 * pieces_per)); i = np.linspace(0, m - 1, 3 * pieces + 1).round().astype(int)
            st.lines.append(dict(p=lift[i], n=n[i], w=np.interp(u[i], u, r) / radius(np.zeros(1))[0] * width * rng.uniform(.9, 1.15), v=np.linspace(0, 1, len(i)) % 1.0 * .85, kind=int(rng.choice([0, 1, 2])), tone=float(np.clip(.2 + .25 * k + rng.uniform(-.1, .1), 0, 1)), pieces=pieces))


# ------------------------------------------------------------ long hair on neck, shoulders and dress
def dress(name, moments=(0,)):
    """Points on a garment as it hangs on the resting body (pipeline/cloth), measured from between the eyes like the hair."""
    raw = open(f'{ROOT}/assets/dress/{name}.cloth', 'rb').read(); n = struct.unpack('<I', raw[:4])[0]; meta = json.loads(raw[4:4 + n]); raw = gzip.decompress(raw[4 + n:]); a = {k: np.frombuffer(raw, kind if kind[1] == '1' else '<' + kind, size, at) for k, (at, size, kind) in meta['arrays'].items()}; N, M = meta['vertices'], meta['moments']
    P = np.cumsum((a['low'].astype('u2') | a['high'].astype('u2') << 8).astype('<i2').reshape(M, 3, N).astype(int), 0).astype(np.int16).transpose(0, 2, 1) / meta['unit']; t = np.concatenate([a[k] for k in sorted(a) if k.startswith('index')]).reshape(-1, 3); w = np.array([(i / 6, j / 6) for i in range(7) for j in range(7 - i)]); out = []
    for m in moments: q = P[m][t]; out.append((q[:, None, 0] + (q[:, 1] - q[:, 0])[:, None] * w[None, :, :1] + (q[:, 2] - q[:, 0])[:, None] * w[None, :, 1:]).reshape(-1, 3))
    return np.concatenate(out) - V(0, *EYE)
EYE = (1.6120760, .0293714)  # height and depth of the eyes on the resting woman, as in build_cast.py


class Rest:
    """What long hair lies on: the hair combed so far, neck and shoulders, and the peplos, whose collar stands off the neck and
    whose back is not the same on both sides. back and front give its depth at a place, evened out as far as a lock can bend."""
    X, Y, STEP = -.112, -.42, .004
    def __init__(self, st, garment='peplos', above=-.050):
        nx, ny = 57, 125; x, y = np.meshgrid(self.X + np.arange(nx) * self.STEP, self.Y + np.arange(ny) * self.STEP, indexing='ij'); C = dress(garment) if garment else np.zeros((0, 3)); hair = np.concatenate([l['p'] for l in st.lines]); hair = hair[hair[:, 1] > above]; self.map = {}
        for name, sense in (('back', -1), ('front', 1)):
            z = np.full((nx, ny), -9.); steps = np.arange(-.31, -.075, .002) if sense < 0 else np.arange(.12, -.09, -.002)
            for k in steps[::-1]: d = st.solid.at(np.stack([x, y, np.full_like(x, k)], -1))[0]; z = np.where(d < .0015, sense * k, z)
            for q in (C, hair) if sense < 0 else (C,):
                q = q[(q[:, 2] - (-.085 if q is hair else -.07)) * sense > 0]; i, j = np.round((q[:, 0] - self.X) / self.STEP).astype(int), np.round((q[:, 1] - self.Y) / self.STEP).astype(int); ok = (i >= 0) & (i < nx) & (j >= 0) & (j < ny); np.maximum.at(z, (i[ok], j[ok]), sense * q[ok, 2])
            hole = z < -1; z = z[tuple(distance_transform_edt(hole, return_distances=False, return_indices=True))]; self.map[name] = sense * gaussian_filter(-minimum_filter(-z, (3, 5)), (1.2, 2.2), mode='nearest')
    def at(self, name, x, y): return map_coordinates(self.map[name], np.stack([np.ravel((np.asarray(x) - self.X) / self.STEP), np.ravel((np.asarray(y) - self.Y) / self.STEP)]), order=1, mode='nearest').reshape(np.shape(np.broadcast_arrays(x, y)[0]))
    def back(self, x, y): return self.at('back', x, y)
    def front(self, x, y): return self.at('front', x, y)

    def down(self, half, thick, top=-.014, end=-.345, m=46, sway=0.):
        """The way of a plait or tail: close down the nape, bent at the hairline, over the collar and on the back between the shoulder blades."""
        y = np.linspace(top, end, m); u = np.linspace(0, 1, m); low = float(self.back(0., -.082)); neck = np.interp(y, [-.112, -.082, -.050, top], [low - .001, low, low - .003, -.166]); over = float(self.back(0., -.156)); k = smooth(-.106, -.150, y); z = neck * (1 - k) + np.where(y > -.156, over, self.back(0 * y, y)) * k
        z = z - half(u) * thick * (.20 + .62 * smooth(-.012, -.060, y)); return gaussian_filter(np.stack([sway * np.sin(6.283 * u * 2.2) * smooth(.1, .4, u), y, z], 1), (1.5 * m / 46, 0), mode='nearest')
    def tress(self, sense, dx=0., radius=.009, end=-.292, dz=0.):
        """The way of a tress before the shoulder: from behind the ear beside the neck to the top of the shoulder, then on the cloth."""
        a = np.array([(.0600, -.014, -.121), (.0640, -.034, -.112), (.0665, -.058, -.101), (.0675, -.084, -.088), (.067, -.108, -.071), (.066, -.127, -.050)]); y = np.arange(-.150, end - .001, -.010); x = np.interp(-y, [.150, .300], [.065, .059]) * sense; z = self.front(x, y) + radius * .9; over = np.array([(.0655, -.137, min(z[0], -.012) * .5 - .018)])
        q = np.concatenate([a * V(sense, 1, 1), over * V(sense, 1, 1), np.stack([x, y, z], 1)]); q = q + V(dx * sense, 0, dz) * smooth(-.020, -.095, q[:, 1])[:, None]; return gaussian_filter(q, (1.1, 0), mode='nearest')


class Falls:
    """Long hair laid on neck, shoulders and dress. A lock follows its own line down, thick in the middle and pointed at the end;
    those below lie closer to the cloth, those above fill the furrows between them, as on the maidens of the Parthenon's east frieze."""
    def __init__(self, st, rest): self.st, self.ground = st, rest.back

    def lock(self, x0, x1, top, end, wide, off, wave=.0034, long=.062, phase=0., ribbons=5, deep=.42, pieces=5, tone=.5, start=None, kind=(0, 1, 2, 3), curl=.5, tip=.74):
        """x0 to x1: across the back, at the nape and at the end. top, end: heights. wide: half breadth at its thickest. off: metres above what it rests on."""
        st, rng = self.st, self.st.rng; m = 3 * pieces + 1; u = np.linspace(0, 1, m); y = top + (end - top) * u; s = np.abs(y - top); w = 6.283 * s / long + phase; grow = smooth(0, .05, s)
        x = x0 + (x1 - x0) * smooth(0, .85, u) + wave * np.sin(w) * grow; lift = -.0040 + (off + .0040) * smooth(0, .095, s); z = self.ground(x, y) - lift - .30 * wave * np.cos(w) * grow; z = gaussian_filter(z, .8, mode='nearest'); body = (.34 + .66 * smooth(0, .30, u)) * np.maximum(1 - smooth(.50, 1.0, u), .0) ** .75; C = np.stack([x, y, z], 1)
        if start is not None: k = smooth(0, .34, u)[:, None]; C = start * (1 - k) + C * k if np.ndim(start) == 2 else C + (np.asarray(start) - C[0]) * (1 - smooth(0, .40, u))[:, None]
        T = unit(np.gradient(C, axis=0)); O = unit(V(0, .05, -1) - T * (T @ V(0, .05, -1))[:, None]); S = np.cross(T, O); R = wide * body; full = ribbons
        for j in range(full + 2):
            if j < full: q = np.radians(-72 + 144 * (j + .5) / full + rng.uniform(-7, 7)); r, w_, kinds = 1., 1., kind
            else: q = np.radians(-34 + 68 * (j - full)); r, w_, kinds = .62, 1.6, (0, 1, 2)
            turn = q + curl * (u - .25) * np.sin(phase * 1.7 + 1) + .12 * np.sin(3 * u + j); o = S * np.sin(turn)[:, None] + O * (np.cos(turn) * deep)[:, None]; P = C + o * (R * r)[:, None]; n = unit(S * (np.sin(turn) * .95)[:, None] + O * np.cos(turn)[:, None]); cut = 1 - .16 * rng.uniform() * (j < full); i = u * cut; p = np.stack([np.interp(i, u, P[:, c]) for c in range(3)], 1); n = np.stack([np.interp(i, u, n[:, c]) for c in range(3)], 1)
            st.lines.append(dict(p=p, n=unit(n), w=np.maximum(np.interp(i, u, R), .0016) * 1.02 * w_ * rng.uniform(.85, 1.1) * (.75 + .25 * smooth(0, .1, u)), v=np.linspace(.04, tip * rng.uniform(.92, 1.08), m), dim=.60 + .40 * smooth(0, .22, u), kind=int(rng.choice(kinds)), tone=float(np.clip(tone + rng.uniform(-.18, .18), 0, 1)), pieces=pieces))


# ---- men
@style(1, 'crop', 'men: the athlete and the citizen at work; short locks from the whorl')
def _(): return crop()
@style(2, 'locks', 'men: young men, fuller locks over the forehead, as on the grave reliefs of the 410s')
def _(): return crop('locks', 'm', 2, length=(.032, .046), high=.0135, lock=.021, gap=(.0078, .0094), wide=(.0130, .0092), comma=1.0)

RIM = line([(0, .036), (30, .034), (48, .024), (62, .004), (74, -.012), (84, -.018), (100, -.028), (125, -.048), (150, -.062), (180, -.066)])
@style(3, 'bowl', 'boys and country people: straight hair from the crown, cut in one line')
def _():
    st = Style('bowl', 'm', 3); rng = st.rng; W = V(0, .118, -.105)
    for g, w, lam, top in ((.0125, .0170, .35, 0), (.0110, .0120, .75, .02), (.0125, .0080, 1.05, .035)):
        roots, deep = scatter(rng, ZONE['m'], g, lambda p, d: (p[:, 1] > top + .02 * (round_head(p)[0] > 100) * 0 - .08 * (top == 0)) * 1.); n = len(roots); who, _ = locks(rng, roots, .018); end = rng.normal(0, .0035, n) + noise(roots, 30, 4) * .002; tall = lam * .0125 * rng.uniform(.8, 1.15, n) * (.6 + .4 * smooth(0, .015, deep))
        lines, L = st.comb(roots, lambda p, s, i: away(p, W, .18), .19, lambda p, s, i: tall[i], rise=.014, lift=.5, step=.004, stiff=.55, sag=.10, stop=lambda q, s, i: q[:, 1] < RIM(q) + end[i])
        L = np.linalg.norm(np.diff(lines, axis=1), axis=2).sum(1); st.lay(lines, L, w * rng.uniform(.8, 1.2, n), [0, 1, 2] if lam < .5 else [0, 1, 2, 3] if lam < 1 else [3, 4, 4, 5], 2, tip=.6, clump=(who, .30), spread=.10, tone=mixed(rng, who, n), curl=waved(st, roots, .0012, .040, .0006))
    return st

def spiral(name, sex, seed, zone, gap, size, turns, high, ribbons, pieces, flat, width, base=(.0105, .016), kinds=(0, 1, 2, 3)):
    """Locks that wind themselves up, flat on the head like snails or standing off it."""
    st = Style(name, sex, seed); rng = st.rng; roots, deep = scatter(rng, zone, base[0]); n = len(roots); tall = high * .62 * rng.uniform(.7, 1.1, n); lines, L = st.comb(roots, lambda p, s, i: away(p) + noise(p, 60, seed)[:, None] * np.cross(unit(p - MIDDLE), unit(p - WHORL)), .020, lambda p, s, i: tall[i], rise=.007, lift=.9, step=.0025); st.lay(lines, L, base[1], [7, 7, 0], 1, tip=.7, spread=.3)
    roots, deep = scatter(rng, zone, gap); n = len(roots); d, g = st.solid.at(roots); run = unit(away(roots)); run = unit(run - g * dot(run, g)); B = np.cross(g, run); m = 3 * pieces + 1; u = np.linspace(0, 1, m); edge = smooth(0, .014, deep)
    for i in range(n):
        sense = rng.choice([-1, 1]); r0 = size * rng.uniform(.75, 1.25) * (.7 + .3 * edge[i]); h = high * rng.uniform(.70, 1.12) * (.45 + .55 * edge[i]); a = rng.uniform(0, 6.283); tilt = np.radians(rng.uniform(-flat, flat)); lean = rng.uniform(0, 6.283); E = run[i] * np.cos(a) + B[i] * np.sin(a); F = np.cross(g[i], E) * sense; axis = unit(E * np.cos(lean) + F * np.sin(lean)); q = lambda v: v * np.cos(tilt) + np.cross(axis, v) * np.sin(tilt) + axis * (axis @ v) * (1 - np.cos(tilt)); E, F, G = q(E), q(F), q(g[i])
        for k in range(ribbons):
            w = width * rng.uniform(.85, 1.15); f = turns * 6.283 * u * rng.uniform(.92, 1.08) + k * .5; r = r0 * (1 - .62 * u) * (1 - .30 * k); C = roots[i] + g[i] * h * (.72 if k else 1.) ; P = C + E * (np.cos(f) * r)[:, None] + F * (np.sin(f) * r)[:, None] + G * (.0030 * (u - .3))[:, None]; P[0] = P[0] - g[i] * h * .45
            nrm = unit(G * .82 + (E * np.cos(f)[:, None] + F * np.sin(f)[:, None]) * .35); st.lines.append(dict(p=P, n=nrm, w=w * (1 - .35 * u), v=np.linspace(.06, .06 + min(.9, max(.34, 6.283 * turns * size * .8 / .096)), m), kind=int(rng.choice(kinds)), tone=float(rng.uniform()), pieces=pieces))
    return st
def snails(st, sizes=((.0070, .24), (.0092, .40), (.0116, .36)), high=.0088, close=.67, hooks=.55):
    """Curls as on the heads of the riders of the Parthenon frieze: large and small mixed, no rows, lying flat and in part over one
    another. Some are wound up like a snail, more are only a hook. Each is a round lock: its ribbons go round the upper half of it."""
    rng, zone = st.rng, st.zone; roots, deep = scatter(rng, zone, .0120); n = len(roots); tall = high * .55 * rng.uniform(.7, 1.1, n); lines, L = st.comb(roots, lambda p, s, i: away(p) + noise(p, 60, 3)[:, None] * np.cross(unit(p - MIDDLE), unit(p - WHORL)), .024, lambda p, s, i: tall[i], rise=.007, lift=.9, step=.0025); st.lay(lines, L, .0180, [0, 1, 2], 1, tip=.7, spread=.3, tone=np.full(n, .5))
    roots, deep = scatter(rng, zone, .0030); order = rng.permutation(len(roots)); size = rng.choice([a for a, _ in sizes], len(roots), p=[b for _, b in sizes]) * rng.uniform(.88, 1.12, len(roots)); size = np.minimum(size, .0054 + .34 * np.maximum(deep, 0)); at, big = np.zeros((0, 3)), np.zeros(0); picked = []
    for i in order[np.argsort(-size[order], kind='stable')]:  # the large ones first, the small ones fill what is left
        if len(at) and (np.linalg.norm(at - roots[i], axis=1) < close * (big + size[i])).any(): continue
        at = np.concatenate([at, roots[i:i + 1]]); big = np.r_[big, size[i]]; picked.append(i)
    d, g = st.solid.at(at); run = unit(away(at) + .8 * noise(at, 45, 8)[:, None] * np.cross(g, unit(away(at)))); run = unit(run - g * dot(run, g)); B = np.cross(g, run); edge = smooth(0, .014, deep[picked]); hand = np.where(noise(at, 55, 6) + rng.normal(0, .5, len(at)) > 0, 1, -1)
    for i, r0 in enumerate(big):
        hook = rng.uniform() < hooks; turns = rng.uniform(.50, .74) if hook else rng.uniform(1.0, 1.3); pieces = 2 if hook else 4 if r0 > .0080 else 3; m = 3 * pieces + 1; u = np.linspace(0, 1, m); h = high * (.45 + .55 * edge[i]) * rng.uniform(.62, 1.05)
        a = -np.pi * .5 * hand[i] + rng.normal(0, .7); F = run[i] * np.cos(a) + B[i] * np.sin(a); E = np.cross(g[i], F) * hand[i]; t = np.radians(rng.normal(0, 8)); lean = rng.uniform(0, 6.283); axis = unit(E * np.cos(lean) + F * np.sin(lean)); q = lambda v: v * np.cos(t) + np.cross(axis, v) * np.sin(t); E, F, G = q(E), q(F), q(g[i]); tone = rng.uniform(.15, .85)
        f = turns * 6.283 * u; r = r0 * (1.18 * (1 - .38 * u) if hook else 1 - .66 * u ** .85); C = at[i] + E * (np.cos(f) * r)[:, None] + F * (np.sin(f) * r)[:, None]; dd, gg = st.solid.at(C); C = C + gg * (h * (.55 + .45 * smooth(0, .25, u)) + .0018 * u - dd)[:, None]; T = unit(np.gradient(C, axis=0)); O = unit(gg - T * dot(gg, T)); S = np.cross(T, O); wide = r0 * (.40 if hook else .33) * (.55 + .45 * smooth(0, .22, u)) * (1 - (.78 if hook else .45) * smooth(.50, 1, u))
        for k, b in enumerate((-58, 0, 58) if r0 > .0066 else (-34, 34)):
            b = np.radians(b + rng.uniform(-9, 9)); o = S * np.sin(b) + O * np.cos(b) * .75; st.lines.append(dict(p=C + o * wide[:, None], n=unit(S * np.sin(b) + O * np.cos(b)), w=np.maximum(wide * 1.22, .0022) * rng.uniform(.9, 1.1), v=np.linspace(.06, .97 if hook else .70, m), kind=int(rng.choice([1, 2, 3, 3] if hook else [0, 1, 2, 3])), tone=float(np.clip(tone + rng.uniform(-.15, .15), 0, 1)), pieces=pieces))
    return st
@style(4, 'curls', 'men: large and small curls lying flat, as on the riders of the Parthenon frieze and the bronzes')
def _(): st = Style('curls', 'm', 4); st.zone = ZONE['m']; return snails(st)
@style(5, 'woolly', 'men from Aithiopia and Libya: close, tight curls, as on the head vases')
def _(): return spiral('woolly', 'm', 5, ZONE['m'], .0068, .0042, .80, .0080, 1, 1, 55, .0066, base=(.0090, .015), kinds=(7, 7, 3))

@style(6, 'bald', 'men past fifty: a ring of hair round a bare crown, as Sokrates')
def _():
    a, y = round_head(SKIN); top = np.interp(a, [0, 55, 70, 90, 120, 180], [-.02, .000, .022, .036, .044, .040]); zone = np.minimum(ZONE['m'], (top - y) * .8); st = crop('bald', 'm', 6, length=(.022, .034), high=.0085, lock=.016, zone=zone, gap=(.0068, .0084), wide=(.0125, .0085), comma=.7); st.cover = smooth(-.010, .012, zone); rng = st.rng
    roots, deep = scatter(rng, np.minimum(ZONE['m'], y - .035), .021); n = len(roots); lines, L = st.comb(roots, lambda p, s, i: away(p, swirl=.6), rng.uniform(.018, .034, n), lambda p, s, i: 0 * s + .0022, rise=.006, lift=.3, step=.003); st.lay(lines, L, .009, [6, 6, 5], 1, tip=.6); st.cover = np.maximum(st.cover, .10 * smooth(-.002, .006, ZONE['m'])); return st
@style(7, 'receding', 'men past forty: temples bare, thin locks combed forward')
def _():
    a, y = round_head(SKIN); zone = ZONE['m'] - .006 - .030 * np.exp(-((a - 38) / 13) ** 2) * smooth(.030, .055, y) * (1 - smooth(.072, .100, y)); st = crop('receding', 'm', 7, length=(.026, .040), high=.0070, lock=.018, zone=zone, gap=(.0082, .0098), wide=(.0125, .0085), comma=.55, front=.6, fringe=.2); st.cover = smooth(-.006, .016, zone) * .92; return st

def loosed(name, sex, seed, zone, end, layers, high, wave, part=.0, behind=1., pieces=4, kinds=([0, 1, 2], [0, 1, 2, 3], [3, 4, 5]), sag=.55, lift=.4, front=(35, 95), tight=0., wide=1.):
    """Hair that falls from a parting. end(p): height at which it is cut."""
    st = Style(name, sex, seed); rng = st.rng
    def way(p, s, i):
        a, y = round_head(p); side = np.sign(p[:, 0] - part + 1e-6); o = unit((p - MIDDLE) * [1, .25, 1]); round_ = np.stack([o[:, 2], 0 * a, -o[:, 0]], 1) * side[:, None]; k = (1 - smooth(*front, a)) * behind; top = smooth(.05, .10, y); below = smooth(-.05, -.12, y)
        return round_ * (k * (1 - below))[:, None] * 1.3 + V(0, -1, 0) * ((.25 + .75 * (1 - top)) * (1 - .72 * k * (1 - below)))[:, None] + (away(p) * (top * (1 - k))[:, None])
    for (g, w, lam), kd in zip(layers, kinds):
        roots, deep = scatter(rng, zone, g); n = len(roots); who, _ = locks(rng, roots, .022); tall = high * lam * rng.uniform(.8, 1.15, n) * (.55 + .45 * smooth(0, .020, deep)); stop_at = rng.normal(0, .007, n)
        lines, L = st.comb(roots, way, .42, lambda p, s, i: tall[i], rise=.014, lift=lift, step=.005, stiff=.60, sag=sag * .3, stop=lambda q, s, i: q[:, 1] < end(q) + stop_at[i], press=1.)
        L = np.linalg.norm(np.diff(lines, axis=1), axis=2).sum(1); st.lay(lines, L, w * rng.uniform(.8, 1.2, n) * wide, kd, pieces, tip=.5, clump=(who, .45), curl=waved(st, roots, *wave), spread=.12, tone=mixed(rng, who, n))
    return st
@style(8, 'waves', 'men: citizens in middle life, waved hair to the nape and over the ears, often with a fillet')
def _(): return loosed('waves', 'm', 8, ZONE['m'], line([(0, .030), (50, .020), (70, -.018), (85, -.026), (110, -.050), (150, -.078), (180, -.084)]), ((.0130, .0170, .35), (.0112, .0118, .75), (.0130, .0080, 1.05)), .0150, (.0030, .030, .0018), part=.018, pieces=3)
@style(10, 'krobylos', 'old men of the Marathon fashion: long hair drawn back and rolled up at the nape')
def _():
    st = Style('krobylos', 'm', 10); K = (0, -.052, -.176); drawn(st, K, zone=ZONE['m'], high=.0070, front=(8, 40), down=.1, wave=(.0014, .024, .0008), layers=((.0125, .0170, .35), (.0110, .0115, .75), (.0135, .0075, 1.)), near=.016)
    x = np.linspace(-1, 1, 21); roll(st, np.stack([x * .042, -.050 - .006 * x ** 2, -.173 + .022 * x ** 2], 1), lambda u: .0165 * (1 - .35 * (2 * u - 1) ** 4), 44); return st
@style(11, 'shorn', 'slaves at hard work, prisoners and mourners: cropped to the skin')
def _(): return crop('shorn', 'm', 11, length=(.0075, .011), high=.0042, lock=.012, gap=(.0068, .0075), wide=(.0115, .0100), comma=.3)
@style(12, 'under', 'under felt cap, straw hat or helmet: pressed flat')
def _(): return crop('under', 'm', 12, length=(.016, .024), high=.0030, lock=.016, gap=(.0076, .0092), wide=(.0130, .0090), comma=.7)
@style(13, 'rolled', 'youths and singers: long hair rolled up over a band from temple to nape')
def _():
    st = Style('rolled', 'm', 13); rng = st.rng; W = V(0, .118, -.105); RIM2 = line([(0, .066), (30, .063), (50, .052), (65, .040), (80, .032), (95, .026), (108, .004), (122, -.028), (150, -.046), (180, -.050)])
    for g, w, lam in ((.0125, .0170, .4), (.0112, .0118, .8), (.0135, .0078, 1.05)):
        roots, deep = scatter(rng, np.minimum(ZONE['m'] + .006, SKIN[:, 1] - RIM2(SKIN) + .004), g); n = len(roots); who, _ = locks(rng, roots, .020); tall = lam * .0065 * rng.uniform(.8, 1.15, n); lines, L = st.comb(roots, lambda p, s, i: away(p, W, .05), .19, lambda p, s, i: tall[i], rise=.012, lift=.4, step=.004, stop=lambda q, s, i: q[:, 1] < RIM2(q)); L = np.linalg.norm(np.diff(lines, axis=1), axis=2).sum(1); st.lay(lines, L, w * rng.uniform(.8, 1.2, n), [0, 1, 2] if lam < 1 else [3, 4], 2, tip=.85, clump=(who, .2), curl=waved(st, roots, .0014, .024, .0008), tone=mixed(rng, who, n))
    b = np.radians(np.linspace(-172, 172, 90)); path = np.stack([np.sin(b), 0 * b, np.cos(b)], 1) * .11; path[:, 2] += AXIS; path[:, 1] = RIM2(path); 
    for _ in range(30): d, g = st.solid.at(path); path = path - g * ((d - .0095) * .5)[:, None]; path[:, 1] = RIM2(path)
    roll(st, path, lambda u: np.interp(abs(u - .5), [0, .12, .24, .38, .5], [.0085, .0090, .0105, .0145, .0155]), 170, width=.0115); return st

# ---- women
@style(16, 'knot', 'women: parted, waved and drawn over the ears to a knot low on the nape')
def _(): st = Style('knot', 'w', 16); combed(st); coiled(st); return st
TO_CROWN = {0.: [(0, 24), (16, 20), (32, 12), (47, 2), (61, -7), (75, -14), (90, -16), (108, -12), (128, -4), (152, 8), (178, 22)],
    .14: [(0, 36), (22, 31), (42, 20), (60, 9), (76, 0), (92, -4), (112, -2), (134, 5), (156, 14), (178, 24)],
    .34: [(0, 56), (32, 51), (58, 37), (76, 22), (92, 12), (112, 9), (134, 13), (156, 20), (178, 26)],
    .56: [(180, 84), (96, 72), (92, 55), (98, 39), (112, 28), (130, 24), (148, 25), (164, 27), (178, 28)],
    .78: [(180, 72), (150, 66), (136, 54), (136, 43), (146, 36), (158, 33), (168, 32), (178, 31)],
    1.: [(180, 60), (178, 55), (177, 50), (177, 45), (178, 41), (178, 37), (179, 34)]}
UP_NAPE = {0.: [(103, -13), (112, -14), (126, -9), (142, 0), (160, 11), (178, 22)],
    .3: [(116, -32), (124, -27), (136, -17), (150, -4), (164, 9), (178, 21)],
    .65: [(136, -47), (143, -38), (153, -24), (164, -8), (172, 7), (178, 20)],
    1.: [(177, -50), (177.5, -38), (178, -24), (178.5, -8), (178.5, 7), (179, 19)]}
@style(17, 'high', 'a few younger women: drawn up to a tuft high on the back of the head, the lampadion; known by name from Dikaiarchos about 320, so it is rare here')
def _():
    st = Style('high', 'w', 17); combed(st, TO_CROWN, below=UP_NAPE, fine=.95); coiled(st, at=(0, .052, -.176), out=(0, .55, -1), size=.86, turns=1.4); rng = st.rng; O = unit(V(0, .75, -1))
    for j in range(40):  # loose ends like a flame
        a = rng.uniform(0, 6.283); w = unit(O + (V(1, 0, 0) * np.cos(a) + unit(np.cross(O, V(1, 0, 0))) * np.sin(a)) * rng.uniform(.1, .65)); L = rng.uniform(.026, .044); u = np.linspace(0, 1, 7)[:, None]; P = V(0, .068, -.198) + w * .010 + w * L * u + V(0, -1, 0) * .016 * u ** 2; n = unit(np.cross(np.cross(w, V(0, 1, .1)), w)); st.lines.append(dict(p=P, n=np.repeat(n[None], 7, 0), w=.010 * (1 - .7 * u[:, 0]), v=np.linspace(.6, 1, 7), kind=int(rng.choice([3, 2, 1])), tone=float(rng.uniform()), pieces=2))
    return st
FRONT = lambda p: (round_head(p)[0] < 112) * 1.
@style(18, 'front', 'women in sakkos, net or kerchief: only the parted waves over the forehead show')
def _(): st = Style('front', 'w', 18); combed(st, where=lambda p: abs(np.degrees(np.arctan2(abs(p[0]), p[2] - AXIS))) < 106 if np.ndim(p) == 1 else FRONT(p), nape=False, base=.0030, temple=.0105); return st
TO_CHIN = {0.: [(0, 24), (18, 18), (36, 6), (50, -7), (60, -20), (66, -35), (69, -50)], .14: [(0, 36), (24, 30), (46, 14), (61, -4), (70, -20), (75, -36), (78, -53)], .34: [(0, 56), (34, 50), (62, 32), (79, 10), (89, -14), (94, -34), (96, -53)],
    .56: [(180, 84), (98, 72), (98, 48), (106, 20), (113, -8), (117, -32), (120, -53)], .78: [(180, 60), (158, 52), (142, 34), (139, 10), (142, -14), (145, -33), (148, -52)], 1.: [(180, 34), (179, 22), (179, 6), (178, -11), (178, -25), (178, -38), (178, -51)]}
@style(19, 'cropped', 'women in service and in mourning: cut off at the jaw, as on the white-ground lekythoi; parted and waved like the rest')
def _():
    st = Style('cropped', 'w', 19); how = dict(hang=.92, base=.0062, temple=.0110, furrows=15, wave=(.0310, .0024, .0026)); rng = st.rng
    for sense in (1, -1):
        c = Combed(st, TO_CHIN, seed=190 + (sense < 0), **how); lay = lambda *a, **k: c.lay(*a, both=(sense,), ends=True, **k); c.seam(sense)
        lay(.25, .0150, .100, .0205, [0, 1, 2], 2, wander=.006, dip=.001); lay(.62, .0116, .098, .0155, [0, 1, 2, 3], 3, dip=.002); lay(1., .0088, .092, .0118, [0, 1, 2, 3, 3], 4); lay(1.05, .0150, .080, .0076, [3, 4, 4], 4, wander=.02, loose=.002)
    st.cover = under_combed(TO_CHIN); return st
TO_BACK = {0.: [(0, 24), (16, 20), (32, 12), (47, 1), (61, -10), (75, -21), (89, -29), (104, -36), (122, -43), (142, -50), (158, -56)],
    .14: [(0, 36), (22, 31), (42, 19), (60, 5), (76, -7), (92, -18), (110, -28), (130, -38), (148, -47), (162, -54)],
    .34: [(0, 56), (32, 51), (58, 36), (76, 17), (92, 0), (110, -15), (132, -29), (152, -41), (166, -51)],
    .56: [(180, 84), (96, 72), (92, 52), (98, 32), (110, 13), (126, -5), (144, -21), (160, -36), (171, -49)],
    .78: [(180, 58), (158, 52), (147, 39), (146, 24), (151, 8), (158, -8), (166, -24), (173, -38), (177, -48)],
    1.: [(180, 32), (179, 25), (178, 15), (178, 4), (178, -8), (178, -21), (178.5, -34), (179, -47)]}
@style(20, 'loose', 'maidens in processions: parted, waved over the ears and falling in long locks to the shoulder blades, as some of those on the east frieze of the Parthenon (block II)')
def _():
    st = Style('loose', 'w', 20); combed(st, TO_BACK, nape=False, fine=.92); rng = st.rng; rest = Rest(st); f = Falls(st, rest)
    # three depths: a close ground, the great locks, and a few thin ones that lie free on top
    for x in np.linspace(-.050, .050, 5): f.lock(x * .80, x * 1.05, -.020, -.262 + rng.uniform(-.010, .010), .0165, .0045, phase=rng.uniform(0, 6), ribbons=3, pieces=4, tone=.15, deep=.30)
    for i, x in enumerate(np.linspace(-.062, .062, 7) + rng.uniform(-.0025, .0025, 7)): f.lock(x * .70, x * 1.10 + rng.uniform(-.009, .009), .040 - .35 * abs(x), -.292 + .60 * abs(x) + rng.uniform(-.040, .030), .0132 * rng.choice([.78, .95, 1.1, 1.25]), .0095 + .0050 * (i % 2), phase=rng.uniform(0, 6.283), long=.060 * rng.uniform(.85, 1.2), wave=.0046, ribbons=5, pieces=6, tone=.30 + .4 * ((i * .618) % 1), deep=.78)
    for x in rng.permutation(np.linspace(-.048, .048, 4)): f.lock(x * .9, x * 1.15 + rng.uniform(-.006, .006), -.010, -.235 + rng.uniform(-.035, .035), .0056, .0205, phase=rng.uniform(0, 6.283), long=.052, wave=.0052, ribbons=2, pieces=6, tone=rng.uniform(.3, .8), deep=.6, kind=(2, 3, 3), tip=.9)
    for sense in (1, -1):  # and two on each side come forward over the shoulder, one longer than the other
        for j, (dx, dz, end, big) in enumerate(((.001, 0, -.286, 1.), (.0170, -.006, -.232, .80))):
            q = rest.tress(sense, dx, .0105 * big, end=end, dz=dz); w = np.linspace(0, 1, len(q)); q = q + V(.0050 * sense, 0, 0) * (np.sin(6.283 * w * 3.1 + 1.9 * j + sense) * smooth(.05, .3, w))[:, None]
            rope(st, q, lambda u: .0132 * big * (1 - .84 * smooth(.42, 1., u)) * (.66 + .34 * smooth(0, .14, u)), twist=.34, strands=3, width=.0104, length=.070, cover=2.2, pieces=3, groove=.24, kind=(1, 2, 3, 3), uneven=.05, tone=.3)
    return st
@style(21, 'tail', 'girls: gathered at the nape by a ribbon and hanging in one waved tail')
def _():
    st = Style('tail', 'w', 21); combed(st); rest = Rest(st, 'chiton'); r = lambda u: .0215 * (.52 + .48 * smooth(.10, .36, u)) * (1 - .88 * smooth(.48, 1., u)); path = rest.down(r, .80, top=-.020, end=-.300, m=40, sway=.0070)
    rope(st, path, r, twist=.44, strands=4, width=.0112, length=.085, cover=3.2, pieces=4, groove=.30, tone=.3, uneven=.06, seen=lambda p, o: o[2] < .35)
    for h in (-.045, -.052): b = np.linspace(0, 6.283, 25); c = path[np.argmin(np.abs(path[:, 1] - h))]; band(st, c + np.stack([np.cos(b) * .0152, .002 * np.cos(b + 1), np.sin(b) * .0140], 1), .0072, lambda p: p - c, .5)
    return st


def lying(st, height, tilt=0., reach=.0095, share=97, press=.0004):
    """A closed path round the head on top of the hair that is there: at a height for each way round it (0 brow, 180 nape)."""
    b = np.radians(np.linspace(-180, 180, 145)); q = np.stack([np.sin(b), 0 * b, np.cos(b)], 1) * .11; q[:, 2] += AXIS; h = np.interp(np.degrees(np.abs(b)), *np.array(height, float).T) + tilt * np.sin(b); q[:, 1] = h; have = np.concatenate([l['p'] for l in st.lines if l['kind'] != 8]); tree = cKDTree(have)
    for _ in range(40): d, g = st.solid.at(q); q = q - g * ((d - .004) * .5)[:, None]; q[:, 1] = h
    d, g = st.solid.at(q); g = unit(gaussian_filter(np.r_[g, g, g], (3, 0))[len(g):2 * len(g)]); far = np.zeros(len(q)); near = tree.query_ball_point(q, .030)
    for i, k in enumerate(near):
        if len(k): r = have[k] - q[i]; a = r @ g[i]; side = np.linalg.norm(r - a[:, None] * g[i], axis=1) < reach; far[i] = np.percentile(a[side], share) if side.sum() > 3 else 0
    # pulled tight, it presses the waves flat and touches only the highest of them
    m = len(far); far = np.r_[far, far, far]; top = far.copy()
    for w in range(1, 6): top = np.maximum(top, np.maximum(np.roll(far, w), np.roll(far, -w)) - press * w)
    return q + g * gaussian_filter(top, 2.2)[m:2 * m, None], g
def fillet(st, height, off, width=.011, tone=.5, tilt=0.):
    """A ribbon once round the head over the combed hair."""
    q, g = lying(st, height, tilt); q = q + g * off; tight(st, q, g, width, .0036); band(st, q, width, lambda p: st.solid.at(p)[1], tone)
def tight(st, q, g, width, thick):
    """Hair under a tight ribbon gives way: whatever stands above its under side is drawn in below it."""
    tree = cKDTree(q)
    for l in st.lines:
        if l['kind'] == 8: continue
        d, i = tree.query(l['p']); near = d < .030; w = width * .5 + l['w'].max() * .5 + .001  # the whole breadth of the lock, not only its middle
        if near.any(): r = l['p'] - q[i]; a = (r * g[i]).sum(1); side = np.linalg.norm(r - a[:, None] * g[i], axis=1); over = np.maximum(0, a + thick) * smooth(w + .007, w, side) * near; l['p'] = l['p'] - g[i] * over[:, None]; flat = (smooth(w + .010, w, side) * near * smooth(-.004, .0005, a + thick))[:, None]; l['n'] = unit(l['n'] * (1 - flat) + g[i] * flat)
@style(22, 'braids', 'women: two plaits laid round the head over a small knot, as the korai of the Erechtheion begin theirs')
def _():
    st = Style('braids', 'w', 22); combed(st, fine=.92, seed_=3); ring, g = lying(st, ((0, .088), (35, .080), (70, .056), (100, .032), (135, .010), (180, -.002)), share=80); ring = ring + g * .0025; tight(st, ring, g, .010, .0050); plait(st, ring, lambda u: np.full(np.shape(u), .0112), 18, around=4, width=.0088, pieces_per=.92); coiled(st, at=(0, -.034, -.166), size=.92, seed=9, turns=1.5); return st
@style(26, 'plait', 'maidens at festivals and in processions: the korai of the Erechtheion, two plaits round the head, a full plait down the back, two twisted tresses before each shoulder')
def _():
    st = Style('plait', 'w', 26); combed(st, fine=.76); rng = st.rng; rest = Rest(st); half = lambda u: (.0235 - .0112 * smooth(.22, .97, u)) * (.72 + .28 * smooth(0, .10, u)); path = rest.down(half, .80); fishtail(st, path, half, lambda p: np.tile(V(0, .10, -1), (len(p), 1)), thick=.80, width=.0120, pitch=.52)
    # its end: bound off with a thread of its own hair, and a brush of loose ends
    end = path[-1]; u = np.linspace(0, 1, 7); rope(st, np.array([end + V(0, .014, .0005), end + V(0, -.003, 0)]), lambda u: .0090 + 0 * u, twist=9., strands=1, width=.0060, length=.030, cover=2.4, pieces=1, groove=0, tone=.05)
    for j in range(26): a = rng.uniform(0, 6.283); r = rng.uniform(.2, 1) ** .5 * .0075; o = V(np.cos(a), 0, .7 * np.sin(a)); L = rng.uniform(.020, .038); P = end + V(0, -.001, 0) + o * r + (o * (r * .9 * np.sin(u * 2.6))[:, None]) + V(0, -1, 0) * (L * u)[:, None]; st.lines.append(dict(p=P, n=np.repeat(unit(o + V(0, .1, -.2))[None], 7, 0), w=.0085 * (1 - .75 * u ** 2), v=.45 + .55 * u, kind=int(rng.choice([1, 2, 3, 4])), tone=float(rng.uniform()), pieces=2))
    ring, g = lying(st, ((0, .088), (35, .080), (70, .056), (100, .032), (135, .010), (180, -.004)), share=80); ring = ring + g * .0020; tight(st, ring, g, .010, .0050)
    plait(st, ring, lambda u: np.full(np.shape(u), .0104), 19, around=4, width=.0082, pieces_per=.92)
    for sense in (1, -1):
        for j, (dx, dz, L) in enumerate(((0, 0, 1.), (.0195, -.0080, .90))):
            q = rest.tress(sense, dx, .0090, end=-.300 * L, dz=dz); q = q + noise(q, 24, 31 + j + 2 * sense)[:, None] * V(.0028, 0, 0) * np.linspace(0, 1, len(q))[:, None]; rope(st, q, lambda u: (.0098 - .0060 * smooth(.40, 1., u)) * (.72 + .28 * smooth(0, .10, u)), twist=.050, strands=2, width=.0092, length=.056, cover=2.9, pieces=3, groove=.36, uneven=.03, kind=(1, 2, 3, 3), tone=.40, seen=lambda p, o: o @ unit(V(sense * .75, 0, smooth(-.10, -.02, p[2]) - .1)) > -.30)
    return st
TO_COLLAR = {0.: [(0, 30), (16, 28), (32, 23), (48, 14), (62, 0), (75, -13), (88, -24), (103, -34), (121, -43), (142, -51), (158, -56)], .14: [(0, 44), (22, 40), (42, 29), (60, 13), (76, -3), (92, -17), (110, -28), (130, -39), (148, -48), (162, -54)],
    **{k: TO_BACK[k] for k in (.34, .56, .78, 1.)}}
@style(9, 'knight', 'young men of the cavalry who wear their hair long, after the Spartan fashion: waved back over the ears, in locks to the foot of the neck (Aristophanes, Knights 580)')
def _():
    st = Style('knight', 'm', 9); combed(st, TO_COLLAR, nape=False, edges=True, fine=.90, seed_=4, base=.0060, temple=.0075, wave=(.0330, .0032, .0030)); rng = st.rng; f = Falls(st, Rest(st, None))
    for x in np.linspace(-.050, .050, 5): f.lock(x * .85, x * 1.02, -.015, -.112 + rng.uniform(-.006, .004), .0170, .0040, phase=rng.uniform(0, 6), ribbons=3, pieces=3, tone=.15, deep=.30, long=.055)
    for i, x in enumerate(np.linspace(-.066, .066, 9) + rng.uniform(-.0025, .0025, 9)): f.lock(x * .80, x * 1.04 + rng.uniform(-.006, .006), .042 - .36 * abs(x), -.133 + .28 * abs(x) + rng.uniform(-.013, .011), .0125 * rng.choice([.78, .95, 1.1, 1.2]), .0080 + .0045 * (i % 2), phase=rng.uniform(0, 6.283), long=.054 * rng.uniform(.85, 1.2), wave=.0048, ribbons=5, pieces=4, tone=.30 + .4 * ((i * .618) % 1), deep=.78)
    for x in rng.permutation(np.linspace(-.052, .052, 4)): f.lock(x * .95, x * 1.12 + rng.uniform(-.006, .006), -.006, -.115 + rng.uniform(-.018, .010), .0056, .0180, phase=rng.uniform(0, 6.283), long=.048, wave=.0050, ribbons=2, pieces=4, tone=rng.uniform(.3, .8), deep=.6, kind=(2, 3, 3), tip=.9)
    return st
@style(27, 'bound', 'married and working women: the same knot, a ribbon wound three times round head and knot, as on vases of the Eretria and Meidias painters')
def _():
    st = Style('bound', 'w', 27); combed(st, seed_=2); n0 = len(st.lines); path = coiled(st, seed=4); coil = len(st.lines) - n0; O = unit(V(0, -.10, -1)); c = path.mean(0)
    foot = st.lines[-coil:]
    for h, t, e in ((((0, .080), (40, .070), (75, .040), (110, .012), (145, -.010), (180, -.020)), .42, .004), (((0, .094), (40, .083), (75, .052), (110, .020), (145, -.006), (180, -.022)), .55, -.004), (((0, .108), (40, .096), (75, .064), (110, .029), (145, -.001), (180, -.024)), .48, .002)): fillet(st, h, .0010, .0105, t, e)
    A = V(1, 0, 0); U = unit(np.cross(O, A)); U = U if U[1] > 0 else -U; a = np.linspace(0, 6.283, 49); knot = np.concatenate([l['p'] for l in foot]) - c
    for deep, lean in ((-.0155, .08), (-.0070, -.14)):  # twice round the foot of the knot
        out = A * np.cos(a)[:, None] + U * np.sin(a)[:, None]; r = np.zeros(49); lie = deep + lean * .022 * np.cos(a)
        for i in range(49): at = knot @ O - lie[i]; w = knot @ out[i]; s_ = np.abs(knot @ np.cross(O, out[i])); k = (np.abs(at) < .006) & (s_ < .010); r[i] = np.percentile(w[k], 96) if k.any() else .036
        r = gaussian_filter(np.r_[r[:-1], r[:-1], r], 3)[48:97] - .0010; q = c + O * lie[:, None] + out * r[:, None]; tight(st, q, out, .0080, .0030); band(st, q, .0080, lambda p: p - c - O * ((p - c) @ O)[:, None], .5)
    return st
@style(23, 'sparse', 'old women: thin hair, parted, with a small knot')
def _(): st = Style('sparse', 'w', 23); combed(st, fine=.80, base=.0028, temple=.0085, wave=(.0300, .0018, .0010), groove=.0020, seed_=6); coiled(st, at=(0, -.034, -.164), size=.80, turns=1.4, seed=13); st.cover = .93 * st.cover; return st
@style(24, 'ringlets', 'women from Aithiopia and Libya: close curls, a little longer')
def _(): return spiral('ringlets', 'w', 24, ZONE['w'], .0076, .0050, .95, .0115, 1, 1, 55, .0074, base=(.0092, .0155), kinds=(7, 7, 3))
@style(25, 'wreathed', 'women: hair rolled over a fillet all round, as the Athena Lemnia')
def _():
    st = STYLES['rolled'][2](); st.name, st.sex = 'wreathed', 'w'; return st


# ---- beards. The skin under them is that of men.
def bearded(name, seed, length, zone=None, gap=(.0062, .0076), wide=(.0115, .0078), point=0., curl=None, moustache=1., sag=.30, high=.012, kinds=([0, 1, 7], [7, 3, 4, 3]), pieces=(1, 2), out=.45, bush=1.):
    """length(chin): metres for 0 at the cheek to 1 at the chin."""
    st = Style(name, 'b', seed); rng = st.rng; z = ZONE['b'] if zone is None else zone; lip = lambda p: (np.abs(p[:, 0]) < .031) & (p[:, 1] > -.0655) & (p[:, 2] > -.004)
    def way(p, s, i):
        side = np.sign(p[:, 0] + 1e-6); up = lip(p) * (1 - smooth(.004, .012, s)); chin = smooth(-.075, -.105, p[:, 1]); v = V(0, -1, .30) + np.stack([-side * (.10 + point * smooth(.01, .06, np.abs(p[:, 0]))), 0 * side, .25 * chin], 1); m = np.stack([side * 1.0, 0 * side - .55, 0 * side + .10], 1); return unit(v) * (1 - up)[:, None] + unit(m) * up[:, None]
    for layer, (g, w, lam) in enumerate(((gap[0], wide[0], .55), (gap[1], wide[1], 1.))):
        roots, deep = scatter(rng, z, g / np.sqrt(bush)); keep = (rng.uniform(size=len(roots)) < moustache) | ~lip(roots); roots, deep = roots[keep], deep[keep]; n = len(roots); who, _ = locks(rng, roots, .013); a, y = round_head(roots); chin = smooth(62, 18, a) * smooth(-.062, -.092, y); L = length(chin) * rng.uniform(.78, 1.15, n) * (.35 + .65 * smooth(0, .013, deep)) * (.8 + .4 * rng.uniform(size=who.max() + 1)[who]); up = lip(roots); L = np.where(up, np.minimum(L, .020), L); tall = high * lam * rng.uniform(.75, 1.2, n) * (.35 + .65 * smooth(0, .014, deep)) * np.where(up, .55, 1)
        lines, L = st.comb(roots, way, L, lambda p, s, i: tall[i] * (1 + 2.0 * chin[i] * smooth(.01, .05, s)), rise=.008, lift=out * 1.6, step=.003, sag=sag, press=.55, stiff=.60, rest=.002)
        st.lay(lines, L, w * rng.uniform(.8, 1.2, n) * np.where(up, .7, 1), kinds[layer], pieces[1] if L.max() > .034 else pieces[0], tip=.45, clump=(who, .55), curl=curl and curl(st, roots), spread=.22, tone=mixed(rng, who, n))
    st.cover = smooth(-.005, .007, z) * np.where(lip(SKIN), moustache, 1); return st
def crimped(st, roots, amp=.0024, long=.017): f = noise(roots, 70, 9) * 2.4; return lambda P, s, N, B: P + (B * (amp * np.sin(6.283 * s / long + f[:, None]))[..., None] + N * (amp * np.cos(6.283 * s / long + f[:, None]))[..., None]) * smooth(.002, .012, s)[..., None]
@style(33, 'full', 'men: the citizen\'s full beard, two fingers long, as on the portraits of Perikles')
def _(): return bearded('full', 33, lambda c: .017 + .024 * c, curl=lambda st, r: crimped(st, r, .0020, .020))
@style(34, 'short', 'men: craftsmen and younger men, trimmed close')
def _(): return bearded('short', 34, lambda c: .010 + .008 * c, high=.0062, gap=(.0062, .0070), wide=(.0105, .0085), out=.4)
@style(35, 'long', 'old men: a hand long and wavy')
def _(): return bearded('long', 35, lambda c: .024 + .075 * c, high=.014, curl=lambda st, r: crimped(st, r, .0032, .034), pieces=(2, 3), sag=.42)
@style(36, 'pointed', 'men from Phoenicia and the North: combed to a point')
def _(): return bearded('pointed', 36, lambda c: .015 + .050 * c, point=.75, high=.0095, curl=lambda st, r: crimped(st, r, .0014, .022), pieces=(1, 3), sag=.36)
@style(37, 'laconian', 'friends of Sparta: a long beard and a shaven upper lip')
def _(): return bearded('laconian', 37, lambda c: .022 + .052 * c, moustache=0., high=.013, curl=lambda st, r: crimped(st, r, .0022, .030), pieces=(1, 3), sag=.38)
@style(38, 'tight', 'men with curly hair: close rows of small curls')
def _(): return bearded('tight', 38, lambda c: .020 + .016 * c, high=.0125, curl=lambda st, r: crimped(st, r, .0036, .0125), pieces=(2, 2), kinds=([7, 7, 0], [7, 7, 3]), sag=.1, out=.6)
@style(39, 'down', 'youths: the first down on lip and cheek')
def _(): st = bearded('down', 39, lambda c: .0055 + .002 * c, high=.0025, bush=.34, kinds=([4, 5, 6], [5, 6, 6]), gap=(.0075, .0085)); st.cover = .16 * smooth(-.002, .012, ZONE['b']); return st


def covered(zone, soft=(-.006, .010), share=1.):
    """How thick the hair stands at every point of the skin, 0 to 1: its colour is laid on the skin there."""
    return share * smooth(*soft, zone)


FAR = KIN['farAt'].astype(int); CORE = V(0, .020, -.078)
@functools.lru_cache(None)
def light_head():
    """The head of people farther off, seen from CORE in 2400 directions: which three of its few points, in what shares, how far."""
    n = 2400; i = np.arange(n) + .5; h = 1 - 2 * i / n; a = i * np.pi * (1 + 5 ** .5); D = np.stack([np.sqrt(1 - h * h) * np.sin(a), h, np.sqrt(1 - h * h) * np.cos(a)], 1); tri = np.searchsorted(FAR, KIN['far'].reshape(-1, 3)); P = SKIN[FAR] - CORE
    A, B, C = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]; N = np.cross(B - A, C - A); t = (A * N).sum(1) / np.where(np.abs(D @ N.T) < 1e-12, 1e-12, D @ N.T); X = D[:, None] * t[..., None]; area = (N * N).sum(1)
    u = (np.cross(C - B, X - B) * N).sum(2) / area; v = (np.cross(A - C, X - C) * N).sum(2) / area; ok = (u > -1e-6) & (v > -1e-6) & (u + v < 1 + 1e-6) & (t > .02); far = np.where(ok, t, -1); k = far.argmax(1); at = far.max(1); hit = at > 0; r = np.arange(n); W = np.zeros((n, len(FAR)))
    for c, w in ((0, u[r, k]), (1, v[r, k]), (2, 1 - u[r, k] - v[r, k])): W[r, tri[k, c]] += w * hit
    return D[hit], W[hit], at[hit]
@functools.lru_cache(None)
def dome():
    """A cap of few points round CORE, the same directions for every style: rings of (height, points) in degrees, open to the face."""
    u = [V(0, 1, 0)]
    for e, n, open_ in ((62, 6, 0), (36, 8, 0), (11, 10, 0), (-15, 10, 42), (-42, 8, 70)):
        for a in (np.arange(n) + .5) * 360 / n - 180:
            if abs(a) >= open_: u.append(V(np.cos(np.radians(e)) * np.sin(np.radians(a)), np.sin(np.radians(e)), np.cos(np.radians(e)) * np.cos(np.radians(a))))
    u = np.array(u); t = ConvexHull(u).simplices; m = unit(u[t].mean(1)); e = np.degrees(np.arcsin(m[:, 1])); a = np.abs(np.degrees(np.arctan2(m[:, 0], m[:, 2]))); t = t[(e > np.interp(a, [0, 30, 45, 56, 72, 180], [9, 9, 5, -14, -32, -46]))]
    t = np.array([q if np.linalg.det(u[q]) > 0 else q[::-1] for q in t]); D = light_head()[0]; C = np.zeros((len(D), len(u))); hit = np.zeros(len(D), bool)
    for q in t:  # D as a sum of three directions; one over the way out to a flat face is then the same sum of one over theirs
        c = D @ np.linalg.inv(u[q]); ok = (c > -1e-7).all(1) & ~hit; C[np.ix_(ok, q)] = c[ok]; hit |= ok
    return u, t, C, hit
LUMP = 5  # rings of four points
def far_shape(fine, cover, capped=False):
    """Hair of people farther off: the dome drawn to the outline of the strands, and where no hair is, below the skin, so that
    the two cut each other at the hairline. Then a lump of five rings of four points for what stands or hangs free behind:
    knot, plait, tail or long hair; noughts where there is none. Metres from the middle between the eyes.
    Where cover says that hair grows the dome never sinks below the scalp, however few points the long strands there have.
    capped: the rest of the hair is under a cloth, and only what shows counts."""
    q = fine[:, 1:, :3].astype(float) / 32767 * REACH; s_ = np.arange(4)[None, None, :, None] / 4; hair = np.concatenate([(q[:, :-1, None] * (1 - s_) + q[:, 1:, None] * s_).reshape(-1, 3), q[:, -1]]); N = unit(KIN['refNormal'].reshape(-1, 3).astype(float)); own = KIND != 1
    _, k = cKDTree(SKIN[own]).query(hair); k = np.flatnonzero(own)[k]; off = ((hair - SKIN[k]) * N[k]).sum(1); size = np.linalg.norm(hair - CORE, axis=1); near = (off < .028) & (hair[:, 1] > -.112); D, _, r = light_head(); u, t, C, hit = dome()
    R = size[near]; close = cKDTree((hair[near] - CORE) / size[near, None]).query_ball_point(D, .070); goal = np.zeros(len(D))
    S = SKIN[own] - CORE; far_ = np.linalg.norm(S, axis=1); seen = cKDTree(S / far_[:, None]); _, k = seen.query(D); scalp_ = np.maximum(far_[k], r); grows = (cover[own][k] > 127) & (not capped)
    for i, js in enumerate(close):
        x = R[js]; x = x[(x > r[i] - .012) & (x < r[i] + .045)]
        if len(x) > (2 if grows[i] else 12): goal[i] = max(r[i] + .002, np.percentile(x, 78))
        if grows[i]: goal[i] = max(goal[i], scalp_[i] + .003)
    full_ = cover[own] > 127; inside = grows & np.array([full_[j].all() for j in seen.query_ball_point(D, .085)]) & hit & (D[:, 1] > -.25)
    there = goal > 0; away = cKDTree(D[there]).query(D)[0]; goal = np.where(there, goal, r - np.clip(.004 + .070 * away, 0, .030)); w = np.where(there, 1., .8) * hit; q_ = np.full(len(u), 1 / .095)
    low = np.where(inside, scalp_ + .0025, r); top_ = np.where(there, np.maximum(goal, low) + .006, np.maximum(r, np.where(D[:, 1] > .05, scalp_, r)) + .004)
    for _ in range(40):  # bare skin only asks not to be covered; the hair neither sinks below the scalp nor stands out like a peak
        z = C @ q_; use = w * np.where(there, 1, 4. * (1 / np.maximum(z, 1e-6) > goal) + .02); deep, out = np.where(inside & (z > 1 / low), 40., 0), np.where(hit & (z < 1 / top_), 9., 0)
        q_ = .5 * q_ + .5 * np.linalg.lstsq(np.vstack([C * (use * goal)[:, None], C * (deep * low)[:, None], C * (out * top_)[:, None], .010 * np.eye(len(u))]), np.r_[use, deep, out, .010 * q_], rcond=None)[0]; q_ = np.clip(q_, 1 / .150, 1 / .045)
    lump = np.zeros((4 * LUMP, 3)); free = (hair[:, 2] < -.095) & (np.abs(hair[:, 0]) < .085) & ((off > .017) | (hair[:, 1] < -.088) & (off > .006))
    if free.sum() > 60:
        h = hair[free]; top, end = np.percentile(h[:, 1], [98, 2]); y = np.linspace(top, end, LUMP)
        if top - end > .025:
            for i in range(LUMP):
                for wide in (.55, 1, 2, 9):
                    m = np.abs(h[:, 1] - y[i]) < wide * (top - end) / (LUMP - 1)
                    if m.sum() > 7: break
                (x0, x1), (z0, z1) = np.percentile(h[m, 0], [6, 94]), np.percentile(h[m, 2], [6, 94]); g = (.62, 1, 1, .95, .55)[i]; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; hx, hz = max(.005, (x1 - x0) / 2) * g, max(.005, (z1 - z0) / 2) * g; cz += .008 * (i == 0)
                lump[4 * i:4 * i + 4] = [[cx - hx, y[i], cz], [cx, y[i], cz - hz], [cx + hx, y[i], cz], [cx, y[i], cz + hz]]
    return np.round(np.concatenate([CORE + u / q_[:, None], lump]) / REACH * 32767).astype('<i2')


OUT = os.environ.get('OUT', ROOT + '/generated/people/')
def write(names=None):
    """names: only these are grown anew, the others are taken from the last run."""
    index, pieces, covers, at, shells = {}, [], [], 0, []
    for name, (number, where, make) in STYLES.items():
        kept = f'{TMP}{name}.npz'
        if not names or name in names or not os.path.exists(kept):
            st = make(); shaded(st); assert all(np.isfinite(l['p']).all() and np.isfinite(l['n']).all() for l in st.lines), name
            np.savez(kept, fine=packed(st.lines), coarse=packed(lighter(st, 420)), cover=np.round(np.clip(covered(ZONE[st.sex]) if st.cover is None else st.cover, 0, 1) * 255).astype('u1'), sex=st.sex)
            say(f'{name:10} {len(st.lines):5} ribbons {sum(l["pieces"] for l in st.lines):5} pieces, light {np.mean(np.concatenate([l["o"] for l in st.lines])):.2f}')
            if os.environ.get('SEE'): see(st)
        d = np.load(kept); fine, coarse = d['fine'], d['coarse']; index[name] = dict(number=number, order=len(index), sex=str(d['sex']), near=[at, len(fine)], far=[at + len(fine), len(coarse)]); pieces += [fine, coarse]; covers.append(d['cover']); at += len(fine) + len(coarse); shells += [far_shape(fine, d['cover'], name == 'front')] if number < 32 else []
    data = np.concatenate(pieces).reshape(-1).astype('<i2'); shell = np.concatenate(shells).reshape(-1); u, t = dome()[:2]; n = len(u); a, b = 2 * len(data), 2 * len(shell)
    t = t.tolist() + [q for i in range(LUMP - 1) for j in range(4) for o, p in ((n + 4 * i + j, n + 4 * i + (j + 1) % 4),) for q in ((o, o + 4, p), (p, o + 4, p + 4))]
    meta = dict(styles=index, reach=REACH, shell=dict(core=CORE.tolist(), out=np.round(u, 4).tolist(), index=t), arrays=dict(pieces=[0, len(data), 'i2'], shell=[a, len(shell), 'i2'], cover=[a + b, len(SKIN) * len(covers), 'u1'])); j = json.dumps(meta, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(OUT + 'hair.bin', 'wb').write(struct.pack('<I', len(j)) + j + data.tobytes() + shell.tobytes() + b''.join(c.tobytes() for c in covers)); say('hair.bin', os.path.getsize(OUT + 'hair.bin') // 1024, 'KB,', len(index), 'styles')


if __name__ == '__main__': write(sys.argv[1:])
