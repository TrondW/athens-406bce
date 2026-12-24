"""Boards and walls: figures and props laid one behind the other, names, then the wood,
the chalk ground and the wax.

A Board is in metres, y up from its lower edge. Items are laid in the order they
are given (the farthest first). Every painted figure is kept in a cache by its
description, so a picture can be put together again in seconds.
"""
import glob
import hashlib, json, os, sys, time, warnings
import multiprocessing as mp
from concurrent.futures import ThreadPoolExecutor
import numpy as np, cv2
warnings.filterwarnings('ignore', category=RuntimeWarning)  # Apple's BLAS raises false alarms in matmul
import draw, figure, flat
from body import CACHE
from draw import hexa, noise2
from flat import C, Flat, written
from tone import earth, tone

CODE = 'b3'
THREADS = int(os.environ.get('THREADS', 0))
if THREADS: cv2.setNumThreads(1)
os.makedirs(CACHE + 'sprites', exist_ok=True)
MAN = .98  # height of a painted man as a share of `size`: figures are given by the height of a grown man


def whole(path, data):
    """One write for the whole file: libraries write a few kilobytes at a time, and each has to queue at a busy disk."""
    with open(path, 'wb', buffering=0) as f: f.write(data)


_flat = '7df8d87c'  # flat.py as it was when the halls were painted: raise by hand when a prop there changes
_things = hashlib.md5(open(os.path.join(os.path.dirname(flat.__file__), 'things.py'), 'rb').read()).hexdigest()[:8]


def _key(kind, spec, scale, line): return hashlib.md5(json.dumps([(_flat if hasattr(flat, spec['name']) else _things) if kind == 'prop' else CODE + ('f' if 'armour' in json.dumps(spec, default=str) else ''), kind, spec, round(scale, 2), round(line, 5)], sort_keys=True, default=str).encode()).hexdigest()[:18]


def _paint(job):
    kind, spec, scale, line, path = job; spec = json.loads(json.dumps(spec), object_hook=_tuples); t = time.time()
    try:
        if kind == 'prop': name = spec.pop('name'); flat.LINE = spec.pop('line', .0042); im, at = (getattr(flat, name, None) or getattr(__import__('things'), name))(scale=scale, **spec)
        else: th = {'figure': figure.figure, 'mounted': figure.mounted, 'chariot': figure.chariot, 'centaur': figure.centaur}.get(kind); th = th(**spec)[0] if th else __import__('horse').horse(**spec)[0]; im, at = draw.paint(th, scale, seed=spec.get('seed', 1) if isinstance(spec.get('seed', 1), int) else 1, line=line, tilt=0 if kind != 'figure' else 6)
        return path, ((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), np.array(at)), None
    except Exception as e:
        import traceback; return path, None, f'{kind} {str(spec)[:300]}\n' + traceback.format_exc()[-900:]


# Painted figures: those of this run, those of earlier runs (one file a run), and single files of older ones.
FRESH, PACKS = {}, []


def _packs():
    if not PACKS: PACKS.extend([{}] + [np.load(f) for f in sorted(glob.glob(CACHE + 'sprites/pack-*.npz'))])
    return PACKS[1:]


def have(path): k = os.path.basename(path)[:-4]; return path in FRESH or any(k + '.im' in z.files for z in _packs()) or os.path.exists(path)


def sprite(path):
    if path in FRESH: return FRESH[path]
    k = os.path.basename(path)[:-4]
    for z in _packs():
        if k + '.im' in z.files: return z[k + '.im'], z[k + '.at']
    if os.path.exists(path): z = np.load(path); return z['im'], z['at']


def _tuples(d): return {k: _tup(v) for k, v in d.items()}
def _tup(v): return tuple(_tup(x) for x in v) if isinstance(v, list) and not any(isinstance(x, dict) for x in v) and k_simple(v) else [_tup(x) for x in v] if isinstance(v, list) else v
def k_simple(v): return all(not isinstance(x, (list, dict)) for x in v)


