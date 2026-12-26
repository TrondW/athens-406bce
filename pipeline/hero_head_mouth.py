#!/usr/bin/env python3.11
"""The mouth and the closed lids of Lykos' head:   python3.11 pipeline/hero_head_mouth.py [FILE]
Works on generated/people/hero-head.bin after hero_shapes.py --shapes, which calls it at its end; run twice it does nothing the second time.
Number and order of the points and all triangles of the skin and of the near teeth stay, so hair, body and the pictures still fit; the face as one sees it with its mouth shut stays too.
  Lips.   The mesh runs round the mouth in rings of 76 points: outline of the lips 0, line where they meet 10, back of the lips 16, throat 34. As the head came the two lips lay THROUGH each
          other along a flat shelf 5 mm deep: at every sixth place the lower one stood out of the upper by up to half a millimetre and caught the sun, white chips in a closed mouth.
          Now each rolls inwards in one curve, they press into each other by .3 mm along one line from corner to corner, as two cushions do, and part behind it. The same curve is laid through every
          expression, since all that is done is linear; a sneer, a pout, a smile take both lips along at that line and do not open them. test/hero-mouth.test.mjs looks for teeth in a closed mouth.
  Teeth.  The upper row stands 1.3 mm lower, the lower front teeth 1.6 mm higher: the upper ones cover the lower by a third, as they do, and a speaker shows both.
  Tongue. A new one on the old points: broad behind, a groove along the middle, a rounded tip that lies behind the lower teeth. It sinks less than the jaw.
  Lids.   Shut, the upper edge follows the lower one from corner to corner and covers it by .3 mm. As they came the last 3.5 mm on both sides stayed open.
New in the file: the loops lidWetL and lidWetR, the inner edge of the lids; `rim`, 150 on the edge of the lids and 255 behind it; `mouth`, a number for each point: skin 0 outside, then deeper and deeper to 255 in the throat; teeth 255, their gums 0."""
import json, os, struct, sys
import numpy as np
import scipy.sparse as sp
import scipy.sparse.csgraph as cg
from scipy.ndimage import gaussian_filter1d, gaussian_filter
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
np.seterr(all='ignore')
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); BIN = os.path.join(os.path.dirname(HERE), 'generated/people/hero-head.bin'); STAGE = 'mouth-1'
KIND = dict(i1='i1', u1='u1', u2='<u2', i2='<i2', u4='<u4', f4='<f4')
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Head:
    def __init__(s, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; s.m = json.loads(b[4:4 + n]); s.a = {k: np.frombuffer(b, KIND[t], c, 4 + n + at).copy() for k, (at, c, t) in s.m['arrays'].items()}; m, a = s.m, s.a
        s.O = np.array(m['origin']); s.P = (a['position'].reshape(-1, 3) / 32767. * m['scale']['position'] + s.O) * 1e3; s.N = a['normal'].reshape(-1, 3) / 32767.; s.n = len(s.P)
        s.part = {(t['name'], p['name']): a['index'][p['start']:p['start'] + p['count']].reshape(-1, 3).astype(int) for t in m['tiers'] for p in t['parts']}; s.D, s.R, s.rows = {}, {}, {}
        for q in m['shapes']:
            r = slice(q['start'], q['start'] + q['count']); i = a['dAt'][r].astype(int); d = np.zeros((s.n, 3)); e = np.zeros((s.n, 3)); d[i] = a['dPos'].reshape(-1, 3)[r] / 32767. * m['scale']['shapes'][q['name']] * 1e3; e[i] = a['dNor'].reshape(-1, 3)[r] / 32767. * 2; s.D[q['name']] = d; s.R[q['name']] = e; s.rows[q['name']] = i
        # one number for the points that the flat layout cuts in two
        first = {}; s.w = np.arange(s.n); used = np.unique(np.concatenate([s.part['near', k].ravel() for k in ('skin', 'teeth', 'tongue')])); key = np.c_[a['position'].reshape(-1, 3), np.zeros(s.n, int)]
        for j, k in enumerate(('skin', 'teeth', 'tongue')): key[np.unique(s.part['near', k]), 3] = j
        for i in used: s.w[i] = first.setdefault(tuple(key[i]), i)
    def normals(s, P):
        out = np.zeros_like(P)
        for k in ('skin', 'teeth', 'tongue'):
            t = s.w[s.part['near', k]]; p = P[t]; f = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
            for c in range(3): np.add.at(out, t[:, c], f)
        out = out[s.w]; return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)

