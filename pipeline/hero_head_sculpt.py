"""Modelling by hand on top of the fit: what outlines and marks cannot give.

Strokes are drawn in the points of the pictures themselves, so each can be checked against them: a line or a
patch, how high (mm, + out), how wide (points). broad() goes back into the base mesh before the last fit,
fine() stays as a small offset on the finer mesh."""
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.interpolate import PchipInterpolator as Curve
import hero_head_fit as F, hero_head_marks as M, clay as C
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Block:
    def __init__(s, V, X1): s.V, s.X, s.cache = V, X1.copy(), {}
    def see(s, view, near=None):
        cam = s.V.cam(view); q = cam.see(s.X); n = C.normals(s.X, F.T1); d = cam.eye() - s.X; d /= np.linalg.norm(d, axis=1, keepdims=True); f = np.sum(n * d, 1)
        z, _, _ = C.raster(q * [.5, .5, 1], F.T1, 1000, 563); iy, ix = np.clip((q[:, 1] / 2).astype(int), 1, 561), np.clip((q[:, 0] / 2).astype(int), 1, 998); hid = q[:, 2] - np.stack([z[iy + a, ix + b] for a in (-1, 0, 1) for b in (-1, 0, 1)]).max(0)
        return q[:, :2], n, smooth(.02, .25, f) * (1 - smooth(.002, .006, hid))
    def line(s, view, pts, high, wide, side=0., ends=.12, along=None, only=None):
        """a ridge (+) or furrow (-) along a line; side moves it across; high may be a list along the line"""
        q, n, w = s.see(view); c = F.dense(pts, .5); t = np.linspace(0, 1, len(c)); g = np.gradient(c, axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True); m = np.c_[g[:, 1], -g[:, 0]]
        from scipy.spatial import cKDTree
        d, i = cKDTree(c).query(q); sd = np.sum((q - c[i]) * m[i], 1); over = np.sqrt(np.maximum(d ** 2 - sd ** 2, 0)); h = np.interp(t[i], np.linspace(0, 1, len(high)), high) if np.ndim(high) else high
        fade = smooth(0, ends, t[i]) * smooth(0, ends, 1 - t[i]) if ends else 1.; a = h * np.exp(-((sd - side) / wide) ** 2 - (over / wide) ** 2) * fade * w * 1e-3
        if only is not None: a = a * only
        s.X += n * a[:, None]; return s
    def spot(s, view, at, high, wide, tall=None, tilt=0.):
        q, n, w = s.see(view); d = q - at; co, si = np.cos(tilt), np.sin(tilt); u, v = d[:, 0] * co + d[:, 1] * si, -d[:, 0] * si + d[:, 1] * co
        s.X += n * (high * 1e-3 * w * np.exp(-(u / wide) ** 2 - (v / (tall or wide)) ** 2))[:, None]; return s
def flipx(p, c=203.4): return [(2 * c - x, y) for x, y in p]
def curve(pts):
    a = np.array(sorted(pts), float); keep = np.r_[True, np.diff(a[:, 0]) > 1e-6]; return Curve(a[keep, 0], a[keep, 1], extrapolate=True)
def smax(a, b, k): h = np.clip(.5 + .5 * (a - b) / k, 0, 1); return b * (1 - h) + a * h + k * h * (1 - h)

# axis and half width of the bridge and tip down the front picture; the axis stands where the two half profiles agree best
NOSE_X = np.array([200.5, 200.3, 200.6, 201.2, 202.4, 203.3, 203.2, 203.5]); NOSE_W = np.array([13.4, 10.6, 9.8, 10.4, 11.8, 14., 14.8, 12., 9.6])
PX = .000607  # metres to a point of the front picture
_mir = None
def mirror():
    global _mir
    if _mir is None: from scipy.spatial import cKDTree; P = F.S1 @ ((F.P0[F.IDS] + F.P0[F.IDS][F.MIR] * [-1, 1, 1]) / 2); d, _mir = cKDTree(P * [-1, 1, 1]).query(P); assert d.max() < 1e-4, d.max()
    return _mir
