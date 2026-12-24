"""The walk of a gown: the skirt as it hangs, carried by the hips and opened by the legs.

    python3.11 pipeline/cloth/stride.py peplos …      rewrites the walk in out/cloth/NAME.npz

Heavy wool falls from the belt in a few long folds, and a step moves those folds without breaking them (the
women of the Parthenon's east frieze; Erechtheion caryatids). The solver of cloth.cpp finds that fall for
somebody who stands, but in its walk the heel lifts the hem and the cloth buckles over it. So the walk starts
from the standing skirt: every point keeps its place in its fold, the legs push the folds outward where they
come, below a knee the cloth hangs straight, and after the leg has gone it falls back late. Lengths along and
across the cloth are then restored, so folds open where the hem is wide and close where it is narrow.
"""
import json
import sys

import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

from garments import Body, OUT

A = 96                                      # directions round the hips
ANG = np.arange(A) / A * 2 * np.pi
U = np.c_[np.sin(ANG), np.cos(ANG)]         # x, z
Y0, DY, L = -.02, .04, 28                   # heights at which the legs are measured
MARGIN = .013
DX, NX = .012, 120                          # a height map of the feet


def legs(body, M):
    """How far the legs reach from the hips, in every direction at every height."""
    leg = [i for i, n in enumerate(body.names) if any(k in n for k in ('Pelvis', 'Thigh', 'Calf'))]                     # the feet come out under the hem
    keep = np.where(np.isin(body.bi, leg), body.bw, 0).sum(1) > .5
    skin = np.einsum('vij,vj->vi', np.einsum('vk,vkij->vij', body.bw, M[body.bi]), np.c_[body.P, np.ones(len(body.P))])
    t = body.T[keep[body.T].all(1)]
    a, b, c = skin[t[:, 0]], skin[t[:, 1]], skin[t[:, 2]]
    P = np.r_[skin[keep], (a + b) / 2, (b + c) / 2, (a + c) / 2, (a + b + c) / 3]
    pelvis = M[body.names.index('Pelvis')] @ np.r_[body.joint['Pelvis'], 1]
    c = pelvis[[0, 2]]
    H = np.full((L, A), .06)
    for l in range(L):
        q = P[np.abs(P[:, 1] - Y0 - l * DY) < DY * .6][:, [0, 2]] - c
        if len(q):
            H[l] = np.maximum(H[l], (q @ U.T).max(0) + MARGIN)
    cos = np.cos(ANG[:, None] - ANG[None])
    with np.errstate(all='ignore'):
        R = np.where(cos > .02, H[:, None, :] / cos[None], 9.).min(2)      # the hull's edge along each direction
    # Highest skin of the feet, for a hem that lies on the instep.
    foot = [i for i, n in enumerate(body.names) if 'Foot' in n or 'Toe' in n]
    f = np.where(np.isin(body.bi, foot), body.bw, 0).sum(1)[body.T].min(1) > .3
    a, b, d = (skin[body.T[f, k]] for k in range(3))
    q = np.r_[a, b, d, (a + b) / 2, (b + d) / 2, (a + d) / 2, (a + b + d) / 3]
    top = np.full((NX, NX), -1.)
    i, j = (np.clip(np.rint((q[:, k] - c[e]) / DX) + NX // 2, 0, NX - 1).astype(int) for k, e in ((0, 0), (2, 1)))
    np.maximum.at(top, (i, j), q[:, 1])
    top = gaussian_filter1d(gaussian_filter1d(maximum_filter1d(maximum_filter1d(top, 5, axis=0), 5, axis=1), .8, axis=0), .8, axis=1)
    return R, c, top


def look(R, y, a):
    """R (frames, heights, directions) at height y and angle a."""
    k = np.arange(len(R)).reshape(-1, *[1] * (y.ndim - 1))
    f = np.clip((y - Y0) / DY, 0, L - 1.001); i = f.astype(int); f = f - i
    g = (a / (2 * np.pi) * A) % A; j = g.astype(int) % A; g = g - np.floor(g); j1 = (j + 1) % A
    return (R[k, i, j] * (1 - g) + R[k, i, j1] * g) * (1 - f) + (R[k, i + 1, j] * (1 - g) + R[k, i + 1, j1] * g) * f


def turn(a):
    return np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])