def rings(h):
    """35 rings of 76 points, from the outline of the lips to the throat; the net was made of quads, each two triangles that follow one another"""
    t = h.w[h.part['near', 'skin']]; nb = {}; at = {}; quads = []
    for a, b in zip(t[0::2].tolist(), t[1::2].tolist()):
        o = [i for i in b if i not in a]
        if not o: continue
        k = next(k for k in range(3) if a[k] in b and a[(k + 1) % 3] in b); quads.append((a[k], o[0], a[(k + 1) % 3], a[(k + 2) % 3]))
    for f, q in enumerate(quads):
        for k in range(4): nb.setdefault(q[k], set()).add(q[(k + 1) % 4]); nb.setdefault(q[(k + 1) % 4], set()).add(q[k]); at.setdefault(q[k], []).append(f)
    def loop(a, b):
        l = [a, b]
        while len(l) < 200:
            f = [set(quads[f]) for f in at[l[-1]] if l[-2] not in quads[f]]; c = (f[0] & f[1]) - {l[-1]} if len(f) == 2 else ()
            if len(c) != 1: return []
            c = c.pop()
            if c == l[0]: return l
            l.append(c)
        return []
    ring = lambda i: next(l for l in (loop(i, b) for b in sorted(nb[i])) if len(l) == 76)
    L = h.m['loops']; out = ring(h.w[L['lipUpL'][1]]); seam = h.P[ring(h.w[L['lipsUpperL'][1]])]; seen = set(out); G = [out]; G.append([min((j for j in nb[i] if j not in seen), key=lambda j: np.linalg.norm(seam - h.P[j], axis=1).min()) for i in out])
    while len(G) < 35: seen |= set(G[-1]); c = [[j for j in nb[i] if j not in seen] for i in G[-1]]; assert all(len(k) == 1 for k in c); G.append([k[0] for k in c])
    G = np.array(G); assert G.shape == (35, 76) and len(np.unique(G)) == G.size
    if h.P[G[0]][np.argmax(h.P[G[0], 0]), 0] < 0: G = G[:, ::-1]
    return G

round_ = lambda F, s: gaussian_filter1d(F, s, axis=0, mode='wrap')
def rolled(F, corner):
    """F: 35 x 76 x 3, places or ways; corner: 1 at the columns of the two corners. Linear, so it is right for every mixture of expressions"""
    F = F.copy(); a = F.copy(); c = .85 * corner[:, None]
    for r in range(2, 10): F[r] = a[r] + (a[1] + (a[13] - a[1]) * (r - 1) / 12 - a[r]) * c  # there the net lay in small folds
    for r in (8, 9): F[r] = round_(.5 * F[r] + .25 * (F[r - 1] + F[r + 1]), .8)
    wide = corner[:, None]
    for r in range(4, 10): F[r] += (round_(F[r], 1.6) - F[r]) * np.minimum(1, 1.3 * round_(wide, 1.)) * smooth(3, 7, r)
    S, B, B2, A = round_(a[10], 1.2), round_(a[16], 2.5), round_(a[19], 2.5), round_(F[6], 1.); t0, t1 = 1.0 * (S - A) + .5 * (B - S), 1.0 * (B2 - B) + .3 * (B - S); S = S + (round_(a[10], 2.) - S) * wide; F[10] = S
    for r in range(11, 17): t = (r - 10) / 6; F[r] = (2 * t ** 3 - 3 * t * t + 1) * S + (t ** 3 - 2 * t * t + t) * t0 + (3 * t * t - 2 * t ** 3) * B + (t ** 3 - t * t) * t1
    for r in range(17, 25): F[r] = round_(a[r], 2.5)
    # the two corners close like a film of soap between the lips
    k = np.arange(35); film = (np.clip(1.4 * round_(corner, 1.2), 0, 1) * (smooth(4, 7, k) * smooth(22, 16, k))[:, None])[..., None]
    for _ in range(24): near = np.zeros_like(F); near[1:-1] = (F[2:] + F[:-2] + np.roll(F, 1, 1)[1:-1] + np.roll(F, -1, 1)[1:-1]) / 4; F += .8 * film * (near - F)
    return F

