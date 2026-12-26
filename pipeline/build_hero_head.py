#!/usr/bin/env python3.11
"""The head, neck and upper breast of Lykos, from MakeHuman's base mesh (CC0), in the shape read off the owner's
five pictures of him.   python3.11 pipeline/build_hero_head.py   ->   generated/people/hero-head.bin

The shape itself is pipeline/hero-head-shape.npz. It is found by hero_head_fit.py (marks and outlines of the five
views), hero_head_flow.py (one picture laid over another through the shape) and hero_head_sculpt.py (modelling by
hand), which need the pictures; this file needs none of them. hero-head-uv.npy is the flat layout (hero_head_uv.py
in Blender; made again when it is missing).

FORMAT  u32 length of the JSON, JSON, arrays (as kin.bin). JSON:
  points, tiers [{name, points, start, count}]   three meshes over ONE list of points, the light one uses the first
      `points` of them, the middle one more, the near one all; start and count point into `index`
  bones, joints (names of the rest skeleton's joints that skinIndex counts)   scale {position, shapes:{name: metres}}
  parts [{name, start, count, points:[from, to]}]  inside each tier: skin, teeth, tongue (one after the other)
  eyes [{centre, r, iris, pupil}]  his left first, metres, model space; ball {points, index}: one globe round 0 looking along +z
  shapes [{name, start, count, between}]    rows of dAt (point), dPos, dNor (three i16 each, normals halved): sparse
      differences, the 52 names of ARKit. One with `between` rides on the shape it names with 4 w (1 - w): a lid goes over
      the eyeball in a curve, not straight through it
  marks {name: point}, loops {name: [points]} (lid edges, rim, lips), regions [names], sources
arrays
  position i16x3 (x scale.position + origin), normal i16x3, uv u16x2, index u16
  skinIndex u1x4, skinWeight u1x4    Spine2, both collarbones, Neck, Head
  jaw u1        share of a point that goes with MJaw instead of Head (0 to 255); jawOpen is there as a shape as well
  scalp, beard, brow, lip, lid u1   regions, soft at their edges;   grow i1x3   which way hair lies on the skin, everywhere
  open u1       how much sky a point sees, for shade in folds
  ballPosition f4x3, ballIndex u16"""
import hero_head_touch as touch
import json, os, subprocess, sys, tempfile
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl, scipy.sparse.csgraph as cg
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_cast as B, hero_head_fit as F, hero_head_marks as M, hero_head_sculpt as S, clay as C
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); OUT = ROOT + '/generated/people/hero-head.bin'; LESS = HERE + '/hero-head-less.npz'
smooth = S.smooth; TMP = os.environ.get('HERO_TMP', tempfile.gettempdir()); BLENDER = '/Applications/Blender.app/Contents/MacOS/Blender'
Z = np.load(HERE + '/hero-head-shape.npz'); R = B.RB['man_a']; O = R['eye']; REST = R['rest']
EYES = Z['eyes'].astype(float); MID_ = EYES[:, :3].mean(0); SIZE = .0635 / np.linalg.norm(EYES[0, :3] - EYES[1, :3])  # to a man's measure: 63.5 mm from eye to eye
norm = lambda p: (p.astype(float) - MID_) * SIZE
X = norm(Z['X1']); FULL = norm(Z['full']); EYES = np.c_[norm(EYES[:, :3]), EYES[:, 3] * SIZE]; IRIS, NOM = S.IRIS_R * SIZE, np.array([1, .921, 1])  # NOM: heights below were set for a mouth 66.5 mm under the eyes
N0, N1 = F.N0, len(X); Q0, Q1 = F.Q, F.Q1; CAST = B.GROUPS['body']
A1 = S.edges1(); MIR1 = S.mirror(); LOC = F.LOC
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

# ------------------------------------------------------------ which faces are kept, and their charts
isles = B.isle; isle_of = np.array([B.find(f[0][1]) for f in F.FACES]); keys = sorted(set(isle_of), key=lambda k: -(isle_of == k).sum())
DEEP = np.zeros(N1); RING = {}
for right in (False, True): r, d = S.socket(right); DEEP = np.maximum(DEEP, d); RING['R' if right else 'L'] = r
keep0 = ~(DEEP[Q0] >= 7).all(1); mouth = min(keys, key=lambda k: np.linalg.norm(X[np.unique(Q0[isle_of == k])].mean(0) - [0, -.065, .02]) if (isle_of == k).sum() < 1200 else 9)
chart0 = np.where(isle_of == mouth, 1, 0); chart0[(DEEP[Q0] >= 3).all(1)] = 2

# ------------------------------------------------------------ on the skeleton, the rim on the body's own breast
def seat(X):
    P = X + O; b, t = R['p'], R['t']; n = unit(C.normals(b, t)); d, i = cKDTree(b).query(P, k=8); w = 1 / (d + .002) ** 2; w /= w.sum(1, keepdims=True); q = (b[i] * w[..., None]).sum(1); m = unit((n[i] * w[..., None]).sum(1)); gap = np.sum((q - P) * m, 1)
    e = np.vstack([Q0[:, [k, (k + 1) % 4]] for k in range(4)]); e = np.sort(e, 1); u, c = np.unique(e, axis=0, return_counts=True); rim0 = np.unique(u[c == 1])
    far = cg.dijkstra(edge_length(X), indices=rim0, min_only=True); s = 1 - smooth(.010, .100, far)
    P = P + m * (np.clip(gap, -.06, .06) * s)[:, None]; near = np.where(far < .10)[0]; k = t[(np.abs(b[t].mean(1) - P[rim0].mean(0)) < .30).all(1)]
    g = np.array([(i_, j_, 12 - i_ - j_) for i_ in range(13) for j_ in range(13 - i_)]) / 12; face = np.einsum('gk,tkc->tgc', g, b[k]).reshape(-1, 3); tree = cKDTree(face); L = sp.diags(1 / np.asarray(A1.sum(1)).ravel()) @ A1
    for again in range(3):  # what is left, up to 9 mm where the breast is curved: onto the drawn triangles themselves
        D = np.zeros_like(P); D[near] = (face[tree.query(P[near])[1]] - P[near]) * (1 - smooth(.004, .075, far[near]))[:, None]; hold = D.copy()
        for _ in range(8): D = .5 * D + .5 * (L @ D); D[rim0] = hold[rim0]
        P = P + D * (far < .10)[:, None]
    left = tree.query(P[rim0])[0]; print('rim stands off the breast mm: mean', (left.mean() * 1e3).round(2), 'max', (left.max() * 1e3).round(2)); return P, rim0, far, gap
def edge_length(X):
    e = sp.triu(A1).tocoo(); l = np.linalg.norm(X[e.row] - X[e.col], axis=1); G = sp.csr_matrix((l, (e.row, e.col)), (N1, N1)); return G + G.T
P, RIM0, FAR, GAP = seat(X)

# ------------------------------------------------------------ teeth and tongue
tooth, tuv, tt, _ = B.fitted('teeth', 'teeth_base'); tong, guv, gt, _ = B.fitted('tongue', 'tongue01')
def weld(uv, t, p):
    """MakeHuman splits points where the picture is cut; keep as they come"""
    return p
