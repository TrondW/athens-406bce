"""Second stage, second half: one picture laid over the shape and looked at from another picture's place.
Where the two do not cover each other the shape is wrong; optical flow says by how much, for every fourth point."""
import os, sys
import numpy as np, cv2, scipy.sparse as sp
import hero_head_fit as F, hero_head_marks as M, clay as C
PAIRS = [('front', 'left34'), ('front', 'right34'), ('left34', 'front'), ('right34', 'front'), ('right34', 'right'), ('right', 'right34'), ('right', 'back34')]
IM = None
def even_light(g, m):
    """local contrast only: the light differs from picture to picture"""
    g, m = g.astype('f4'), m.astype('f4'); b = lambda x, s: cv2.GaussianBlur(x, (0, 0), s); n = np.maximum(b(m, 9), 1e-3); mu = b(g * m, 9) / n; sd = np.sqrt(np.maximum(b((g - mu) ** 2 * m, 12) / np.maximum(b(m, 12), 1e-3), 9.)); return np.where(m > 0, np.clip((g - mu) / sd * 38 + 128, 0, 255), 128).astype('u1')
def flows(V, X, every=4, weight=.22, log=False, limit=7.):
    global IM
    if IM is None: IM = cv2.imread(F.REF + 'lykos-face-five-views.jpg')
    X1 = F.S1P @ X; vn = C.normals(X1, F.T1); out = []; T1 = F.T1
    for a, b in PAIRS:
        A, Bc = V.cam(a), V.cam(b); x0, x1 = M.VIEWS[b]['box']; W, H = x1 - x0, 622; k = 2; c = C.Camera(Bc.R, Bc.scale * k, (Bc.centre - [x0, 250]) * k, (W * k, H * k), Bc.far); z, i, w = C.raster(c.see(X1), T1, W * k, H * k); m = i >= 0
        ww = np.stack([1 - w.sum(-1), w[..., 0], w[..., 1]], -1); P = np.einsum('hwk,hwkc->hwc', ww, X1[T1[np.maximum(i, 0)]]); q = A.see(P.reshape(-1, 3)); za, _, _ = C.raster(A.see(X1), T1, 2000, 1125)
        col = cv2.remap(IM, q[:, 0].astype('f4').reshape(H * k, W * k) - .5, q[:, 1].astype('f4').reshape(H * k, W * k) - .5, cv2.INTER_CUBIC); d = za[np.clip(q[:, 1].astype(int), 0, 1124), np.clip(q[:, 0].astype(int), 0, 1999)].reshape(H * k, W * k)
        N = np.einsum('hwk,hwkc->hwc', ww, vn[T1[np.maximum(i, 0)]]); f = np.minimum(*[np.sum(N * (cc.eye() - P) / np.linalg.norm(cc.eye() - P, axis=-1, keepdims=True), -1) for cc in (A, Bc)])
        ok = m & (q[:, 2].reshape(H * k, W * k) < d + .004) & (f > .20); ref = cv2.resize(IM[250:872, x0:x1], (W * k, H * k), interpolation=cv2.INTER_CUBIC)
        white = lambda im: im.min(-1) > 225
        ok &= ~white(col) & ~white(ref); ok = cv2.erode(ok.astype('u1'), np.ones((5, 5))) > 0
        g0, g1 = (even_light(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY), ok) for x in (col, ref)); D = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); D.setFinestScale(1); D.setPatchSize(12); D.setPatchStride(4)
        fl = D.calc(g0, g1, None); bk = D.calc(g1, g0, None); yy, xx = np.mgrid[0:H * k, 0:W * k].astype('f4'); back = cv2.remap(bk, xx + fl[..., 0], yy + fl[..., 1], cv2.INTER_LINEAR); err = np.linalg.norm(fl + back, axis=-1); mag = np.linalg.norm(fl, axis=-1)
        gx = cv2.GaussianBlur(np.abs(cv2.Sobel(cv2.GaussianBlur(g1, (0, 0), 2), cv2.CV_32F, 1, 0)) + np.abs(cv2.Sobel(cv2.GaussianBlur(g1, (0, 0), 2), cv2.CV_32F, 0, 1)), (0, 0), 4); hair = cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY) < 70; hair[int(210 * k):] = False
        good = ok & (err < 2.0) & (mag < limit * k) & ~hair & (yy < 455 * k); s = np.zeros_like(good); s[::every * k // 2 * 2, ::every * k // 2 * 2] = True; iy, ix = np.where(good & s); w8 = weight * np.clip(gx[iy, ix] / 25, .15, 1) / (1 + err[iy, ix])
        t = T1[i[iy, ix]]; R = sp.csr_matrix((ww[iy, ix].ravel(), (np.repeat(np.arange(len(iy)), 3), t.ravel())), (len(iy), len(X1))) @ F.S1P; X3 = R @ X
        goal = np.c_[(ix + .5 + fl[iy, ix, 0]) / k + x0, (iy + .5 + fl[iy, ix, 1]) / k + 250]; hold = A.see(X3)[:, :2]
        if log: print(f'flow {a}>{b}: {len(iy)} points, {np.average(mag[iy, ix] / k, weights=w8):.2f} mean, {np.average(np.abs(fl[iy, ix]) / k, axis=0, weights=w8).round(2)}', flush=True)
        for n, g in ((b, goal), (a, hold)): out.append((n, R, w8, g))
    return out
def rows(V, X, fl):
    o = []
    for n, R, w, g in fl:
        q, J, K = V.lin(n, R @ X); d = q[:, :2] - g
        for a in (0, 1): o.append((n, 'flow', w, R, J[:, a], K[:, a], d[:, a]))
    return o
if __name__ == '__main__':
    z = np.load(F.WORK + sys.argv[1]); V = F.Views(F.picture(), float(z['far'])); F._MARKS = F.marks()
    for n, q in zip(z['views'], z['cams']): V.p[str(n)] = q
    full = F.stage2(V, z['full'], rounds=16, stiff=float(os.environ.get('STIFF', .8)), extra=True); F.keep(sys.argv[2], full, V)