def lips(h, G):
    P0 = h.P[G]; low = h.a['jaw'][G[10]] / 255.; s = 1 - 2 * round_(low, 1.); w = smooth(.25, .85, np.abs(s)); corner = 1 - w; s = np.sign(s); P = rolled(P0, corner); base = P.copy()
    # the line where they meet: one height for both, and how far forward the edge of the upper lip stands there
    X = np.linspace(-24.5, 24.5, 99); line = []
    for g in (s > 0, s < 0): q = P[10][g]; o = np.argsort(q[:, 0]); line.append(np.c_[np.interp(X, q[o, 0], q[o, 1]), np.interp(X, q[o, 0], q[o, 2])])
    high, fore = (gaussian_filter1d(k, 5, mode='nearest') for k in ((line[0][:, 0] + line[1][:, 0]) / 2, line[0][:, 1]))
    for r in range(7, 17):
        q = P[r]; y, d = np.interp(q[:, 0], X, high), np.interp(q[:, 0], X, fore) - q[:, 2]; away = -.12 + np.where(d < 0, np.minimum(-.10 * d, .08), .20 * np.maximum(0, d - .3) ** 1.5)  # before and behind that line they part
        q[:, 1] += w * smooth(6, 9, r) * np.where(s > 0, np.maximum(0, y + away - q[:, 1]), np.minimum(0, y - away - q[:, 1]))
    for r in range(7, 25): P[r] = base[r] + round_(P[r] - base[r], .7)
    # Two cushions, pressed into each other by .3 mm all along (.15 at the corners): lips that only touch show teeth through a slit as soon as he breathes
    k = np.arange(76); c1, c2 = sorted((P[10][:, 0].argmax(), P[10][:, 0].argmin())); arc = (k >= c1) & (k < c2); up = arc if P[10][arc, 1].mean() > P[10][~arc, 1].mean() else ~arc  # by place: at the corners the jaw takes little of either lip
    ends = P[10][:, 0].min(), P[10][:, 0].max(); X2 = np.linspace(*ends, 107); share = np.interp(np.arange(35), [6, 8, 9, 14, 16, 18], [0, .7, 1, 1, .5, 0])[:, None]; want = np.interp(X2, [ends[0], ends[0] + 6, ends[1] - 6, ends[1]], [.12, .30, .30, .12])
    for turn in range(8):
        edge = []
        for g, pick in ((up, np.minimum), (~up, np.maximum)):
            v = None
            for r in range(6, 15): q = P[r][g]; o = np.argsort(q[:, 0]); y = np.interp(X2, q[o, 0], q[o, 1]); v = y if v is None else pick(v, y)
            edge.append(v)
        if turn in (0, 7): print('lips stand apart at most', (edge[0] - edge[1]).max().round(2), 'mm')
        press = gaussian_filter1d(np.clip(edge[0] - edge[1] + want, 0, .8), 1.5, mode='nearest'); P[:, :, 1] -= share * round_(np.where(up, 1, -1) * .6 * np.interp(P[10][:, 0], X2, press), .7)
    new = {k: rolled(d[G], corner) for k, d in h.D.items()}
    # in what does not part the lips both go the same way along that line
    for k in new:
        if not k.startswith(('mouthSmile', 'mouthFrown', 'mouthDimple', 'mouthStretch', 'mouthLeft', 'mouthRight', 'mouthPucker', 'mouthPress', 'cheekPuff', 'noseSneer', 'jawForward')): continue
        d = new[k]; x = P[10][:, 0]; m = []
        for g in (s > 0, s < 0): o = np.argsort(x[g]); m.append(np.stack([np.interp(X, x[g][o], d[10][g][o, c]) for c in range(3)], 1))
        m = gaussian_filter1d((m[0] + m[1]) / 2, 1, axis=0, mode='nearest'); diff = (np.stack([np.interp(x, X, m[:, c]) for c in range(3)], 1) - d[10]) * w[:, None]
        for r in range(6, 16): d[r] += diff * (smooth(5, 10, r) if r < 10 else 1 - smooth(10, 16, r))
    h.touch(G, P, new)
    # how open it lies, shut; and how deep in the mouth
    o, l = h.a['open'].astype(float), h.a['lip'].astype(float); O_ = gaussian_filter(o[G], (1.2, 1.5), mode=('nearest', 'wrap')); k = np.arange(35)[:, None]; line_ = np.interp(k, [6, 8, 9, 10, 11, 12], [1, .80, .50, .16, .03, 0]); below = np.interp(k, [5, 6, 7, 8, 9, 10], [1, .78, .46, .20, .05, 0]); share = gaussian_filter1d(h.a['jaw'][G[10]] / 255., 1, mode='wrap'); line_ = line_ + (below - line_) * share  # the crest of the lower lip lies in the seam: left open, it was a pale hair in a grazing sun
    O_ = np.where(k < 3, o[G], O_ * line_)
    for name, v in (('open', O_), ('lip', np.where((k > 1) & (k < 15), np.maximum(l[G], 255 * smooth(.5, 3, k)), np.where(k >= 15, 0, l[G])))): full = h.a[name].astype(float); full[G] = v; h.a[name] = np.round(np.clip(np.where(h.inner(G), full[h.w], h.a[name]), 0, 255)).astype('u1')
    depth = np.zeros(h.n); depth[G] = np.interp(k, [8.5, 10, 12, 14, 24, 34], [0, 40, 110, 170, 225, 255]); depth = np.where(h.inner(G), depth[h.w], 0); inside = np.unique(h.part['near', 'skin']); deep = inside[(h.a['uv'].reshape(-1, 2)[inside, 1] <= .182 * 65535) & (depth[inside] == 0)]; depth[deep] = 255; h.a['mouth'] = np.round(depth).astype('u1')