def nose(b, high=1.0):
    """the bridge is a flat ridge with rounded edges, the tip a full round one, not a knife"""
    XC = Curve([470, 490, 510, 530, 550, 562, 575, 600], NOSE_X); q, n, w = b.see('front'); y = q[:, 1]; ax = (XC(np.clip(y, 470, 600)) - 203.4) * PX; m = mirror(); Xm = b.X[m] * [-1, 1, 1] + np.c_[ax + ax[m], np.zeros((len(ax), 2))]; u = np.abs(q[:, 0] - XC(np.clip(y, 470, 600)))
    t = .5 * smooth(472, 488, y) * (1 - smooth(558, 572, y)) * (1 - smooth(20, 30, u)) * (b.X[:, 2] > .012) * (w > .001); b.X += (Xm - b.X) * t[:, None]; q, n, w = b.see('front'); xc = Curve([470, 490, 510, 530, 550, 562, 575, 600], NOSE_X); hw = Curve([470, 486, 500, 525, 542, 554, 562, 572, 600], NOSE_W)
    y = q[:, 1]; u = q[:, 0] - xc(np.clip(y, 470, 600)); mid = (np.abs(u) < 2.4) & (w > .3) & (y > 474) & (y < 576); o = np.argsort(y[mid]); yy, zz = y[mid][o], b.X[mid, 2][o]; bins = np.arange(474, 577, 3.); zr = np.array([np.percentile(zz[(yy > c - 3) & (yy < c + 3)], 85) if ((yy > c - 3) & (yy < c + 3)).any() else np.nan for c in bins]); ok = ~np.isnan(zr); ridge = np.interp(y, bins[ok], np.convolve(np.pad(zr[ok], 1, 'edge'), [.25, .5, .25], 'valid'))
    edge = np.interp(y, [474, 490, 545, 558, 576], [1.0, 2.1, 2.3, 2.8, 2.8]); goal = ridge - .0010 - edge * 1e-3 * np.clip(np.abs(u) / hw(np.clip(y, 470, 600)), 0, 6) ** 2.1; use = smooth(478, 492, y) * (1 - smooth(566, 577, y)) * (w > .02) * (1 - smooth(.95, 1.45, np.abs(u) / hw(np.clip(y, 470, 600)))) * high
    d = np.clip(goal - b.X[:, 2], -.003, .006); b.X[:, 2] += d * use
    side = (1 - smooth(16, 24, np.abs(u))) * smooth(474, 488, y) * (1 - smooth(556, 568, y) * smooth(8, 14, np.abs(u))) * (1 - smooth(570, 577, y)) * (w > .02) * (b.X[:, 2] > .01); return fair(b, 1 - .88 * side)
def lips(b, k=1.):
    """the red of the lips is a volume of its own with an edge, highest in the middle, and a cupid's bow above"""
    c = M.VIEWS['front']['curves']; top = curve(c['lipUpR'] + [M.VIEWS['front']['points']['cupidDip']] + c['lipUpL']); low = curve(c['lipLowR'] + c['lipLowL'][1:]); mid = curve(c['lipsUpperR'] + c['lipsUpperL'][1:]); x0, x1 = 153.8, 249.
    q, n, w = b.see('front'); w = np.maximum(w, (np.abs(q[:, 1] - 639) < 14) * .6); x, y = q[:, 0], q[:, 1]; inside = smooth(x0 - 1, x0 + 14, x) * (1 - smooth(x1 - 14, x1 + 1, x)); s = (x - 202.7) / 47.6; arch = np.sqrt(np.clip(1 - s * s, 0, 1)); xx = np.clip(x, x0, x1)
    tl = (y - mid(xx)) / np.maximum(low(xx) - mid(xx), 1.5); tu = (mid(xx) - y) / np.maximum(mid(xx) - top(xx), 1.5)
    # steep on the outside, so that the edge shows; rolling in at the parting
    hump = lambda t, p: np.where(t < p, np.clip(1 - np.abs((t - p) / (p + .55)) ** 2.4, 0, 1), np.clip(1 - np.clip((t - p) / (1.06 - p), 0, 1) ** 3.0, 0, 1) * (t < 1.06))
    a = 2.9 * k * hump(tl, .64) * arch + 1.7 * k * hump(tu, .60) * arch ** 1.2 * (1 + .30 * np.exp(-((x - 202.5) / 9) ** 2))
    under = smooth(636, 641, y) * (1 - smooth(660, 670, y)) * (1 - smooth(34, 48, np.abs(x - 203))) * (w > .1) * (b.X[:, 2] > 0); fair(b, 1 - .88 * under)
    red = inside * w; b.X[:, 2] += a * red * 1e-3; return b
