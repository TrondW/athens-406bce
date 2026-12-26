"""How far the finished shape lies from what was read off the pictures, in points of the five-view picture (needs the pictures).
python3.11 pipeline/hero_head_measure.py"""
import os, sys, numpy as np, scipy.sparse as sp
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hero_head_fit as F, hero_head_marks as M
np.seterr(all='ignore'); Z = np.load(os.path.dirname(os.path.abspath(__file__)) + '/hero-head-shape.npz' if len(sys.argv) < 2 else sys.argv[1]); X = Z['X1'].astype(float); n = len(X); E = Z['eyes'].astype(float)
V = F.Views(F.picture(), float(Z['far'])); [V.p.__setitem__(str(k), q) for k, q in zip(Z['views'], Z['cams'])]
pick = lambda vs, r: sp.csr_matrix((np.full(len(vs), 1 / len(vs)), (np.zeros(len(vs), int), [F.MIR[F.LOC[v]] if r else F.LOC[v] for v in vs])), (1, n + 2))
R = {k + s: pick(v, s == 'R') for k, v in M.POINT.items() for s in 'LR'} | {k: pick(v, False) for k, v in M.MID.items()} | {'iris' + s: sp.csr_matrix(([1.], ([0], [n + i])), (1, n + 2)) for i, s in enumerate('LR')}
F._MARKS = R, {k + s: sp.vstack([pick([v], s == 'R') for v in c]).tocsr() for k, c in M.CHAIN.items() for s in 'LR'}
F.S1P = sp.eye(n, n + 2).tocsr(); F.IRIS = float(E[:, 3].mean()); _, st = F.residuals(V, np.vstack([X, E[:, :3]])); F.say(st)
for k, s in st.items(): o = np.argsort(-s['points'])[:4]; print(k, 'worst marks:', ', '.join(f"{s['names'][i]} {s['points'][i]:.1f}" for i in o), f"| marks {len(s['points']) + len(s.get('iris', []))}, points on curves and outlines {sum(len(s[q]) for q in s if q not in ('names', 'points', 'iris'))}")
