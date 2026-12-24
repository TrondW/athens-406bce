#!/bin/sh
# look.sh OUT.jpg mesh...   (wraps look.py and draws the grid)
D=$(dirname "$0"); O="$1"; shift
${BLENDER:-/Volumes/Loadstar/Code/athens-work/bin/blend} -b --factory-startup -P "$D/look.py" -- "$O" "$@" >"$O.log" 2>&1 || tail -5 "$O.log"
python3 - "$O" <<'P'
import sys,json,math
from PIL import Image,ImageDraw,ImageFont
o=sys.argv[1];rows=json.load(open(o+'.json'));ims=[];F=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',15)
for f,x0,x1,y0,y1 in rows:
    im=Image.open(f).convert('RGB');d=ImageDraw.Draw(im,'RGBA');W,H=im.size;st=.1 if y1-y0>.9 else .02 if y1-y0<.35 else .05
    v=math.ceil(x0/st)*st
    while v<x1:
        X=(v-x0)/(x1-x0)*W;d.line([X,0,X,H],fill=(255,220,80,60));d.text((X+1,H-17),f'{v:.2f}',fill=(255,240,120),font=F);v+=st
    v=math.ceil(y0/st)*st
    while v<y1:
        Y=H-(v-y0)/(y1-y0)*H;d.line([0,Y,W,Y],fill=(80,220,255,60));d.text((1,Y-15),f'{v:.2f}',fill=(140,240,255),font=F);v+=st
    ims.append(im)
R=[ims[i:i+4] for i in range(0,len(ims),4)];w=max(sum(i.width for i in r) for r in R);s=Image.new('RGB',(w,900*len(R)));
for j,r in enumerate(R):
    x=0
    for i in r:s.paste(i,(x,900*j));x+=i.width
s.save(o,quality=88)
P
rm -f "$O"_*.png "$O.json"