TP, GP = tooth(FULL), tong(FULL)
TP = TP - [0, .0022, .0036] + O; TP[:, 0] = (TP[:, 0] - (TP[:, 0].min() + TP[:, 0].max()) / 2) * .875 + O[0]; GP = GP * [.90, 1, 1] - [0, .0022, .0036] + O

def square_teeth(p):
    """the incisors as they come lose a third of their width in a cut corner at the biting edge, and a smile shows a row of notches: their outline is filled to a straight edge with small round corners; the canines stay pointed"""
    from scipy.spatial import ConvexHull
    k, l = cg.connected_components(sp.csr_matrix((np.ones(3 * len(tt)), (tt.ravel(), tt[:, [1, 2, 0]].ravel())), (len(p), len(p))), directed=False); p = p.copy()
    for a in range(k):
        m = np.where(l == a)[0]; q = p[m]; c = q.mean(0); far = abs(c[0] - O[0])
        if len(m) > 150 or far > .0118 or c[2] < .09: continue
        up = c[1] > 1.6203 - .187 * (c[2] - .065); way = np.array([c[2] - .055, O[0] - c[0]]); way /= np.linalg.norm(way); s = (q[:, [0, 2]] - c[[0, 2]]) @ way; s -= (s.min() + s.max()) / 2; e = (q[:, 1] - q[:, 1].min()) * (1 if up else -1) + (0 if up else np.ptp(q[:, 1])); h = ConvexHull(np.c_[s, e]).vertices
        for side in (-1, 1):
            o = [i for i in h if s[i] * side > 0 or e[i] < 1e-5]; o = sorted(o, key=lambda i: e[i]); reach = np.interp(e, e[o], np.abs(s[o])); full = np.abs(s[h][s[h] * side > 0]).max(); t = np.clip(e / .0016, 0, 1); want = full * (.84 + .15 * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)))
            i = (s * side > 0) & (e < .0045); f = 1 + (np.clip(want / np.maximum(reach, 1e-4), 1, 1.9) - 1) * (1 - smooth(.0030, .0045, e)); p[np.ix_(m[i], [0, 2])] += (s * (f - 1))[i, None] * way
    return p
TP = square_teeth(TP)
def teeth_parts_(TP):
    """island of each point, whether it is gum, whether it belongs to the lower row. The rows close on a plane that rises towards the back; the gums are the eight large pieces"""
    n = len(TP); k, l = cg.connected_components(sp.csr_matrix((np.ones(3 * len(tt)), (tt.ravel(), tt[:, [1, 2, 0]].ravel())), (n, n)), directed=False); over = TP[:, 1] - (1.6203 - .187 * (TP[:, 2] - .065))
    gum = np.bincount(l)[l] > 150; low = np.array([over[l == a].mean() < 0 for a in range(k)])[l]; each = [len(np.unique(l[~gum & (low == b)])) for b in (True, False)]; assert each == [16, 16], each; return l, gum, low
PARTS = teeth_parts_(TP)
def teeth_parts(): return PARTS
# mm from the middle between the eyes. Outer face of the upper row, one half: across, forward. Then for each tooth from the middle to the back: how wide, where its edge stands
ARCH = np.array([(0, 21.), (4.3, 20.7), (11.2, 18.3), (16.7, 13.2), (20.3, 6.4), (22.6, -1.), (24.4, -9.8), (25.3, -19.5), (25.7, -29.)]); BACK = np.array([0, .1, .2, .3, .7, .9, 1., 1., 1.])
ROW = dict(up=dict(wide=[8.5, 6.8, 7.7, 7.0, 6.8, 10.1, 9.5, 8.5], edge=[-73.2, -72.75, -73.05, -72.3, -71.7, -71.0, -70.1, -69.3], inset=0., high=[.93, .93, .96, 1, 1, 1, 1, 1]),
           low=dict(wide=[5.4, 5.9, 6.8, 7.0, 7.0, 10.6, 10.2, 9.], edge=[-71.5, -71.45, -71.35, -72.0, -71.8, -71.2, -70.3, -69.5], inset=2.5, high=[.95, .95, .95, 1, 1, 1, 1, 1]))
def arch(p):
    """The teeth stand on one bow that is the same on both sides and goes back to the molars, each as wide as a man's (Wheeler's Dental Anatomy), edges on one gentle curve.
    As they came they stood 7 mm behind the lips and stepped; the gums go along with the teeth in them"""
    l, gum, low = PARTS; q = (p - O) * 1e3; out = q.copy(); from scipy.interpolate import PchipInterpolator as Pc
    for row, lower in (('up', False), ('low', True)):
        R_ = ROW[row]; fwd = [(x_, z_) for x_, z_ in ARCH - np.c_[R_['inset'] * (.35 + .4 * (1 - BACK)) * smooth(0, 9, ARCH[:, 0]), R_['inset'] * (1 - .75 * BACK)]]; c_ = np.array(fwd); c_ = np.vstack([c_[1:][::-1] * [-1, 1], c_]); u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c_, axis=0), axis=1))]; u -= u[8]; fx, fz = Pc(u, c_[:, 0]), Pc(u, c_[:, 1])
        ids = [a for a in np.unique(l[~gum & (low == lower)])]; mids = {a: q[l == a].mean(0) for a in ids}; todo = []
        for sg in (1, -1):
            side_ = sorted([a for a in ids if mids[a][0] * sg > 0], key=lambda a: -mids[a][2] + abs(mids[a][0]) * .5); assert len(side_) == 8; m = np.array([mids[a] for a in side_]); m = np.vstack([m[0] * [-1, 1, 1], m, m[-1] + (m[-1] - m[-2])]); s0 = 0.
            for k, a in enumerate(side_):
                t = (m[k + 2] - m[k])[[0, 2]]; t /= np.linalg.norm(t); n = np.array([-t[1], t[0]]); n *= np.sign(n @ np.array([m[k + 1][0], 40.])); v = (q[l == a] - m[k + 1]); sx = v[:, [0, 2]] @ t; so = v[:, [0, 2]] @ n; y_ = q[l == a, 1]
                w = R_['wide'][k]; at = (s0 + w / 2) * sg; s0 += w; P_ = np.array([fx(at), fz(at)]); d = np.array([fx(at + .5) - fx(at - .5), fz(at + .5) - fz(at - .5)]) * sg; d /= np.linalg.norm(d); nn = np.array([-d[1], d[0]]); nn *= np.sign(nn @ np.array([P_[0], 40.]))
                e0 = y_.max() if lower else y_.min(); mid = (sx.max() + sx.min()) / 2
                todo.append((a, m[k + 1], lambda r, c0=m[k + 1], t=t, n=n, P_=P_, d=d, nn=nn, k_=w * 1.015 / np.ptp(sx), mid=mid, b1=so.max(), e0=e0, e1=R_['edge'][k], h=R_['high'][k]: (lambda v: np.c_[P_[0] + d[0] * ((v[:, [0, 2]] @ t) - mid) * k_ + nn[0] * ((v[:, [0, 2]] @ n) - b1), e1 + (r[:, 1] - e0) * h, P_[1] + d[1] * ((v[:, [0, 2]] @ t) - mid) * k_ + nn[1] * ((v[:, [0, 2]] @ n) - b1)])(r - c0)))
        for a, c0, f in todo: out[l == a] = f(q[l == a])
        g_ = gum & (low == lower); r = q[g_]; w = np.stack([1 / (np.sum((r[:, [0, 2]] - c0[[0, 2]]) ** 2, 1) + 9.) ** 2 for _, c0, _ in todo], 1); w /= w.sum(1, keepdims=True); out[g_] = sum(w[:, [i]] * f(r) for i, (_, _, f) in enumerate(todo))
    return out / 1e3 + O