def touch(h, G, P, new):
    full = h.P.copy(); full[G] = P; h.P = np.where(h.inner(G)[:, None], full[h.w], h.P)
    for k, d in new.items(): f = h.D[k].copy(); f[G] = d; h.D[k] = np.where(h.inner(G)[:, None], f[h.w], h.D[k])
    h.moved |= h.inner(G)
def inner(h, G): m = np.zeros(h.n, bool); m[G] = True; return m[h.w]
Head.touch, Head.inner = touch, inner

JAW = 13.  # degrees
def turned(h, p, share=1.):
    """How the lower jaw goes, wide open. It turns and slides forward in its joint, as a jaw does: turned alone (17 degrees, as it came) the row went 17 mm back and the lip only 2, a hollow a finger wide between them.
    The front teeth stay 1.5 mm further behind the lip than at rest and sink 3 mm less than it, so that a speaker shows them."""
    c = np.array(h.m['jaw']['pivot']) * 1e3; a = np.radians(JAW); go = lambda q: np.c_[q[:, 0], q[:, 1] * np.cos(a) - q[:, 2] * np.sin(a), q[:, 1] * np.sin(a) + q[:, 2] * np.cos(a)] - q
    return (go(p - c) + h.slide) * np.reshape(share, (-1, 1))
def slide(h, G):
    c = np.array(h.m['jaw']['pivot']) * 1e3; k = G[16][np.argmin(np.abs(h.P[G[16], 0]) + 50 * (h.a['jaw'][G[16]] < 200))]; h.slide = np.zeros(3); front = np.array([[0., 1607., 107.]]); want = h.D['jawOpen'][k] + [0, 3., -1.5]; h.slide = np.array([0, *(want - turned(h, front)[0])[1:]]); print('the jaw slides', h.slide.round(1))

