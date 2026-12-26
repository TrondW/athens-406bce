"""Finds the head of Lykos behind the owner's pictures. Writes hero-head-shape.npz, which build_hero_head.py uses.

Run: python3.11 pipeline/hero_head_fit.py [stage ...]     (needs the owner's pictures, which are not in the repository)
1. cameras (long lens) and the mix of MakeHuman's shapes (CC0) that come nearest to marks and outlines;
2. free movement of the points of the base mesh, smooth, with a price on lopsidedness.
Marks are in hero_head_marks.py. Lengths in metres, origin between the eyes, x to his left, z forward."""
import os, sys, glob, gzip
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.optimize import lsq_linear
from scipy.spatial import cKDTree
import build_cast as B, clay as C, hero_head_marks as M
WORK = '/Volumes/Loadstar/Code/athens-work/hero10/h-base/'; REF = '/Volumes/Loadstar/Code/athens-work/hero10/reference/'
HERE = os.path.dirname(os.path.abspath(__file__))
D = B.D + 'targets/'

# ---------------------------------------------------------------- mesh: head, neck and the breast down to the cloth
P0 = B.BASE + B.macro(dict(sex='male', age=25, weight=.5, muscle=.62)); EYE = {q: P0[B.joint[f'{q}-eye']].mean(0) for q in 'lr'}; MID = (EYE['l'] + EYE['r']) / 2; SC = .0635 / (EYE['l'][0] - EYE['r'][0])
met = lambda p: (p - MID) * SC
P0 = met(P0)
FACES = [f for f in B.GROUPS['body'] if min(P0[c[0]][1] for c in f) > -.300 and max(abs(P0[c[0]][0]) for c in f) < .200]
IDS = sorted({c[0] for f in FACES for c in f}); LOC = {v: i for i, v in enumerate(IDS)}; N0 = len(IDS)
Q = np.array([[LOC[c[0]] for c in f] for f in FACES])
def subdivide(F, n):
    """Catmull-Clark on quads: matrix from n points to the finer ones, the finer quads."""
    e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); E, inv, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(F.shape); nf, ne = len(F), len(E)
    fp = sp.csr_matrix((np.full(4 * nf, .25), (np.repeat(np.arange(nf), 4), F.ravel())), (nf, n)); inner = cnt == 2
    ef = sp.csr_matrix((np.ones(4 * nf), (inv.ravel(), np.repeat(np.arange(nf), 4))), (ne, nf)); ev = sp.csr_matrix((np.ones(2 * ne), (np.repeat(np.arange(ne), 2), E.ravel())), (ne, n))
    w = np.where(inner, .25, .5); ep = sp.diags(w) @ ev + sp.diags(np.where(inner, .25, 0)) @ ef @ fp
    rim = np.zeros(n, bool); rim[E[~inner].ravel()] = True; val = np.bincount(F.ravel(), minlength=n).astype(float)
    A = ev.T @ ev; A.setdiag(0); A.eliminate_zeros(); vf = sp.csr_matrix((np.ones(4 * nf), (F.ravel(), np.repeat(np.arange(nf), 4))), (n, nf)); k = np.maximum(val, 1)
    V = sp.diags((k - 2) / k) + sp.diags(1 / k ** 2) @ A + sp.diags(1 / k ** 2) @ vf @ fp
    r = E[~inner]; R = sp.csr_matrix((np.ones(2 * len(r)), (r.ravel(), r[:, ::-1].ravel())), (n, n)); deg = np.asarray(R.sum(1)).ravel(); b = rim & (deg == 2)
    V = sp.diags((~rim).astype(float)) @ V + sp.diags(np.where(b, .75, np.where(rim, 1, 0))) + sp.diags(np.where(b, .125, 0)) @ R
    S = sp.vstack([V, fp, ep]).tocsr(); fi, ei = n + np.arange(nf), n + nf + inv
    G = np.concatenate([np.stack([F[:, a], ei[:, a], fi, ei[:, a - 1]], 1) for a in range(4)]); return S, G
