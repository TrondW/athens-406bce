"""Grooming for greek_kit.py: strand textures and locks built from many narrow cards.

A lock is a guide curve on the skin. Every root near it grows its own card, which follows the guide and closes
in on it towards the tip, so a lock reads as a rounded bundle of strands instead of one leaf-shaped strip.
"""
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

COLS = 8
# atlas columns: full locks, thin edge hair, curly beard, thin beard, stray hairs
FULL, THIN, CURLY, SPARSE, STRAY = (0, 1, 2), (3,), (4, 5), (6,), (7,)
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))


def atlas(rng, W=128, H=512):
    """red: light on the strand, green: sideways slope, blue: depth in the bundle, alpha: cover."""
    out = np.zeros((H, COLS * W, 4), np.float32)
    v, u = np.linspace(0, 1, H)[:, None], (np.arange(W) + .5)[None] / W
    for k in range(COLS):
        count = 11 if k in THIN else 9 if k in SPARSE else 4 if k in STRAY else 38
        curl = .035 if k in CURLY + SPARSE else .012
        cover, light, slope, depth = np.zeros((H, W)), np.full((H, W), .6), np.full((H, W), .5), np.zeros((H, W))
        knots = np.sort(rng.uniform(.2, .8, 4))
        phase, turns = rng.uniform(0, 6.28, 4), rng.uniform(1.6, 3.2, 4) * (1.8 if k in CURLY + SPARSE else 1)
        for i in range(count):
            z = (i + 1) / count
            a, g = rng.uniform(.08, .92), rng.integers(4)
            start = rng.uniform(-.05, .10)
            end = rng.uniform(.55, 1) if k in FULL + CURLY else rng.uniform(.4, 1)
            t = smooth(.1, 1.1, v)
            x = a * (1 - t) + (knots[g] + (a - knots[g]) * .45) * t
            x = x + curl * (.4 + v) * np.sin(6.28 * turns[g] * v + phase[g] + rng.normal(0, .5)) + .006 * np.sin(v * rng.uniform(12, 30) + rng.uniform(0, 6))
            x = np.clip(x, .05, .95)
            wide = rng.uniform(.009, .014) * (1 - .65 * smooth(end - .35, end, v))
            c = np.clip(1.5 * np.exp(-((u - x) / wide) ** 2), 0, 1) * (1 - smooth(end - .06, end, v)) * smooth(start, start + .05, v)
            on = c > .25
            light = np.where(on, rng.uniform(.45, 1) * (.65 + .35 * c), light)
            slope = np.where(on, np.clip(.5 + np.gradient(x[:, 0], v[:, 0])[:, None] * .5, 0, 1), slope)
            depth = np.where(on, z, depth)
            cover = np.maximum(cover, c)
        out[:, k * W:(k + 1) * W] = np.stack([light, slope, np.where(cover > .1, depth, .5), cover], -1)
    return out


def noise(rng, scale):
    """Smooth random field over space, about -1 to 1, so neighbouring locks turn the same way."""
    k, f = rng.normal(0, scale, (6, 3)), rng.uniform(0, 6.28, 6)
    return lambda p: float(np.sin(k @ p + f).mean() * 2)


def pick(roots, gap, rng):
    kept = []
    for p in roots[rng.permutation(len(roots))]:
        if not kept or np.min(np.linalg.norm(np.array(kept) - p, axis=1)) > gap:
            kept.append(p)
    return np.array(kept)