TP = arch(TP); GP[:, 0] = (GP[:, 0] - (GP[:, 0].min() + GP[:, 0].max()) / 2) * .94 + O[0]; GP[:, 2] += .0068 * smooth(-.030, .004, GP[:, 2] - O[2]); GP[:, 1] -= .0020 + .0022 * smooth(-.030, .004, GP[:, 2] - O[2])  # the tongue lies low behind the lower row, so that the opening is dark and not filled with it

# ------------------------------------------------------------ flat layout
def back_cut():
    """where the skin is opened: from the rim up the nape and over the crown, under the hair all the way"""
    mid = [i for i in range(N0) if abs(F.P0[F.IDS[i]][0]) < 1e-4]; back = [i for i in mid if X[i, 2] < -.02 or (X[i, 1] > .100)]; k = np.zeros(N0, bool); k[back] = True
    e = np.vstack([Q0[:, [a, (a + 1) % 4]] for a in range(4)]); e = np.unique(np.sort(e, 1), axis=0); return e[k[e].all(1)]
def layout():
    path = HERE + '/hero-head-uv.npy'; f = Q0[keep0]; n = len(f); tf = np.c_[tt + N0, np.full(len(tt), -1)]; gf = np.c_[gt + N0 + len(TP), np.full(len(gt), -1)]
    if not os.path.exists(path):
        c = X[f].mean(1); face = smooth(.02, .055, c[:, 2] + .02) * smooth(-.135, -.115, c[:, 1]) * (1 - smooth(.05, .075, c[:, 1])); w = .28 + .72 * face; w = np.maximum(w, .5 * (np.abs(c[:, 0]) > .066) * (c[:, 1] > -.06) * (c[:, 1] < .02) * (c[:, 2] > -.075))
        job = TMP + '/hero-uv-job.npz'; np.savez(job, v=np.vstack([X[:N0] + O, TP, GP]), f=np.vstack([f, tf, gf]), chart=np.r_[chart0[keep0], np.full(len(tt), 10), np.full(len(gt), 11)], cut=back_cut(), weight=np.r_[w, np.ones(len(tt) + len(gt))], uv=np.vstack([np.zeros((4 * n, 2)), tuv[tt].reshape(-1, 2), guv[gt].reshape(-1, 2)]))
        subprocess.run([BLENDER, '-b', '--factory-startup', '-t', '4', '--python-exit-code', '1', '--python', HERE + '/hero_head_uv.py', '--', job, path], check=True, stdout=open(TMP + '/hero-uv.log', 'w'))
    u = pack_flat(np.load(path).astype(float), np.r_[np.repeat(chart0[keep0], 4), np.full(3 * len(tt), 10), np.full(3 * len(gt), 11)]); assert len(u) == 4 * n + 3 * (len(tt) + len(gt)), 'layout belongs to another mesh: delete hero-head-uv.npy'
    return u[:4 * n].reshape(n, 4, 2), u[4 * n:4 * n + 3 * len(tt)].reshape(-1, 3, 2), u[-3 * len(gt):].reshape(-1, 3, 2)

def pack_flat(u, c):
    """skin over the whole width, everything small below it; near the nose one millimetre gets about twice the picture it gets at the breast"""
    q = u[c == 0]; lo, hi = q.min(0), q.max(0); n = int((c == 0).sum() // 4); f = Q0[keep0][chart0[keep0] == 0]; at = lambda v: q.reshape(-1, 4, 2)[f == LOC[v]].mean(0); nose = at(5134); up = nose - at(5337); up /= np.linalg.norm(up); right = np.array([up[1], -up[0]]); left_eye = np.sign((at(6847) - nose) @ right); assert left_eye > 0, 'the layout is mirrored'; r = (q - nose) @ np.c_[right, up]; far = np.linalg.norm(r, axis=1).max(); d = np.linalg.norm(r, axis=1, keepdims=True) / far; k = 1.1; q = r * (1 + k) / (1 + k * d); lo, hi = q.min(0), q.max(0); s = .992 / (hi - lo)[0]; q = (q - lo) * s; h = q[:, 1].max(); out = np.zeros_like(u); out[c == 0] = q + [.004, .996 - h]; x0, room = .004, .996 - h - .012; assert room > .1, room
    for a in (10, 1, 2, 11):
        m = c == a; g = u[m]
        if a == 2:  # the two eye sockets, side by side
            left = g[:, 0] > np.median(g[:, 0]); parts = [np.where(m)[0][left], np.where(m)[0][~left]]
        else: parts = [np.where(m)[0]]
        for i in parts: g = u[i]; e = np.ptp(g, axis=0).max(); w = min(room, {10: .30, 1: .16, 2: .08, 11: .16}[a]) / e; g = (g - g.min(0)) * w; out[i] = g + [x0, .004]; x0 += np.ptp(g[:, 0]) + .008
    assert x0 < 1, x0; return out
def split(tris, uvs, order=None):
    """one point for each pair of place and texture point; returns place of each, uv, triangles"""
    k = np.c_[tris.ravel(), np.round(uvs.reshape(-1, 2) * 32768).astype(int)]; u, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); return u[:, 0], uvs.reshape(-1, 2)[first], inv.reshape(-1, 3)
def meshes():
    """points sorted so that the light mesh uses the first, the middle one more, the near one all of them"""
    U, UT, UG = layout(); f0 = np.where(keep0)[0]; nf = len(Q0); T0 = np.vstack([Q0[f0][:, [0, 1, 2]], Q0[f0][:, [0, 2, 3]]]); W0 = np.concatenate([U[:, [0, 1, 2]], U[:, [0, 2, 3]]])
    fine = np.concatenate([f0 + a * nf for a in range(4)]); q = Q1[fine]; c = U.mean(1); uq = np.concatenate([np.stack([U[:, a], (U[:, a] + U[:, (a + 1) % 4]) / 2, c, (U[:, a] + U[:, a - 1]) / 2], 1) for a in range(4)])
    # quads cut along their shorter diagonal, so that lids and lips do not get teeth
    d = np.linalg.norm(P[q[:, 0]] - P[q[:, 2]], axis=1) > np.linalg.norm(P[q[:, 1]] - P[q[:, 3]], axis=1); I = np.where(d[:, None, None], [[0, 1, 3], [1, 2, 3]], [[0, 1, 2], [0, 2, 3]]); r = np.arange(len(q))[:, None, None]; T1 = q[r, I].reshape(-1, 3); W1 = uq[r, I].reshape(-1, 3, 2)
    return T0, W0, T1, W1, UT, UG
T0, W0, T1, W1, UT, UG = meshes()