S1, Q1 = subdivide(Q, N0); T1 = np.concatenate([Q1[:, [0, 1, 2]], Q1[:, [0, 2, 3]]])
_e = np.sort(np.stack([Q1, np.roll(Q1, -1, 1)], -1).reshape(-1, 2), 1); _u, _i, _c = np.unique(_e, axis=0, return_inverse=True, return_counts=True); _f = np.repeat(np.arange(len(Q1)), 4); o = np.argsort(_i, kind='stable'); st = np.r_[0, np.cumsum(_c)][:-1]
two = _c == 2; EDGE = _u[two]; EF = np.c_[_f[o][st[two]], _f[o][st[two] + 1]]
MIR = cKDTree(B.BASE[IDS] * [-1, 1, 1]).query(B.BASE[IDS]); assert MIR[0].max() < .02, MIR[0].max(); MIR = MIR[1]  # MIR[i]: the point on the other side

# ---------------------------------------------------------------- MakeHuman's shapes
def shapes():
    cache = WORK + 'targets.npz'
    if not os.path.exists(cache):
        names, L = [], []
        for d in ('cheek', 'chin', 'ears', 'eyebrows', 'eyes', 'forehead', 'head', 'mouth', 'neck', 'nose', 'asym'):
            for p in sorted(glob.glob(f'{D}{d}/*.target.gz')):
                n = f'{d}/' + os.path.basename(p)[:-10]
                if 'asymm-' in n: continue
                v = B.target(n) * SC
                if np.abs(v[IDS]).max() > 1e-5: names.append(n); L.append(v.astype('f4'))
        base = B.macro(dict(sex='male', age=25, weight=.5, muscle=.62))
        for n, c in {'macro/older': dict(sex='male', age=60, weight=.5, muscle=.62), 'macro/lean': dict(sex='male', age=25, weight=0, muscle=.62), 'macro/heavy': dict(sex='male', age=25, weight=1, muscle=.62), 'macro/strong': dict(sex='male', age=25, weight=.5, muscle=1)}.items():
            q = B.macro(c); d = (q - base) * SC; d -= (d[B.joint['l-eye']].mean(0) + d[B.joint['r-eye']].mean(0)) / 2; names.append(n); L.append(d.astype('f4'))
        np.savez(cache, names=names, T=np.stack(L))
    z = np.load(cache); return [str(x) for x in z['names']], z['T'].astype(float)

# ---------------------------------------------------------------- what the pictures say
OUT_OK = {'front': lambda x, y: ((y > 588) & (y < 742) & (x > 30) & (x < 368)),
          'left34': lambda x, y: ((x < 1720) & (y > 487) & (y < 726)) | ((x > 1900) & (y > 630) & (y < 730)),
          'right34': lambda x, y: ((x > 675) & (y > 487) & (y < 728)) | ((x < 520) & (y > 630) & (y < 730)),
          'right': lambda x, y: ((x > 1000) & (((y > 424) & (y < 466)) | ((y > 491) & (y < 780)))) | ((x < 900) & (y > 640) & (y < 728)),
          'back34': lambda x, y: ((x > 1470) & (((y > 432) & (y < 462)) | ((y > 517) & (y < 762)))) | ((x < 1300) & (y > 640) & (y < 728))}
HAIR = {'front': 19, 'left34': 19, 'right34': 19, 'right': 19, 'back34': 19}  # how far the hair stands off the skull, points
def dense(c, step=2.):
    c = np.array(c, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    from scipy.interpolate import PchipInterpolator as I
    s = np.linspace(0, d[-1], max(4, int(d[-1] / step))); return np.c_[I(d, c[:, 0])(s), I(d, c[:, 1])(s)]
def outline(name):
    sys.path.insert(0, WORK); import edges; return edges.outline(name)
def picture():
    P = {}
    for n, v in M.VIEWS.items():
        q, N, k = outline(n); ok = OUT_OK[n](q[:, 0], q[:, 1]) & (k != 2); skin = (q[ok][::3], N[ok][::3])
        x0, x1 = v['box']; h = (k == 1) & (q[:, 1] < (600 if n in ('right', 'back34') else 440)) & (q[:, 1] < 640); 
        if n in ('right', 'back34'): h &= ~((q[:, 0] > (1090 if n == 'right' else 1490)) & (q[:, 1] > 330))
        hq = q[h][::12] - N[h][::12] * HAIR[n]
        lines = []
        for key, out in (('jaw', None), ('nose', None)):
            if key in v:
                c = dense(v[key], 3.); t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); m = np.c_[t[:, 1], -t[:, 0]]; mid = np.array([np.mean([p[0] for p in v['points'].values()]), 560])
                m *= np.sign(np.sum(m * (c - mid), 1))[:, None]; lines.append((c, m, key))
        P[n] = dict(skin=skin, hair=(hq, N[h][::12]), lines=lines, points=v['points'], curves={a: dense(b, .5) for a, b in v['curves'].items()}, yaw=v['yaw'], box=v['box'])
    return P