def rim(b):
    """the light edge above the upper lip, the philtrum with its two pillars, the hollow under the lower lip, the corners"""
    c = M.VIEWS['front']['curves']; P = M.VIEWS['front']['points']; up = [(x, y - 2.2) for x, y in c['lipUpR'] + [P['cupidDip']] + c['lipUpL']]
    b.line('front', up, .45, 2.6, ends=.15)
    x, y = P['cupidDip']; b.line('front', [(x + .3, y - 5), (x + .8, y - 14), (x + 1., y - 24)], -.55, 4.0, ends=.3)
    for s in (-1, 1): b.line('front', [(x + s * 6.4, y - 5), (x + s * 5.6, y - 14), (x + s * 4.6, y - 24)], .30, 3.4, ends=.3)
    b.spot('front', (203, 649), -.9, 15, 6)
    for cx in (154.5, 249.5): b.spot('front', (cx, 641), -.8, 4.5, 5)
    b.spot('front', (204.5, 703), -.5, 2.6, 9)                       # the cleft that the chin shows, faint
    return b
def fair(b, w, order=2):
    """as smooth as it can be where w is 0, as it is where w is 1"""
    e = np.unique(np.sort(np.vstack([F.Q1[:, [0, 1]], F.Q1[:, [1, 2]], F.Q1[:, [2, 3]], F.Q1[:, [3, 0]]]), 1), axis=0); n = len(b.X); A = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); A = A + A.T; L = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A - sp.eye(n)
    free = np.where(w < .999)[0]; near = np.unique(A[free].indices); near = np.unique(np.r_[near, A[near].indices]); K = (L if order == 1 else L @ L).tocsr()[near]; W = sp.diags(1e-5 + 30 * w ** 3)
    N = K.T @ K + W @ W; hold = np.setdiff1d(np.arange(n), free); r = W @ W @ b.X - N[:, hold] @ b.X[hold] * 1.
    b.X[free] = sl.splu(N[free][:, free].tocsc()).solve((W @ W @ b.X)[free] - N[free][:, hold] @ b.X[hold]); return b
def forehead(b):
    """under the fringe the picture shows hair, not skin: the forehead runs on in one curve from the brow to the crown"""
    X = b.X; y, z, x = X[:, 1] * 1e3, X[:, 2] * 1e3, X[:, 0] * 1e3; lift = smooth(19, 31, y); down = smooth(100, 116, y); back = 1 - smooth(-26, -6, z); w = np.clip(1 - lift * (1 - down) * (1 - back), 0, 1); fair(b, w)
    ear = (np.abs(x) > 66) & (z < -8); t = smooth(40, 50, np.abs(x)) * smooth(-30, -16, y) * (1 - smooth(70, 90, y)) * smooth(-34, -18, z) * (1 - smooth(34, 44, z)) * ~ear; return fair(b, 1 - .90 * t)
