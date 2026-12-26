"""The clothes of Lykos, cut and hung as real ones: two loom widths sewn at shoulder and side and girt, or one
rectangle thrown round him. Sizes from the dress sheet (athens-work/reports/hero10/dress-sheet.md), solver cloth.cpp.

    node pipeline/cloth/hero-poses.mjs $W/hero.pose
    python3.11 pipeline/cloth/hero_drape.py sack cream …      → $W/NAME.npz      ($W: athens-work/hero10/cloth, or WORK=)

Lengths here are metres in his own space, scale 1: the metres of the sheet divided by his height, .955.
"""
import json, os, subprocess, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from garments import Body as _Body, Pattern, Timeline, write, smooth, bulge, four  # noqa: E402
import hero_mantle  # noqa: E402
W = os.environ.get('WORK', '/Volumes/Loadstar/Code/athens-work/hero10/cloth') + '/'
TALL = .955


class Body(_Body):
    """hero.pose: the same file as the people's, without normals, with the seams of its pictures."""
    def __init__(self, path=W + 'hero.pose', top=1.70):
        raw = open(path, 'rb').read()
        n = int(np.frombuffer(raw, '<u4', 1)[0])
        self.h = json.loads(raw[4:4 + n])
        a = {k: np.frombuffer(raw, '<' + t, c, 4 + n + o) for k, (o, c, t) in self.h['arrays'].items()}
        # A joint between two joints (hero-hands.js) is named with the one it belongs to, L_Forearm#L_elbow, so that who asks for a forearm finds it.
        of = dict(elbow='Forearm', turn0='Forearm', turn1='Forearm', wrist='Hand', bend='Finger', up0='UpperArm', up1='UpperArm', shoulder='UpperArm', hip='Thigh', knee='Calf', ankle='Foot', ball='Foot')
        self.names = [next((n[:2] + v + '#' + n for k, v in of.items() if n[2:].startswith(k)), n) for n in self.h['bones']]; self.poses = self.h['poses']
        self.J = len(self.names)
        P, T = a['position'].reshape(-1, 3).astype(float), a['index'].reshape(-1, 3).astype(int)
        bi, bw = a['bi'].reshape(-1, 4).astype(int), a['bw'].reshape(-1, 4).astype(float)
        # One point where pictures made two; nothing above the ears.
        _, first, to = np.unique(np.round(P * 5e3).astype(int), axis=0, return_index=True, return_inverse=True)
        T = to.reshape(-1)[T]
        P, bi, bw = P[first], bi[first], bw[first]
        T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
        T = T[P[T][:, :, 1].max(1) < top]
        used = np.unique(T); m = np.full(len(P), -1); m[used] = np.arange(len(used))
        self.P, self.bi, self.bw, self.T = P[used], bi[used], bw[used], m[T]
        self.N = normals(self.P, self.T)
        self.M = a['pose'].reshape(-1, self.J, 3, 4).astype(float)
        self.joint = {n: np.array(p) for n, p in zip(self.names, self.h['joints'])}

    def posed(self, row, P=None, bi=None, bw=None):
        P, bi, bw = (self.P, self.bi, self.bw) if P is None else (P, bi, bw)
        return np.einsum('vk,vkij,vj->vi', bw, self.M[row][bi], np.c_[P, np.ones(len(P))])