# rows of vertices -> matrix on base points
def row(vs, k=None): return {v: 1 / len(vs) for v in vs}
def on(vs, right=False):
    r = np.zeros(N0); 
    for v in vs: r[LOC[v]] += 1 / len(vs)
    if right: r = r[MIR]
    return sp.csr_matrix(r) 
def marks():
    """name -> matrix row on the points of the fine mesh's parents"""
    R = {}
    up = lambda vs, right: S1[:N0].T @ np.asarray(on(vs, right).todense()).ravel()
    for n, vs in M.POINT.items():
        for s in 'LR': R[n + s] = sp.csr_matrix(up(vs, s == 'R'))
    for n, vs in M.MID.items(): R[n] = sp.csr_matrix(up(vs, False))
    ch = {}
    for n, vs in M.CHAIN.items():
        for s in 'LR': ch[n + s] = sp.vstack([sp.csr_matrix(up([v], s == 'R')) for v in vs]).tocsr()
    pad = lambda A: sp.hstack([A, sp.csr_matrix((A.shape[0], 2))]).tocsr(); R, ch = {k: pad(v) for k, v in R.items()}, {k: pad(v) for k, v in ch.items()}
    for i, s in enumerate('LR'): R['iris' + s] = sp.csr_matrix(([1.], ([0], [N0 + i])), (1, N0 + 2))
    return R, ch
HAIRW = .22
IRIS = .0118  # iris plane before the centre of the eyeball

class Views:
    """five cameras: turn (3), log scale, centre (2)"""
    def __init__(s, pic, far=2.6): s.pic = pic; s.names = list(pic); s.far = far; s.p = {n: np.array([v['yaw'], .0, .0, np.log(1770), np.mean(v['box']) if n in ('front',) else np.mean(v['box']) + (0 if 'back' not in n else 0), 494.]) for n, v in pic.items()}
    def cam(s, n, p=None):
        p = s.p[n] if p is None else p; return C.Camera(C.turn(*p[:3]), np.exp(p[3]), p[4:6], (2000, 1125), s.far)
    def lin(s, n, X):
        """points of X in view n, derivative by X (k,2,3) and by the camera (k,2,6)"""
        c = s.cam(n); q = c.see(X); R = c.R; e = c.eye(); d = q[:, 2]; k = c.scale * c.far / d; u = (q[:, :2] - c.centre)
        J = k[:, None, None] * R[None, :2] - (u / d[:, None])[:, :, None] * R[2][None, None]
        A = np.zeros((len(X), 2, 6))
        for i in range(6):
            h = 1e-4 if i < 4 else .1; p = s.p[n].copy(); p[i] += h; A[:, :, i] = (s.cam(n, p).see(X)[:, :2] - q[:, :2]) / h
        return q, J, A