def shut(b, by=.00036):
    """the lips touch: upper and lower edge pass each other by a hair"""
    c = M.VIEWS['front']['curves']; mid = curve(c['lipsUpperR'] + c['lipsUpperL'][1:]); q, n, w = b.see('front'); X = b.X; box = (q[:, 0] > 152) & (q[:, 0] < 251) & (X[:, 2] > .0); d = q[:, 1] - mid(np.clip(q[:, 0], 153.8, 249)) - .3; x = q[:, 0]
    a = by * np.exp(-(d / 2.2) ** 2) * box * smooth(152, 160, x) * (1 - smooth(243, 251, x)); X[:, 1] += np.where(d > 0, a, -a); return b
def neck(b):
    """the strap from behind the ear to the notch, the notch itself and the collarbones, faint in this light"""
    for s in (-1, 1): b.line('front', [(203 + s * 92, 640), (203 + s * 78, 690), (203 + s * 52, 750), (203 + s * 20, 806)], 1.5, 9, ends=.2); b.line('front', [(203 + s * 22, 812), (203 + s * 60, 806), (203 + s * 110, 797), (203 + s * 160, 780)], 1.6, 7, ends=.15); b.line('front', [(203 + s * 40, 796), (203 + s * 80, 786), (203 + s * 120, 772)], -1.6, 10, ends=.2)
    b.spot('front', (203, 813), -2.4, 12, 9); b.spot('front', (203, 738), .9, 9, 12); return b
EYE_R, IRIS_R = .0136, .0064  # before the head is brought to a man's size (x .93)
def edges1():
    e = np.unique(np.sort(np.vstack([F.Q1[:, [0, 1]], F.Q1[:, [1, 2]], F.Q1[:, [2, 3]], F.Q1[:, [3, 0]]]), 1), axis=0); n = F.S1.shape[0]; A = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); return A + A.T
LID = [6886, 6844, 6841, 6838, 6785, 6784, 6790, 6793, 6796, 6799, 6802, 6805, 6808, 6811, 11693, 6814, 6817, 6820, 6825, 6828, 6831, 6834, 11695, 6837, 6856, 6853, 6850, 6847]
def socket(right=False):
    """the ring of the lid edge on the fine mesh, and how many steps every point lies behind it (0 none) or before it (negative)"""
    import scipy.sparse.csgraph as cg
    A = edges1(); r = [F.LOC[v] for v in LID]; r = [int(F.MIR[i]) for i in r] if right else r; ring = []
    for a, b in zip(r, r[1:] + r[:1]): m = np.intersect1d(A[a].indices, A[b].indices); assert len(m) == 1; ring += [a, int(m[0])]
    n = A.shape[0]; k = np.ones(n); k[ring] = 0; K = sp.diags(k); _, l = cg.connected_components(K @ A @ K, directed=False); u, c = np.unique(l[k > 0], return_counts=True); inside = l == u[np.argsort(c)[-2]]; assert 1000 < inside.sum() < 2500, inside.sum()
    d = cg.dijkstra(A, indices=ring, unweighted=True, min_only=True); return np.array(ring), np.where(inside, d, -d)