# Who painted what: Panainos the Marathon (Paus. 5.11.6), Mikon the Amazons, the
# Theseion and the Argonauts, Polygnotos Troy, the daughters of Leukippos, Achilles on
# Skyros and Nausikaa (Paus. 1.15-22; Plut. Kimon 4), Timainetos the wrestler.
# The other painters are not named.
HAND_OF = {n: h for h, l in {
    'Panainos': 'marathon', 'Mikon': 'amazons theseus-amazons centaurs ring argonauts', 'Polygnotos': 'troy leukippos skyros nausikaa', 'Oinoe': 'oinoe',
    'gate': 'diomedes philoktetes orestes pylades polyxena perseus boy-jars mousaios', 'victory': 'alkibiades', 'Timainetos': 'wrestler',
    'theatre': 'hephaistos-return pentheus lykourgos ariadne', 'street': 'queen-wedding'}.items() for n in l.split()}


def shaded(it, s, px, line):
    """Second tone and lines in the colour of the form; things more lightly than people and beasts."""
    n = it['spec'].get('name') if it['kind'] == 'prop' else None; seed = abs(int(it['x'] * 997 + it['y'] * 131))
    return earth(s) if n == 'ground' else s if n == 'sea' else tone(s, px, seed, line, .7 if n else 1., .5 if n else 1.)


def by_hand(s, px, line):
    """Second tone for what is drawn straight on the board."""
    y, x = np.nonzero(s[..., 3].any(1))[0], np.nonzero(s[..., 3].any(0))[0]
    if len(y): q = np.s_[max(y[0] - 9, 0):y[-1] + 10, max(x[0] - 9, 0):x[-1] + 10]; s[q] = tone(s[q], px, len(y), line, .8, .6)
    return s