# ------------------------------------------------------------ expressions, as movements of the fine mesh's points
U_ = 'expression/units/caucasian/'
def unit_shape(name): d = B.target(U_ + name) * F.SC * SIZE; return F.S1 @ d[F.IDS], d
def inside_mouth(): k = np.zeros(len(Q0)); k[isle_of == mouth] = 1; w = np.zeros(N0); n = np.zeros(N0); np.add.at(w, Q0.ravel(), np.repeat(k, 4)); np.add.at(n, Q0.ravel(), 1); return np.asarray(F.S1 @ (w / n))
def tuck(far):
    """draws the lining of the mouth away from the skin round the corners, or it comes through when the lips move"""
    s = np.sign(X[:, 0]); c = X[LOC[M.POINT['mouthCorner'][0]]]; k = np.exp(-(np.linalg.norm(X * [0, 1, 1] + np.c_[np.abs(X[:, 0]), 0 * s, 0 * s] - np.abs([c[0], 0, 0]) - [0, c[1], c[2]], axis=1) / .020) ** 2) * smooth(.55, .9, INSIDE)
    return np.c_[-.6 * s, 0 * s, -s ** 2] * (far * k)[:, None]
INSIDE = inside_mouth(); X = X + tuck(.0020)
x, y, z = (X * NOM).T; LEFT = smooth(-.010, .010, x); side = {'Left': LEFT, 'Right': 1 - LEFT}
marks0 = {k: X[LOC[v[0]]] for k, v in M.POINT.items()}; CORNER = marks0['mouthCorner'] * NOM; mirror = lambda p: p * [-1, 1, 1]
def blob(at, r): return np.exp(-(((X * NOM - at) / r) ** 2).sum(1))
def jaw_share():
    """what the lower jaw carries: chin and jaw line, fading over the cheek to the joint before the ear"""
    line = -.0655 - .012 * smooth(.0, .06, -z + .03) * 0; front = smooth(-.045, .025, z + .25 * (-.066 - y)); under = smooth(-.0655 + .000, -.0705, y); cheek = smooth(-.050, -.098, y + .0 * x); a = np.where(np.abs(x) < abs(CORNER[0]) + .004, under, 0); t = smooth(abs(CORNER[0]) - .004, abs(CORNER[0]) + .018, np.abs(x)); a = under * (1 - t) + cheek * t
    neck = smooth(-.165, -.118, y - .30 * np.minimum(z - .01, 0)); return a * front * neck
JAW = jaw_share(); PIVOT = np.array([0, -.020, -.030])
def turn(p, deg, pivot=PIVOT): a = np.radians(deg); q = p - pivot; c_, s_ = np.cos(a), np.sin(a); return pivot + np.c_[q[:, 0], q[:, 1] * c_ - q[:, 2] * s_, q[:, 1] * s_ + q[:, 2] * c_]
def relax(D, hold, skin=False):
    """the free points follow the held ones as a thin plate does: no pit, no fold between them; as a skin (soap film) does they never go past the held ones"""
    from scipy.sparse.linalg import spsolve
    L = sp.diags(1 / np.asarray(A1.sum(1)).ravel()) @ A1 - sp.eye(N1); B = (L if skin else L.T @ L).tocsr(); f = np.where(~hold)[0]; h = np.where(hold)[0]; D = D.copy(); D[f] = spsolve(B[f][:, f].tocsc() + 1e-9 * sp.eye(len(f), format='csc'), -(B[f][:, h] @ D[h])); return D
def lids(which, close, low=.16, dip=0.):
    """the upper lid slides down over the ball (close 0..1), the lower one comes up a little; the skin above follows less and less"""
    i = 0 if which == 'L' else 1; c = EYES[i][:3]; Rb = EYES[i][3]; ring = RING[which]; d = (S.socket(which == 'R'))[1]; q = X - c; el = np.arctan2(q[:, 1], q[:, 2]); rad = np.hypot(q[:, 1], q[:, 2]); near = (np.abs(q[:, 0]) < .030) & (np.abs(q[:, 1]) < .032) & (q[:, 2] > -.004)
    a, b = sorted((X[ring, 0].min(), X[ring, 0].max())); r = X[ring]; half = len(ring) // 2; order = np.argsort(r[:, 0]); m = (np.interp(r[:, 0], [a, b], [r[np.argmin(r[:, 0]), 1], r[np.argmax(r[:, 0]), 1]])); up = r[:, 1] >= m
    def edge(sel): o = np.argsort(r[sel][:, 0]); e = el[ring][sel][o]; xs = r[sel][:, 0][o]; return lambda v: np.interp(np.clip(v, a, b), xs, e)
    eu, eo = edge(up), edge(~up); xv = X[:, 0]; U, L = eu(xv), eo(xv); gap = np.maximum(U - L, 0) * smooth(0, .0035, xv - a) * smooth(0, .0035, b - xv); fade = smooth(-.010, .001, xv - a) * smooth(-.010, .001, b - xv); top, bot = U + .62, L - .55; mid = (U + L) / 2
    tu, tl = np.clip((el - U) / (top - U), 0, 1), np.clip((L - el) / (L - bot), 0, 1); j = cKDTree(X[ring]).query(X)[1]; isup = np.where(d > 0, up[j], el > mid); inner = d > 0
    su = np.where(inner, 1 - smooth(2, 7, d), (1 - tu) ** 1.5) * isup; sd = np.where(inner, 1 - smooth(2, 7, d), (1 - tl) ** 1.6) * ~isup
    turn_ = (-gap * (1 - low) * close * su + gap * low * close * sd - dip * sd * .10) * fade * (near | inner); want = np.sqrt(np.maximum((Rb + .0015) ** 2 - q[:, 0] ** 2, (.55 * Rb) ** 2)); k = np.where(inner, 0, su * np.clip(2 * close, -1, 1) * np.minimum(1, gap / .3)) * fade * near * (1 - smooth(.55 * Rb, .92 * Rb, np.abs(q[:, 0]))); r2 = rad + (want - rad) * k * np.where(want > rad, 1 - tu, (1 - smooth(.05, .42, tu)) * .9)
    e2 = el + turn_; D = np.zeros_like(X); D[:, 1] = np.sin(e2) * r2 - q[:, 1]; D[:, 2] = np.cos(e2) * r2 - q[:, 2]; D[~(near | inner)] = 0
    if close <= 0: return D
    free = near & ~inner & (el > mid) & (tu < 1) & (xv > a - .010) & (xv < b + .009); free[ring] = False; D = relax(D, ~free); ball = np.sqrt(np.maximum((Rb + .0016) ** 2 - q[:, 0] ** 2, 0)) * (np.abs(q[:, 0]) < .97 * Rb)
    for again in (4, 2, 0):  # out of the ball, then smooth, then out of it again
        p = q + D; r = np.hypot(p[:, 1], p[:, 2]); f = np.where(free & (p[:, 2] > 0) & (r < ball), ball / np.maximum(r, 1e-6), 1.); D[:, 1] += p[:, 1] * (f - 1); D[:, 2] += p[:, 2] * (f - 1)
        if again: D = soften(D, again, hold=~free)
    return D