def eyes(b, full):
    """balls of nearly true size, the lids lying on them; the wet inner edge closes the corners"""
    import build_cast as B
    X = b.X; out = []
    for right in (False, True):
        ring, d = socket(right); c = full[B.eyeball['r' if right else 'l']].mean(0); R = EYE_R; cam = b.V.cam('front'); goal = np.array(M.VIEWS['front']['points']['irisR' if right else 'irisL'])
        for _ in range(4): q = cam.see((c + [0, 0, R])[None])[0]; c[:2] += (goal - q[:2]) / cam.scale * [1, -1]
        P = X[ring]; rho = np.hypot(P[:, 0] - c[0], P[:, 1] - c[1]); m = rho < 9e-3; c[2] = np.median(P[m, 2] - np.sqrt((R + .001) ** 2 - rho[m] ** 2)); out.append([*c, R])
        goal = c[2] + np.sqrt(np.maximum((R + .001) ** 2 - np.minimum(rho, 13.2e-3) ** 2, 0)); dz = np.clip(goal - P[:, 2], -.0014, .0014) * (1 - smooth(10e-3, 13.5e-3, rho)); from scipy.spatial import cKDTree
        dist, i = cKDTree(P).query(X, k=6); wt = 1 / (dist + 1e-4) ** 2; f = (dz[i] * wt).sum(1) / wt.sum(1); out_ = (d <= 0) & (d > -14); X[out_, 2] += (f * np.exp(-(dist[:, 0] / .0055) ** 2))[out_]
        # just behind the edge: down onto the ball, then under it
        P = X[ring]; j = cKDTree(P).query(X)[1]; v = X - c; l = np.linalg.norm(v, axis=1); on = c + v / l[:, None] * (R + .00012); k1 = d == 1; dn = np.abs(P[j][:, 0] - c[0]); near = P[j] - c + np.array([0, .0014, 0]) * (smooth(0, .004, c[1] - P[j][:, 1]) * (1 - smooth(.009, .0145, dn)))[:, None]; nl = np.linalg.norm(near, axis=1, keepdims=True); foot = c + near / nl * (R + .00010); X[k1] = np.where((nl[k1] > R + .0022), P[j][k1] * .55 + foot[k1] * .45, foot[k1] * .90 + P[j][k1] * .10)
        k2 = d == 2; X[k2] = foot[k2] * .97 + c * .03; deep = d >= 3; X[deep] = np.where(l[deep, None] > R - .0012, c + v[deep] / l[deep, None] * (R - .0012), X[deep])
    b.X = X; return b, np.array(out)
def globe(c, seg=32, rings=20):
    """one eyeball looking along +z, the clear front standing out by a millimetre"""
    R = c[3]; t = np.r_[np.linspace(0, np.arcsin(IRIS_R / R), 7), np.linspace(np.arcsin(IRIS_R / R), np.pi * .72, rings - 6)[1:]]; a = np.arange(seg) / seg * 2 * np.pi; r = R + .0011 * np.clip(1 - (np.sin(t) * R / (IRIS_R * 1.12)) ** 2, 0, 1) ** 1.0 * (t < 1.2)
    V = np.concatenate([[[0, 0, r[0]]], *[np.c_[np.cos(a) * np.sin(tt) * rr, np.sin(a) * np.sin(tt) * rr, np.full(seg, np.cos(tt) * rr)] for tt, rr in zip(t[1:], r[1:])]]) + c[:3]; T = [[0, 1 + i, 1 + (i + 1) % seg] for i in range(seg)]
    for k in range(len(t) - 2):
        p, q = 1 + k * seg, 1 + (k + 1) * seg
        for i in range(seg): j = (i + 1) % seg; T += [[p + i, q + i, q + j], [p + i, q + j, p + j]]
    return V, np.array(T)

def to_base(V, X0, X1, soft=.02):
    """the base mesh whose subdivision comes nearest to X1"""
    A = sp.vstack([F.S1, soft * sp.eye(F.N0)]).tocsc(); s = sl.splu((A.T @ A).tocsc()); return X0 + s.solve(np.asarray(F.S1.T @ (X1 - F.S1 @ X0)))
def broad(V, full):
    X0 = full[F.IDS]; b = Block(V, F.S1 @ X0); forehead(b); nose(b)
    out = full.copy(); out[F.IDS] = to_base(V, X0, b.X); return out
def fine(V, full):
    b = Block(V, F.S1 @ full[F.IDS]); forehead(b); nose(b); lips(b); rim(b); shut(b); neck(b); return eyes(b, full)
if __name__ == '__main__':
    import sys
    z = np.load(F.WORK + sys.argv[1]); V = F.Views(F.picture(), float(z['far'])); F._MARKS = F.marks()
    for n, q in zip(z['views'], z['cams']): V.p[str(n)] = q
    b, E = fine(V, z['full']); G = [globe(e) for e in E]; X1 = b.X; np.savez(F.WORK + sys.argv[2], full=z['full'], far=z['far'], views=z['views'], cams=z['cams'], X1=X1, eyes=E, B=np.vstack([g[0] for g in G]), BT=np.vstack([G[0][1], G[1][1] + len(G[0][0])]))
