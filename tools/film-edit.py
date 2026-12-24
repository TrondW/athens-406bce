"""Joins the shots from tools/film.mjs: colour, captions, dissolves and sound.

python3 tools/film-edit.py SHOTS_DIR OUT.mp4 [HEIGHT]      needs ffmpeg and Pillow
"""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__))
src, out = sys.argv[1], sys.argv[2]; H = int(sys.argv[3]) if len(sys.argv) > 3 else 2160; W = H * 16 // 9
shots = json.load(open(os.path.join(here, '../docs/film/highlights.json')))
captions = json.load(open(os.path.join(here, '../docs/film/captions.json')))
dissolve = {'02-nike', '07-agora-air', '17-night', '18-farewell'}; D = .7
probe = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
tmp = tempfile.mkdtemp(prefix='film-edit-')
OPTIMA = '/System/Library/Fonts/Supplemental/Optima.ttc'
if not os.path.exists(OPTIMA): OPTIMA = '/System/Library/Fonts/Optima.ttc'

def spaced(d, xy, text, font, fill, gap):
    x, y = xy
    for c in text: d.text((x, y), c, font=font, fill=fill); x += d.textlength(c, font=font) + gap
    return x
def width(text, font, gap): return sum(font.getlength(c) + gap for c in text) - gap
def card(name, title, line, big, top=.40):
    from PIL import ImageFilter
    s = H / 1080; im = Image.new('RGBA', (W, H)); shade = Image.new('L', (W, H)); 
    a = ImageFont.truetype(OPTIMA, int((96 if big else 38) * s)); b = ImageFont.truetype(OPTIMA, int((40 if big else 27) * s), index=1 if big else 0)
    ga, gb = (34 if big else 2.2) * s, (3.5 if big else .8) * s
    if big: at = ((W - width(title, a, ga)) / 2, H * top); bt = ((W - width(line, b, gb)) / 2, H * top + 132 * s)
    else: at = (86 * s, H - 142 * s); bt = (87 * s, H - 92 * s)
    for d, col in ((ImageDraw.Draw(shade), 255),): spaced(d, at, title, a, col, ga); spaced(d, bt, line, b, col, gb)
    soft = shade.filter(ImageFilter.GaussianBlur((14 if big else 9) * s)).point(lambda v: min(105 if top < .2 else 200, int(v * (3 if big else 1.5))))
    im.paste((12, 10, 8, 255), (0, 0), soft)
    d = ImageDraw.Draw(im); spaced(d, at, title, a, (255, 250, 238, 255), ga); spaced(d, bt, line, b, (244, 234, 212, 255), gb)
    f = os.path.join(tmp, name + '.png'); im.save(f); return f

cmd, chain, segments, total = ['ffmpeg', '-y', '-loglevel', 'error', '-stats'], [], [], 0
timeline = []
inputs = 0
# Leaves out a figure cut by the right edge of the frame.
trim = {'08-garlands': 'crop=iw*.92:ih*.92:0:ih*.03,'}
day = 'eq=contrast=1.01:saturation=1.03,colorbalance=rs=-.01:bs=.012:rm=.012:bm=-.012:rh=.008:bh=-.012'
for s in shots:
    f = os.path.join(src, s['id'] + '.mp4'); length = probe(f); cmd += ['-i', f]; v = inputs; inputs += 1
    grade = {'05-athena': 'eq=contrast=1.05:saturation=1.08',
             '17-night': 'eq=contrast=1.03:saturation=1.05'}.get(s['id'], day)
    chain.append(f'[{v}:v]setpts=PTS-STARTPTS,{trim.get(s["id"], "")}scale={W}:{H}:flags=lanczos,setsar=1,{grade},format=yuv420p,settb=AVTB,fps=30[g{v}]'); label = f'g{v}'
    if s['id'] in captions:
        c = captions[s['id']]; cmd += ['-loop', '1', '-framerate', '30', '-t', f'{length:.3f}', '-i', card(s['id'], c['title'], c['line'], c.get('big'), c.get('top', .40))]; k = inputs; inputs += 1
        t0 = c.get('from', .8); t1 = min(length - .25, c.get('to', length - .7))
        chain.append(f'[{k}:v]format=rgba,fade=in:st={t0}:d=0.6:alpha=1,fade=out:st={t1 - .6:.2f}:d=0.6:alpha=1[c{k}]')
        chain.append(f'[{label}][c{k}]overlay=eof_action=pass:format=auto,format=yuv420p,settb=AVTB,fps=30[o{v}]'); label = f'o{v}'
    start = sum(x[1] for x in segments) - D * max(0, len(segments) - (0 if s['id'] in dissolve else 1))
    timeline.append([s['id'], round(max(0, start), 3), length])
    if s['id'] in dissolve or not segments: segments.append([[label], length])
    else: segments[-1][0].append(label); segments[-1][1] += length
for i, (labels, length) in enumerate(segments):
    chain.append(''.join(f'[{x}]' for x in labels) + f'concat=n={len(labels)}:v=1:a=0,settb=AVTB,fps=30[s{i}]')
last, total = 's0', segments[0][1]
for i in range(1, len(segments)):
    chain.append(f'[{last}][s{i}]xfade=transition=fade:duration={D}:offset={total - D:.3f}[x{i}]'); last = f'x{i}'; total += segments[i][1] - D
chain.append(f'[{last}]fade=in:st=0:d=1.2,fade=out:st={total - 2.2:.3f}:d=2.2[v]')
wav = os.path.join(tmp, 'score.wav'); subprocess.check_call([sys.executable, os.path.join(here, 'film-score.py'), wav, f'{total:.3f}'])
mixed = os.path.join(tmp, 'mixed.wav'); line = os.path.join(tmp, 'timeline.json'); json.dump(timeline, open(line, 'w'))
subprocess.check_call([sys.executable, os.path.join(here, 'film-ambience.py'), wav, mixed, line]); wav = mixed
cmd += ['-i', wav, '-filter_complex', ';'.join(chain), '-map', '[v]', '-map', f'{inputs}:a', '-c:v', 'libx264', '-preset', 'medium',
        '-crf', '17' if H > 1080 else '18', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
        '-af', 'loudnorm=I=-18:TP=-1.5:LRA=9', '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', f'{total:.3f}', out]
subprocess.check_call(cmd); print(out, round(total, 1), 's')