def stride(name, rounds=240, trial=None):
    raw = dict(np.load(f'{OUT}{name}.npz'))
    F, info = raw['frames'].astype(float), json.loads(str(raw['info']))
    names, (n, C) = info['names'], (info['below'] + 1, info['cols'])
    body = Body(info['sex'])
    pose = lambda q: body.M[q[1]] * (1 - q[3]) + body.M[q[2]] * q[3]
    s0 = names['stand'][0]
    S = F[s0[0]].reshape(info['rows'], C, 3)[:n][::-1]                     # row 0 is the belt, the last the hem
    walk = names['walk1']
    K, dt = len(walk), names_seconds(body) / len(walk)
    hips = body.names.index('Pelvis')
    Ms = pose(s0); R0, c0, _ = legs(body, Ms)
    inv = lambda m: np.linalg.inv(np.r_[m, [[0, 0, 0, 1.]]])
    depth = np.clip((S[0, :, 1].mean() - S[..., 1]) / .9, 0, 1.1)           # 0 at the belt, 1 near the hem

    # The hang, moved with the hips. Its upper edge is the belt of the solver's own walk.
    base, need, mid, belt, feet = np.zeros((K, n, C, 3)), np.zeros((K, L, A)), np.zeros((K, 2)), [], np.zeros((K, NX, NX))
    for k, q in enumerate(walk):
        M = pose(q)
        G = M[hips] @ inv(Ms[hips])
        yaw = np.arctan2(G[0, 2], G[2, 2])
        p0 = Ms[hips] @ np.r_[body.joint['Pelvis'], 1]; p1 = M[hips] @ np.r_[body.joint['Pelvis'], 1]
        base[k] = (S - p0) @ turn(yaw).T + p1
        belt.append(F[q[0]].reshape(info['rows'], C, 3)[n - 1])
        need[k], mid[k], feet[k] = legs(body, M)
    # Sway: the hips lead, the hem follows a sixth of a second later.
    late = np.zeros((K, n, 1, 2))
    at = np.arange(K)[:, None] - depth.mean(1)[None] * .16 / dt
    for i in range(2):
        m = gaussian_filter1d(mid[:, i], .03 / dt, mode='wrap')
        late[..., 0, i] = np.interp(at % K, np.arange(K + 1), np.r_[m, m[0]]) - m[:, None]
    base[..., [0, 2]] += late * 1.2
    base[..., 2] -= .022 * depth[None, ..., None][..., 0] ** 1.5            # she walks into the air
    off = np.array(belt) - base[:, 0]
    base += off[:, None] * np.exp(-(depth / .16) ** 2)[None, ..., None]

    # The hips sink in a long step: linen to the ground is held clear of it.
    base[..., 1] += np.maximum(0, .034 - base[:, -1:, :, 1].min(2, keepdims=True)) * np.clip(depth, 0, 1)[None] ** 2

    # Room the standing cloth leaves inside its folds, by direction and height.
    d = S[..., [0, 2]] - c0
    ra, aa = np.hypot(d[..., 0], d[..., 1]), np.arctan2(d[..., 0], d[..., 1])
    inner = np.full((L, A), np.nan)
    for l in range(L):
        near = np.abs(S[..., 1] - Y0 - l * DY) < DY * .8
        if near.sum() < 20:
            continue
        j = np.rint(aa[near] / (2 * np.pi) * A).astype(int) % A
        v = np.bincount(j, ra[near], A) / np.maximum(np.bincount(j, None, A), 1); ok = v > 0
        inner[l] = np.interp(np.arange(A), np.where(ok)[0], v[ok], period=A)
    good = np.where(np.isfinite(inner[:, 0]))[0]
    for l in range(L):
        if not np.isfinite(inner[l, 0]):
            inner[l] = inner[good[np.argmin(np.abs(good - l))]]
    inner = gaussian_filter1d(inner, 3., axis=1, mode='wrap')                # the middle of the folds: a leg flattens them before it moves them

    # What the legs ask for: below the place they push, the cloth hangs straight down from it.
    push = np.maximum(0, need - inner[None])
    push[:, Y0 + np.arange(L) * DY > S[0, :, 1].mean() - .06] = 0
    push = np.maximum.accumulate(push[:, ::-1], 1)[:, ::-1]
    push = gaussian_filter1d(maximum_filter1d(push, 3, axis=2, mode='wrap'), 2.6, axis=2, mode='wrap')
    push = gaussian_filter1d(push, 1.6, axis=1, mode='nearest')
    y = Y0 + np.arange(L) * DY
    tau = .03 + .10 * np.clip((1.05 - y) / .9, 0, 1)
    held = push.copy()
    for k in range(3 * K):                                                  # quick to open, slow to fall back
        held[k % K] = np.maximum(push[k % K], held[(k - 1) % K] * np.exp(-dt / tau)[:, None])
    held = gaussian_filter1d(held, .035 / dt, axis=0, mode='wrap')

    c = mid[:, None, None] + late * 0
    some = trial or list(range(0, K, 2))
    base, c, held, need, feet = base[some], c[some], held[some], need[some], feet[some]
    low = max(1, int(n * .74))                                              # rows that can reach a foot
    at = np.arange(len(base))[:, None, None]
    d = base[..., [0, 2]] - c
    r, a = np.hypot(d[..., 0], d[..., 1]), np.arctan2(d[..., 0], d[..., 1])
    P = base.copy()
    P[..., [0, 2]] += (d / np.maximum(r, 1e-6)[..., None]) * (look(held, base[..., 1], a) * np.clip(depth / .30, 0, 1)[None])[..., None]

    down, across = np.linalg.norm(S[1:] - S[:-1], axis=-1), np.linalg.norm(np.roll(S, -1, 1) - S, axis=-1)
    step = info['step']
    down, across = np.clip(down, .97 * step, 1.02 * step), np.clip(across, .97 * step, 1.02 * step)
    for turn_ in range(rounds):
        D = np.zeros_like(P)
        for axis, rest in ((1, down), (2, across)):
            e = np.roll(P, -1, 2) - P if axis == 2 else P[:, 1:] - P[:, :-1]
            l = np.linalg.norm(e, axis=-1)
            s = (l - rest[None]) / np.maximum(l, 1e-6)
            m = e * (np.where(s > 0, s, .35 * s) * .28)[..., None]
            if axis == 2:
                D += m - np.roll(m, 1, 2)
            else:
                D[:, :-1] += m; D[:, 1:] -= m
        D[:, 0] = 0
        P += D
        P[..., 1] = np.maximum(P[..., 1], .022)
        if turn_ % 4 == 3 and turn_ < rounds - 12:                           # move the folds, do not crease them
            V = P - base
            W = V.copy()
            W[:, 1:-1] = .5 * V[:, 1:-1] + .25 * (V[:, 2:] + V[:, :-2])
            W[:, -1] = V[:, -1] * .5 + .5 * (2 * V[:, -2] - V[:, -3]) if turn_ < rounds * .7 else V[:, -1]
            W = .84 * W + .08 * (np.roll(W, 1, 2) + np.roll(W, -1, 2))
            W[:, 0] = V[:, 0]
            P = base + W
        d = P[..., [0, 2]] - c
        r, a = np.hypot(d[..., 0], d[..., 1]), np.arctan2(d[..., 0], d[..., 1])
        want = look(need, P[..., 1], a)
        want[:, :3] = 0
        out = np.maximum(0, want - r)                                       # a leg moves a whole fold, not one layer of it
        if turn_ < rounds - 6:
            out = np.maximum(out, gaussian_filter1d(gaussian_filter1d(maximum_filter1d(out, 5, axis=2, mode='wrap'), 2.5, axis=2, mode='wrap'), 2.5, axis=1, mode='nearest'))
        P[..., [0, 2]] += (d / np.maximum(r, 1e-6)[..., None]) * out[..., None]
        q = P[:, low:]                                                      # over the instep, and never through it
        i, j = (np.clip(np.rint(d[:, low:, :, k] / DX) + NX // 2, 0, NX - 1).astype(int) for k in (0, 1))
        lift = np.maximum(0, feet[at, i, j] + .010 - q[..., 1])
        lift = np.maximum(lift, .97 * gaussian_filter1d(maximum_filter1d(lift, 7, axis=2, mode='wrap'), 2.2, axis=2, mode='wrap'))
        q[..., 1] += lift * (.5 if turn_ < rounds - 6 else 1)
    e = np.linalg.norm(np.roll(P, -1, 2) - P, axis=-1) / across[None]
    print(name, 'walk from the standing fall: across', np.round(np.percentile(e, (2, 50, 98)), 2), 'hem height', np.round([P[:, -1, :, 1].min(), P[:, -1, :, 1].max()], 3), 'round the hem', round(float(np.linalg.norm(np.roll(P[:, -1], -1, 1) - P[:, -1], axis=-1).sum(1).mean()), 2), 'm')
    if trial:
        out = [F[s0[0]]]
        for k, i in enumerate(trial):
            f = F[walk[i][0]].reshape(info['rows'], C, 3).copy(); f[:n] = P[k][::-1]; out.append(f.reshape(-1, 3))
        np.array(out, '<f4').tofile(OUT + 'st.raw'); raw['tri'].astype('<u4').tofile(OUT + 'st.tri')
        json.dump(dict(sex=info['sex'], points=len(F[0]), frames=[[int(q[1]), int(q[2]), float(q[3])] for q in [s0, *(walk[i] for i in trial)]], names={}), open(OUT + 'st.json', 'w'))
        return
    f = np.arange(K) / 2; i = f.astype(int); f = (f - i)[:, None, None, None]
    P = P[i] * (1 - f) + P[(i + 1) % len(P)] * f
    # The solver's walk above the belt stays; below it, both turns take the new skirt.
    for turn_ in ('walk0', 'walk1'):
        for k, q in enumerate(names[turn_]):
            f = F[q[0]].reshape(info['rows'], C, 3)
            f[:n] = P[k][::-1]
            F[q[0]] = f.reshape(-1, 3)
    raw['frames'] = F.astype('f4')
    np.savez(f'{OUT}{name}.npz', **raw)
    F.astype('<f4').tofile(f'{OUT}{name}.raw')


def names_seconds(body):
    p = body.poses.get('walk', {})
    return p.get('seconds', 1.06) if isinstance(p, dict) else 1.06


if __name__ == '__main__':
    for x in sys.argv[1:]:
        stride(x)