def shapes():
    out, extra = {}, {}
    def put(name, D, full=None): out[name] = D; extra[name] = full
    g = {k: unit_shape(k) for k in ['mouth-' + n for n in 'compression corner-puller depression-retraction depression elevation eversion open parling part-later protusion pursing retraction upward-retraction'.split()] + [f'{a}-{s}-{b}' for s in ('left', 'right') for a, b in (('eye', 'opened-up'), ('eye', 'slit'), ('eyebrows', 'down'), ('eyebrows', 'extern-up'), ('eyebrows', 'inner-up'), ('nose', 'elevation'), ('nose', 'dilatation'))] + ['neck-platysma', 'nose-compression']}
    G = lambda n: g[n][0]
    for s, l in (('Left', 'L'), ('Right', 'R')):
        w = side[s][:, None]; lo = s.lower(); sg = 1 if s == 'Left' else -1; c = CORNER * [sg, 1, 1]
        put('eyeBlink' + s, lids(l, 1.)); put('eyeBlink' + s + 'Half', lids(l, .5) - .5 * lids(l, 1.)); put('eyeSquint' + s, G(f'eye-{lo}-slit') * .55 + lids(l, .28, low=.55)); put('eyeWide' + s, lids(l, -.26, low=.10) + G(f'eyebrows-{lo}-extern-up') * .12)
        put('eyeLookDown' + s, lids(l, .42, low=-.10)); put('eyeLookUp' + s, lids(l, -.20, low=-.10)); e = EYES[0 if l == 'L' else 1][:3]; near = blob(e + [0, 0, .012], .011)[:, None]
        put('eyeLookIn' + s, near * [-sg * .0009, 0, 0]); put('eyeLookOut' + s, near * [sg * .0009, 0, 0])
        put('browDown' + s, G(f'eyebrows-{lo}-down')); put('browOuterUp' + s, G(f'eyebrows-{lo}-extern-up'))
        cheek = np.array([sg * .040, -.030, .010]); put('cheekSquint' + s, blob(cheek + [0, .004, 0], np.array([.018, .014, .03]))[:, None] * [0, .0042, .0026] + lids(l, .10, low=.9))
        put('noseSneer' + s, G(f'nose-{lo}-elevation') + .5 * half(G('mouth-upward-retraction'), 'up') * w * .5)
        put('mouthSmile' + s, G('mouth-corner-puller') * w + blob(cheek, np.array([.017, .015, .03]))[:, None] * [0, .0022, .0020]); put('mouthFrown' + s, G('mouth-depression') * w); put('mouthDimple' + s, G('mouth-retraction') * w * .55 + blob(c + [sg * .006, 0, 0], .007)[:, None] * [0, 0, -.0022])
        put('mouthStretch' + s, G('mouth-retraction') * w * .7 + G('mouth-depression') * w * .25 + G('neck-platysma') * w * .6); put('mouthPress' + s, G('mouth-compression') * w); put('mouthLowerDown' + s, half(G('mouth-open'), 'low') * w * (.32 * smooth(-.102, -.078, y))[:, None]); put('mouthUpperUp' + s, half(G('mouth-upward-retraction'), 'up') * w)
        m = blob([0, -.066, .03], np.array([.034, .020, .05]))[:, None]; put('mouth' + s, m * [sg * .0062, 0, -.0006]); put('jaw' + s, JAW[:, None] * [sg * .0065, 0, 0], lambda p, s_=sg: [s_ * .0065, 0, 0])
    put('browInnerUp', G('eyebrows-left-inner-up') + G('eyebrows-right-inner-up'))
    deg = 17.; J = (turn(X, deg) - X) * JAW[:, None]; put('jawOpen', J, lambda p: turn(p - O, deg) + O - p); put('jawForward', JAW[:, None] * [0, -.0006, .0062], lambda p: [0, -.0006, .0062])
    # The lips stay together while the jaw goes down: how far a point falls is asked of its place alone, not of the lip it
    # hangs on, so nothing that touches at rest can part or cross.
    c_ = abs(CORNER[0]); near_m = np.sqrt((x / .050) ** 2 + ((y + .069) / .032) ** 2); b_ = (1 - smooth(.62, 1., near_m)) * smooth(-.036, -.020, z); fall = np.interp(y, [-.098, -.090, -.082, -.0745, -.0665, -.058, -.050], [1., .86, .52, .28, .20, .12, 0]) * (1 - .25 * smooth(.012, .036, np.abs(x)))
    put('mouthClose', (turn(X, deg) - X) * (b_ * (fall - JAW))[:, None])
    put('mouthFunnel', G('mouth-protusion') * .8 + G('mouth-eversion') * .7 + half(G('mouth-open'), 'low') * .22); put('mouthPucker', G('mouth-pursing') + G('mouth-protusion') * .35)
    put('mouthRollLower', half(G('mouth-compression'), 'low') * .6 + roll('low')); put('mouthRollUpper', half(G('mouth-compression'), 'up') * .6 + roll('up'))
    chin = blob([0, -.094, .02], np.array([.024, .018, .04]))[:, None]; put('mouthShrugLower', chin * [0, .0042, .0012] + half(G('mouth-elevation'), 'low') * .8); put('mouthShrugUpper', half(G('mouth-elevation'), 'up') * .35 + blob([0, -.058, .03], np.array([.026, .010, .04]))[:, None] * [0, .0022, .0008])
    put('cheekPuff', sum(blob([s_ * .043, -.060, .008], np.array([.019, .020, .032]))[:, None] * N * .0085 for s_ in (-1, 1)) + blob([0, -.060, .035], np.array([.028, .012, .03]))[:, None] * N * .0022)
    put('tongueOut', np.zeros_like(X), None); keep = np.exp(-((y + .0665) / .009) ** 2) * (np.abs(x) < c_ + .004) * (z > -.03) > .35
    for k in out:
        if k.startswith(('mouth', 'cheek', 'nose', 'brow')) and k != 'mouthClose': out[k] = soften(out[k], 5, hold=keep)
    return out, extra
UPLOW = {}
def half(D, which):
    """only the upper or the lower lip's share"""
    w = 1 - smooth(-.0705, -.0635, y) if which == 'low' else smooth(-.0705, -.0635, y); t = smooth(abs(CORNER[0]) + .001, abs(CORNER[0]) - .008, np.abs(x)) * (z > -.03); w = (JAW_SIDE if which == 'low' else 1 - JAW_SIDE) * t + (1 - smooth(-.0745, -.0585, y) if which == 'low' else smooth(-.0745, -.0585, y)) * (1 - t); return D * w[:, None]
def roll(which): s = JAW_SIDE if which == 'low' else 1 - JAW_SIDE; m = np.exp(-((y - (-.0745 if which == 'low' else -.0640)) / .005) ** 2) * (np.abs(x) < abs(CORNER[0])) * smooth(abs(CORNER[0]), abs(CORNER[0]) - .010, np.abs(x)) * (z > .01) * s; return m[:, None] * [0, .0012 if which == 'low' else -.0012, -.0022]
def lip_side():
    """1 for everything that hangs on the lower lip, 0 for the upper: decided on the net, not by height, since the lips touch"""
    up = [LOC[v] for v in M.CHAIN['lipsUpper']]; lo = [LOC[v] for v in M.CHAIN['lipsLower']]; up += [int(MIR1[i]) for i in up]; lo += [int(MIR1[i]) for i in lo]; up += [LOC[474]]; lo += [LOC[493]] if 493 in LOC else []
    a = cg.dijkstra(A1, indices=up, unweighted=True, min_only=True); b = cg.dijkstra(A1, indices=lo, unweighted=True, min_only=True); return smooth(-1.2, 1.2, a - b)