def teeth(h):
    i = np.unique(h.part['near', 'teeth']); t = h.w[h.part['near', 'teeth']]; k, l = cg.connected_components(sp.csr_matrix((np.ones(t.size), (t.ravel(), t[:, [1, 2, 0]].ravel())), (h.n, h.n)), directed=False); l = l[h.w]; low = h.a['jaw'][i] > 127
    size = np.bincount(l[np.unique(t)], minlength=k); wide = np.array([np.ptp(h.P[i][l[i] == c, 0]) if (l[i] == c).any() else 0 for c in range(k)]); gum = (wide > 13)[l[i]]  # a tooth is not wider than that
    p = h.P[i]; dy = np.where(low, 1.6 * smooth(84, 99, p[:, 2]), -1.3); h.P[i, 1] += dy; h.D['jawOpen'][i] = turned(h, h.P[i]) * low[:, None]; h.moved[i] = True; h.a['mouth'][i] = np.where(gum, 0, 255); h.fresh[i] = 1
    # between two teeth and at the gum it is darker: how far a point stands back behind the bow of the crowns
    o = .10 + .85 * smooth(72, 112, p[:, 2]); 
    for c in np.unique(l[i][~gum]):
        m = l[i] == c; q = h.P[i][m]; mid = q.mean(0); out = np.array([mid[0], 0, max(6., mid[2] - 62)]); out /= np.linalg.norm(out); side = np.array([out[2], 0, -out[0]]); u = (q - mid) @ side; f = (q - mid) @ out; u = np.abs(u) / max(np.abs(u).max(), 1e-3); v = (q[:, 1] - q[:, 1].min()) / np.ptp(q[:, 1]); v = v if not low[m][0] else 1 - v
        o[m] *= (1 - .62 * smooth(.62, 1., u)) * (1 - .30 * smooth(.55, .95, v)) * (1 - .45 * smooth(0, -2.5, f))
    h.a['open'][i] = np.round(np.clip(o, 0, 1) * 255)
    return i, low, gum

def tongue(h):
    i = np.unique(h.part['near', 'tongue']); A, B = 17, 15; use = i[:A * B]; g = use.reshape(A, B); s = np.linspace(0, 1, A) ** .85; z = np.interp(s, [0, 1], [46., 103.6]); zz = [46, 60, 75, 86, 94, 99, 102, 103.6]
    from scipy.interpolate import PchipInterpolator as Pc
    top, wide, high = Pc(zz, [1612, 1618, 1620.3, 1618.8, 1616.2, 1614.2, 1612.6, 1610.6])(z), Pc(zz, [16, 17.6, 17., 15.4, 13., 10.4, 6.8, .0])(z), Pc(zz, [11, 11.5, 11, 9.5, 7.6, 5.6, 3.4, .0])(z)
    f = np.radians(np.linspace(-128, 128, B)); X = np.zeros((A, B, 3))
    for r in range(A):
        x = wide[r] * np.sign(np.sin(f)) * np.abs(np.sin(f)) ** .95; up = np.abs(np.cos(f)) ** 1.05 * np.sign(np.cos(f)); q = z[r] - 7. * (1 - np.abs(np.cos(f / 1.45))) * smooth(80, 100, z[r])
        X[r] = np.c_[x, top[r] - high[r] * (1 - up) - 1.1 * np.exp(-(x / 2.1) ** 2) * smooth(103, 95, z[r]) + .5 * np.exp(-((np.abs(x) / max(wide[r], 1) - .55) / .22) ** 2) * smooth(103, 95, z[r]), np.full(B, 0) + q]
    h.P[i] = X.reshape(-1, 3)[0]; h.P[g] = X; quads = [(g[r, c], g[r, c + 1], g[r + 1, c + 1], g[r + 1, c]) for r in range(A - 1) for c in range(B - 1)]; t = np.array([k for a, b, c, d in quads for k in ((a, b, c), (a, c, d))])
    n = np.cross(h.P[t[200, 1]] - h.P[t[200, 0]], h.P[t[200, 2]] - h.P[t[200, 0]]); mid = h.P[t[200]].mean(0); t = t if n @ (mid - [0, 1612, mid[2]]) > 0 else t[:, ::-1]
    for k in ('near', 'middle'):
        q = next(p for a in h.m['tiers'] if a['name'] == k for p in a['parts'] if p['name'] == 'tongue'); assert q['count'] == t.size, (q, t.size); h.a['index'][q['start']:q['start'] + q['count']] = t.ravel(); h.part[k, 'tongue'] = t
    h.w[i] = i; h.w[g[-1]] = g[-1, 0]; p = h.P[i]
    for k in h.D:
        d = h.D[k]
        if k == 'jawOpen': d[i] = turned(h, p, .88 + .12 * smooth(80, 101, p[:, 2]))
        elif k == 'tongueOut': u = smooth(60, 103.6, p[:, 2]); d[i] = np.c_[0 * u, -10. * u ** 2 + u, 34. * u]
        elif np.abs(d[i]).max() > 0: d[i] = d[i].mean(0)
    v = h.a['uv'].reshape(-1, 2); v[i] = np.round(v[i].mean(0)); h.a['open'][i] = np.round(255 * (.06 + .40 * smooth(80, 104, p[:, 2]))); h.a['mouth'][i] = 128; h.moved[i] = True; h.fresh[i] = 1