_MARKS = None
S1P = sp.hstack([S1, sp.csr_matrix((S1.shape[0], 2))]).tocsr()
def residuals(V, Xb, use=('points', 'curves', 'skin', 'hair', 'lines'), report=False):
    """list of (view, kind, weight, rows on base points, J (k,3), camera J (k,6), value) from the present shape"""
    global _MARKS
    if _MARKS is None: _MARKS = marks()
    X1 = S1P @ Xb; fn = np.cross(X1[Q1[:, 2]] - X1[Q1[:, 0]], X1[Q1[:, 3]] - X1[Q1[:, 1]]); fc = X1[Q1].mean(1); vn = C.normals(X1, T1); R, CH = _MARKS; out = []; stats = {}
    for n in V.names:
        pic = V.pic[n]; st = stats[n] = {}
        if 'points' in use:
            ks = [k for k in pic['points'] if k in R and not k.startswith('iris')]; A = sp.vstack([R[k] for k in ks]).tocsr(); q, J, K = V.lin(n, A @ Xb); d = q[:, :2] - np.array([pic['points'][k] for k in ks])
            w = np.array([.5 if k.startswith(('nostril', 'antihelix', 'helixRoot', 'labio', 'notch', 'tragus', 'earJoin')) else .8 if k.startswith(('ear', 'ala', 'tip')) else 1. for k in ks]) * (1.3 if n == 'back34' else 1)
            for a in (0, 1): out.append((n, 'points', w, A, J[:, a], K[:, a], d[:, a]))
            st['points'] = np.linalg.norm(d, axis=1); st['names'] = ks
            ir = [k for k in ('irisL', 'irisR') if k in pic['points']]
            if ir:
                A = sp.vstack([R[k] for k in ir]).tocsr(); q, J, K = V.lin(n, A @ Xb + [0, 0, IRIS]); d = q[:, :2] - np.array([pic['points'][k] for k in ir])
                for a in (0, 1): out.append((n, 'iris', np.full(len(ir), .8 if a == 0 else 1.), A, J[:, a], K[:, a], d[:, a]))
                st['iris'] = np.linalg.norm(d, axis=1)
        if 'curves' in use:
            al = []
            for k, c in pic['curves'].items():
                A = CH[k]; q, J, K = V.lin(n, A @ Xb)
                if n not in ('front',) and k.startswith(('lid', 'lip', 'crease')) and n == 'right':  # only what the profile shows
                    vis = (vn[:N0][0] * 0).sum() == 0
                t = cKDTree(c); dd, i = t.query(q[:, :2]); g = np.gradient(c, axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True); m = np.c_[g[:, 1], -g[:, 0]][i]; inside = (i > 0) & (i < len(c) - 1)
                d = np.sum(m * (q[:, :2] - c[i]), 1); w = np.where(inside, 1., .0) * (.35 if k.startswith('crease') else .45 if k.startswith('ear') else 1.)
                out.append((n, 'curves', w, A, np.einsum('ki,kij->kj', m, J), np.einsum('ki,kij->kj', m, K), d)); al.append(np.abs(d[inside]))
            if al: st['curves'] = np.concatenate(al)
        cam = V.cam(n); face = np.einsum('ij,ij->i', fn, cam.eye() - fc) > 0; sil = face[EF[:, 0]] != face[EF[:, 1]]; E = EDGE[sil]; mid = sp.csr_matrix((np.full(2 * len(E), .5), (np.repeat(np.arange(len(E)), 2), E.ravel())), (len(E), len(X1))) @ S1P
        q, J, K = V.lin(n, mid @ Xb); nn = (vn[E].sum(1)) @ cam.R.T[:, :2]; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
        z, _, _ = C.raster(cam.see(X1) * [.5, .5, 1], T1, 1000, 563); iy, ix = np.clip((q[:, 1] / 2).astype(int), 1, 561), np.clip((q[:, 0] / 2).astype(int), 1, 998); near = np.stack([z[iy + a, ix + b] for a in (-1, 0, 1) for b in (-1, 0, 1)]).max(0); vis = q[:, 2] < near + .003
        free = near > 1e20
        def contour(c, m, w, kind, only):
            sel = np.where(only)[0]; t = cKDTree(np.c_[q[sel, :2], nn[sel] * 14]); dd, i = t.query(np.c_[c, m * 14], k=1); ok = dd < 30; i = sel[i]; d = np.sum(m * (q[i, :2] - c), 1)
            out.append((n, kind, np.where(ok, w, 0.), mid[i], np.einsum('ki,kij->kj', m, J[i]), np.einsum('ki,kij->kj', m, K[i]), d)); return np.abs(d[ok])
        if 'skin' in use: st['outline'] = contour(*pic['skin'], .55, 'skin', free)
        if 'hair' in use: st['skull'] = contour(*pic['hair'], HAIRW, 'hair', free)
        if 'lines' in use:
            for c, m, key in pic['lines']: st[key] = contour(c, m, .55 if key == 'jaw' else .4, key, vis)
    return out, stats

def say(stats):
    for n, s in stats.items():
        a = np.concatenate([s[k] for k in s if k not in ('names', 'skull')]); print(f'{n:8s} all {a.mean():.2f}  ' + '  '.join(f'{k} {s[k].mean():.2f}/{s[k].max():.1f} ({len(s[k])})' for k in s if k != 'names'), flush=True)