N = C.normals(X, F.T1); JAW_SIDE = lip_side(); lipzone = (np.abs(x) < abs(CORNER[0])) & (y > -.084) & (y < -.050) & (z > -.035); t = smooth(abs(CORNER[0]) + .001, abs(CORNER[0]) - .009, np.abs(x)) * lipzone; JAW = JAW * (1 - t) + JAW_SIDE * t
def soften(w, k=6, hold=None):
    L = sp.diags(1 / np.asarray(A1.sum(1)).ravel()) @ A1
    for _ in range(k): v = .5 * w + .5 * (L @ w); w = v if hold is None else np.where(hold if w.ndim == 1 else hold[:, None], w, v)
    return w
JAW = soften(JAW, 5, hold=lipzone & (np.abs(x) < abs(CORNER[0]) - .010))
# beyond the corners the lining falls as the skin before it does
_o = np.where((INSIDE < .1) & (z > -.03) & (np.abs(y + .0665) < .04))[0]; _k = _o[cKDTree(X[_o]).query(X)[1]]; _w = smooth(.3, .7, INSIDE) * smooth(abs(CORNER[0]) - .007, abs(CORNER[0]) - .001, np.abs(x)); JAW = JAW * (1 - _w) + JAW[_k] * _w

# ------------------------------------------------------------ hair regions and the way it lies
def regions():
    ear = np.zeros(N0, bool); ids = np.array(F.IDS); ear[(ids >= 12005) & (ids <= 12370)] = True; ear |= ear[F.MIR]; ear = (np.asarray(F.S1 @ ear.astype(float)) > .5) & (np.linalg.norm((np.abs(X) * [1, 0, 0] + X * [0, 1, 1] - (marks0['earTop'] + marks0['earLobe']) / 2) / [.030, .042, .026], axis=1) < 1)
    c = np.array([0, 0, -.075]); ph = np.degrees(np.arctan2(np.abs(x), z - c[2])); y = X[:, 1]; trag = marks0['tragus']; et = marks0['earTop']; pt = np.degrees(np.arctan2(trag[0], trag[2] - c[2])); pb = np.degrees(np.arctan2(marks0['earBack'][0], marks0['earBack'][2] - c[2]))
    line = np.interp(ph, [0, 14, 26, 34, 42, pt - 25, pt - 21, pt - 8, pt - 4, pb + 2, pb + 8, 140, 180], [.064, .064, .060, .052, .036, .020, -.031, -.031, et[1] + .008, et[1] + .004, -.042, -.072, -.079]); scalp = smooth(-.004, .004, y - line) * ~ear
    cheek = np.interp(np.abs(x), [0, .010, .022, .030, .045, .060, .075], [-.0510, -.0510, -.054, -.060, -.054, -.040, -.026]); lowd = np.interp(z, [-.04, -.01, .02], [-.098, -.134, -.150]); lipm = region_lip(); beard = smooth(-.004, .005, cheek - y) * smooth(-.012, .006, y - lowd) * smooth(trag[2] - .004, trag[2] + .008, z) * ~ear * (1 - lipm) * (1 - scalp); beard *= np.where((np.abs(x) < .016) & (y > -.096) & (y < -.083) & (z > 0), .75, 1.) * (DEEP <= 0) * (inside_mouth() < .5) * (np.linalg.norm(X - [0, -.050, .035], axis=1) > .010)
    brow, _ = brows(); lid = sum(np.exp(-(np.maximum(0, -S.socket(r)[1]) / 5.) ** 2) * (S.socket(r)[1] > -14) for r in (False, True)); return dict(scalp=scalp, beard=np.clip(beard, 0, 1), brow=brow, lip=lipm, lid=np.clip(lid, 0, 1)), ear
def front():
    V = F.Views(F.M.VIEWS, float(Z['far'])); [V.p.__setitem__(str(n), q) for n, q in zip(Z['views'], Z['cams'])]; return V.cam('front').see(X / SIZE + MID_)[:, :2]
def poly(names, soft=2.2):
    import cv2
    q = front(); w = np.zeros(N1)
    for n in names: p = np.array(M.VIEWS['front'][n], 'f4').reshape(-1, 1, 2); d = np.array([cv2.pointPolygonTest(p, (float(a), float(b)), True) for a, b in q]); w = np.maximum(w, smooth(-soft, soft, d))
    return w * (N[:, 2] > .1) * (z > 0)
def brows():
    """how dense the brows are, and which way their hairs lie: read off the front picture in M.BROW. A hair reaches above its root, so the roots end a little below the upper edge. Upright at the nose, then outward; the upper ones lean down and the lower ones up, so that they run together to the tail"""
    q = front(); w = np.zeros(N1); a = np.zeros(N1)
    for s_, t in M.BROW.items():
        t = np.array(sorted(t), float); hi, lo, d = (np.interp(q[:, 0], t[:, 0], t[:, k]) for k in (1, 2, 3)); hi = hi + np.interp(np.abs(q[:, 0] - 203.4), [18, 40, 70, 100], [5.5, 3.2, 1.6, .5]); v = (lo - q[:, 1]) / np.maximum(lo - hi, 1.); on = smooth(-.10, .16, v) * (1 - .62 * smooth(.42, .95, v)) * smooth(1.18, .92, v) * d * (q[:, 0] > t[0, 0] - 2) * (q[:, 0] < t[-1, 0] + 2)
        u = np.abs(q[:, 0] - 203.4); lean = np.interp(u, [15, 21, 28, 38, 52, 68, 84, 102], [70, 62, 46, 25, 10, -4, -18, -26]) + (.5 - np.clip(v, 0, 1)) * np.interp(u, [18, 34, 60, 100], [0, 34, 40, 14]); mine = (q[:, 0] < 203.4) == (s_ == 'R'); w = np.where(mine, on, w); a = np.where(mine, lean, a)
    a = np.radians(a); return w * (N[:, 2] > .05) * (z > 0), np.c_[np.sign(x) * np.cos(a), np.sin(a), 0 * a]
def region_lip():
    import cv2
    c = M.VIEWS['front']['curves']; ring = c['lipUpR'][::-1] + [M.VIEWS['front']['points']['cupidDip']] + c['lipUpL'] + c['lipLowL'][::-1][1:] + c['lipLowR'][1:-1]; p = np.array(ring, 'f4').reshape(-1, 1, 2); q = front(); d = np.array([cv2.pointPolygonTest(p, (float(a), float(b)), True) for a, b in q]); w = smooth(-1.2, 1.2, d) * (z > .008); return np.maximum(w, inside_mouth() * (z > .012))
