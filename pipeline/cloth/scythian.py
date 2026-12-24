"""Sleeves and trousers of the Scythian archers, the city's police: close, patterned, wrinkled at the joints.

    python3.11 pipeline/cloth/scythian.py    ->  assets/dress/scythian.cloth

Attic vases show them from wrist to ankle in zigzags and lozenges under a short belted tunic
(Vos, Scythian Archers in Archaic Attic Vase-Painting, 1963, pl. 1-9). The cut of the tubes is ours.
"""
import numpy as np
from garments import Body, smooth, four, OUT
from pack import grid_normals, open_sky, store, unit


def limb(body, side, chain, start, stop, rows, cols, loose, seed):
    """A tube round one limb: rays from the bone to the skin, let out, longer than the limb it covers."""
    rng = np.random.default_rng(seed)
    J = [body.joint[side + c] for c in chain]
    along = [np.linalg.norm(b - a) for a, b in zip(J, J[1:])]
    total = sum(along)
    p, q, r = (body.P[body.T[:, k]] for k in range(3))
    e, f = q - p, r - p
    P, U = np.zeros((rows, cols, 3)), np.zeros((rows, cols, 2))
    axes = [unit(b - a) for a, b in zip(J, J[1:])]
    R = np.zeros((rows, cols))
    D = np.zeros((rows, cols, 3)); A = np.zeros((rows, 3))
    for i in range(rows):
        t = start + (stop - start) * i / (rows - 1)
        k = 0 if t < along[0] else 1
        a = J[k] + axes[k] * (t - (0 if k == 0 else along[0]))
        w = smooth(along[0] - .07, along[0] + .07, t)
        ax = unit(axes[0] * (1 - w) + axes[1] * w)
        # A steady frame down the limb: forward, and across.
        fwd = unit(np.array([0, 0, 1.]) - ax * ax[2]); out = np.cross(ax, fwd)
        A[i] = a
        for c in range(cols):
            th = c / cols * 2 * np.pi
            d = fwd * np.cos(th) + out * np.sin(th)
            h = np.cross(d, f); det = (e * h).sum(1)
            with np.errstate(all='ignore'):
                s = a - p; u = (s * h).sum(1) / det; g = np.cross(s, e); v = (g * d).sum(1) / det; x = (f * g).sum(1) / det
            ok = (u >= 0) & (v >= 0) & (u + v <= 1) & (x > .008) & (x < .16)
            R[i, c] = x[ok].min() if ok.any() else np.nan
            D[i, c] = d
    for i in range(rows):                  # rays that met nothing, or the other leg, take their neighbours' word
        m = np.nanmedian(R[i]); bad = ~np.isfinite(R[i]) | (R[i] > 1.45 * m)
        R[i, bad] = m
    for _ in range(3):
        R = .5 * R + .25 * (np.roll(R, 1, 1) + np.roll(R, -1, 1))
    t = start + (stop - start) * np.arange(rows) / (rows - 1)
    th = np.arange(cols) / cols * 2 * np.pi
    knee = np.exp(-((t - along[0]) / .075) ** 2); end = smooth(stop - .20, stop - .01, t); top = 1 - smooth(start, start + .16, t)
    amp = .0016 + .0050 * knee + .0065 * end + .0022 * top
    # Rings that climb and die out, never all the way round.
    w = np.zeros((rows, cols))
    for _ in range(26):
        t0, th0 = rng.uniform(start, stop), rng.uniform(0, 6.28)
        wide, high, lean = rng.uniform(.7, 1.7), rng.uniform(.007, .013), rng.uniform(-.018, .018)
        dth = (th[None] - th0 + np.pi) % (2 * np.pi) - np.pi
        w += np.exp(-((t[:, None] - t0 - lean * dth) / high) ** 2 - (dth / wide) ** 2)
    for tc in np.arange(stop - .17, stop - .012, .019):
        th0 = rng.uniform(0, 6.28); dth = (th[None] - th0 + np.pi) % (2 * np.pi) - np.pi
        w += .9 * np.exp(-((t[:, None] - tc - .006 * np.sin(2 * th[None] + th0)) / .0065) ** 2) * (.6 + .4 * np.cos(dth))
    off = loose + amp[:, None] * np.minimum(w, 1.6)
    off *= 1 - .6 * smooth(stop - .012, stop, t)[:, None]
    P = A[:, None] + D * (R + off)[..., None]
    U[..., 0] = th[None] / (2 * np.pi) * (R.mean() * 2 * np.pi)
    U[..., 1] = (stop - t)[:, None]
    # Close the ring with a second seam column for the pattern.
    P = np.concatenate([P, P[:, :1]], 1); U = np.concatenate([U, U[:, :1] + [[R.mean() * 2 * np.pi, 0]]], 1)
    return P, U


def lists(rows, cols, base, dr=1, dc=1):
    out = []
    R = sorted(set(list(range(0, rows, dr)) + [rows - 1])); C = sorted(set(list(range(0, cols, dc)) + [cols]))
    for a, b in zip(R, R[1:]):
        for c, d in zip(C, C[1:]):
            q = lambda r, k: base + r * (cols + 1) + k
            out += [[q(a, c), q(b, c), q(b, d)], [q(a, c), q(b, d), q(a, d)]]
    return out


def main():
    body = Body('men')
    P, U, N, T0, T1 = [], [], [], [], []
    base = 0
    for side, x in (('L_', 1), ('R_', -1)):
        for chain, start, stop, rows, cols, loose in ((('UpperArm', 'Forearm', 'Hand'), .035, None, 64, 22, .0052), (('Thigh', 'Calf', 'Foot'), .16, None, 90, 26, .0072)):
            ends = sum(np.linalg.norm(body.joint[side + a] - body.joint[side + b]) for a, b in zip(chain, chain[1:]))
            p, u = limb(body, side, chain, start, ends - (.012 if chain[0] == 'UpperArm' else .015), rows, cols, loose, 17 + (x > 0) + 2 * (chain[0] == 'Thigh'))
            tri = np.array(lists(rows, cols, 0))
            n = grid_normals(p.reshape(-1, 3), tri)
            n = n.reshape(rows, cols + 1, 3); s = unit(n[:, 0] + n[:, -1]); n[:, 0] = n[:, -1] = s
            if (n[rows // 2] * (p[rows // 2] - p[rows // 2].mean(0))).sum() < 0:
                n, tri = -n, tri[:, ::-1]
                far = np.array(lists(rows, cols, 0, 2, 2))[:, ::-1]
            else:
                far = np.array(lists(rows, cols, 0, 2, 2))
            P.append(p.reshape(-1, 3)); U.append(u.reshape(-1, 2)); N.append(n.reshape(-1, 3)); T0.append(tri + base); T1.append(far + base)
            base += p.shape[0] * p.shape[1]
    P, U, N, T0, T1 = (np.concatenate(a) for a in (P, U, N, T0, T1))
    j, w = body.weights_at(P, k=5, ban=('Finger',))
    q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1)
    sky = open_sky(P, N, T0, body.P[:0], body.T[:0], 'scythian')
    store('scythian', 'men', body, P[None], N[None], j, q, U, np.zeros(len(P), int), sky, sky, [T0, T1], {}, {})


main()