def stage1(pic, far=2.6, rounds=14, ridge=.55, log=True):
    names, T = shapes(); K = len(names); c = np.zeros(K); V = Views(pic, far)
    ball = lambda F: np.stack([F[..., B.eyeball[q], :].mean(-2) for q in 'lr'], -2)
    X0, Tb = np.vstack([P0[IDS], ball(P0)]), np.concatenate([T[:, IDS], ball(T)], 1); vi = {n: 6 * k for k, n in enumerate(V.names)}; nc = 6 * len(vi)
    for it in range(rounds):
        X = X0 + np.tensordot(c, Tb, 1); rows, st = residuals(V, X, use=('points',) if it < 3 else ('points', 'curves') if it < 5 else ('points', 'curves', 'skin', 'hair', 'lines')); A, b = [], []
        for n, kind, w, R, J, Kc, d in rows:
            jt = np.stack([np.sum(J * (R @ Tb[j]), 1) for j in range(K)], 1); lim = (4. if it > 6 else 12.) * (5 if n == 'back34' and kind == 'points' else 1); w = w / np.sqrt(1 + (d / lim) ** 2)
            cam = np.zeros((len(d), nc)); cam[:, vi[n]:vi[n] + 6] = Kc; A.append(np.c_[jt, cam] * w[:, None]); b.append(-d * w)
        A, b = np.vstack(A), np.concatenate(b); reg = np.array([.25 if x.startswith('macro') else 2.2 if x.startswith('asym') else 1. for x in names]) * ridge * 6 * (6 if it < 3 else 2 if it < 6 else 1)
        cr = np.tile([.02, 2., 6., .02, .001, .001], len(vi)) * 3; now = np.concatenate([V.p[n] * [0, 1, 1, 0, 0, 0] for n in V.names])  # the head is held upright in all pictures
        A = np.vstack([A, np.c_[np.diag(reg), np.zeros((K, nc))], np.c_[np.zeros((nc, K)), np.diag(cr)]]); b = np.r_[b, -c * reg, -now * cr]
        lo = np.r_[-c, np.full(nc, -np.inf)]; hi = np.r_[np.where([x.startswith('macro') for x in names], .8, 1.) - c, np.full(nc, np.inf)]
        s = lsq_linear(A, b, (lo - 1e-9, hi + 1e-9), max_iter=60).x; c = np.clip(c + s[:K], 0, 1)
        for n in V.names: V.p[n] = V.p[n] + s[K + vi[n]:K + vi[n] + 6]
    if log: print('stage 1', {n: np.round(V.p[n][:3], 3).tolist() for n in V.names}); say(st)
    return c, names, T, V