def normals(P, T):
    n = np.zeros_like(P)
    c = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3):
        np.add.at(n, T[:, k], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def upper(P, x, half=.012, z=(-.16, .13)):
    """Highest skin at each x (arms spread)."""
    out = np.full(len(x), np.nan); at = np.zeros(len(x))
    for i, v in enumerate(x):
        s = (np.abs(P[:, 0] - v) < half) & (P[:, 2] > z[0]) & (P[:, 2] < z[1]) & (P[:, 1] < 1.56) & (P[:, 1] > 1.2)
        if s.any():
            k = np.where(s)[0][P[s, 1].argmax()]; out[i], at[i] = P[k, 1], P[k, 2]
    ok = np.isfinite(out)
    return np.interp(x, x[ok], out[ok]), np.interp(x, x[ok], at[ok])


def panels(body, g):
    """Two widths, front and back, sewn along both shoulders beside the slit for the neck and down the sides below the arms."""
    d = g['step']
    C = int(round(g['wide'] / TALL / d)) + 1
    below = int(round(g['below'] / d)); above = int(round(g['long'] / TALL / d)) - below
    R = below + above + 1
    x = (np.arange(C) - (C - 1) / 2) * d; v = np.arange(R) * d; yb = g['belt']; half = (C - 1) / 2 * d
    S = body.posed(body.row('spread')); top, ridge = upper(S, x); top = top + .010
    neck, slot = g['neck'] / 2 / TALL, int(round((g['long'] - g['arm']) / TALL / d))
    k = np.abs(x) < neck; edge = top[~k & (np.abs(x) < neck + .02)].max(); top = np.where(k, edge + .01, top)
    rng = np.random.default_rng(g.get('seed', 406)); pat = Pattern(); ids = []; pats = []
    for side in (1, -1):
        P = np.zeros((R, C, 3)); u = x / half
        flat = .165 * np.sqrt(np.maximum(0, 1 - np.abs(u) ** 2.6))
        # Laid in folds by hand when he ties the belt: so many to the width, none quite like the next.
        way = u + sum(rng.uniform(.5, 1) * np.sin(np.pi * q * u + rng.uniform(0, 6.3)) / q for q in (1, 2, 3)) * .5 / g['folds']
        wob = np.sin(np.pi * g['folds'] * way + rng.uniform(0, 6.3)) * g.get('deep', .016) * (1 + .4 * np.sin(np.pi * 2.3 * u + rng.uniform(0, 6.3))) + .003 * np.sin(2 * np.pi * 7.7 * u + rng.uniform(0, 6.3))
        for c in range(C):
            y, o = bulge(top[c] - yb, above * d, above)
            Y = np.r_[yb - v[1:below + 1][::-1], yb, yb + y[1:]]; O = np.r_[np.zeros(below + 1), o[1:]]
            arm = np.where(np.arange(R) >= slot - 2, .085, 0) * (np.abs(x[c]) > .16)
            D = np.maximum(flat[c] + O * np.sqrt(max(0, 1 - u[c] ** 2)), arm) + wob[c] * (1 - smooth(.8, 1, np.abs(u[c]))) * (.6 + .9 * smooth(yb, .3, Y)) * (1 - smooth(yb + .10, yb + .30, Y))
            l = np.clip((top[c] - Y) / .075, 0, 1); D = D * np.sqrt(np.clip(1 - (1 - l) ** 2, 0, 1))
            if k[c]:
                D = np.maximum(D, .085)
            P[:, c, 0], P[:, c, 1] = x[c] * (1 - .06 * (flat[c] < .05)), np.maximum(Y, .006); P[:, c, 2] = -.012 + side * D + (ridge[c] + .012) * (Y > yb + .25)
        rad = np.full((R, C), g.get('thick', .4 * d)); near = np.abs(np.arange(R) - below); rad *= (.55 + .45 * smooth(0, 5, near))[:, None]
        idx = pat.sheet(P, x + half, v, rad, bend=g['bend'], bend_u=g.get('bend_u'), shear=g['shear'])
        ids.append(idx)
    pat.tri[-1] = pat.tri[-1][:, ::-1]  # the right side of the back is outside too
    f, b = ids
    # Sewn: the same points in both widths. Over a seam the cloth still minds being bent.
    same = np.arange(pat.n)
    for r in range(slot):
        same[b[r, 0]], same[b[r, -1]] = f[r, 0], f[r, -1]
    for c in range(C):
        if not k[c]:
            same[b[-1, c]] = f[-1, c]
    pat.same = same; extra = []
    for r in range(slot):
        extra += [(f[r, 1], b[r, 1]), (f[r, -2], b[r, -2])]
    for c in range(C):
        if not k[c]:
            extra.append((f[-2, c], b[-2, c]))
    pat.con.append(np.array(extra)); pat.rest.append(np.full(len(extra), 2 * d)); pat.comp.append(np.full(len(extra), g['bend'] * 2)); pat.order.append(np.zeros(len(extra)))
    for idx in ids:
        pat.belt += [(int(i), yb) for i in idx[below]]
        for r in range(R):
            if r != below:
                pat.tethers += [(int(idx[r, c]), int(idx[below, c]), abs(r - below) * d * 1.002) for c in range(C)]
    # The two ends of the slit sit nearer to the neck than the slit is wide, so its edges sink in front and behind.
    ends = np.where(k)[0][[0, -1]] + [-1, 1]
    for c, sx in zip(ends, (-1, 1)):
        spot = np.concatenate([[sx * g['corner']], *upper(body.P, np.array([sx * g['corner']]))])
        for r, o in ((R - 1, 0), (R - 1, sx)):
            pat.pin([f[r, c + o]], [spot + [o * d * .8, .006, .012]], body, on=1.3, hold=.25, ban=('Finger', 'Head', 'Neck'))
    # The seam of the shoulder is drawn together on its thread: from there the folds run down over breast and back.
    if g.get('gather_seam'):
        n_, few = g['gather_seam']; rest_ = body.posed(body.row('rest')) if 'rest' in body.poses else body.P
        for sx in (-1, 1):
            cs = [c for c in range(C) if not k[c] and 0 < sx * x[c] - neck < n_ and c % 3 == 0]
            for c in cs:
                px = sx * (g['corner'] + (sx * x[c] - neck) * few); spot = np.concatenate([[px], *upper(body.P, np.array([px]))])
                pat.pin([f[R - 1, c]], [spot + [0, .007 + .004 * np.sin(c * 1.7), 0]], body, on=1.3, hold=.12, ban=('Finger', 'Head', 'Neck', 'Hand', 'Forearm'))
    # He draws the front of the slit down, and it is cut to lie there: `sink` lower than on the shoulder, in one round line.
    cols = np.where(k)[0][2:-2:3]; q = body.posed(body.row('idle')); y0 = upper(q, np.array([g['corner']]))[0][0]; at = []
    for c in cols:
        px = x[c] * g['corner'] / neck; y = y0 - g['sink'] * (1 - (px / g['corner']) ** 2); s_ = (np.abs(q[:, 0] - px) < .014) & (np.abs(q[:, 1] - y) < .014); at.append((px, y, q[s_, 2].max() + .008))
    at = np.array(at); full = np.zeros((C, 3)); full[cols] = at
    pat.hands = [(int(f[-1, c]), lambda t: full, c, 1.0, g.get('drawn', 3.2)) for c in cols]
    turn = {}
    for idx, side in ((f, 1), (b, -1)):
        for c in range(C):
            turn[int(idx[below, c])] = (x[c] + half) if side > 0 else 4 * half - (x[c] + half)
    # The gathers are never even: here the cloth lies nearly plain, there it is pushed together (uneven: how much, 0 to 1).
    pat.round = 4 * half; e = g.get('uneven', 0); ph = rng.uniform(0, 2 * np.pi, 4)
    if e: turn = {i: t + e * sum(m * np.sin(2 * np.pi * q * t / pat.round + p) * pat.round / (2 * np.pi * q) for q, m, p in zip((2, 3, 5, 7), (.4, .45, .5, .4), ph)) for i, t in turn.items()}
    pat.turn = turn
    heavy = np.ones((R, C)); heavy[:2] = .6
    pat.heavy = np.concatenate([heavy.reshape(-1)] * 2)
    pat.info = dict(rows=R, cols=C, below=below, slot=slot, neck=[int(c) for c in np.where(k)[0]], step=d, kind='panels')

    def script(t):
        t.hold('spread', 1.7, 2.2); t.move('lower', 1.3, 1.6); t.hold('idle', 2.2, 1.4); t.hold('idle', .6, 6.)
    pat.script = script
    return pat


def over(body, name, row):
    """The body let out as far as a tunic stands off from it, for what is worn over that tunic."""
    from scipy.spatial import cKDTree
    d = np.load(W + name + '.npz'); X = d['frames'][-1][d['to']].astype(float); S = body.posed(row); N = normals(S, body.T); t = cKDTree(X); dist, i = t.query(S, 12); v = X[i] - S[:, None]
    out = np.clip(np.einsum('vkj,vj->vk', v, N), 0, None).max(1); along = np.linalg.norm(v - np.einsum('vkj,vj->vk', v, N)[..., None] * N[:, None], axis=2).min(1); out = np.where((dist[:, 0] < .09) & (along < .03), np.minimum(out, .075), 0)
    a = np.r_[body.T[:, 0], body.T[:, 1], body.T[:, 2]]; b = np.r_[body.T[:, 1], body.T[:, 2], body.T[:, 0]]
    for _ in range(14):
        s_ = np.zeros(len(S)); n = np.zeros(len(S)); np.add.at(s_, a, out[b]); np.add.at(n, a, 1); np.add.at(s_, b, out[a]); np.add.at(n, b, 1); out = .4 * out + .6 * s_ / np.maximum(n, 1)
    return out


def tunic_hull(body, name, row):
    """The tunic he wears beneath, as a second skin: below the arms it stands off from him in pleats and spans the gap between his
    legs, and what is worn over it lies on that: on the crests of its pleats, so that none of them stands through the cloth above."""
    from scipy.ndimage import gaussian_filter
    from scipy.spatial import cKDTree
    X = np.load(W + name + '.npz')['frames'][-1].astype(float); S = body.posed(row); arm = np.array(['Arm' in n or 'Hand' in n or 'Finger' in n or 'Forearm' in n for n in body.names])
    share = np.where(arm[body.bi], body.bw, 0).sum(1); X = X[(share[cKDTree(S).query(X)[1]] < .3) & (X[:, 1] < 1.38)]; low = X[:, 1].min()
    ys, ps = np.arange(low, 1.32, .013), np.radians(np.arange(0, 360, 4.)); a, r = np.arctan2(X[:, 0], X[:, 2]), np.hypot(X[:, 0], X[:, 2]); G = np.zeros((len(ys), len(ps)))
    for i, y in enumerate(ys):
        m = np.abs(X[:, 1] - y) < .014
        for j, p in enumerate(ps):
            k = np.abs((a[m] - p + np.pi) % (2 * np.pi) - np.pi) < np.radians(5); G[i, j] = np.quantile(r[m][k], .94) + .003 if k.any() else np.nan
    for i in range(len(ys)):
        ok = np.isfinite(G[i]); G[i] = np.interp(ps, np.r_[ps[ok] - 2 * np.pi, ps[ok], ps[ok] + 2 * np.pi], np.tile(G[i][ok], 3))
    G = gaussian_filter(G, (1.5, 2.2), mode=('nearest', 'wrap')); y_, p_ = np.meshgrid(ys, ps, indexing='ij'); P = np.stack([np.sin(p_) * G, y_, np.cos(p_) * G], -1).reshape(-1, 3); m, n = G.shape
    i, j = (q.reshape(-1) for q in np.meshgrid(np.arange(m - 1), np.arange(n), indexing='ij')); f = lambda i, j: i * n + j % n; T = np.r_[np.stack([f(i, j), f(i, j + 1), f(i + 1, j)], 1), np.stack([f(i, j + 1), f(i + 1, j + 1), f(i + 1, j)], 1)]; N = normals(P, T)
    if (N * P)[:, [0, 2]].sum() < 0: T, N = T[:, ::-1], -N
    # Carried by the hips below the belt, by the nearest skin of the trunk above it.
    trunk = np.where(share < .05)[0]; near = trunk[cKDTree(S[trunk]).query(P)[1]]; J, V = body.bi[near].copy(), body.bw[near].copy(); below = P[:, 1] < 1.02; J[below], V[below] = [body.names.index('Pelvis'), 0, 0, 0], [1, 0, 0, 0]
    A = np.zeros((len(P), 4, 4)); A[:, 3, 3] = 1; A[:, :3] = np.einsum('vk,vkij->vij', V, body.M[row][J]); back = np.linalg.inv(A); rest = np.einsum('vij,vj->vi', back[:, :3], np.c_[P, np.ones(len(P))]); turn = np.einsum('vij,vj->vi', back[:, :3, :3], N)
    def out(y, p):
        q = np.mod(p, 2 * np.pi) / (2 * np.pi) * n; u = np.clip((np.asarray(y) - ys[0]) / (ys[1] - ys[0]), 0, m - 1.001); i, j = u.astype(int), q.astype(int); u, q = u - i, q - j
        return ((G[i, j % n] * (1 - q) + G[i, (j + 1) % n] * q) * (1 - u) + (G[i + 1, j % n] * (1 - q) + G[i + 1, (j + 1) % n] * q) * u) * (np.asarray(y) < ys[-1])
    return dict(webRest=rest, webNormal=turn, webJoint=J, webWeight=V, webTri=T), out


def meander(ratio):
    """Angle of a line that goes to and fro so much that it is `ratio` times longer than its way (J0(angle) = 1 / ratio)."""
    from scipy.special import j0
    a = np.linspace(0, 2.25, 600); return np.interp(-1 / np.maximum(ratio, 1.0001), -j0(a), a)


def shell_of(body, q, arm=False):
    """How far out he reaches with his clothes on, by height and angle, hollows spanned: (y, angle) → metres. Arms left out, but the left one where he holds it under the cloth."""
    from scipy.ndimage import gaussian_filter
    from scipy.interpolate import RegularGridInterpolator as Grid
    limb, up = (np.array([any(k in n for k in l) for n in body.names]) for l in ((('R_Forearm', 'R_Hand', 'R_Finger', 'R_UpperArm') if arm else ('Forearm', 'Hand', 'Finger', 'R_UpperArm')), ('L_UpperArm',))); share = lambda m: np.where(m[body.bi], body.bw, 0).sum(1)
    q = q[~(share(limb) > .3) & ~((share(up) > .6) & (q[:, 1] < (1.18 if arm else 1.33))) & (q[:, 1] < 1.47)]; ang = np.arctan2(q[:, 0], q[:, 2]); rad = np.hypot(q[:, 0], q[:, 2])
    ys, ps = np.linspace(.20, 1.45, 26), np.radians(np.arange(0, 360, 10)); shell = np.zeros((len(ys), len(ps)))
    for i, y in enumerate(ys):
        m = np.abs(q[:, 1] - y) < .045
        for j, p in enumerate(ps):
            c = np.cos(ang[m] - p); shell[i, j] = (rad[m] * c)[c > .75].max(initial=.12)
    shell = gaussian_filter(shell, (1, .8), mode=('nearest', 'wrap')) + .012
    G = Grid((ys, np.r_[ps, 2 * np.pi]), np.c_[shell, shell[:, :1]], bounds_error=False, fill_value=None); return lambda y, p: G(np.stack([np.clip(y, .2, 1.45), np.mod(p, 2 * np.pi)], -1))


def girdle(body, g):
    """The mantle out of the way: rolled along its whole length and tied round the hips, one end hanging on the left. Laid, not
    simulated: of a cloth rolled up only the outermost turn is seen, with the creases that the twist draws into it."""
    d, L, H = g['step'], g['long'] / TALL, g['high'] / TALL; C, R = int(round(L / d)) + 1, int(round(H / d)) + 1; s, v = np.arange(C) * d, np.arange(R) * d
    q = body.posed(body.row('idle')); q = q + normals(q, body.T) * (over(body, g['on'], body.row('idle')) * .22)[:, None]; rho = shell_of(body, q)
    a, b, end = g['turn']; thick = g['roll']
    # Where the middle of the roll runs: hidden round once, seen round once, tucked under itself, an end hanging.
    phi = np.interp(s, [0, a, b, L - end, L], np.radians([48 + 150, 48, 48 + 372, 48 + 372 + 26, 48 + 372 + 30])); inside = np.interp(s, [0, a - .10, a + .05], [.62, .62, 1.])
    drop = smooth(L - end - .10, L - end + .06, s); y = g['at'] + .030 * np.cos(phi - np.radians(200)) + .022 * smooth(b - .22, b, s) * (1 - drop); r = np.zeros(C)
    for k in range(C): r[k] = rho(np.linspace(y[k] - .04, y[k] + .04, 5), np.full(5, phi[k])).max()
    from scipy.ndimage import gaussian_filter1d
    fat = thick * inside * (1 - .28 * np.exp(-((s - b + .05) / .10) ** 2)) * (1 + .10 * np.sin(7.3 * s + 1) + .06 * np.sin(17 * s)); r = gaussian_filter1d(r, 5) + fat * .56 + .035 * smooth(b - .16, b - .02, s)
    hang = np.maximum(0, s - (L - end)); y = y - hang; mid = np.stack([np.sin(phi) * r, y, np.cos(phi) * r], 1); mid = gaussian_filter1d(mid, 3, axis=0)
    along = np.gradient(mid, axis=0); along /= np.linalg.norm(along, axis=1, keepdims=True); out = np.stack([np.sin(phi), 0 * phi, np.cos(phi)], 1); out -= along * (out * along).sum(1, keepdims=True); out /= np.linalg.norm(out, axis=1, keepdims=True); up = np.cross(out, along)
    X = np.zeros((R, C, 3)); w = v / H; turns = 4.3
    # Rolled from the lower edge inwards: the upper edge with its border lies outside.
    th = 2 * np.pi * turns * np.sqrt(np.clip(w * .97 + .03, 0, 1)); rad = np.sqrt(np.clip(w * .97 + .03, 0, 1)) * .9 + .1
    for k in range(C):
        tw = g['twist'] * s[k] + 1.2 * np.sin(1.9 * s[k]); q_ = th + tw; f = fat[k] * rad
        crease = sum(m * (1 - 2 * np.abs(np.sin(n * q_ * .5 + e * s[k] + o))) for m, n, e, o in ((.0060, 3, 21, 0), (.0042, 5, 13, 2), (.0030, 7, 34, 4))) * smooth(.35, .8, w) * smooth(0, .03, fat[k])
        flat = 1 - .55 * drop[k]; x_, y_ = np.cos(q_) * (f + crease) * (1 - .36 * (1 - drop[k])), np.sin(q_) * (f + crease) * 1.24
        X[:, k] = mid[k] + x_[:, None] * out[k] * flat + y_[:, None] * up[k]
        if drop[k] > 0:
            # The end that hangs has come unrolled: four folds, wider to its edge.
            wide = .075 + .05 * min(1, hang[k] / .3); u = 2 * np.abs((w * 3.2 + .1) % 1 - .5); z = (w - .5) * .05
            P = mid[k] + ((u - .5) * 2 * wide)[:, None] * np.cross(out[k], [0, 1., 0]) + (z + .012 * np.sin(9 * w + 6 * s[k]) + .03)[:, None] * out[k] + np.outer((u - .5) * .02, [0, 1, 0]); X[:, k] = X[:, k] * (1 - drop[k]) + P * drop[k]
    X = gaussian_filter1d(X, .8, axis=1); grid = np.arange(R * C).reshape(R, C); a_, b_, c_, d_ = (q.reshape(-1) for q in (grid[:-1, :-1], grid[:-1, 1:], grid[1:, :-1], grid[1:, 1:]))
    print('  girdle', 'most from the axis', np.hypot(X[..., 0], X[..., 2]).max().round(3), 'lowest', X[..., 1].min().round(3)); return X, dict(rows=R, cols=C, step=d, kind='rectangle', stance='idle', a=[0] * R, c=[0] * R, at=g['at']), np.concatenate([np.stack([a_, b_, c_], 1), np.stack([b_, d_, c_], 1)])


def laid(name):
    g = GARMENTS[name]; body = Body(); X, info, tri = g['make'](body, g); R, C = info['rows'], info['cols']; n = R * C; cc, rr = np.meshgrid(np.arange(C), np.arange(R))
    np.savez(W + name + '.npz', frames=X.reshape(1, n, 3).astype('f4'), uv=np.stack([cc, rr], 2).reshape(-1, 2) * g['step'], to=np.arange(n), tri=tri, rows=np.array([[body.row('idle')] * 2 + [0.]]), info=json.dumps(dict(name=name, **info)))


def mantle(body, g):
    """One rectangle. The first end hangs before the left arm; the cloth goes over that shoulder, down across the back,
    under the right arm round the hip, up across belly and chest, and over the left shoulder again. On the shoulder its
    whole width lies in four or five folds, at the right hip it is spread out: so its threads hang in deep curves."""
    d, L, H = g['step'], g['long'] / TALL, g['high'] / TALL
    C, R = int(round(L / d)) + 1, int(round(H / d)) + 1; s, v = np.arange(C) * d, np.arange(R) * d
    held = g.get('pose') == 'gather'; row = body.row('wrapGathered' if held else 'wrap' if g.get('under') else 'open'); q = body.posed(row); swell = over(body, g['on'], body.row('idle')); q = q + normals(q, body.T) * swell[:, None]
    rho_, (web, stands) = shell_of(body, q, held), tunic_hull(body, g['on'], body.row('idle')); rho = lambda y, p: np.maximum(rho_(y, p), stands(y, p) + .008)
    sh = body.joint['L_UpperArm'][1] + .055; elbow, palm = (body.M[body.row('carry')][body.names.index(n)] @ np.r_[body.joint[n], 1] for n in ('L_Forearm', 'L_Hand'))
    # Stations: below 0 the first end hangs in front, 0..1 round him, above 1 the second end hangs behind.
    T = np.r_[np.linspace(-1, 0, 60)[:-1], np.linspace(0, 1, 220), np.linspace(1, 2, 60)[1:]]; F1, F2 = 1.15, 1.05
    from scipy.interpolate import PchipInterpolator as Curve
    def line(which):
        """Upper (0) or lower (1) edge: angle round him, height, and how far from the shell. Read off the owner's six views: tables of
        (share of the way from the hip to the shoulder, angle, height) for the back and for the front, 0 where the edge lies lowest."""
        top = which == 0; t = np.clip(T, 0, 1); r = np.abs(2 * t - 1); front = t > .5
        tab = [np.array(g['edge'][k][which] + [(1.0, *e_)]) for k, e_ in (('back', (g['from'][which], sh if top else g['arm'][0])), ('front', (g['to'][which], sh if top else g['arm'][1])))]
        phi, y = (np.where(front, Curve(tab[1][:, 0], tab[1][:, k])(r), Curve(tab[0][:, 0], tab[0][:, k])(r)) for k in (1, 2)); phi = np.radians(phi)
        # Before the left breast it goes over the first end, which hangs there in its folds.
        away = rho(y, phi) + g['first_thick'] * front * smooth(np.radians(362), np.radians(380), phi) * smooth(.80, .92, y); x, z = np.sin(phi) * away, np.cos(phi) * away
        # On the shoulder the edge runs over from front to back at a fixed place across it.
        X = g.get('neckside', .085) if top else np.where(front, g['wide'][1], g['wide'][0]); k = smooth(.80, 1.0, r); x = x * (1 - k) + X * k; z = z * (1 - k) + np.where(front, .02, -.055) * k
        o = -T[T < 0] * F1; drop = np.maximum(0, o - .10); w = smooth(0, .5, o)
        x[T < 0] = (.105 + g.get('first', .05) * w) if top else (g['wide'][0] + g['spread'][0] * w); y[T < 0] = (sh + .01 if top else g['arm'][0]) - drop * (1 if top else .9) - .03 * smooth(0, .1, o)
        # The first end hangs close to breast and belly.
        x_, y_, z_ = x[T < 0], np.minimum(y[T < 0], 1.36), np.full((T < 0).sum(), .15)
        for _ in range(6): away = rho(y_, np.arctan2(x_, z_)); z_ = np.sqrt(np.maximum(away ** 2 - x_ ** 2, .06 ** 2))
        z[T < 0] = .02 + (np.minimum(z_, .19) + .004 - .02) * smooth(0, .16, o)
        o = (T[T > 1] - 1) * F2; drop = np.maximum(0, o - .10); w = smooth(0, .5, o)
        x[T > 1] = (.080 - g.get('inner', .04) * w) if top else (g['wide'][1] + g['spread'][1] * w); y[T > 1] = (sh if top else g['arm'][1]) - drop * (1 if top else .8) - .03 * smooth(0, .1, o); x_, y_, z_ = x[T > 1], np.minimum(y[T > 1], 1.36), np.full((T > 1).sum(), -.15)
        for _ in range(6): away = rho(y_, np.arctan2(x_, z_)) + .035; z_ = -np.sqrt(np.maximum(away ** 2 - x_ ** 2, .09 ** 2))
        z[T > 1] = -.055 - (np.minimum(-z_, .24) - .055) * smooth(0, .16, o)
        return np.stack([x, y, z], 1)
    U, B = line(0), line(1); n = len(T); X = np.zeros((n, R, 3)); fine = 400; w_ = np.linspace(0, H, fine)
    # Over hip and belly the upper edge is turned out, so that its border lies below a red roll; up the chest and over the shoulder it is turned under.
    flap = g['flap'] * smooth(.34, .48, T) * (1 - smooth(.58, .74, T)); under_ = g.get('tuck', 0) * smooth(.74, .90, T) * (1 - smooth(1.02, 1.12, T))
    lift = g.get('second', .045) * smooth(.80, .95, T) * (1 - smooth(1.02, 1.2, T)) + .004 * smooth(.3, .5, T) + .010 * (under_ > 0)
    drift = lambda t, w: .05 * np.sin(2 * np.pi * 1.1 * t + .7) * np.sin(np.pi * w) + .025 * np.sin(2 * np.pi * 2.3 * t + 4.1 * w + 2)
    for i in range(n):
        a, b = U[i], B[i]; e = b - a; wide = np.linalg.norm(e); e = e / wide; out = np.array([a[0] + b[0], 0, a[2] + b[2]]) / 2; out /= np.linalg.norm(out) + 1e-9
        k = smooth(1.30, 1.47, (a[1] + b[1]) / 2) * (1 - smooth(.06, .16, abs(T[i]) * F1 if T[i] < 0 else max(0, T[i] - 1) * F2 if T[i] > 1 else 0)); N = out * (1 - k) + np.array([0, 1, 0]) * k
        if T[i] < 0 or T[i] > 1: N = N * k + np.array([0, 0, 1. if T[i] < 0 else -1.]) * (1 - k)
        N -= e * (N @ e); N /= np.linalg.norm(N); f = flap[i] + under_[i]; h = H - f; amp = meander(h / wide); waves = g['folds'] + (g['pleats'] - g['folds']) * max(1 - smooth(.04, .24, T[i]), smooth(.58, .90, T[i]) * (1 - smooth(1.05, 1.3, T[i]))); ph = 2 * np.pi * (waves * (w_ / h) + drift(T[i], w_ / h))
        few = g.get('deep_few', 0) * smooth(.06, .28, T[i]) * (1 - smooth(.62, .84, T[i])); ph = ph + few * np.sin(ph * .5 + .6 + 2.2 * T[i]); amp = amp * (1 + .30 * few * np.sin(ph * .41 + 1.1 + 2.6 * T[i]))
        th = amp * np.sin(ph + .9 * np.sin(ph * .5 + .6) * (amp < 1)); th[w_ > h] = 0; c1 = np.cumsum(np.cos(th)) * (w_[1]); c2 = np.cumsum(np.sin(th)) * w_[1]; end = np.searchsorted(w_, h) - 1; c1 *= wide / c1[end] if c1[end] > 0 else 1; c2 -= (c2[:end].min() + 0)
        # From the upper edge downwards; the flap is turned out over it.
        dist = H - v; inner = np.clip(dist - f, 0, h); cx, cy = np.interp(inner, w_, c1), np.interp(inner, w_, c2); p = a + cx[:, None] * e + (cy + lift[i])[:, None] * N
        # Over the shoulder the line is bent: up over the point of the shoulder, then down the arm.
        p += (4 * (cx / wide) * (1 - cx / wide) * k * g.get('hump', .055))[:, None] * np.array([.8, .7, 0])
        if f > 0:
            m = dist < f; back = f - dist[m]; side = 1 if flap[i] > 0 else -.7; p[m] = a + back[:, None] * e + (lift[i] + side * .012 * np.minimum(1, back / .015) + cy[0] + np.interp(back, w_, c2))[:, None] * N
        if 0 < T[i] < 1:
            r = np.hypot(p[:, 0], p[:, 2]); need = rho(p[:, 1], np.arctan2(p[:, 0], p[:, 2])) + (cy + lift[i]) + .004; m = (r < need) & (p[:, 1] < 1.36); kx = np.where(m, need / np.maximum(r, 1e-6), 1); p[:, 0] *= kx; p[:, 2] *= kx
        # It passes between his left forearm and his body, never over the forearm: that one lies free and holds the front of it.
        if not held and (T[i] < 0 or .5 < T[i] < 1):
            along_ = np.clip((p[:, 2] - elbow[2]) / (palm[2] - elbow[2]), 0, 1.5)[:, None]; near_ = elbow + (palm - elbow) * along_; dy = p[:, 1] - near_[:, 1]
            most = near_[:, 0] - .062 + .30 * smooth(.05, .24, dy) + .10 * smooth(.05, .20, -dy); m = p[:, 2] > elbow[2] - .02; p[:, 0] = np.where(m, np.minimum(p[:, 0], most), p[:, 0])
        X[i] = p
    from scipy.ndimage import gaussian_filter1d
    X = gaussian_filter1d(X, 1.6, axis=0)
    # Each thread takes its own length: laid from the first shoulder both ways.
    P = np.zeros((R, C, 3)); zero = np.argmin(np.abs(T)); ends = np.zeros((R, 2))
    for j in range(R):
        # Laid out with less cloth between the two shoulders than its way is long, it draws itself up as it settles.
        steps = np.linalg.norm(np.diff(X[:, j], axis=0), axis=1); steps[(T[1:] > 0) & (T[1:] <= 1)] *= np.interp(v[j] / H, [0, .5, 1], g.get('tight', (1, 1, 1))); run = np.r_[0, np.cumsum(steps)]; at = s - (g['front'] / TALL + g.get('skew', 0) * (1 - v[j] / H)) + run[zero]
        for k in range(3): P[j, :, k] = np.interp(at, run, X[:, j, k])
        over_ = np.maximum(at - run[-1], 0) - np.maximum(-at, 0); P[j, :, 1] -= np.abs(over_); ends[j] = run[np.argmin(np.abs(T - 1))] - run[zero], 0
    if g.get('look'): print([round(float(np.linalg.norm(np.diff(X[(T >= p_) & (T <= q_), j], axis=0), axis=1).sum()), 2) for j in (0, R // 2, R - 1) for p_, q_ in ((0, .5), (.5, 1))])
    print('  threads round him: upper %.2f, middle %.2f, lower %.2f m' % (ends[-1, 0], ends[R // 2, 0], ends[0, 0]), 'corner heights', P[[0, 0, -1, -1], [0, -1, 0, -1], 1].round(2))
    P[..., 1] = np.maximum(P[..., 1], .01); pat = Pattern(); rad = np.full((R, C), g.get('thick', .4 * d)); near = np.zeros((R, C))
    a = g['front'] / TALL + g.get('skew', 0) * (1 - v / H); c = a + ends[:, 0]
    for j in range(R): near[j] = np.maximum(np.exp(-((s - a[j]) / .12) ** 2), np.exp(-((s - c[j]) / .12) ** 2))
    rad *= 1 - .62 * near; idx = pat.sheet(P, s, v, rad, bend=g['bend'], shear=g['shear'])
    # Held on the shoulder while it falls; then only a little, as wool holds on wool.
    for j in range(0, R, 2):
        for x, off, hold in ((a[j], 9e9, .10), (c[j], 9e9, .06)):
            k = int(np.clip(round(x / d), 0, C - 1)); pat.pin([idx[j, k]], [P[j, k]], body, on=0., off=off, hold=hold, ban=('Finger', 'Hand', 'Forearm', 'Head', 'Neck'))
    if g.get('keep'):
        # Laid as the owner's picture shows it, then held there so softly that a thread sags a finger's breadth under its own weight: gravity
        # rounds the folds and draws the ends down, and the wide sweep before the breast does not slide together into crumbs.
        inside = lambda j: (s > a[j] - .05) & (s < c[j] + .40)
        at_ = [(j, k) for j in range(R) for k in np.where(inside(j))[0][j % 2::2]]; spots = np.array([P[j, k] for j, k in at_]); wj, ww = body.weights_at(spots, k=4, ban=('Finger', 'Hand', 'Forearm', 'Head', 'Neck', 'Arm', 'Thigh', 'Calf', 'Foot'))
        for (j, k), p_, w1, w2 in zip(at_, spots, wj, ww): pat.pins.append((int(idx[j, k]), p_, w1, w2, 0., 9e9, g['keep'] / (3 if p_[1] < .9 else 1) * (1 - .95 * smooth(0, .40, s[k] - c[j]))))
    pat.web = web; pat.swell = swell; pat.info = dict(rows=R, cols=C, step=d, kind='rectangle', stance=g.get('pose', 'carry'), a=a.tolist(), c=c.tolist())
    def script(t):
        # The first end hangs between his breast and the forearm, which is there from the start.
        if held: t.hold('wrapGathered', 2.6, 2.2); t.move('unwrapGathered', 1.0, 1.5); t.hold('gather', 1.6, 1.6)
        elif g.get('under'): t.hold('wrap', 2.6, 2.2); t.move('unwrap', 1.0, 1.5); t.hold('carry', 1.6, 1.6)
        else: t.hold('open', 1.5, 2.2); t.move('lift', 1.1, 1.5); t.move('unwrap', 1.0, 1.5); t.hold('carry', 1.6, 1.6)
        t.hold(g.get('pose', 'carry'), .8, 6.)
    pat.script = script; return pat


def drawn(body, g):
    """The mantle as he wears it for show, line by line: hero_mantle.py."""
    row = body.row('idle')
    return hero_mantle.pattern(body, g, (over, normals, shell_of, tunic_hull, upper), Pattern, (tunic_hull(body, g['on'], row)[0], over(body, g['on'], row)))


def weld(pat):
    """Points that are sewn together become one."""
    same = pat.same if hasattr(pat, 'same') else np.arange(pat.n)
    keep = np.unique(same); new = np.full(pat.n, -1); new[keep] = np.arange(len(keep)); to = new[same]
    P = np.concatenate(pat.pos); sum_ = np.zeros((len(keep), 3)); n = np.zeros(len(keep)); np.add.at(sum_, to, P); np.add.at(n, to, 1)
    return keep, to, sum_ / n[:, None]


GARMENTS = {
    # t-sack: two widths of 97 x 108, coarse undyed wool, 420 g/m2; bends in wide folds.
    'sack': dict(make=panels, step=.0088, wide=.97, long=1.095, over=(.035, 80, 3.1, 4.3), below=.565, belt=1.052, neck=.31, corner=.112, sink=.052, drawn=99., arm=.195, folds=4, deep=.034, uneven=.75, gather_seam=(.13, .62), bend=9e-6, bend_u=1.2e-5, shear=4e-6, weight=.42, friction=.5, seed=7, hung=.0085),
    # m-madder: 350 x 80, 360 g/m2, worn over the cream tunic. The owner's picture asks for this size (the sheet has 290 x 115): seen from the
    # hip to the knee it is one broad cloth with a few curves, and its two ends still reach the forearm and the hollow of the knee.
    'madder': dict(make=mantle, on='cream', ways=['gathered', 'girt'], knot=4, step=.0125, long=3.74, high=.76, front=.80, skew=-.46, arm=(1.38, 1.40), wide=(.262, .285), neckside=.090, spread=(-.01, .03), first=-.03, deep_few=1.1, before=.14, inner=.07, under=True, hump=.0,
                   edge=dict(back=([(0, 290, 1.06), (.2, 262, 1.035), (.45, 215, 1.13), (.7, 180, 1.275)], [(0, 300, .47), (.25, 262, .50), (.5, 185, .60), (.7, 142, .76), (.85, 122, 1.02)]),
                             front=([(0, 290, 1.06), (.22, 320, 1.075), (.40, 338, 1.105), (.60, 360, 1.235), (.78, 378, 1.345)], [(0, 300, .47), (.25, 330, .50), (.5, 362, .61), (.7, 388, .75), (.85, 402, 1.02)])),
                   folds=4.3, pleats=6.0, first_thick=.040, flap=.066, tuck=.08, second=.022, keep=.005, tight=(1.0, 1.0, 1.0), to=(402, 404), **{'from': (135, 118)}, bend=3e-6, shear=1e-3, weight=.36, friction=.6, seed=3,
                   plan=hero_mantle.PICTURE, marks=dict(a=(.40, .86), c=(3.06, 3.10))),
    # t-cream: two widths of 78 x 100, 250 g/m2.
    'cream': dict(make=panels, step=.0080, wide=.78, long=1.027, over=(.030, 80, 3.1, 4.3), below=.532, belt=1.070, neck=.235, corner=.103, sink=.042, drawn=99., arm=.185, folds=5, deep=.014, uneven=.6, bend=2.2e-5, bend_u=2.6e-5, shear=5e-6, weight=.25, friction=.45, seed=12),
}
# The mantle worn other ways: the same cloth.
# For running he gathers the front up under the breast, where his left hand holds it: its lower edge then lies over the hip and clear of both thighs.
GARMENTS['madder']['make'] = drawn
GARMENTS['madder-gathered'] = dict(GARMENTS['madder'], pose='gather', plan=hero_mantle.RUN, deep=.8)
GARMENTS['madder-girt'] = dict(GARMENTS['madder'], make=girdle, worn='girt', turn=(.62, 2.52, .42), roll=.052, at=.985, twist=5.5)


def simulate(name, film=False, tag=''):
    g = GARMENTS[name]; body = Body(); pat = g['make'](body, g); t = Timeline(body); pat.script(t)
    keep, to, P = weld(pat); uv = np.concatenate(pat.uv)[keep]
    con, rest, comp, order = (np.concatenate(a) for a in (pat.con, pat.rest, pat.comp, pat.order))
    o = np.argsort(order, kind='stable'); con = to[con[o]]; rest, comp = rest[o], comp[o]
    a, b = np.sort(con, 1).T; _, first = np.unique(a.astype(np.int64) * len(P) + b + (comp < 1e-6) * int(1e12), return_index=True); first.sort(); con, rest, comp = con[first], rest[first], comp[first]
    ok = con[:, 0] != con[:, 1]; con, rest, comp = con[ok], rest[ok], comp[ok]
    t.snap('stand')
    if film:
        at = list(range(0, len(t.keep), 15)) + [len(t.keep) - 1]; t.keep = [at.index(q) if q in at else -1 for q in range(len(t.keep))]
        t.names = {'film': [(i, t.A[q], t.B[q], t.k[q]) for i, q in enumerate(at)]}
    arrays = dict(pos=P, cloth=uv, w=(np.concatenate([pat.heavy]) if hasattr(pat, 'heavy') else np.ones(pat.n))[keep], rad=np.concatenate(pat.rad)[keep], con=con, rest=rest, comp=comp, tri=to[np.concatenate(pat.tri)],
                  bodyRest=body.P, bodyNormal=body.N, bodyJoint=body.bi, bodyWeight=body.bw, bodyTri=body.T, pose=body.M, joints=np.array([float(body.J)]),
                  rowA=np.array(t.A), rowB=np.array(t.B), blend=np.array(t.k, float), calm=np.array(t.calm, float), wind=np.array(t.wind, float), keep=np.array(t.keep), state=np.array(t.state),
                  substeps=np.array([float(g.get('substeps', 20))]), weight=np.array([g['weight']]), gap=np.array([g.get('gap', .004)]), friction=np.array([g['friction']]), rub=np.array([g.get('rub', .06)]), cling=np.array([g.get('cling', .02)]))
    if pat.pins:
        h = pat.pins; arrays |= dict(pin=to[[q[0] for q in h]], pinRest=np.array([q[1] for q in h]), pinJoint=np.array([q[2] for q in h]), pinWeight=np.array([q[3] for q in h]), pinOn=np.array([q[4] for q in h], float), pinOff=np.array([q[5] for q in h], float), pinHold=np.array([q[6] for q in h], float))
    if pat.tethers:
        q = np.array([x[:2] for x in pat.tethers]); arrays |= dict(tether=to[q], tetherLength=np.array([x[2] for x in pat.tethers]))
    if pat.belt:
        ids = np.unique(to[[b[0] for b in pat.belt]]); yb = pat.belt[0][1]
        j, w = body.weights_at(np.array([[0, yb, .08]]), k=8, ban=('Arm', 'Hand', 'Finger', 'Thigh', 'Forearm'))
        arrays |= dict(belt=ids, beltY=np.array([yb]), beltJoint=np.repeat(j, len(ids), 0), beltWeight=np.repeat(w, len(ids), 0), tieFrom=np.array([.15]), tieTo=np.array([1.2]), snug=np.array([g.get('snug', .010)]))
        if hasattr(pat, 'turn'):
            # Where each thread of the gathers belongs when they lie evenly along the skin of the waist. 0 is his front.
            from scipy.spatial import ConvexHull
            q = body.posed(body.row('idle')); q = q[(np.abs(q[:, 1] - yb) < .02) & (np.abs(q[:, 0]) < .2)][:, [0, 2]] - [0, .012]; q = q[ConvexHull(q).vertices]
            a = np.unwrap(np.arctan2(q[:, 0], q[:, 1])); e = np.linalg.norm(np.diff(np.r_[q, q[:1]], axis=0), axis=1); run = np.r_[0, np.cumsum(e)]; a = np.r_[a, a[0] + np.sign(a[-1] - a[0]) * 2 * np.pi]
            if a[-1] < a[0]:
                a, run = a[::-1], run[-1] - run[::-1]
            back = {int(to[i]): s_ for i, s_ in pat.turn.items()}
            # x + half runs from his right (-x) over the front to his left.
            zero = np.interp(0, a, run) if a[0] <= 0 <= a[-1] else np.interp(2 * np.pi * np.ceil(a[0] / 2 / np.pi), a, run)
            f_ = np.array([back[int(i)] / pat.round - .25 for i in ids]) * run[-1] + zero
            arrays |= dict(beltTurn=np.interp(np.mod(f_ - run[0], run[-1]) + run[0], run, a))
            if g.get('over'):
                # The belt tied, he pulls the wool in front out over it, all along alike, and lets go: left to itself it hung over the belt at
                # his sides, but in front it stood above it, crumpled double beside the right hip.
                drop, wide, on, off = g['over']; C, low, d = pat.info['cols'], pat.info['below'], pat.info['step']; n0 = len(pat.hands); spots, dirs = [], []; ring = np.arctan2(q[:, 0], q[:, 1]); far = np.hypot(q[:, 0], q[:, 1])
                at = dict(zip(ids.tolist(), arrays['beltTurn']))
                for c in range(2, C - 2, 2):
                    t_ = (at[int(to[low * C + c])] + np.pi) % (2 * np.pi) - np.pi
                    if abs(t_) > np.radians(wide): continue
                    u_ = np.array([np.sin(t_), np.cos(t_)]); m_ = u_ * np.interp(t_, ring, far, period=2 * np.pi)
                    pat.hands.append((int((low + round((drop + .008) / d)) * C + c), None, n0 + len(spots), on, off)); spots.append([m_[0], yb, m_[1] + .012]); dirs.append(u_)
                spots, dirs = np.array(spots), np.array(dirs)
                def comb(t):
                    k = np.clip((t - on) / (off - on - .1), 0, 1); out_ = np.interp(k, [0, .4, 1], [.046, .052, .017]); y_ = np.interp(k, [0, .4, 1], [.030, -.4 * drop, -drop])
                    return np.c_[spots[:, 0] + dirs[:, 0] * out_, spots[:, 1] + y_, spots[:, 2] + dirs[:, 1] * out_]
                pat.comb = (n0, comb)
    if getattr(pat, 'hands', None):
        F, K = len(t.A), pat.hands; n0, comb = getattr(pat, 'comb', (len(K), None)); path = np.stack([K[0][1](f / 60)[[h[2] for h in K[:n0]]] for f in range(F)])
        if comb: path = np.concatenate([path, np.stack([comb(f / 60) for f in range(F)])], 1)
        arrays |= dict(hand=to[[h[0] for h in K]], handPath=path, handOn=np.array([h[3] for h in K], float), handOff=np.array([h[4] for h in K], float))
    if getattr(pat, 'latches', None):
        ids = np.array([h[0] for h in pat.latches]); j, w = body.weights_at(np.array([h[3] for h in pat.latches]), k=6, ban=('Forearm', 'Hand', 'Finger', 'Thigh', 'Head'))
        arrays |= dict(latch=to[ids], latchJoint=j, latchWeight=w, latchOn=np.array([h[1] for h in pat.latches], float), latchHold=np.array([h[2] for h in pat.latches], float))
    x, y = body.P[:, 0], body.P[:, 1]
    arrays['swell'] = np.zeros(len(body.P)) + (pat.swell if hasattr(pat, 'swell') else 0)
    if hasattr(pat, 'web'): arrays |= pat.web
    out = W + name + tag; write(out + '.in', arrays); began = time.time()
    print(name, len(P), 'points', len(rest), 'links', len(t.A) / 60, 'seconds', flush=True)
    with open(out + '.log', 'w') as log:
        subprocess.run(['taskpolicy', '-a', W + 'loom', out + '.in', out + '.raw'], check=True, stdout=log)
    print(open(out + '.log').read()[-420:], round(time.time() - began), 's')
    F = np.fromfile(out + '.raw', '<f4').reshape(-1, len(P), 3); F = np.stack([pat.after(f) for f in F]) if hasattr(pat, 'after') else F; os.remove(out + '.raw'); os.remove(out + '.in')
    rows = [r for v in t.names.values() for r in v]
    np.savez(out + '.npz', frames=F, uv=np.concatenate(pat.uv), to=to, tri=np.concatenate(pat.tri), rows=np.array([[r[1], r[2], r[3]] for r in rows], float), info=json.dumps(dict(name=name, **pat.info)))


if __name__ == '__main__':
    # TRY='dict(step=.02, high=.9)' with --tag=-a: other numbers for a quick trial, kept beside the real drape.
    for g in GARMENTS.values(): g |= eval(os.environ.get('TRY', '{}'))
    for n in [a for a in sys.argv[1:] if not a.startswith('--')]:
        laid(n) if GARMENTS[n]['make'] is girdle else simulate(n, '--film' in sys.argv, next((a[6:] for a in sys.argv if a.startswith('--tag=')), ''))
