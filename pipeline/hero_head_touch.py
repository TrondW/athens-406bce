#!/usr/bin/env python3.11
"""Last touches on the head of Lykos after its fit to the owner's pictures:   python3.11 pipeline/hero_head_touch.py
Works on generated/people/hero-head.bin as build_hero_head.py leaves it, which calls it at its end; run twice it does nothing the second time.
Points only slide: their number, order, triangles and place in the pictures stay, and every expression stays the same way from a point.
So hair, body and maps made for the head before still sit on it (the wings of the nose move two millimetres, all else less)."""
import json, os, struct, sys
import numpy as np
np.seterr(all='ignore')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BIN = ROOT + '/generated/people/hero-head.bin'
STAGE = 'nose-1'
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def way(p, at):
    """how far each point goes, metres. In the owner's front view the wings stand as wide as the inner corners of the eyes, 35 mm; the fit had 39. The ball of the nose is narrower and rounder"""
    x, y, z = p.T; ala, tip, inner = at['alaOutL'], at['tip'], at['eyeInL']; d = np.zeros_like(p)
    wing = np.exp(-(((np.abs(x) - ala[0]) / .0085) ** 4 + ((y - ala[1] - .001) / .0105) ** 4)) * smooth(ala[2] - .016, ala[2] - .004, z)
    ball = np.exp(-(((y - tip[1] + .001) / .0095) ** 4)) * smooth(tip[2] - .020, tip[2] - .009, z) * smooth(.0165, .0125, np.abs(x))
    d[:, 0] -= x * np.maximum(.105 * wing, .075 * ball)
    # the two corners at the lower edge of the ball are taken back, so that its end is a curve and not a box
    edge = np.exp(-(((np.abs(x) - .0072) / .0040) ** 2 + ((y - tip[1] + .0055) / .0048) ** 2)) * smooth(tip[2] - .014, tip[2] - .006, z); d[:, 2] -= .0010 * edge; d[:, 1] += .0006 * edge
    return d

def main():
    b = open(BIN, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; m = json.loads(b[4:4 + n]); head = 4 + n
    if STAGE in m.get('touched', []): return print('touched already', m['touched'])
    a = {k: np.frombuffer(b, '<' + t, c, head + at) for k, (at, c, t) in m['arrays'].items()}; s = m['scale']['position']; P = a['position'].reshape(-1, 3) / 32767. * s; N = a['normal'].reshape(-1, 3) / 32767.
    at = {k: P[i] for k, i in m['marks'].items()}; near = next(t for t in m['tiers'] if t['name'] == 'near'); skin = np.zeros(len(P), bool); q = near['parts'][0]; i0 = q.get('start', near['start']); skin[a['index'][i0:i0 + q['count']]] = True
    d = way(P, at) * skin[:, None]; h = 1e-5; J = np.stack([(way(P + h * e, at) - way(P - h * e, at)) / (2 * h) for e in np.eye(3)], 2) * skin[:, None, None] + np.eye(3)
    new = np.linalg.solve(np.transpose(J, (0, 2, 1)), N[:, :, None])[:, :, 0]; new /= np.linalg.norm(new, axis=1, keepdims=True); moved = np.abs(d).max(1) > 2e-6; new = np.where(moved[:, None], new, N)
    print('points that slide', moved.sum(), 'by at most mm', np.round(np.abs(d).max(0) * 1e3, 2)); m['touched'] = m.get('touched', []) + [STAGE]
    import build_cast as B; a = {k: np.array(v) for k, v in a.items()}; a['position'] = B.i16(P + d, s); a['normal'] = B.i16(new, 1); arrays = {k: a[k] for k in m['arrays']}; del m['arrays']; B.pack(BIN, m, arrays); print(BIN, os.path.getsize(BIN))
if __name__ == '__main__': sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); main()
