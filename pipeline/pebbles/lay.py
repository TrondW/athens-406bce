"""Lay a pebble floor, stone by stone.

A design (designs.py) is a drawing in a few kinds of stone, with single rows of
pebbles along its outlines. Rows go in first. Then every field is filled with
stones of its own kind that never cross an edge, lie along it, and differ in
size, length and tone. What is saved is the list of stones, not a picture:
src/arch/pebble-floor.js shapes and lights each one.

Craft: natural river pebbles, mostly one to two centimetres, pressed into fine
mortar over a coarser bed, white figures on a dark ground, inner lines in dark
pebbles (Dunbabin, Mosaics of the Greek and Roman World, 1999, 5-10). Egg-shaped
stones set on edge, open sandy joints: photographs of the floor at Mieza, 2026.

    python3.11 pipeline/pebbles/lay.py [NAME ...] [--view DIR]
"""
import json, struct, sys, time, zlib
from pathlib import Path
import cv2
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'src/data/pebbles'
R = 500                                   # drawing pixels to the metre
# Kinds of stone and the tones found in one bag of them.
KINDS = {
    'dark': ['#2b2724', '#36312c', '#413b35', '#4a443d', '#57514a', '#262220', '#3e362d', '#322e29', '#48423a', '#2f2b27', '#5c574f', '#3b3229'],
    'white': ['#e7ddc9', '#ded2ba', '#efe8da', '#d3c5a9', '#e2dbcd', '#d8d3c6', '#eadfc6', '#cfc3ad', '#f1ebde', '#dccfb4', '#d9c9a6', '#e4dac8'],
    'line': ['#211f1d', '#2b2927', '#252220', '#33302d', '#1d1b1a', '#2c2720'],
    'red': ['#a04d39', '#8c4030', '#b0604a', '#98503f', '#bb7660', '#a55842', '#7f3a2d', '#b86a50', '#96483a', '#ab6f5e'],
    'ochre': ['#c08c45', '#cf9f59', '#b27a3b', '#c99a55', '#d8b176', '#a9743a', '#bf9152', '#caa56c'],
    'grey': ['#80868a', '#70777c', '#8d9192', '#7b8184', '#969894', '#6a7177', '#878782'],
    'tan': ['#b9a384', '#a99273', '#c5b194', '#b39b7e', '#ad9a83', '#c0ab88', '#9e8a70', '#cbb99c'],
    'rose': ['#c79a83', '#bd8c75', '#d0a992', '#c4937c', '#b7836c'],
    'plain': ['#b9ab93', '#a69a86', '#8f887b', '#c8bca6', '#d2c7b1', '#7f7b73', '#a08e76', '#96918a', '#bcae98', '#ada08a', '#6f6d68', '#b29a7c'],
    'shade': ['#b3ac9d', '#a8a294', '#bdb5a4', '#a09a8e', '#b0a693', '#bab3a6', '#aaa08e'],
}
NAMES = list(KINDS)
PALETTE, FIRST = [], {}
for k, v in KINDS.items():
    FIRST[k] = (len(PALETTE), len(v)); PALETTE += [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in v]


class Drawing:
    """Metres, origin in the middle, x right, y down. Everything drawn is a kind of stone."""
    def __init__(s, w, h, ground='dark', size=.0135, wrap=(False, False)):
        s.w, s.h, s.wrap = w, h, wrap                # wrap: the sheet repeats along x, along y
        s.W, s.H = round(w * R), round(h * R)
        s.kind = np.full((s.H, s.W), NAMES.index(ground), np.uint8)
        s.size = np.full((s.H, s.W), size, np.float32)
        s.zone = np.zeros((s.H, s.W), np.int32)      # stones may not cross from zone to zone
        s.rows, s.n, s.mix = [], 0, []

    def px(s, p):
        p = np.asarray(p, float)
        return np.stack([(p[..., 0] + s.w / 2) * R, (p[..., 1] + s.h / 2) * R], -1)

    def mask(s, *polys):
        m = np.zeros((s.H, s.W), np.uint8)
        cv2.fillPoly(m, [np.round(s.px(p) * 16).astype(np.int32) for p in polys], 1, shift=4)
        return m > 0

    def put(s, m, kind, size=None):
        s.n += 1
        s.kind[m] = NAMES.index(kind); s.zone[m] = s.n
        if size:
            s.size[m] = size

    def fill(s, poly, kind, size=None):
        s.put(s.mask(poly), kind, size)

    def rect(s, x0, y0, x1, y1, kind, size=None):
        s.fill([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], kind, size)

    def disc(s, c, r, kind, size=None):
        s.fill(circle(c, r), kind, size)

    def row(s, pts, kind='white', size=.0125, closed=False):
        """A single row of pebbles laid end to end."""
        s.rows.append((np.asarray(pts, float), kind, size, closed))

    def scatter(s, kind, other, share, seed=1):
        """A few stones of another kind thrown in at random, as in the ground at Corinth."""
        s.mix.append((NAMES.index(kind), NAMES.index(other), share))