def lids(h):
    t = h.w[h.part['near', 'skin']]; A = sp.csr_matrix((np.ones(t.size * 2), (np.r_[t.ravel(), t[:, [1, 2, 0]].ravel()], np.r_[t[:, [1, 2, 0]].ravel(), t.ravel()])), (h.n, h.n)); A.data[:] = 1
    for side, eye, name in (('L', 0, 'Left'), ('R', 1, 'Right')):
        ring = h.w[np.array(h.m['loops']['lidRing' + side])]; c = np.array(h.m['eyes'][eye]['centre']) * 1e3; D = h.D['eyeBlink' + name]; r0 = h.P[ring] - c; p = r0 + D[ring]; n = len(ring); a, b = np.argmin(r0[:, 0]), np.argmax(r0[:, 0]); one, two = [(a + k) % n for k in range((b - a) % n + 1)], [(a - k) % n for k in range((a - b) % n + 1)]; up, lo = (one, two) if r0[one, 1].mean() > r0[two, 1].mean() else (two, one)
        rad = lambda q: np.linalg.norm(q, axis=1); q = p[lo]; x = q[:, 0]; X = np.linspace(x[0], x[-1], 200); o = np.argsort(x); y = gaussian_filter1d(np.interp(X, x[o], q[o, 1]), 9, mode='nearest'); R = gaussian_filter1d(np.interp(X, x[o], rad(q)[o]), 6, mode='nearest'); f = smooth(0, 2.2, np.minimum(X - X[0], X[-1] - X))
        y = np.interp(X, x[o], q[o, 1]) * (1 - f) + y * f; R = np.interp(X, x[o], rad(q)[o]) * (1 - f) + R * f; w = np.zeros_like(p)
        def put(k, y_, r_): x_ = p[k, 0]; z_ = np.sqrt(np.maximum(r_ ** 2 - x_ ** 2 - y_ ** 2, .01)); w[k] = np.c_[0 * x_, y_ - p[k, 1], z_ - p[k, 2]]
        put(lo[1:-1], np.interp(p[lo[1:-1], 0], X, y), np.interp(p[lo[1:-1], 0], X, R)); k = up[1:-1]; g = np.interp(p[k, 0], X, f); near = np.interp(p[k, 0], X, R) + .45 * g; r_ = rad(p[k]); put(k, np.interp(p[k, 0], X, y) - .30 * g, np.maximum(near, np.where(np.abs(r_ - near) < .5, r_, near)))
        print('lid', side, 'moves at most mm', np.abs(w).max(0).round(2), 'shut gap before', round(max(p[k, 1] - np.interp(p[k, 0], X, y)), 2))
        # the skin round about goes along as a soap film does
        d = cKDTree(h.P[ring]).query(h.P)[0]; zone = np.unique(t); zone = zone[d[zone] < 7.]; at = np.full(h.n, -1); at[zone] = np.arange(len(zone)); L = sp.diags(np.asarray(A[zone].sum(1)).ravel()) - A[zone][:, zone]; free = np.ones(len(zone), bool); free[at[ring]] = False
        full = np.zeros((len(zone), 3)); full[at[ring]] = w; full[free] = splu(L.tocsc()[free][:, free]).solve(-(L.tocsr()[free][:, ~free] @ full[~free])); add = np.zeros((h.n, 3)); add[zone] = full; add = add[h.w]; hit = np.abs(add).max(1) > 1e-3; h.lid |= hit
        h.D['eyeBlink' + name] = D + add; h.D['eyeLookDown' + name] = h.D['eyeLookDown' + name] + .42 * add; h.D['eyeSquint' + name] = h.D['eyeSquint' + name] + .16 * add

