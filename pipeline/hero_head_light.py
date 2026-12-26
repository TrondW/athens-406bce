"""Third stage of the head: what the light on the skin says about its shape.

For every picture the light is found (second-order spherical harmonics), for the skin a slowly changing
tone, and the points are moved, smoothly, until the clay lit that way has the same light and shade as the
picture. Highlights are left out by taking red minus blue; brows, lips, eyes, ears and hair are left out.
Marks and outlines keep their say."""
import sys, os
import numpy as np, torch, cv2, scipy.sparse as sp, scipy.sparse.linalg as sl
import hero_head_fit as F, hero_head_marks as M, clay as C, build_cast as B
torch.set_num_threads(4)
def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def blur(a, s, m): g = lambda x: cv2.GaussianBlur(x.astype('f4'), (0, 0), s); return g(a * m) / np.maximum(g(m.astype('f4')), 1e-3)

def regions(V, X1):
    """on the fine mesh: brow, eye, lip, ear (1 inside)"""
    c = V.cam('front'); q = c.see(X1); front = X1[:, 2] > -.02; v = M.VIEWS['front']; W = {k: np.zeros(len(X1), bool) for k in ('brow', 'eye', 'lip', 'ear')}
    def inside(poly, grow):
        im = np.zeros((1125, 2000), 'u1'); cv2.fillPoly(im, [np.round(np.array(poly) * 8).astype(int)], 255, shift=3); im = cv2.distanceTransform((im == 0).astype('u1'), cv2.DIST_L2, 5) <= grow
        return front & im[np.clip(q[:, 1].astype(int), 0, 1124), np.clip(q[:, 0].astype(int), 0, 1999)]
    for k in ('browR', 'browL'): W['brow'] |= inside(v[k], 1.6)
    cu = v['curves']
    for s in 'RL': W['eye'] |= inside(cu['lidUp' + s] + cu['lidLow' + s][::-1], 3.2)
    W['lip'] = inside(cu['lipUpR'][::-1] + cu['lipUpL'] + cu['lipLowL'][::-1] + cu['lipLowR'], 1.2)
    e = np.array([1. if 12005 <= i <= 12370 else 0. for i in F.IDS]); e = np.maximum(e, e[F.MIR]); W['ear'] = (F.S1 @ e) > .3
    return W

def sh(n):
    x, y, z = n[:, 0], n[:, 1], n[:, 2]; o = torch.ones_like(x); return torch.stack([o, x, y, z, x * y, y * z, x * z, x * x - y * y, 3 * z * z - 1], 1)