def grow(reg, ear):
    """which way hair lies: away from the whorl over the skull, forward over the brow, down at the sides and the nape; the beard down and forward"""
    whorl = np.array([.008, X[:, 1].max() - .012, -.112]); far = cg.dijkstra(edge_length(X), indices=[int(np.argmin(np.linalg.norm(X - whorl, axis=1)))], min_only=True); e = sp.triu(A1).tocoo(); d = X[e.col] - X[e.row]; l = np.maximum(np.linalg.norm(d, axis=1), 1e-5); g = np.zeros_like(X); s = ((far[e.col] - far[e.row]) / l ** 2)[:, None] * d; np.add.at(g, e.row, s); np.add.at(g, e.col, s); g = unit(g)
    top = smooth(.03, .10, y); g += np.c_[0 * x, -.8 * (1 - top), .35 * smooth(-.09, 0, z) * top + .15 * smooth(-.05, -.02, z)]; b = np.c_[.35 * np.sign(x) * smooth(.004, .02, np.abs(x)) * smooth(-.078, -.058, X[:, 1]), -np.ones(N1), .25 - .55 * smooth(-.10, -.13, y)]; br = brows()[1]; g = unit(g) * reg['scalp'][:, None] + unit(b) * np.maximum(reg['beard'], .02)[:, None] * (1 - reg['scalp'])[:, None] 
    tang = lambda v: unit(v - np.sum(v * N, 1, keepdims=True) * N); g = tang(soften(tang(g), 14)); near = smooth(.02, .10, soften(reg['brow'], 3))[:, None]; return tang(g * (1 - near) + tang(br) * near)

# ------------------------------------------------------------ joints
BONES = ['Spine2', 'L_Clavicle', 'R_Clavicle', 'Neck', 'Head']
def weights(P):
    q = R['head']; which = {'Neck': 3, 'Head': 4, 'Spine2': 0, 'Spine1': 0, 'L_Clavicle': 1, 'L_UpperArm': 1, 'R_Clavicle': 2, 'R_UpperArm': 2}; col = np.array([which.get(n, 4) for n in R['names']]); d, i = cKDTree(q['p']).query(P, k=6); k = 1 / (d + .003) ** 2; k /= k.sum(1, keepdims=True); w = np.zeros((N1, 5))
    for a in range(6):
        for b in range(4): w[np.arange(N1), col[q['j'][i[:, a], b]]] += k[:, a] * q['w'][i[:, a], b]
    w /= w.sum(1, keepdims=True); up = smooth(-.012, .030, P[:, 1] - REST['Neck'][1] - .061 + .55 * (P[:, 2] - REST['Neck'][2]))[:, None]; w = w * (1 - up) + np.array([0, 0, 0, 0, 1]) * up; w = soften(w, 10); return w / w.sum(1, keepdims=True)

def light(points, uv, index, want, keepw=None):
    """the city's own reducer, through node"""
    d = tempfile.mkdtemp(dir=TMP); put = lambda n, a: (a.tofile(d + '/' + n), d + '/' + n)[1]; job = dict(points=put('p', points.astype('<f4')), uv=put('u', uv.astype('<f4')), jobs=[dict(index=put('i', index.astype('<u4').ravel()), share=want / len(index), out=d + '/o', **({'keep': put('k', keepw.astype('u1'))} if keepw is not None else {}))]); json.dump(job, open(d + '/job', 'w')); print(subprocess.run(['node', HERE + '/kin_lod.mjs', d + '/job'], check=True, capture_output=True, text=True).stdout.strip()); return np.fromfile(d + '/o', '<u4').reshape(-1, 3)

def behind_lips(t, at):
    """closes the open edge between the lips of the lightest mesh, corner to corner: without it one sees the sky through his head when he speaks"""
    g = at[t]; e = np.vstack([g[:, [0, 1]], g[:, [1, 2]], g[:, [2, 0]]]); use = dict(zip(g.ravel(), t.ravel())); have = set(map(tuple, e)); nxt = {}
    for a, b in e:
        if (b, a) not in have and INSIDE[a] > .02: nxt[b] = a  # the new triangles run the other way round
    ring = [min(nxt, key=lambda i: P[i, 0])]
    while nxt[ring[-1]] != ring[0]: ring.append(nxt[ring[-1]])
    assert len(ring) == len(nxt), (len(ring), len(nxt)); k = int(np.argmax(P[ring, 0])); one, two = ring[:k + 1], [ring[0], *ring[:k - 1:-1]]; i = j = 0; out = []
    while i < len(one) - 1 or j < len(two) - 1:
        if j == len(two) - 1 or i < len(one) - 1 and P[one[i + 1], 0] < P[two[j + 1], 0]: out.append((one[i], one[i + 1], two[j])); i += 1
        else: out.append((one[i], two[j + 1], two[j])); j += 1
    return np.array([[use[v] for v in f] for f in out if len(set(f)) == 3])

