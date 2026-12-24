"""The small robe of the old Athena: saffron wool with purple borders, and a band of pictures down the front.
   python3.11 pipeline/polias_peplos.py     writes src/data/textiles/polias-peplos.webp
The pictures are taken from our great robe (peplos-sail.webp), gods against giants, without the names.
On an archaistic Athena in Dresden such fights stand in squares down the front of the robe. Colours are ours."""
import os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
here=os.path.join(os.path.dirname(__file__),'..','src/data/textiles')
sail=Image.open(os.path.join(here,'peplos-sail.webp')).convert('RGB')
W,H=1024,1664
K=sail.width/1000
SAFFRON,PURPLE,DARK,CREAM,RED,BLUE,GOLD=(214,146,44),(74,28,58),(44,18,38),(232,217,180),(150,44,34),(38,58,104),(226,176,74)
out=Image.new('RGB',(W,H),SAFFRON)
# Same parts as robeMap in src/arch/polias-figure.js; there v runs upwards.
def part(u0,u1,v0,v1):return [round(u0*W),round((1-v1)*H),round(u1*W),round((1-v0)*H)]
band,skirt,over=part(.595,.995,.004,.996),part(.004,.575,.004,.590),part(.004,.575,.612,.996)
# ---- names out of the sail: patches of plain ground laid over them ----
names=[(200,84,262,108),(300,84,408,108),(448,84,536,108),(546,132,660,156),(644,80,852,104),(184,336,280,360),(324,412,434,436),(436,330,490,352),(728,330,780,354),(856,348,916,366),
       (160,574,250,596),(284,586,366,608),(440,646,534,668),(490,580,546,600),(712,574,806,596),(832,596,916,618)]
clean=sail.copy()
for x0,y0,x1,y1 in names:
    w,h=int((x1-x0)*K),int((y1-y0)*K)
    ground=sail.getpixel((int((x0-6)*K),int((y0+4)*K)))
    a=np.asarray(clean.crop((int(x0*K),int(y0*K),int(x0*K)+w,int(y0*K)+h))).astype(float)
    # Only what is pale: the letters.
    pale=(a.min(2)>105)&(a.max(2)-a.min(2)<70)
    m=Image.fromarray((pale*255).astype('uint8')).filter(ImageFilter.MaxFilter(5))
    clean.paste(ground,(int(x0*K),int(y0*K)),m)
def tongues(d,x0,y0,x1,h,n,a,b,up=False):
    s=(x1-x0)/n
    for i in range(n):
        c=(x0+i*s+s*.12,y0,x0+(i+1)*s-s*.12,y0+h*.9);d.rounded_rectangle(c,radius=s*.36,fill=a if i%2 else b)
def meander(d,x0,y0,h,n,s,c,w):
    # One key of the Greek pattern, joined to the next.
    for i in range(n):
        x=x0+i*s;q=lambda u,v:(x+u*s,y0+v*h)
        d.line([q(0,1),q(0,0),q(.80,0),q(.80,.72),q(.36,.72),q(.36,.38),q(.55,.38)],fill=c,width=w,joint='curve');d.line([q(0,1),q(1,1)],fill=c,width=w)
def star(d,x,y,r,c):
    for k in range(4):
        a=np.pi*k/4;d.line([x-r*np.cos(a),y-r*np.sin(a),x+r*np.cos(a),y+r*np.sin(a)],fill=c,width=2)
    d.ellipse([x-2,y-2,x+2,y+2],fill=PURPLE)
d=ImageDraw.Draw(out)
# ---- the band: five fights, one above the other ----
x0,y0,x1,y1=band
d.rectangle([x0-6,0,W,H],fill=PURPLE)
edge=16
for x in (x0+4,x1-edge-0):
    d.rectangle([x,y0,x+edge-6,y1],fill=DARK)
    for j in range((y1-y0)//18):d.ellipse([x+1,y0+j*18+4,x+edge-8,y0+j*18+4+edge-9],fill=GOLD if j%2 else CREAM)
crops=[(372,80,666,300),(84,80,384,300),(652,80,926,300),(118,325,420,543),(652,571,926,789)]
gap=20;h=(y1-y0-gap*len(crops))/len(crops)
for i,(a,b,c,e) in enumerate(crops):
    top=round(y0+i*(h+gap));pic=clean.crop([round(v*K) for v in (a,b,c,e)]).resize((x1-x0-2*edge-4,round(h)),Image.LANCZOS)
    out.paste(pic,(x0+edge+4,top));d.rectangle([x0+edge+4,top+round(h),x1-edge-1,top+round(h)+gap],fill=RED)
    d.line([x0+edge+4,top+round(h)+2,x1-edge-1,top+round(h)+2],fill=GOLD,width=3);d.line([x0+edge+4,top+round(h)+gap-3,x1-edge-1,top+round(h)+gap-3],fill=GOLD,width=3)
# ---- field and hem of the skirt and of the overfold ----
def cloth(box,hem,side,rows,cols):
    x0,y0,x1,y1=box;d.rectangle([x0-4,y0-8,x1+8,y1+8],fill=SAFFRON)
    fy=(y1-hem-y0)/rows;fx=(x1-x0)/cols
    for j in range(rows):
        for i in range(cols):
            x,y=x0+(i+.5+.5*(j%2))*fx,y0+(j+.5)*fy
            if x<x1-6:star(d,x,y,6,PURPLE if (i+j)%3 else RED)
    b=y1-hem
    d.rectangle([x0-4,b,x1+8,y1+8],fill=PURPLE)
    d.rectangle([x0-4,b,x1+8,b+5],fill=GOLD);d.rectangle([x0-4,b+9,x1+8,b+13],fill=RED)
    m=hem*.42;n=round((x1-x0)/(m*1.18));meander(d,x0,b+22,m,n,(x1-x0)/n,CREAM,5)
    d.rectangle([x0-4,b+30+m,x1+8,b+34+m],fill=GOLD)
    k=round((x1-x0)/17);tongues(d,x0,b+38+m,x1,hem-42-m,k,GOLD,RED)
    if side:
        # The open side of the robe, where the two edges meet.
        d.rectangle([x1-20,y0-8,x1+8,b],fill=PURPLE)
        for j in range(int((b-y0)//16)):d.ellipse([x1-15,y0+j*16+3,x1-7,y0+j*16+11],fill=GOLD)
cloth(skirt,118,False,15,9)
cloth(over,104,False,9,9)
# ---- wool: threads that took the dye a little differently ----
a=np.asarray(out).astype(float);rng=np.random.default_rng(406)
weft=np.repeat(rng.normal(0,1,(H,1)),W,1)*3.0;warp=np.repeat(rng.normal(0,1,(1,W)),H,0)*1.6
low=np.asarray(Image.fromarray((rng.random((26,16))*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(float)/255-.5
a=a*(1+.10*low[...,None])+(weft+warp+rng.normal(0,2.2,(H,W)))[...,None]
Image.fromarray(a.clip(0,255).astype('uint8')).save(os.path.join(here,'polias-peplos.webp'),quality=88,method=6)
print('polias-peplos.webp',W,H,round(os.path.getsize(os.path.join(here,'polias-peplos.webp'))/1e3),'KB')