def stage3(V, full, outer=5, inner=120, light=1., stiff=1., even=.10, lam=12., names=('front', 'left34', 'right34', 'right', 'back34'), log=True, tone_free=1.):
    im = lin(cv2.imread(F.REF + 'lykos-face-five-views.jpg')[:, :, ::-1].astype(float) / 255); hsv = cv2.cvtColor(cv2.imread(F.REF + 'lykos-face-five-views.jpg'), cv2.COLOR_BGR2HSV)
    ball = np.stack([full[B.eyeball[q]].mean(0) for q in 'lr']); X = np.vstack([full[F.IDS], ball]); start = X.copy(); n0 = F.N0; N = n0 + 2; px = 1530.
    e = np.unique(np.sort(np.stack([F.Q, np.roll(F.Q, -1, 1)], -1).reshape(-1, 2), 1), axis=0); h = np.linalg.norm(X[e[:, 0]] - X[e[:, 1]], axis=1); m = len(e); Ad = sp.csr_matrix((np.ones(2 * m), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (N, N)); deg = np.maximum(np.asarray(Ad.sum(1)).ravel(), 1)
    size = np.bincount(np.r_[e[:, 0], e[:, 1]], np.r_[h, h], N) / deg; L = (sp.diags(np.r_[np.ones(n0), 0, 0]) - sp.diags(1 / deg) @ Ad).tocsr(); G = sp.csr_matrix((np.r_[np.ones(m), -np.ones(m)], (np.r_[np.arange(m), np.arange(m)], np.r_[e[:, 0], e[:, 1]])), (m, N))
    if F._MARKS is None: F._MARKS = F.marks()
    ring = [sp.csr_matrix(sum(np.asarray(F._MARKS[1][k + s].todense()).mean(0) for k in ('lidUp', 'lidLow'))[None] / 2) - sp.csr_matrix(([1.], ([0], [n0 + i])), (1, N)) for i, s in enumerate('LR')]
    Sm = sp.vstack([12 * px * ring[0], 12 * px * ring[1], .06 * stiff * px * G, 1.0 * stiff * px * sp.diags(np.where(size > 0, .005 / np.maximum(size, .0012), 0)) @ L]).tocsr(); K = sp.eye(N) + lam * (sp.diags(np.asarray(Ad.sum(1)).ravel()) - Ad); solve = sl.factorized(K.tocsc())
    ts = lambda A: torch.sparse_csr_tensor(torch.tensor(A.indptr, dtype=torch.int64), torch.tensor(A.indices, dtype=torch.int64), torch.tensor(A.data), A.shape); tS, tSm = ts(F.S1P.tocsr()), ts(Sm); T1 = torch.tensor(F.T1)
    mir = np.r_[F.MIR, N - 1, N - 2]; tm = torch.tensor(mir); flip = torch.tensor([-1., 1, 1], dtype=torch.double); Tq1 = len(F.S1P.tocsr().indptr) - 1
    # tone lives on the fine mesh, smoothed
    e1 = F._u; m1 = len(e1); g1 = sp.csr_matrix((np.r_[np.ones(m1), -np.ones(m1)], (np.r_[np.arange(m1), np.arange(m1)], np.r_[e1[:, 0], e1[:, 1]])), (m1, Tq1)); LL = (g1.T @ g1).tocsr()
    tone = np.ones(Tq1)
    for o in range(outer):
        X1 = F.S1P @ X; W = regions(V, X1); bad = (W['brow'] | W['eye'] | W['lip'] | W['ear']); views = []
        nrm = C.normals(X1, F.T1); A_all, y_all, w_all = [], [], []
        for n in names:
            cam = V.cam(n); x0, x1 = M.VIEWS[n]['box']; off = np.array([x0, 250]); c2 = C.Camera(cam.R, cam.scale, cam.centre - off, (400, 622), cam.far); s = c2.see(X1); z, tri, b = C.raster(s, F.T1, 400, 622)
            pic = im[250:872, x0:x1]; val = pic[..., 0] - .92 * pic[..., 2]; hs = hsv[250:872, x0:x1]; skin = (hs[..., 1] > 60) & (hs[..., 2] > 95) & ((hs[..., 0] < 22) | (hs[..., 0] > 172)); skin = cv2.erode(skin.astype('u1'), np.ones((3, 3))) > 0
            yy = np.arange(622)[:, None] + 250; lim = {'front': 742, 'left34': 740, 'right34': 740, 'right': 735, 'back34': 730}[n]; mk = skin & (tri >= 0) & (yy < lim); mk[tri >= 0] &= ~bad[F.T1[tri[tri >= 0]]].any(1)
            nn = nrm[F.T1[np.maximum(tri, 0)]]; w = np.stack([1 - b.sum(-1), b[..., 0], b[..., 1]], -1); np_ = np.einsum('hwk,hwkc->hwc', w, nn); np_ /= np.linalg.norm(np_, axis=-1, keepdims=True) + 1e-9
            P3 = np.einsum('hwk,hwkc->hwc', w, X1[F.T1[np.maximum(tri, 0)]]); vd = cam.eye() - P3; vd /= np.linalg.norm(vd, axis=-1, keepdims=True); mk &= np.sum(np_ * vd, -1) > .22
            obs = blur(np.clip(val, 0, 1), 1.6, mk & (tri >= 0)); iy, ix = np.where(mk); views.append(dict(n=n, t=F.T1[tri[iy, ix]], w=w[iy, ix], y=obs[iy, ix], nrm=np_[iy, ix], mk=mk))
        # light and tone, by turns
        for v in views: v['k'] = np.ones(len(v['y']))
        for r in range(6):
            for v in views:
                H = sh(torch.tensor(v['nrm'])).numpy(); a = np.sum(v['w'] * tone[v['t']], 1); W_ = v['k'][:, None]; reg = np.diag([0, .01, .01, .01, .05, .05, .05, .05, .05]) * len(H) * .02; AA = H * a[:, None]; v['l'] = np.linalg.solve(AA.T @ (AA * W_) + reg, AA.T @ (v['y'] * v['k'])); v['sh'] = np.maximum(H @ v['l'], .02)
                rr = v['y'] - a * v['sh']; sg = 1.5 * np.median(np.abs(rr)) + 1e-3; v['k'] = 1 / (1 + (rr / (2.0 * sg)) ** 2) ** 2; v['r'] = rr
            num, den = np.zeros(Tq1), np.zeros(Tq1); rowsA = sp.vstack([sp.csr_matrix(((v['w'] * (v['sh'] * np.sqrt(v['k']))[:, None]).ravel(), (np.repeat(np.arange(len(v['y'])), 3), v['t'].ravel())), (len(v['y']), Tq1)) for v in views]).tocsr(); yb = np.concatenate([v['y'] * np.sqrt(v['k']) for v in views]); mu = 1.6 / tone_free
            tone = sl.spsolve((rowsA.T @ rowsA + mu * LL + 1e-3 * sp.eye(Tq1)).tocsc(), rowsA.T @ yb + 1e-3); tone = np.clip(tone / np.median(tone), .3, 1.8)
        if log: print('light', o, ' '.join(f"{v['n']} {np.sqrt(np.mean(v['k'] * v['r'] ** 2) / np.mean(v['k'])) / np.mean(v['y']):.3f}" for v in views), flush=True)
        rows, st = F.residuals(V, X); Rm = sp.vstack([sp.hstack([sp.diags(J[:, a] * w / np.sqrt(1 + (d / 6) ** 2)) @ R for a in range(3)]) for n, k, w, R, J, Kc, d in rows]).tocsr(); dm = np.concatenate([d * w / np.sqrt(1 + (d / 6) ** 2) for n, k, w, R, J, Kc, d in rows]); tR, td = ts(Rm), torch.tensor(dm)
        X0t = torch.tensor(X); st0 = torch.tensor(start); u = torch.tensor(np.zeros_like(X)); m1_, m2_ = torch.zeros_like(u), torch.zeros_like(u); tt = [dict(t=torch.tensor(v['t']), w=torch.tensor(v['w']), y=torch.tensor(v['y'] / np.mean(v['y'])), k=torch.tensor(v['k']), a=torch.tensor(np.sum(v['w'] * tone[v['t']], 1)), l=torch.tensor(v['l'] / np.mean(v['y']))) for v in views]
        for i in range(inner):
            x = (X0t + torch.tensor(solve(u.numpy()))).requires_grad_(True); X1t = tS @ x; f = torch.cross(X1t[T1[:, 1]] - X1t[T1[:, 0]], X1t[T1[:, 2]] - X1t[T1[:, 0]], dim=1); nv = torch.zeros_like(X1t)
            for k in range(3): nv = nv.index_add(0, T1[:, k], f)
            nv = nv / (nv.norm(dim=1, keepdim=True) + 1e-12); loss = 0.
            for v in tt:
                q = (nv[v['t']] * v['w'][:, :, None]).sum(1); q = q / (q.norm(dim=1, keepdim=True) + 1e-9); rr = v['a'] * (sh(q) @ v['l']) - v['y']; loss = loss + light * 14. * (v['k'] * rr ** 2).sum() / 10
            dx = x - X0t; r = tR @ dx.T.reshape(-1) + td; dd = x - st0; loss = loss + (r ** 2).sum() + ((tSm @ dd) ** 2).sum() + (even * px) ** 2 * ((x - flip * x[tm]) ** 2).sum() + (.004 * px) ** 2 * (dd ** 2).sum()
            loss.backward(); g = torch.tensor(solve(x.grad.numpy())); m1_ = .9 * m1_ + .1 * g; m2_ = .999 * m2_ + .001 * (g ** 2).max(); u = u - (2.5e-3 * (1 - i / inner) ** .5) * (m1_ / (1 - .9 ** (i + 1))) / (torch.sqrt(m2_ / (1 - .999 ** (i + 1))) + 1e-12)
            if log and i in (0, inner - 1): print('  ', i, round(float(loss.detach()), 1), 'marks', round(float((r ** 2).sum().detach()), 1), flush=True)
        X = x.detach().numpy().copy(); X[n0:] = X0t.numpy()[n0:] + (X[n0:] - X0t.numpy()[n0:])
    if log: F.say(F.residuals(V, X)[1])
    out = full.copy(); out[F.IDS] = X[:n0]
    for i, q in enumerate('lr'): out[B.eyeball[q]] += X[n0 + i] - ball[i]
    return out, tone, views

if __name__ == '__main__':
    z = np.load(F.WORK + (sys.argv[1] if len(sys.argv) > 1 else 'stage2.npz')); V = F.Views(F.picture(), float(z['far']))
    for n, q in zip(z['views'], z['cams']): V.p[str(n)] = q
    full, tone, views = stage3(V, z['full'], light=float(os.environ.get('LIGHT', 1)), stiff=float(os.environ.get('STIFF', 1)), tone_free=float(os.environ.get('TONE', 1))); F.keep(sys.argv[2] if len(sys.argv) > 2 else 'stage3.npz', full, V, tone=tone)