def rim(h):
    """The edge of the lids (150) and all that lies behind it (255): shut, light gets there no more"""
    t = h.w[h.part['near', 'skin']]; out = np.zeros(h.n)
    for k in 'LR':
        ring = h.w[np.array(h.m['loops']['lidRing' + k])]; c = np.array(h.m['eyes']['LR'.index(k)]['centre']) * 1e3; far = np.linalg.norm(h.P - c, axis=1); wall = np.zeros(h.n, bool); wall[ring] = True; sea = np.zeros(h.n, bool); near = np.zeros(h.n, bool); near[np.unique(t)] = True
        sea[near & ~wall & (far < 13.)] = True
        for _ in range(12): grow = sea[t].any(1); new = np.zeros(h.n, bool); new[t[grow]] = True; new &= ~wall; sea, old_ = sea | new, sea.sum()
        assert sea.sum() < 1500, sea.sum(); out[sea] = 255; out[ring] = 150
        # one step inwards along the net lies the inner edge, two tenths of a millimetre from the ball: there the white ends and the tears stand
        step = {}; wet = []
        for a, b in zip(t[0::2].tolist(), t[1::2].tolist()):
            o = [i for i in b if i not in a]
            if not o: continue
            m = next(m for m in range(3) if a[m] in b and a[(m + 1) % 3] in b); r = (a[m], o[0], a[(m + 1) % 3], a[(m + 2) % 3])
            for m in range(4): step.setdefault(r[m], set()).add(r[(m + 1) % 4]); step.setdefault(r[(m + 1) % 4], set()).add(r[m])
        for i in ring: wet.append(min((j for j in step[i] if sea[j]), key=lambda j: np.linalg.norm(h.P[j] - h.P[i])))
        gap = np.abs(far[wet] - h.m['eyes']['LR'.index(k)]['r'] * 1e3); print('inner edge of lid', k, 'to the ball, mm: half', gap[np.argsort(gap)[len(gap) // 2]].round(2), 'worst', gap.max().round(2)); h.m['loops']['lidWet' + k] = [int(i) for i in wet]
    h.a['rim'] = out[h.w].astype('u1')

def far_teeth(h, n):
    """The teeth of the version drawn from two metres on. Its own points lack the biting edges, so they were stumps and notches; behind the lip one hardly saw it.
    It draws the near ones instead, as far as they look outwards or up and down. Their points stand in one run at the end of the list, `beyond` (hero-head-data.js moves and sends them too)."""
    F = h.part['near', 'teeth']; X = h.P[F]; c = X.mean(1); u = np.cross(X[:, 1] - X[:, 0], X[:, 2] - X[:, 0]); u /= np.maximum(np.linalg.norm(u, axis=1, keepdims=True), 1e-9)
    o = c - [0, 0, c[:, 2].min() + 8]; o[:, 1] = 0; o /= np.linalg.norm(o, axis=1, keepdims=True); R = F[(u * o).sum(1) > -.10]; far = R[R >= n]; return R, [int(far.min()), int(far.max()) + 1]

def lay_teeth(h):
    m, a = h.m, h.a; new, start = [], 0
    for t in m['tiers']:
        t['start'] = start
        for p in t['parts']:
            i = a['index'][p['start']:p['start'] + p['count']]
            if t['name'] == 'middle' and p['name'] == 'teeth': i, t['beyond'] = far_teeth(h, t['points']); i = i.ravel().astype(a['index'].dtype); print('points beyond', t['beyond'], 'teeth from two metres on:', p['count'] // 3, '->', len(i) // 3, 'triangles')
            p['start'], p['count'] = start, len(i); start += len(i); new.append(i)
        t['count'] = start - t['start']; t['triangles'] = t['count'] // 3
    a['index'] = np.concatenate(new)

def save(h, path, old):
    import build_cast as B
    m, a = h.m, h.a; s = m['scale']['position'] * 1e3; near = np.zeros(h.n, bool); t = np.vstack([h.part['near', k] for k in ('skin', 'teeth', 'tongue')]); near[t[h.moved[t].any(1)]] = True; lid = np.zeros(h.n, bool); lid[t[h.lid[t].any(1)]] = True
    def bent(g, q, N):
        """how a shape turns the normals of head g"""
        k = q['name']; d = g.D[k]
        if k == 'mouthClose': base = g.P + g.D['jawOpen']; return g.normals(base + d) - g.normals(base)
        if q.get('between'): f = g.D[q['between']]; return g.normals(g.P + f / 2 + d) - (g.normals(g.P + f) + N) / 2
        return g.normals(g.P + d) - N
    # The builder took them from another, finer net: what they differ from those of this net stays, but for what is wholly new.
    n0, n1, own = old.normals(old.P), h.normals(h.P), (1 - h.fresh)[:, None]; N = n1 + (old.N - n0) * own; N /= np.linalg.norm(N, axis=1, keepdims=True); h.N = np.where(near[:, None], N, h.N); at_, pos, nor, start = [], [], [], 0; unit = m['scale']['shapes']
    for q in m['shapes']:
        k = q['name']; d = h.D[k]; zone = near | (lid if 'Blink' in k or 'LookDown' in k or 'Squint' in k else False)
        e = np.where(zone[:, None], bent(h, q, n1) + (h.R[k] - bent(old, q, n0)) * own, h.R[k]); size = np.linalg.norm(d, axis=1); hit = np.zeros(h.n, bool); hit[h.rows[k]] = True; soon = cKDTree(h.P[size > .06]).query(h.P)[0] < 4 if (size > .06).any() else np.zeros(h.n, bool); hit = np.where(zone, (size > .06) | (np.abs(e).max(1) > .035) & soon, hit); hit = np.where(hit)[0]
        unit[k] = max(unit[k], float(np.abs(d[hit]).max()) / 1e3); q['start'] = start; q['count'] = len(hit); start += len(hit); at_.append(hit.astype('<u2')); pos.append(B.i16(d[hit] / 1e3, unit[k])); nor.append(B.i16(e[hit] / 2, 1))
    # the hair grows along the skin as it lies now
    w = a['grow'].reshape(-1, 3) / 127.; v = w - h.N * (w * h.N).sum(1, keepdims=True); v /= np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-6); a['grow'] = np.where(near[:, None], np.round(v * 127).astype('i1'), a['grow'].reshape(-1, 3))
    a['position'] = np.where(np.repeat(h.moved[:, None], 3, 1), B.i16(h.P - h.O * 1e3, s), a['position'].reshape(-1, 3)); a['normal'] = np.where(near[:, None], B.i16(h.N, 1), a['normal'].reshape(-1, 3)); a['dAt'], a['dPos'], a['dNor'] = np.concatenate(at_), np.vstack(pos), np.vstack(nor)
    lay_teeth(h)
    m['touched'] = m.get('touched', []) + [STAGE]; order = list(m['arrays']); order[order.index('open') + 1:order.index('open') + 1] = ['mouth', 'rim']; del m['arrays']; B.pack(path, m, {k: a[k] for k in order}); print(path, os.path.getsize(path), 'bytes', start, 'rows')

def main(src=BIN, out=None):
    h = Head(src)
    if STAGE in h.m.get('touched', []): return print('mouth and lids are done already')
    h.moved, h.lid, h.fresh = np.zeros(h.n, bool), np.zeros(h.n, bool), np.zeros(h.n); G = rings(h); f = np.zeros(h.n); f[G] = np.interp(np.arange(35), [6, 10], [0, 1])[:, None]; h.fresh = f[h.w]; before = h.P.copy(); lips(h, G); print('lips: the rings one sees shut (0 to 8) moved at most mm', np.abs(h.P - before)[G[:9]].max(axis=(1, 2)).round(2)); slide(h, G); teeth(h); tongue(h); lids(h); rim(h); save(h, out or src, Head(src))
if __name__ == '__main__': main(*sys.argv[1:])
