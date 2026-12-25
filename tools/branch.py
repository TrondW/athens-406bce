#!/usr/bin/env python3.11
"""Draws the olive branch of the interface and puts it into src/ui/look.css.
   python3.11 tools/branch.py
Leaves by turns with the green side and the silver underside up, as an olive shows them in the wind; now and then a fruit."""
import math,re,urllib.parse as U
from pathlib import Path
def leaf(x,y,a,l,w,c,rib):
    ca,sa=math.cos(a),math.sin(a);q=lambda u,v:f'{x+u*ca-v*sa:.1f} {y+u*sa+v*ca:.1f}'
    return (f"<path d='M{q(0,0)}C{q(l*.28,-w)} {q(l*.68,-w*.95)} {q(l,0)}C{q(l*.7,w*.8)} {q(l*.3,w*.85)} {q(0,0)}Z' fill='{c}'/>"
            f"<path d='M{q(l*.1,0)}L{q(l*.86,0)}' stroke='{rib}' stroke-width='.7' opacity='.5'/>")
def branch(stem,over=None,under=None,rib='#36432a',W=132,n=6,H=22,l=19,w=3.6):
    y=lambda x:H/2+1.1*math.sin(2*math.pi*x/W)
    o=f"<path d='M{'L'.join(f'{W*i/24:.1f} {y(W*i/24):.1f}' for i in range(25))}' fill='none' stroke='{stem}' stroke-width='1.5'/>"
    if over:
        for i in range(-1,n):
            x=(i+.5)*W/n
            for k,s in ((0,-1),(.5,1)):
                X=x+k*W/n;o+=leaf(X,y(X),s*(.40+.05*((i%n*7+s)%3)),l,w,over if (i+(s>0))%2 else under,rib)
            if i%2:
                X=x+W/n*.36;o+=f"<path d='M{X:.1f} {y(X):.1f}l1.2 -3.2' stroke='{stem}' stroke-width='.9'/><ellipse cx='{X+1.6:.1f}' cy='{y(X)-5.6:.1f}' rx='2.1' ry='2.7' fill='{over}'/>"
    svg=f"<svg xmlns='http://www.w3.org/2000/svg' width='{W}' height='{H}' viewBox='0 0 {W} {H}'>{o}</svg>"
    return 'url("data:image/svg+xml,'+U.quote(svg,safe="/:='<> ,.;()-+").replace('<','%3C').replace('>','%3E')+'")'
if __name__=='__main__':
    f=Path(__file__).resolve().parent.parent/'src/ui/look.css';s=f.read_text(encoding='utf8')
    for name,art in {'branch':branch('#7d9147','#a9bd62','#c9d3cb'),'branch-ink':branch('#4a5b22','#4a5b22','#8d9795','#e9edec'),'branch-bare':branch('#8b9a7a')}.items():
        s=re.sub(r'(--'+name+r':)[^\n]*;\n',lambda m:m[1]+art+';\n',s)
    f.write_text(s,encoding='utf8');print(f,len(s))