def groom(h, roots, edge, flow, length, rng, lock=.015, width=.007, lift=.010, wave=.5, hook=1.6, rows=8,
          gather=.55, gravity=.05, stick=1., curly=False, stray=.05, swirl=60, flat=lambda p: 1, deep=.34, soft=.011):
    """edge(p): metres inside the hairline; hair is short and thin there. stick 1 hugs the skin, 0 hangs free."""
    side = noise(rng, swirl)
    skin = lambda p: (lambda r: (np.array(r[0]), unit(np.array(r[1]))))(h.tree.find_nearest(Vector(p)))
    centres = pick(roots, lock, rng)
    at = lambda f, p: f(p) if callable(f) else f
    guides, S = [], np.linspace(0, 1, rows)
    for c in centres:
        q, m = skin(c)
        d = flow(c, m)
        d = unit(d - m * (d @ m))
        turn = np.sign(side(c) + rng.normal(0, .35)) * rng.uniform(.7, 1.25)
        L, ph, high, f = length(c) * rng.uniform(.85, 1.2), rng.uniform(0, 6.28), lift * rng.uniform(.6, 1.35) * flat(c), rng.uniform(.8, 1.3)
        p, path, bend = c.copy(), [], 0
        a0 = rng.normal(0, .22)
        for s in S:
            q, m = skin(p)
            gap = (p - q) @ m if np.linalg.norm(p - q) < .05 else np.linalg.norm(p - q)
            want = .0008 + high * np.sin(np.pi * min(.93, .08 + s * .85)) ** .7
            if gap < want or stick:
                p = p + m * (want - gap) * (1 if gap < want else stick * .7)
            path.append(p.copy())
            angle = a0 + turn * (at(wave, c) * np.sin(6.28 * f * s + ph) * s ** .5 + at(hook, c) * s ** 2.2)
            across = np.cross(m, d)
            step = unit(d * np.cos(angle) + across * np.sin(angle) + np.array([0, 0, -gravity * (1 + 2 * s)]))
            if stick:
                step = unit(step - m * (step @ m) * stick)
            if gap < .02:
                d = unit(d - m * (d @ m))
            p = p + step * L / (rows - 1)
        guides.append((np.array(path), high, rng.random()))
    kd = KDTree(len(centres))
    for i, c in enumerate(centres):
        kd.insert(c, i)
    kd.balance()
    P, N, T, U, C, W, F, n = [], [], [], [], [], [], [], 0
    for p0 in roots:
        near = kd.find_n(p0, 2)
        i = near[1][1] if len(near) > 1 and rng.random() < .5 * (near[0][2] / max(near[1][2], 1e-6)) ** 3 else near[0][1]
        path, high, tone = guides[i]
        inside = edge(p0)
        full = float(smooth(0, soft, inside))
        layer, loose = rng.random() ** .8, rng.random() < stray
        reach = rng.uniform(.62, 1.06) * (.62 + .38 * full)
        off, spin = p0 - path[0], rng.normal(0, .3)
        tight = 0 if loose else gather * rng.uniform(.7, 1.25)
        kinds = STRAY if loose else (SPARSE if curly else THIN) if full < .4 + .3 * rng.random() else CURLY if curly else FULL
        col, flip = int(rng.choice(kinds)), rng.random() < .5
        w = width * rng.uniform(.8, 1.25) * (.8 + .2 * full)
        kw = h.b.w[h.kd.find(p0)[1]]
        s = S * reach
        centre = np.stack([np.interp(np.minimum(s, 1), S, path[:, k]) for k in range(3)], 1)
        centre += np.maximum(s - 1, 0)[:, None] * (path[-1] - path[-2]) * (rows - 1)
        pts = centre + off * (1 - tight * s ** .8)[:, None]
        wig = noise(rng, 90)
        M = []
        for r in range(rows):
            q, m = skin(pts[r])
            gap = (pts[r] - q) @ m
            hang = np.linalg.norm(pts[r] - q) > .02
            level = .0009 + (.25 + .95 * layer) * high * np.sin(np.pi * min(.93, .06 + s[r] * .85)) ** .7 + (.004 * s[r] if loose else 0)
            if not hang and (stick or gap < level):
                pts[r] = q + m * level
            pts[r] += unit(np.cross(m, pts[min(r + 1, rows - 1)] - pts[max(r - 1, 0)])) * wig(pts[r]) * .0016 * s[r]
            M.append(m)
        D = unit(np.gradient(pts, axis=0))
        for r in range(rows):
            m, d = M[r], D[r]
            across = unit(np.cross(m, d))
            across = unit(across * np.cos(spin) + np.cross(d, across) * np.sin(spin))
            # Round the bundle: a card on the flank of its lock faces sideways.
            from_axis = pts[r] - centre[r]
            from_axis = from_axis - d * (from_axis @ d) - m * (from_axis @ m)
            flank = np.linalg.norm(from_axis) / (lock * .6)
            nrm = unit(m + from_axis / (lock * .6) * .8)
            half = w * (1 - .3 * s[r])
            dark = (deep + (1 - deep) * smooth(-.1, .9, .75 * layer + .45 * s[r])) * (1 - .45 * (1 - deep) * min(1, flank) * (1 - layer * .6))
            for e in (-1, 1):
                P.append(pts[r] + across * e * half / 2)
                N.append(unit(nrm + across * e * .30))
                T.append(d)
                U.append(((col + .03 + .94 * ((e if not flip else -e) + 1) / 2) / COLS, .015 + .98 * r / (rows - 1)))
                C.append((dark + (1 - dark) * .5 * (1 - full), .7 * tone + .3 * layer * rng.random()))
                W.append(kw)
            if r:
                i = n + 2 * r
                F.append((i - 2, i - 1, i + 1, i))
        n += 2 * rows
    return dict(P=np.array(P), N=np.array(N), T=np.array(T), U=np.array(U), C=np.array(C), W=np.array(W), F=np.array(F), mat=np.zeros(len(F), int))