def stage2(V, full, rounds=10, stiff=1., hold=.05, even=.10, log=True, extra=False):
    """Free movement of every point. full: all points of MakeHuman's mesh."""
    ball = lambda F: np.stack([F[B.eyeball[q]].mean(0) for q in 'lr']); X = np.vstack([full[IDS], ball(full)]); start = X.copy(); n3 = 3 * (N0 + 2); vi = {n: n3 + 6 * k for k, n in enumerate(V.names)}; nc = 6 * len(vi); px = 1530.
    e = np.unique(np.sort(np.stack([Q, np.roll(Q, -1, 1)], -1).reshape(-1, 2), 1), axis=0); h = np.linalg.norm(X[e[:, 0]] - X[e[:, 1]], axis=1); m = len(e)
    G = sp.csr_matrix((np.r_[np.ones(m), -np.ones(m)], (np.r_[np.arange(m), np.arange(m)], np.r_[e[:, 0], e[:, 1]])), (m, N0 + 2)); Ad = sp.csr_matrix((np.ones(2 * m), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (N0 + 2, N0 + 2)); deg = np.maximum(np.asarray(Ad.sum(1)).ravel(), 1)
    size = np.bincount(np.r_[e[:, 0], e[:, 1]], np.r_[h, h], N0 + 2) / deg; L = sp.diags(np.r_[np.ones(N0), 0, 0]) - sp.diags(1 / deg) @ Ad
    ring = {}
    for i, s in enumerate('LR'):
        r = sp.csr_matrix(sum(np.asarray(_MARKS[1][k + s].todense()).sum(0) for k in ('lidUp', 'lidLow'))[None]); r = r / r.sum(); r = sp.csr_matrix(r) - sp.csr_matrix(([1.], ([0], [N0 + i])), (1, N0 + 2)); ring[s] = r
    ear = np.array([12005 <= i <= 12370 for i in IDS] + [False, False]); ear[:N0] |= ear[:N0][MIR]; firm = sp.diags(np.where(ear[e].any(1), 3., 1.)); 
    Smooth = sp.vstack([.10 * stiff * px * firm @ G, 1.6 * stiff * px * sp.diags(np.where(size > 0, .005 / np.maximum(size, .0012), 0)) @ L, hold * px * sp.eye(N0 + 2) * .2, 3 * px * ring['L'], 3 * px * ring['R']]).tocsr()
    mir = np.r_[MIR, N0 + 1, N0]; flip = np.array([-1., 1, 1]); Pm = sp.csr_matrix((np.ones(N0 + 2), (np.arange(N0 + 2), mir)), (N0 + 2, N0 + 2))
    for it in range(rounds):
        rows, st = residuals(V, X); A, b = [], []
        if extra:
            import hero_head_flow as W
            if it % 3 == 0: fl = W.flows(V, X, log=log and it % 6 == 0)
            rows = rows + W.rows(V, X, fl)
        for n, kind, w, R, J, Kc, d in rows:
            lim = 6. * (5 if n == 'back34' and kind == 'points' else 1); w = w / np.sqrt(1 + (d / lim) ** 2); k = len(d); W = sp.diags(w)
            M3 = sp.hstack([sp.diags(J[:, a]) @ R for a in range(3)]); cm = sp.csr_matrix((Kc.ravel(), (np.repeat(np.arange(k), 6), np.tile(np.arange(6) + vi[n] - n3, k))), (k, nc)); A.append(W @ sp.hstack([M3, cm])); b.append(-d * w)
        cr = np.tile([.02, 2., 6., .02, .001, .001], len(vi)) * 3; now = np.concatenate([V.p[n] * [0, 1, 1, 0, 0, 0] for n in V.names]); D0 = X - start
        A.append(sp.block_diag([Smooth, Smooth, Smooth, sp.diags(cr)])); b.append(np.concatenate([-(Smooth @ D0[:, a]) for a in range(3)] + [-now * cr]))
        for a in range(3): A.append(sp.hstack([sp.csr_matrix((N0 + 2, a * (N0 + 2))), even * px * (sp.eye(N0 + 2) - flip[a] * Pm), sp.csr_matrix((N0 + 2, (2 - a) * (N0 + 2) + nc))])); b.append(-even * px * (X[:, a] - flip[a] * X[mir, a]))
        A = sp.vstack([sp.csr_matrix(x) for x in A]).tocsr(); b = np.concatenate(b); s = sl.splu((A.T @ A + 1e-6 * sp.eye(A.shape[1])).tocsc(), permc_spec='MMD_AT_PLUS_A', options=dict(SymmetricMode=True)).solve(A.T @ b)
        X = X + s[:n3].reshape(3, -1).T
        for n in V.names: V.p[n] = V.p[n] + s[vi[n]:vi[n] + 6]
    if log: print('stage 2', {n: np.round(V.p[n][:3], 3).tolist() for n in V.names}); say(residuals(V, X)[1])
    out = full.copy(); out[IDS] = X[:N0]
    for i, q in enumerate('lr'): out[B.eyeball[q]] += X[N0 + i] - full[B.eyeball[q]].mean(0)
    return out
def keep(name, full, V, **k): np.savez(WORK + name, full=full, far=V.far, views=V.names, cams=np.stack([V.p[n] for n in V.names]), **k)

if __name__ == '__main__':
    pic = picture(); _MARKS = marks(); c, names, T, V = stage1(pic, float(os.environ.get('FAR', 2.6)), ridge=float(os.environ.get('RIDGE', .55))); full = P0 + np.tensordot(c, T, 1); keep('stage1.npz', full, V, c=c, names=names)
    if not os.environ.get('ONLY1'): full = stage2(V, full); keep(os.environ.get('OUT', 'stage2.npz'), full, V)
