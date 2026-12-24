"""What one would hear in each shot of the highlight film.

The sounds are the city's own (src/sound/voices.js), written out by
tools/sound-render.mjs: loops lie under a shot and single sounds fall into it
at random, near or far. All of them are made by arithmetic and are conjectural.

python3.11 tools/film-ambience.py SCORE.wav OUT.wav TIMELINE.json      (called by film-edit.py)
TIMELINE is a list of [shot id, start, length] in seconds.
"""
import json, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np
root = Path(__file__).resolve().parents[1]
SR = 48000
STREET = ({'murmur': .55, 'wind': .25, 'cicadas': .16}, {'talk-man': (.5, .35), 'talk-woman': (.3, .3), 'step-dirt-walk': (1.6, .5), 'sparrows': (.25, .3), 'dog': (.08, .15)})
FIELD = ({'cicadas': .5, 'wind': .3, 'dry-grass': .3}, {'sparrows': (.25, .3), 'bee': (.15, .3), 'talk-man': (.14, .25)})
# loops with their level; then single sounds with how many a second, and level
SHOTS = {
 '01-descent': ({'wind': .8}, {'swallows': (.25, .25)}),
 '02-nike': ({'wind': .6, 'cicadas': .2}, {'swallows': (.4, .5), 'talk-man': (.15, .15)}),
 '03-parthenon': ({'wind': .4, 'murmur': .3}, {'step-stone-walk': (1.8, .5), 'swallows': (.3, .3), 'talk-man': (.35, .3), 'doves': (.12, .3)}),
 '04-pediment': ({'wind': .5}, {'swallows': (.5, .5), 'doves': (.25, .35)}),
 '05-athena': ({'fire': .35}, {'step-stone-walk': (.5, .3), 'drip': (.2, .15), 'cloth': (.2, .3)}),
 '06-caryatids': ({'wind': .35, 'olive-leaves': .3}, {'chisel': (1.4, .4), 'talk-man': (.2, .25), 'swallows': (.2, .3)}),
 '07-agora-air': ({'market': .7, 'wind': .25}, {'hawker': (.25, .3), 'dog': (.12, .2), 'donkey': (.06, .2)}),
 '08-garlands': ({'market': .6}, {'talk-woman': (.55, .6), 'coins': (.25, .4), 'bee': (.3, .3), 'hawker': (.15, .25)}),
 '09-stoa': ({'murmur': .6, 'plane-leaves': .3, 'cicadas': .2}, {'talk-man': (.8, .5), 'step-stone-walk': (1., .4), 'laugh-man': (.15, .35)}),
 '10-hephaisteion': ({'wind': .3, 'cicadas': .35, 'fire': .15}, {'bronze': (1.3, .3), 'sparrows': (.3, .3)}),
 '11-way': STREET, '12-tripods': STREET, '16-dipylon': ({**STREET[0], 'cart': .4}, {**STREET[1], 'hoof-earth': (1.2, .4), 'donkey': (.08, .3)}),
 '13-stall': ({'market': .5}, {'coins': (.4, .5), 'talk-woman': (.5, .5), 'pots': (.35, .4)}),
 '14-theatre': ({'wind': .35, 'murmur': .4}, {'piper': (.2, .35), 'chorus': (.2, .3), 'swallows': (.2, .25)}),
 '15-vineyard': FIELD, '20-grove': ({**FIELD[0], 'olive-leaves': .5}, FIELD[1]), '22-orchard': FIELD,
 '19-steps': ({'cicadas': .35, 'wind': .25}, {'step-stone-walk': (1.5, .5), 'talk-man': (.25, .3), 'sparrows': (.3, .3), 'hens': (.2, .25)}),
 '23-assembly': ({'assembly': .7, 'wind': .3}, {'talk-man': (.7, .5), 'swallows': (.15, .2)}),
 '21-vintage': ({'cicadas': .4, 'wind': .2}, {'work-song': (.3, .6), 'step-water-walk': (1.7, .5), 'laugh-man': (.2, .35), 'pour': (.15, .3)}),
 '24-threshing': ({'dry-grass': .5, 'cicadas': .4, 'wind': .3}, {'hoof-earth': (1.5, .4), 'ox': (.15, .5), 'talk-man': (.25, .3), 'step-stubble-walk': (1.2, .4)}),
 '17-night': ({'crickets': .45, 'fire': .3, 'murmur': .25}, {'talk-man': (.45, .4), 'laugh-woman': (.15, .3), 'scops-owl': (.25, .4), 'dog': (.08, .15)}),
 '18-farewell': ({'wind': .6, 'cicadas': .25}, {'swallows': (.35, .35), 'bell': (.3, .2), 'dog': (.08, .12)}),
}
QUIET = {'01-descent': .5, '05-athena': .45, '17-night': .6, '02-nike': .6, '04-pediment': .6, '18-farewell': .6}
rms = lambda x: float(np.sqrt(np.mean(x * x))) + 1e-9
def read(f):
    with wave.open(str(f)) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()).astype(float) / 32768; sr = w.getframerate()
    if x.shape[1] == 1: x = np.repeat(x, 2, 1)
    t = np.arange(int(len(x) * SR / sr)) * sr / SR
    return np.stack([np.interp(t, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
def main(score, out, timeline):
    line = json.loads(Path(timeline).read_text()); rng = np.random.default_rng(406)
    used = sorted({v for i, *_ in line for part in SHOTS.get(i, STREET) for v in part})
    folder = Path(tempfile.mkdtemp(prefix='film-sound-')); subprocess.check_call(['node', str(root / 'tools/sound-render.mjs'), str(folder), *used])
    takes = {v: [read(f) for f in sorted(folder.glob(v + '-[0-9]*.wav')) if f.stem[len(v) + 1:].isdigit()] for v in used}
    music = read(score); bed = np.zeros((len(music) + SR * 8, 2)); edge = int(.35 * SR)
    for shot, start, length in line:
        whole, bed = bed, np.zeros_like(bed)
        loops, single = SHOTS.get(shot, STREET); a = max(0, int(start * SR) - edge); n = int(length * SR) + 2 * edge
        env = np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / (2 * edge))[:, None]
        n = min(n, len(bed) - a); env = env[:n]
        for v, level in loops.items():
            x = takes[v][rng.integers(len(takes[v]))]; off = rng.integers(len(x)); bed[a:a+n] += .5 * level * env * x[(np.arange(n) + off) % len(x)]
        for v, (rate, level) in single.items():
            t = rng.exponential(1 / rate)
            while t < length - .2:
                x = takes[v][rng.integers(len(takes[v]))]; far = rng.uniform(.35, 1); pan = rng.uniform(-.7, .7); at = a + edge + int(t * SR); m = min(len(x), len(bed) - at, int((length - t + .3) * SR))
                y = x[:m] * np.array([np.sqrt(.5 - pan / 2), np.sqrt(.5 + pan / 2)]) * 1.2 * level * far; k = min(m, int(.25 * SR)); y[-k:] *= np.linspace(1, 0, k)[:, None]
                bed[at:at+m] += y; t += rng.exponential(1 / rate)
        # Every place as loud as the next, but for the quiet ones.
        part = bed[a:a+n]; bed = whole + bed * (QUIET.get(shot, 1) * .05 / rms(part))
    bed = bed[:len(music)]
    # The city lies about as loud as the lyre.
    bed *= .8 * rms(music) / rms(bed); mix = music + bed; mix *= min(1, .9 / np.abs(mix).max())
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
if __name__ == '__main__': main(*sys.argv[1:4])
