"""Fit Stevens 1936, fig. 66 to the model's metres and compare positions.

Pixels are read by eye from the plan at 1,500 px wide, north up.
The fit rests on the Parthenon, Erechtheion and Arrephorion. Run with
python3 -I docs/coordination/evidence/stevens-plan-fit.py [OUT.svg]
"""
import cmath, math, sys

def model(cx, cz, bearing, length, width):
    a = math.radians(bearing)
    u = complex(math.sin(a), -math.cos(a)); v = u * 1j; c = complex(cx, cz)
    return [c + u*i*length/2 + v*j*width/2 for i, j in ((-1,-1),(1,-1),(1,1),(-1,1))]

parthenon = model(-7.24, -.37, 77.06, 72.31, 33.68)
ties = [(complex(900,655), parthenon[0], .5), (complex(1308,553), parthenon[1], .5),
        (complex(1353,739), parthenon[2], .5), (complex(947,842), parthenon[3], .5),
        (complex(1027.5,306.7), complex(-22,-67), 1), (complex(748,247), complex(-70,-77), 1)]
W = sum(w for *_, w in ties)
p0 = sum(w*p for p, _, w in ties)/W; m0 = sum(w*m for _, m, w in ties)/W
k = sum(w*(p-p0).conjugate()*(m-m0) for p, m, w in ties)/sum(w*abs(p-p0)**2 for p, _, w in ties)
at = lambda x, y: m0 + k*(complex(x, y) - p0)

shapes = {  # outlines as Stevens draws them
 'Propylaea, central hall': [(302,516),(431,484),(452,604),(310,632)],
 'Nike temple': [(203,657),(258,664),(252,699),(199,692)],
 'Promachos base': [(647,467),(678,455),(690,486),(660,498)],
 'Terrace wall': [(808,362),(680,422),(709,577),(980,533)],
 'Brauroneion, south stoa': [(389,709),(614,775),(603,805),(378,741)],
 'Brauroneion, east stoa': [(616,602),(651,613),(618,709),(583,698)],
 'Small gateway': [(692,619),(740,613),(746,646),(698,653)],
 'Rock-cut steps': [(808,609),(829,606),(870,784),(850,786)],
 'North-west building': [(354,357),(446,320),(466,380),(370,405)],
 'Arrephorion': [(708,222),(775,205),(785,271),(717,284)],
 'Erechtheion': [(966,290),(1117,270),(1123,340),(972,350)],
 'Parthenon': [(900,655),(1308,553),(1353,739),(947,842)],
}
walls = {
 'South wall': [(330,730),(585,828),(850,914),(1022,963),(1078,962),(1352,920)],
 'North wall': [(228,419),(250,388),(355,350),(390,328),(540,281),(585,250),(597,208),(760,199),(987,161),(1042,220),(1150,190),(1275,180),(1325,245),(1355,262)],
}
points = {
 'Athena Hygieia, statue': (449,601), 'Athena Hygieia, altar': (486,592),
 'Lemnian Athena (tentative)': (441,487), 'Chariot, later site': (683,519),
 'Brauroneion, entrance steps': (557,612), 'Altar 16 (tentative)': (1221,427),
 'Monument Q, Ergane (tentative)': (795,630),
}
ours = {
 'Propylaea, central hall': model(-144+(-.978)*(-.98), -24+.208*(-.98), 258, 19.95, 18.65),
 'Nike temple': model(-167, 1.5, 78, 8.27, 5.44),
 'Promachos base': model(-92, -32, 256, 5.25, 5.25),
 'Brauroneion, south stoa': model(-106, 8, 350, 6.9, 39.4),
}
circuit = [(-145,-45),(-100,-76),(-35,-82),(40,-68),(105,-42),(118,-5),(96,36),(35,56),(-45,56),(-115,36),(-152,8)]

mid = lambda q: sum(q)/len(q)
if __name__ == '__main__':
    print(f'{abs(k):.4f} m per px, turned {math.degrees(cmath.phase(k)):.2f} degrees')
    print('misfit at ties, m:', [round(abs(at(p.real, p.imag)-m), 1) for p, m, _ in ties])
    for n, q in shapes.items():
        c = mid([at(*a) for a in q]); line = f'{n:34s} x {c.real:7.1f}  z {c.imag:6.1f}'
        if n in ours:
            d = c - mid(ours[n]); line += f'   ours is out by x {d.real:+.1f}  z {d.imag:+.1f}  ({abs(d):.1f} m)'
        print(line)
    for n, a in points.items():
        c = at(*a); print(f'{n:34s} x {c.real:7.1f}  z {c.imag:6.1f}')
    for n, l in walls.items(): print(n, [(round(at(*a).real), round(at(*a).imag)) for a in l])
    a = at(389,709); b = at(614,775); print('Brauroneion stoa faces', round((math.degrees(math.atan2((b-a).real, -(b-a).imag))-90) % 360, 1), 'degrees; ours 350')
    if len(sys.argv) > 1:
        pt = lambda c: f'{(c.real+185)*6:.0f},{(c.imag+100)*6:.0f}'
        o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1380 1080" width="1380" height="1080" font-family="Helvetica" font-size="17"><rect width="1380" height="1080" fill="#fff"/>']
        for n, l in walls.items(): o.append(f'<polyline points="{" ".join(pt(at(*a)) for a in l)}" fill="none" stroke="#222" stroke-width="3"/>')
        for n, q in shapes.items():
            tag = 'polyline' if n == 'Terrace wall' else 'polygon'
            o.append(f'<{tag} points="{" ".join(pt(at(*a)) for a in q)}" fill="{"none" if tag=="polyline" else "#e6e2d8"}" stroke="#222" stroke-width="2.5"/>')
        o.append(f'<polyline points="{" ".join(pt(complex(*c)) for c in circuit)}" fill="none" stroke="#c22" stroke-width="2.5" stroke-dasharray="10 6"/>')
        for q in ours.values(): o.append(f'<polygon points="{" ".join(map(pt, q))}" fill="none" stroke="#c22" stroke-width="4"/>')
        for n, a in points.items():
            x, y = pt(at(*a)).split(','); o.append(f'<circle cx="{x}" cy="{y}" r="5" fill="#222"/>')
        for n, x, y in (('Propylaea',215,350),('Nike',70,650),('Promachos',610,335),('Terrace wall',690,300),('Brauroneion',470,590),('Small gateway',640,560),('Steps',800,560),('North-west building',240,215),('Arrephorion',630,75),('Erechtheion',930,150),('Parthenon',1000,600)):
            o.append(f'<text x="{x}" y="{y}" fill="#111" stroke="#fff" stroke-width="5" paint-order="stroke">{n}</text>')
        o.append('<text x="40" y="1000" fill="#222">Black: measured from Stevens 1936, fig. 66, redrawn</text><text x="40" y="1028" fill="#c22">Red: our model. Parthenon, Erechtheion and Arrephorion agree within about 3 m</text><path d="M1080 1010h240" stroke="#222" stroke-width="4"/><text x="1165" y="1045">40 m</text></svg>')
        open(sys.argv[1], 'w').write('\n'.join(o))
