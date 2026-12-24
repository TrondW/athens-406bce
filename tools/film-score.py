"""Original score for the highlight film, made from nothing but arithmetic.

A plucked lyre in the Greek Dorian octave (E F G A B C D E, tuned in pure
fourths and fifths), a low drone, wind and distant cicadas. The melody is
new; no ancient tune is quoted.  python3.11 tools/film-score.py OUT.wav SECONDS
"""
import sys, wave
import numpy as np
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'pipeline'))
import true_sums  # noqa: F401  stops where sums come out wrong
out, length = sys.argv[1], float(sys.argv[2])
SR = 48000; n = int(SR * (length + .5)); rng = np.random.default_rng(406)
L = np.zeros(n); R = np.zeros(n)
E3 = 164.81
ratio = [1, 256/243, 32/27, 4/3, 3/2, 128/81, 16/9]
def pitch(d): return E3 * 2.0 ** (d // 7) * ratio[d % 7]
def pluck(f, dur, bright):
    m = int(SR * dur); p = SR / f; k = int(p)
    x = rng.uniform(-1, 1, k)
    for _ in range(int(2 + 5 * (1 - bright))): x = .5 * (x + np.roll(x, 1))
    x -= x.mean(); x -= .55 * np.roll(x, k // 5)
    y = np.empty(m); buf = x.copy(); decay = .9985 ** (f / 160)
    for s in range(0, m, k):
        e = min(k, m - s); y[s:s+e] = buf[:e]
        buf = decay * (.72 * buf + .28 * np.roll(buf, 1))
    # correct the pitch of the whole-sample delay
    y = np.interp(np.arange(m) * p ** -1 * k, np.arange(m), y, right=0)
    y *= np.minimum(1, np.arange(m) / (.002 * SR)); y[-2000:] *= np.linspace(1, 0, 2000)
    return y
def add(t, y, gain, pan):
    i = int(t * SR); e = min(n, i + len(y))
    if e <= i: return
    L[i:e] += y[:e-i] * gain * np.cos(pan * np.pi / 2); R[i:e] += y[:e-i] * gain * np.sin(pan * np.pi / 2)
beat = 60 / 74
phrases = [[4,3,2,3,4,7,6,4],[3,4,6,7,8,7,6,4],[7,8,10,8,7,6,4,3],[4,6,7,6,4,3,1,0]]
bass = [0,3,4,0]
t = 2.0; bar = 0
while t < length - 7:
    rise = min(1, t / 18); ph = phrases[(bar // 1) % 4]; b = bass[bar % 4]
    add(t, pluck(pitch(b) / 2, 4.5, .35), .30, .42); add(t + 2*beat, pluck(pitch(b + 4) / 2, 3.5, .35), .18, .56)
    for i, d in enumerate(ph):
        at = t + i * beat / 2
        if t < 14 and i % 2: continue
        add(at + rng.normal(0, .008), pluck(pitch(d), 3.2, .7), (.26 if i % 4 == 0 else .17) * (.6 + .4 * rise), .38 + .24 * rng.random())
        if bar % 8 >= 4 and i % 4 == 0: add(at + .02, pluck(pitch(d + 7), 2.6, .9), .09, .7)
    t += 4 * beat; bar += 1
for j, d in enumerate([0, 4, 7, 11]): add(length - 5.6 + j * .16, pluck(pitch(d), 5.5, .5), .26, .35 + .1 * j)
T = np.arange(n) / SR
swell = np.clip(T / 9, 0, 1) * np.clip((length - T) / 6, 0, 1)
drone = sum(a * np.sin(2*np.pi*E3/2*k*T + .6*np.sin(2*np.pi*(.07+.013*k)*T)) for k, a in [(1,1),(2,.45),(3,.42),(4,.14),(6,.07)])
L += .045 * swell * drone * (1 + .25*np.sin(2*np.pi*.05*T)); R += .045 * swell * drone * (1 + .25*np.cos(2*np.pi*.05*T))
def band(lo, hi):
    F = np.fft.rfft(rng.normal(size=n)); f = np.fft.rfftfreq(n, 1/SR)
    F *= np.exp(-(np.log(np.maximum(f, 1) / np.sqrt(lo*hi)) / np.log(hi/lo) * 1.6) ** 2); y = np.fft.irfft(F, n); return y / y.std()
wind = np.clip(1.2 - T / 14, .22, 1) * np.clip(T / 1.5, 0, 1) * np.clip((length - T) / 4, 0, 1)
L += .028 * wind * band(120, 700); R += .028 * wind * band(120, 700)
cic = band(4200, 6200) * (.55 + .45*np.sin(2*np.pi*13*T)) * (.5 + .5*np.sin(2*np.pi*.11*T)) * np.clip((T-12)/6, 0, 1) * np.clip((length - T)/8, 0, 1)
L += .0035 * cic; R += .0028 * np.roll(cic, 700)
# a stone courtyard
ir_n = int(SR * 2.2)
for ch in (L, R):
    ir = rng.normal(size=ir_n) * np.exp(-np.arange(ir_n) / (SR * .5)); ir /= np.sqrt((ir**2).sum())
    N = n + ir_n; ch += .24 * np.fft.irfft(np.fft.rfft(ch, N) * np.fft.rfft(ir, N), N)[:n]
S = np.stack([L, R], 1)[:int(SR*length)]; S = np.tanh(S / np.abs(S).max() * 1.25) * .8
S[-SR//2:] *= np.linspace(1, 0, SR//2)[:, None]
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((S * 32767).astype('<i2').tobytes())