def circle(c, r, n=None, a0=0, a1=2 * np.pi):
    n = n or max(24, int(r * 260))
    t = np.linspace(a0, a1, n, endpoint=abs(a1 - a0) < 6.28)
    return np.stack([c[0] + r * np.cos(t), c[1] + r * np.sin(t)], 1)


def resample(p, step, closed):
    p = np.asarray(p, float)
    if closed:
        p = np.vstack([p, p[:1]])
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    n = max(1, round(d[-1] / step))
    t = np.linspace(0, d[-1], n + 1)
    if closed:
        t = t[:-1]
    return np.stack([np.interp(t, d, p[:, i]) for i in (0, 1)], 1), d[-1]


def lay(d, seed=406, rounds=7):
    rng = np.random.default_rng(seed)
    stones = []                                      # x, y, half length, half width, angle, kind
    taken = np.zeros((d.H, d.W), np.uint8)
    wx, wy = d.wrap
    size_ = np.array([d.W if wx else 0., d.H if wy else 0.])
    for pts, kind, size, closed in d.rows:
        run = False
        if wx or wy:
            # On a repeating sheet a row is drawn three times over: keep the one in the middle.
            m = pts.mean(0) if not np.allclose(pts[0], pts[-1]) else pts[:-1].mean(0)
            if wx and not -d.w / 2 <= m[0] < d.w / 2 or wy and not -d.h / 2 <= m[1] < d.h / 2:
                continue
            run = wx and abs(abs(pts[-1][0] - pts[0][0]) - d.w) < .002 or wy and abs(abs(pts[-1][1] - pts[0][1]) - d.h) < .002
        # Lengths differ, so walk along the row stone by stone.
        fine, L = resample(pts, .001, closed)
        if L < size:
            continue
        s, cuts = 0., []
        while s < L - size * .4:
            l = size * rng.uniform(.92, 1.5)
            cuts.append((s, min(L, s + l))); s += l
        k = L / cuts[-1][1] if closed or run else 1
        for a, b in cuts:
            i = min(len(fine) - 1, int((a + b) / 2 * k / L * (len(fine) - 1)))
            j0, j1 = max(0, i - 4), min(len(fine) - 1, i + 4)
            t = fine[j1] - fine[j0]
            q = fine[i] + rng.normal(0, size * .05, 2)
            half = (b - a) * k / 2 * .93
            wid = size * rng.uniform(.38, .48)
            ang = np.arctan2(t[1], t[0]) + rng.normal(0, .10)
            c = d.px(q)
            for ox in (-1, 0, 1) if wx else (0,):
                for oy in (-1, 0, 1) if wy else (0,):
                    e = c + [ox * d.W, oy * d.H]
                    if -60 < e[0] < d.W + 60 and -60 < e[1] < d.H + 60:
                        cv2.ellipse(taken, (int(e[0] * 16), int(e[1] * 16)), (int((half + .0012) * R * 16), int((wid + .0012) * R * 16)), np.degrees(ang), 0, 360, 1, -1, shift=4)
            if wx: q[0] = (q[0] + d.w / 2) % d.w - d.w / 2
            if wy: q[1] = (q[1] + d.h / 2) % d.h - d.h / 2
            stones.append((q[0], q[1], max(half, wid), min(half, wid) if half < wid else wid, ang, NAMES.index(kind)))
    free = taken == 0
    # Edges between fields set the direction of the stones beside them.
    pad = 80
    grow = lambda m: np.pad(np.pad(m, ((pad, pad), (0, 0)), 'wrap' if wy else 'edge'), ((0, 0), (pad, pad)), 'wrap' if wx else 'edge')
    crop = lambda m: m[pad:-pad, pad:-pad]
    z = grow(d.zone.astype(np.int64) * 16 + d.kind); fr = grow(free)
    edge = np.zeros(z.shape, bool)
    edge[1:] |= z[1:] != z[:-1]; edge[:, 1:] |= z[:, 1:] != z[:, :-1]
    edge |= ~fr
    if not edge.any():
        edge[0, 0] = True
    dist = distance_transform_edt(~edge) / R
    g = gaussian_filter(dist.astype(np.float32), 2.2)
    gy, gx = np.gradient(g)
    along = crop(np.arctan2(gy, gx) + np.pi / 2)      # along the edge
    n0 = rng.normal(size=(d.H // 10 + 1, d.W // 10 + 1))
    drift = gaussian_filter(np.pad(n0, 16, 'wrap'), 5)[16:-16, 16:-16]; drift = cv2.resize(drift / drift.std(), (d.W, d.H))
    near = crop(np.exp(-dist / .03))
    def turned(v):
        for i in (0, 1):
            if size_[i]:
                v[..., i] -= size_[i] * np.round(v[..., i] / size_[i])
        return v
    for kind in np.unique(d.kind):
        m = (d.kind == kind) & free
        if m.sum() < 30:
            continue
        ys, xs = np.nonzero(m)
        S = d.size[ys, xs]
        zid = d.zone[ys, xs]
        count = max(1, int((1 / (S * R) ** 2).sum() * 1.12))
        w = 1 / S ** 2
        pick = rng.choice(len(ys), min(count, len(ys)), replace=False, p=w / w.sum())
        P = np.stack([xs[pick], ys[pick]], 1).astype(float) + rng.uniform(0, 1, (len(pick), 2))
        q = np.stack([xs + .5, ys + .5], 1)
        sz = d.size[ys[pick], xs[pick]] * R
        ratio = rng.uniform(1.12, 1.75, len(P))
        weight = 1 / S ** 4
        lift = 60. * R                            # zones are kept apart in a third coordinate
        pz = zid[pick].astype(float)
        q3 = np.concatenate([q, zid[:, None] * lift], 1)
        turn = rng.normal(0, 1, len(P))
        box = np.array([size_[0], size_[1], 0.]) if size_.any() else None
        for it in range(rounds):
            for i in (0, 1):
                if size_[i]:
                    P[:, i] %= size_[i]
            ix, iy = np.clip(P[:, 0].astype(int), 0, d.W - 1), np.clip(P[:, 1].astype(int), 0, d.H - 1)
            n = near[iy, ix]
            th = np.where(n > .22, along[iy, ix] + turn * .18, drift[iy, ix] * 1.6 + turn * .75)
            c, s_ = np.cos(th), np.sin(th)
            e = np.sqrt(1 + (ratio - 1) * (.45 + .55 * n))
            tree = cKDTree(np.concatenate([np.minimum(P, np.where(size_ > 0, np.nextafter(size_, 0), np.inf)), pz[:, None] * lift], 1), boxsize=box)
            k = min(6, len(P))
            dd, ii = tree.query(q3, k=k, workers=4)
            if k == 1:
                own = ii
            else:
                jj = np.minimum(ii, len(P) - 1)
                v = turned(q[:, None] - P[jj])
                cu, su, eu = c[jj], s_[jj], e[jj]
                a = (v[..., 0] * cu + v[..., 1] * su) / eu
                b = (v[..., 1] * cu - v[..., 0] * su) * eu
                m2 = a * a + b * b
                m2[(dd > lift / 2) | (ii >= len(P))] = 1e12
                own = ii[np.arange(len(ii)), m2.argmin(1)]
            v = turned(q - P[own])
            ww = np.bincount(own, weight, len(P))
            ok = ww > 0
            if it < rounds - 1:
                for i in (0, 1):
                    P[ok, i] += (np.bincount(own, weight * v[:, i], len(P))[ok]) / ww[ok]
        area = np.bincount(own, minlength=len(P)).astype(float)
        ok = area > 3
        mx, my = (np.bincount(own, v[:, i], len(P)) / np.maximum(area, 1) for i in (0, 1))
        dx, dy = v[:, 0] - mx[own], v[:, 1] - my[own]
        mx, my = mx + P[:, 0], my + P[:, 1]
        if wx: mx %= d.W
        if wy: my %= d.H
        xx, yy, xy = (np.bincount(own, t, len(P)) / np.maximum(area, 1) for t in (dx * dx, dy * dy, dx * dy))
        tr, df = (xx + yy) / 2, np.sqrt(((xx - yy) / 2) ** 2 + xy ** 2)
        A, B = 2 * np.sqrt(np.maximum(tr + df, .1)), 2 * np.sqrt(np.maximum(tr - df, .1))
        ang = .5 * np.arctan2(2 * xy, xx - yy)
        # Open joints: no stone fills its place.
        A *= rng.uniform(.84, .97, len(P)); B *= rng.uniform(.82, .96, len(P))
        typical = sz * .5
        ok &= (B > typical * .34) & (area > .30 * sz ** 2) & (rng.uniform(size=len(P)) > .008)
        A = np.minimum(A, typical * 1.75); B = np.minimum(B, typical * 1.3)
        for i in np.nonzero(ok)[0]:
            kk = kind
            for a0, b0, share in d.mix:
                if a0 == kind and rng.uniform() < share:
                    kk = b0
            stones.append((mx[i] / R - d.w / 2, my[i] / R - d.h / 2, A[i] / R, B[i] / R, ang[i], kk))
    return np.array(stones)


def save(name, d, stones, seed=1):
    rng = np.random.default_rng(seed)
    n = len(stones)
    # Tones come in clouds: a basket of stones is used up before the next one.
    cloud = gaussian_filter(rng.normal(size=(int(d.h * 8) + 3, int(d.w * 8) + 3)), 1.2); cloud /= cloud.std()
    c = cloud[np.clip(((stones[:, 1] + d.h / 2) * 8).astype(int), 0, cloud.shape[0] - 1), np.clip(((stones[:, 0] + d.w / 2) * 8).astype(int), 0, cloud.shape[1] - 1)]
    col = np.empty(n, np.uint8)
    for i, k in enumerate(stones[:, 5].astype(int)):
        a, m = FIRST[NAMES[k]]
        u = rng.uniform() if rng.uniform() < .72 else (.5 + .22 * c[i]) % 1
        col[i] = a + int(u * m) % m
    x = np.round((stones[:, 0] / d.w + .5) * 65535).clip(0, 65535).astype(np.uint16)
    y = np.round((stones[:, 1] / d.h + .5) * 65535).clip(0, 65535).astype(np.uint16)
    a = np.round(stones[:, 2] * 1e4).clip(1, 255).astype(np.uint8)
    b = np.round(stones[:, 3] * 1e4).clip(1, 255).astype(np.uint8)
    t = np.round((stones[:, 4] / np.pi % 1) * 255).astype(np.uint8)
    # Neighbours follow each other in the file, in strips of 4 cm.
    strip = ((stones[:, 1] + d.h / 2) / .04).astype(int)
    o = np.lexsort((x, strip))
    x, y, a, b, t, col = (v[o] for v in (x, y, a, b, t, col))
    dx, dy = np.diff(x, prepend=np.uint16(0)), np.diff(y, prepend=np.uint16(0))
    split = lambda v: (v & 255).astype(np.uint8).tobytes() + (v >> 8).astype(np.uint8).tobytes()
    raw = struct.pack('<4sffI', b'PBL1', d.w, d.h, n) + np.array((PALETTE + [(0, 0, 0)] * 128)[:128], np.uint8).tobytes() + split(dx) + split(dy) + a.tobytes() + b.tobytes() + t.tobytes() + col.tobytes()
    z = zlib.compressobj(9, zlib.DEFLATED, -15)
    OUT.mkdir(parents=True, exist_ok=True)
    data = z.compress(raw) + z.flush()
    (OUT / (name + '.bin')).write_bytes(data)
    return len(data)


def tile(name, side, kind, size, mix=(), seed=9, rounds=9):
    """A square of plain pebbles whose edges meet, for whole courts and the plain fields of rooms.
    mix: other kinds of stone thrown in, each with its share."""
    rng = np.random.default_rng(seed)
    n = int((side / size) ** 2)
    P = rng.uniform(0, side, (n, 2)); g = (np.mgrid[0:int(side * 420), 0:int(side * 420)].reshape(2, -1).T + .5) / 420
    big = rng.uniform(.75, 1.45, n); th = rng.uniform(0, np.pi, n); e = np.sqrt(rng.uniform(1.05, 1.7, n))
    shift = np.array([(i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]) * side
    for it in range(rounds):
        Q = (P[None] + shift[:, None]).reshape(-1, 2)
        near = np.all((Q > -.1) & (Q < side + .1), 1); idx = np.nonzero(near)[0]
        dd, ii = cKDTree(Q[near]).query(g, k=7, workers=4)
        o = idx[ii]; own = o % n; v = g[:, None] - Q[o]
        a = (v[..., 0] * np.cos(th[own]) + v[..., 1] * np.sin(th[own])) / e[own]; b = (v[..., 1] * np.cos(th[own]) - v[..., 0] * np.sin(th[own])) * e[own]
        k = ((a * a + b * b) / big[own]).argmin(1); r = np.arange(len(g)); own, v = own[r, k], v[r, k]
        c = np.maximum(np.bincount(own, minlength=n), 1)
        mx, my = np.bincount(own, v[:, 0], n) / c, np.bincount(own, v[:, 1], n) / c
        if it < rounds - 1:
            P = (P + np.stack([mx, my], 1)) % side
    x, y = v[:, 0] - mx[own], v[:, 1] - my[own]
    xx, yy, xy = (np.bincount(own, t, n) / c for t in (x * x, y * y, x * y))
    tr, df = (xx + yy) / 2, np.sqrt(((xx - yy) / 2) ** 2 + xy ** 2)
    P = (P + np.stack([mx, my], 1)) % side
    A = np.minimum(2 * np.sqrt(tr + df) * rng.uniform(.84, .97, n), size * .95); B = np.minimum(2 * np.sqrt(np.maximum(tr - df, 1e-8)) * rng.uniform(.82, .96, n), size * .75)
    ok = (B > size * .16) & (rng.uniform(size=n) > .01)
    d = Drawing(side, side, kind)
    of = np.full(n, NAMES.index(kind))
    for other, share in mix:
        of[rng.uniform(size=n) < share] = NAMES.index(other)
    s = np.stack([P[:, 0] - side / 2, P[:, 1] - side / 2, A, B, .5 * np.arctan2(2 * xy, xx - yy), of], 1)[ok]
    return len(s), save(name, d, s)


def view(d, stones, path, px=700, crop=None):
    """A flat look at the stones, for judging the drawing."""
    k = px * 4
    H, W = round(d.h * px), round(d.w * px)
    im = np.full((H * 2, W * 2, 3), (0x96, 0x84, 0x6a), np.uint8)
    rng = np.random.default_rng(3)
    for x, y, a, b, t, kd in stones:
        f, m = FIRST[NAMES[int(kd)]]
        c = PALETTE[f + rng.integers(m)]
        cv2.ellipse(im, (int((x + d.w / 2) * px * 2 * 16), int((y + d.h / 2) * px * 2 * 16)), (int(a * px * 2 * 16), int(b * px * 2 * 16)), np.degrees(t), 0, 360, c, -1, cv2.LINE_AA, 4)
    im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(path), im[..., ::-1])


# Plain pebbles without end: side of the square, kind, size of the stones, what is mixed in.
TILES = {
    'court': (1.3, 'plain', .0185),
    'field-dark': (1.3, 'dark', .0140, (('red', .012), ('tan', .014), ('grey', .02))),
    'field-pale': (1.3, 'white', .0150, (('tan', .16), ('rose', .05), ('grey', .02))),
    'cobble': (2.2, 'plain', .040, (('grey', .22), ('tan', .16), ('rose', .04))),
}

if __name__ == '__main__':
    sys.path.insert(0, str(HERE))
    from designs import BANDS, DESIGNS, PANELS
    args = sys.argv[1:]
    show = args.pop(args.index('--view') + 1) if '--view' in args else None
    args = [a for a in args if a != '--view'] or [*TILES, *DESIGNS]
    index = OUT / 'index.js'
    sizes = json.loads(index.read_text().split('pebbleSizes=', 1)[1].split(';')[0]) if index.exists() else {}
    sizes = {k: v for k, v in sizes.items() if k in TILES or k in DESIGNS}
    for name in args:
        t = time.time()
        if name in TILES:
            n, k = tile(name, *TILES[name]); sizes[name] = [TILES[name][0]] * 2
            print(f'{name}: {n} stones, {k // 1024} KB', flush=True)
            continue
        d = DESIGNS[name]()
        s = lay(d)
        n = save(name, d, s)
        print(f'{name}: {d.w:.2f} x {d.h:.2f} m, {len(s)} stones, {n // 1024} KB, {time.time() - t:.0f} s', flush=True)
        sizes[name] = [round(d.w, 3), round(d.h, 3)]
        if show:
            view(d, s, Path(show) / (name + '.png'), min(700, 1900 / d.w))
    js = lambda o: json.dumps(o, separators=(',', ':'))
    index.write_text('// Written by pipeline/pebbles/lay.py: width and depth of every floor, metres.\nexport const pebbleSizes=' + js(dict(sorted(sizes.items()))) + ';\n'
                     '// Borders on a sheet: [file, near edge, width, length of one unit, corner x, corner y]. Panels: [file, x, y, width, depth].\n'
                     'export const pebbleBands=' + js(BANDS) + ';\nexport const pebblePanels=' + js(PANELS) + ';\n')