def main():
    reg, ear = regions(); G = grow(reg, ear); W = weights(P); D, extra = shapes(); normal = lambda p: C.normals(p, F.T1); Nm = normal(P); sky = C.sky(P, Nm, F.T1, k=48)
    # one list of points: skin, teeth, tongue, each with its own share in the three meshes
    a1, u1, t1 = split(T1, W1); a0, u0, t0 = split(T0, W0); look = {(p, *k): i for i, (p, k) in enumerate(zip(a1, np.round(u1 * 32768).astype(int).tolist()))}; to = np.array([look[p, *k] for p, k in zip(a0, np.round(u0 * 32768).astype(int).tolist())]); t0 = to[t0]
    tooth_keep = np.ones(len(tt), bool); pa, pu, pt_ = split(tt, UT); ga, gu, gt_ = split(gt, UG)
    less = dict(np.load(LESS)) if os.path.exists(LESS) else {}  # which triangles the lighter meshes keep was found once: so the points keep their numbers when the shape changes, and hair, body and lines still fit
    if not less: front = np.where((TP[pa][:, 2] > .088) & ~teeth_parts()[1][pa], 3, 0); less = dict(teeth_near=light(TP[pa], pu, pt_, 4400, front), teeth_middle=light(TP[pa], pu, pt_, 700))
    teeth_n, teeth_m = less['teeth_near'].astype(int), less['teeth_middle'].astype(int)
    lk = np.clip(1 + 5 * (reg['lid'] > .5) + 4 * (reg['lip'] > .3) + 3 * ear, 0, 8)[a1]
    if 'skin_light' not in less: less['skin_light'] = light(P[a1], u1, t0[~(INSIDE[a1][t0] > .6).all(1)], 2600); np.savez_compressed(LESS, **{k: v.astype('u2') for k, v in less.items()})
    small = less['skin_light'].astype(int)  # far off the mouth has no lining: reduced, it came through the cheek; a cloth behind the lips closes it
    small = np.vstack([small, behind_lips(small, a1)])
    skin = dict(near=t1, middle=t0, light=small); teeth = dict(near=teeth_n, middle=teeth_m, light=teeth_m[:0]); tong_ = dict(near=gt_, middle=gt_, light=gt_[:0])
    # numbering: light first
    ns, nt = len(a1), len(pa); allT = {k: [skin[k], teeth[k] + ns, tong_[k] + ns + nt] for k in ('light', 'middle', 'near')}; rank = np.full(ns + nt + len(ga), 9)
    for r, k in ((2, 'near'), (1, 'middle'), (0, 'light')):
        for t in allT[k]: rank[np.unique(t)] = r
    order = np.argsort(rank, kind='stable'); order = order[rank[order] < 9]; new = np.full(len(rank), -1); new[order] = np.arange(len(order)); n = len(order); assert n < 65536, n
    src = np.r_[a1, pa + N1, ga + N1 + len(TP)][order]; uv = np.vstack([u1, pu, gu])[order]; tn = C.normals(TP, tt); gn = C.normals(GP, gt); allP = np.vstack([P, TP, GP]); allN = np.vstack([Nm, tn, gn]); m = N1 + len(TP) + len(GP)
    index, tiers = [], []; at = 0
    for k in ('near', 'middle', 'light'):
        parts = [];
        for name, t in zip(('skin', 'teeth', 'tongue'), allT[k]): q = new[t].astype('<u2'); assert (new[t] >= 0).all(); index.append(q.ravel()); parts.append(dict(name=name, start=at, count=int(q.size))); at += q.size
        tiers.append(dict(name=k, points=int(np.concatenate([new[t].ravel() for t in allT[k]]).max() + 1), start=parts[0]['start'], count=sum(p['count'] for p in parts), parts=parts, triangles=sum(p['count'] for p in parts) // 3))
    pad = lambda a, fill=0.: np.concatenate([a, np.full((m - N1, *a.shape[1:]), fill)])[src]
    upper = TP[:, 1] > np.median(TP[:, 1]); jaw_all = np.r_[JAW, np.where(low_teeth(), 1., 0.), np.ones(len(GP))][src]; w = np.vstack([W, np.tile([0, 0, 0, 0, 1.], (m - N1, 1))])[src]; si = np.argsort(-w, 1)[:, :4]; sw = np.take_along_axis(w, si, 1); sw = np.round(sw / sw.sum(1, keepdims=True) * 255).astype(int); sw[:, 0] += 255 - sw.sum(1)
    origin = O.copy(); SCP = .36; shp, dat, dpos, dnor, start, scales, turned = [], [], [], [], 0, {}, {}
    for name, d in D.items():
        a = np.zeros((m, 3)); a[:N1] = d; f = extra[name]
        if f is not None:
            for lo, pts, k in ((N1, TP, low_teeth()), (N1 + len(TP), GP, np.ones(len(GP), bool))): a[lo:lo + len(pts)][k] = np.broadcast_to(f(pts) if callable(f) else f, pts.shape)[k]
        if name == 'tongueOut': g = GP - O; t = smooth(np.percentile(g[:, 2], 25), g[:, 2].max(), g[:, 2]); a[N1 + len(TP):] = np.c_[0 * t, -.0100 * t ** 2 + .001 * t, .034 * t]
        turned[name] = a; at_ = lambda d: np.vstack([normal((allP + d)[:N1]), C.normals((allP + d)[N1:N1 + len(TP)], tt), C.normals((allP + d)[N1 + len(TP):], gt)])
        # a shape that is only ever used on top of another is lit as the sum of the two
        nn = at_(a) - allN if name != 'mouthClose' and not name.endswith('Half') else at_(turned['jawOpen'] + a) - at_(turned['jawOpen']) if name == 'mouthClose' else at_(turned[name[:-4]] / 2 + a) - (at_(turned[name[:-4]]) + allN) / 2; size = np.linalg.norm(a, axis=1); hit = np.where((size[src] > 6e-5) | (np.abs(nn[src]).max(1) > .035) & (cKDTree(allP[size > 6e-5]).query(allP)[0][src] < .004 if (size > 6e-5).any() else False))[0]
        s = float(np.abs(a[src][hit]).max()) if len(hit) else 1e-6; scales[name] = s; shp.append(dict(name=name, start=start, count=len(hit), **({'between': name[:-4]} if name.endswith('Half') else {}))); start += len(hit); dat.append(hit.astype('<u2')); dpos.append(B.i16(a[src][hit], s)); dnor.append(B.i16(nn[src][hit] / 2, 1))
    first = {}
    for i, s in enumerate(src): first.setdefault(int(s), i)
    pt = lambda b, right=False: first[int(MIR1[LOC[b]]) if right else LOC[b]]; mk = {**{k + s: pt(v[0], s == 'R') for k, v in M.POINT.items() for s in 'LR'}, **{k: pt(v[0]) for k, v in M.MID.items()}}
    loops = {f'{k}{s}': [pt(v, s == 'R') for v in c] for k, c in M.CHAIN.items() for s in 'LR'}; loops['lidRingL'] = [first[int(i)] for i in RING['L']]; loops['lidRingR'] = [first[int(i)] for i in RING['R']]; loops['rim'] = [first[int(i)] for i in rim_order()]
    gv, gt2 = S.globe([0, 0, 0, S.EYE_R]); gv = gv * SIZE; meta = dict(what='head, neck and upper breast of Lykos; see pipeline/build_hero_head.py', points=n, origin=origin.tolist(), scale=dict(position=SCP, shapes=scales), bones=BONES, jawBone='MJaw', tiers=tiers, shapes=shp, regions=list(reg), marks=mk, loops=loops,
        eyes=[dict(side=s, centre=(e[:3] + O).round(6).tolist(), r=float(e[3]), iris=IRIS, pupil=.0021, joint=j) for s, e, j in zip('LR', EYES, ('LEye', 'REye'))], jaw=dict(pivot=(PIVOT + O).tolist(), open=17), sources='MakeHuman base mesh, targets, teeth and tongue (CC0); shape after the owner\'s pictures')
    arrays = dict(position=B.i16(allP[src] - origin, SCP), normal=B.i16(allN[src], 1), uv=np.round(np.clip(uv, 0, 1) * 65535).astype('<u2'), index=np.concatenate(index), skinIndex=si.astype('u1'), skinWeight=sw.astype('u1'), jaw=np.round(np.clip(jaw_all, 0, 1) * 255).astype('u1'), **{k: np.round(np.clip(pad(v), 0, 1) * 255).astype('u1') for k, v in reg.items()}, grow=np.round(pad(G) * 127).astype('i1'), open=np.round(np.clip(np.r_[sky, np.r_[.10 + .85 * smooth(.072, .118, TP[:, 2]), .06 + .40 * smooth(.080, .112, GP[:, 2])]][src], 0, 1) * 255).astype('u1'),
        dAt=np.concatenate(dat), dPos=np.vstack(dpos), dNor=np.vstack(dnor), ballPosition=gv.astype('<f4'), ballIndex=gt2.astype('<u2'))
    B.pack(OUT, meta, arrays); print(OUT, round(os.path.getsize(OUT) / 1e6, 2), 'MB', n, 'points', [(t['name'], t['points'], t['triangles'], [p['count'] // 3 for p in t['parts']]) for t in tiers], len(shp), 'shapes', start, 'rows'); print('rim gap to the breast mm', np.round(np.abs(GAP[RIM0]).max() * 1e3, 1))
    np.savez_compressed(TMP + '/hero-head-check.npz', P=P, T=F.T1, D=np.stack(list(D.values())).astype('f4'), names=list(D), G=G, JAW=JAW, W=W, TP=TP, tt=tt, GP=GP, gt=gt, low=low_teeth(), **reg)
    if OUT == touch.BIN: touch.main()  # the wings of the nose drawn in; after this hero_shapes.py --shapes, then hair and body
def low_teeth(): return teeth_parts()[2]
def rim_order():
    e = np.sort(np.vstack([Q0[:, [k, (k + 1) % 4]] for k in range(4)]), 1); u, c = np.unique(e, axis=0, return_counts=True); u = u[c == 1]; nb = {}
    for a, b in u: nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
    s = u[0][0]; r = [s]; last = None
    while True:
        q = [v for v in nb[r[-1]] if v != last]; last = r[-1]
        if q[0] == s or len(r) > len(nb): return r
        r.append(q[0])
if __name__ == '__main__': main()