class Board:
    def __init__(self, name, w, h, px=700, ground='#eadfc6', seed=1, line=.0037):
        self.name, self.w, self.h, self.px, self.ground, self.seed, self.lw = name, w, h, px, ground, seed, line; self.ink = None; self.items, self.names = [], []; self.hand = HAND_OF.get(name); self.toned = True

    def add(self, kind, spec, x, y, size=1., flip=False, fade=1.):
        """Feet (or the foot of the middle) at x, y; size: height of a grown man there, in metres."""
        self.items.append(dict(kind=kind, spec=spec, x=x, y=y, size=size, flip=flip, fade=fade)); return self

    def man(self, x, y, size=1., flip=False, **spec): return self.add('figure', spec, x, y, size, flip)
    def rider(self, x, y, size=1., flip=False, **spec): return self.add('mounted', spec, x, y, size, flip)
    def car(self, x, y, size=1., flip=False, **spec): return self.add('chariot', spec, x, y, size, flip)
    def centaur(self, x, y, size=1., flip=False, **spec): return self.add('centaur', spec, x, y, size, flip)
    def horse(self, x, y, size=1., flip=False, **spec): return self.add('horse', spec, x, y, size, flip)
    def crowd(self, y, size, l):
        """[(x, rise, spec, turned over)]: the higher stand behind."""
        for x, dy, spec, *f in sorted(l, key=lambda q: -q[1]): self.man(x, y + dy, size * (1 + .02 * np.sin(x * 9)), bool(f and f[0]), **spec)
        return self
    def prop(self, name, x, y, flip=False, fade=1., unit=1., **spec):
        """Measures of a thing are metres on the board; with unit they are those of its people, a grown man there being so tall."""
        return self.add('prop', dict(name=name, **spec), x, y, unit, flip, fade)
    def draw(self, f, tone=True): self.items.append(dict(kind='draw', f=f, tone=tone)); return self
    def label(self, s, x, y, size=.045, colour='#8a2f1e', back=False): self.names.append((s, x, y, size, colour, back)); return self
    def text(self, s, x, y, size=.05, colour='#8a2f1e', back=False, slope=0.): return self.draw(lambda sheet: sheet.text(s, x, y, size, colour, back, slope=slope, hand=self.hand), False)

    def jobs(self):
        out = []
        for it in self.items:
            if it['kind'] == 'draw': continue
            scale = self.px * it['size']; it['scale'] = scale; line = self.lw / (it['size'] if it['kind'] != 'prop' else 1) if it['kind'] != 'prop' else .0042; it['path'] = f"{CACHE}sprites/{_key(it['kind'], it['spec'], scale, line)}.npz"; out.append((it['kind'], it['spec'], scale, line, it['path']))
        return out

    def compose(self, finish=True, **age):
        H, W = int(round(self.h * self.px)), int(round(self.w * self.px)); rng = np.random.default_rng(self.seed); im = np.empty((H, W, 3), np.float32); im[:] = hexa(self.ground); im *= (1 + noise2(H, W, 240, rng, 4) * .035 + noise2(H, W, 14, rng, 2) * .016)[..., None]
        busy = np.zeros((H // 8 + 1, W // 8 + 1), np.float32)
        def note(a, x, y, k=1.):
            h, w = a.shape[0] // 8, a.shape[1] // 8; x, y = int(x) // 8, int(y) // 8; q = cv2.resize(a, (max(1, w), max(1, h)), interpolation=cv2.INTER_AREA); x0, y0 = max(0, x), max(0, y); r = busy[y0:y + h, x0:x + w]; q = q[y0 - y:, x0 - x:][:r.shape[0], :r.shape[1]]; r[:q.shape[0], :q.shape[1]] = np.maximum(r[:q.shape[0], :q.shape[1]], q * k)
        for it in self.items:
            if it['kind'] == 'draw':
                f = Flat(self.w, self.h, self.px, self.seed + 7, line=self.ink); it['f'](f); s = by_hand(f.im, self.px, self.lw) if self.toned and it['tone'] else f.im; im = im * (1 - s[..., 3:]) + s[..., :3]; note(s[..., 3], 0, 0); continue
            z = sprite(it['path'])
            if z is None: continue
            s = z[0].astype(np.float32) / 255; ax, ay = z[1]; h, w = s.shape[:2]; k = it['scale']; x = it['x'] * self.px + ax * k if not it['flip'] else it['x'] * self.px - ax * k - w; y = (self.h - it['y']) * self.px - ay * k; s = s[:, ::-1] if it['flip'] else s; s = shaded(it, s, self.px, self.lw) if self.toned else s; draw.lay(im, s, x, y, False, it['fade']); note(s[..., 3] * it['fade'], x, y, .12 if it['spec'].get('name') == 'ground' else 1.)
        # Names go to the emptiest place near by.
        for s, x, y, size, colour, back in self.names:
            w, h = (written(s, size, self.hand) + size * .3) * self.px / 8, size * self.px / 8; m = cv2.blur(cv2.copyMakeBorder(busy, 60, 60, 60, 60, cv2.BORDER_CONSTANT, value=1.), (int(w * 1.06) | 1, int(h * 1.6) | 1))[60:-60, 60:-60]; gy, gx = np.mgrid[0:busy.shape[0], 0:busy.shape[1]] * 8 / self.px; cx, cy = x + w * 4 / self.px, self.h - y - size / 2; far = np.hypot((gx - cx) * .8, gy - cy); j = np.unravel_index(np.argmin(m * 24 + far * 1.7 + 99 * (far > .95)), m.shape); X, Y = gx[j] - w * 4 / self.px, self.h - gy[j] - size / 2
            f = Flat(self.w, self.h, self.px, self.seed + len(s), line=self.ink); f.text(s, X + (w * 8 / self.px - size * .4 if back else size * .4), Y, size, colour, back, hand=self.hand); t = f.im; im = im * (1 - t[..., 3:]) + t[..., :3]; a, b = int(j[0]), int(j[1]); busy[max(0, a - int(h)):a + int(h) + 1, max(0, b - int(w / 2)):b + int(w / 2) + 1] = 1
        self.im = im
        if finish: self.finish(rng, **age)
        return self

    def finish(self, rng, plank=.62, craze=1., wear=1., smoke=.0, joints=True):
        """Limewood boards side by side, chalk ground, fine cracks, a coat of wax gone a little yellow."""
        im = self.im; H, W = im.shape[:2]; px = self.px; gx = np.arange(W) / px
        if joints:
            n = max(1, round(self.w / plank)); e = np.linspace(0, self.w, n + 1); e[1:-1] += rng.normal(0, .035, n - 1); tone = rng.normal(0, .010, n); k = np.searchsorted(e, gx, 'right').clip(1, n) - 1; im *= (1 + tone[k])[None, :, None]
            for x in e[1:-1]:
                c = x * px + np.cumsum(rng.normal(0, .05, H)); c = c - np.linspace(0, c[-1] - c[0], H); d = np.arange(W)[None, max(0, int(x * px) - 14):int(x * px) + 15] - c[:, None]; a = np.exp(-(d / .9) ** 2) * (.62 + .25 * noise2(H, 4, 60, rng)[:, :1]); hi = np.exp(-((d - 2.2) / 1.2) ** 2) * .10; s = im[:, max(0, int(x * px) - 14):int(x * px) + 15]; s[:] = s * (1 - a[..., None]) + hexa('#4a3424') * a[..., None] + hi[..., None]
        grainy = cv2.resize(rng.normal(0, 1, (max(2, H // 90), W)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); im *= (1 + cv2.GaussianBlur(grainy, (0, 0), .8, 6) * .012)[..., None]
        if craze:
            # Hair cracks, hardly more than a hint: near by src/world/paintings.js draws them finer than a sheet can hold.
            c = .019 * px; m = int((W / c + 3) * (H / c / 1.7 + 3)); p = np.c_[rng.uniform(-c, W + c, m), rng.uniform(-c, H + c, m)].astype(np.float32); from scipy.spatial import cKDTree
            s = 2; yy, xx = np.mgrid[0:H:s, 0:W:s]; wx, wy = noise2(*xx.shape, 24 / s, rng, 2) * 5, noise2(*xx.shape, 24 / s, rng, 2) * 5; d, _ = cKDTree(p * [1, 1 / 1.7]).query(np.c_[(xx + wx).ravel(), ((yy + wy) / 1.7).ravel()], k=2, workers=2); e = (d[:, 1] - d[:, 0]).reshape(xx.shape).astype(np.float32); a = np.exp(-(e / 1.1) ** 2) * np.clip(noise2(*xx.shape, 420 / s, rng, 3) * 2.4 + .05, 0, 1); a = cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR) * .042 * craze; im *= 1 - a[..., None] * np.array([.75, .95, 1.1], np.float32)
        if wear:
            # A few chips down to the chalk, near the joints and the lower edge.
            q = noise2(H, W, 26, rng, 3); low = np.clip(1 - (H - np.arange(H)) / (.10 * px), 0, 1)[:, None] * .22; t = np.clip((q + low - .86 + .02 * wear) / .03, 0, 1) * .85; im[:] = im * (1 - t[..., None]) + hexa('#e9e0cc') * t[..., None]
        im *= np.array([1.0, .985, .945], np.float32)
        if smoke: im *= (1 - smoke * np.linspace(1, 0, H) ** 2)[:, None, None]
        np.clip(im, 0, 1, out=im); return self

    def save(self, path, scale=1.):
        o = (self.im[..., ::-1] * 255 + rng_dither(self.im.shape)).clip(0, 255).astype(np.uint8)
        if scale != 1: o = cv2.resize(o, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        whole(path, cv2.imencode(path[path.rindex('.'):], o, [cv2.IMWRITE_JPEG_QUALITY, 92] if path.endswith('jpg') else [])[1].tobytes()); return self


def rng_dither(shape): return np.random.default_rng(0).uniform(0, 1, shape).astype(np.float32)


def paint_all(boards, workers=5, tell=True):
    """Paint every figure that is not in the cache yet."""
    todo = {}
    for b in boards:
        for j in b.jobs():
            if not have(j[4]): todo[j[4]] = j
    jobs = sorted(todo.values(), key=lambda j: {'chariot': 0, 'mounted': 1, 'centaur': 1, 'figure': 2}.get(j[0], 3)); t = time.time(); bad = 0
    if jobs:
        new = {}
        def take(done):
            nonlocal bad
            for i, (path, made, e) in enumerate(done, 1):
                if e: bad += 1; print('!!', e, flush=True)
                else: FRESH[path] = made; k = os.path.basename(path)[:-4]; new[k + '.im'], new[k + '.at'] = made
                if tell and i % 5 == 0: print(f'  {i} after {time.time() - t:.0f} s', flush=True)
        if THREADS:   # one process: things one by one (their line is a variable of the module), then people side by side
            take(map(_paint, [j for j in jobs if j[0] == 'prop']))
            with ThreadPoolExecutor(THREADS) as pool: take(pool.map(_paint, [j for j in jobs if j[0] != 'prop']))
        else:
            with mp.get_context('spawn').Pool(min(workers, len(jobs))) as pool: take(pool.imap_unordered(_paint, jobs, 1))
        # One file for the whole run: the disk is shared, and many small files keep everybody waiting.
        if new: tmp = f'{CACHE}sprites/{os.getpid()}.tmp.npz'; np.savez_compressed(tmp, **new); os.replace(tmp, f'{CACHE}sprites/pack-{int(time.time())}.npz')
    if tell: print(f'{len(jobs)} painted in {time.time() - t:.0f} s, {bad} failed', flush=True)
    return bad
