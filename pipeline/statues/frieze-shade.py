"""The shade that the pinned figures of the Erechtheion's frieze throw on the dark stone behind them, one tile a strip.
Worked out from their outlines and their thickness (about 35 mm): how much of the sky each spot of the stone loses.
  python3.11 frieze-shade.py   ->  assets/reliefs/friezes-shade.png; the order of its tiles is read by src/sculpt/friezes.js."""
import os,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,shift
here=os.path.dirname(os.path.abspath(__file__));work=os.environ.get('RELIEFS_WORK','/Volumes/Loadstar/Code/athens-work/tmp/st/friezes')
out=os.path.join(here,'../../assets/reliefs');names=['spear','yoke','strike','lead','whip','altar','child','seated','apollo','women','pair','four','gifts','king','dance'];W,H,cols=256,80,3
sheet=np.zeros((H*5,W*cols),np.uint8)
for i,n in enumerate(names):
    z=np.load(f'{work}/tile-frieze-{n}.npz',allow_pickle=True);w,h=float(z['w']),float(z['h']);a=np.asarray(Image.fromarray(z['c'][...,3]).resize((W*2,H*2),Image.LANCZOS),float)/255;m=np.pad(a,60)
    px=lambda cm:(cm/100/(h/(H*2)),cm/100/(w/(W*2)))                             # rows and columns to a length in the stone
    low=shift(m,(px(1.1)[0],0),order=1)                                          # most light comes from above: the shade lies under arms and hems
    s=.50*gaussian_filter(low,px(.9))+.42*gaussian_filter(low,px(2.6))+.30*gaussian_filter(m,px(6.5));s=np.clip(s*.92,0,.86)[60:-60,60:-60]
    s=s*np.minimum(1,np.minimum(np.arange(W*2)+1,np.arange(W*2)[::-1]+1)/14)      # the tile ends softly
    y,x=divmod(i,cols);sheet[y*H:(y+1)*H,x*W:(x+1)*W]=np.asarray(Image.fromarray(np.round(s*255).astype(np.uint8)).resize((W,H),Image.BOX))
Image.fromarray(sheet).save(out+'/friezes-shade.png',optimize=True);print(sheet.shape,os.path.getsize(out+'/friezes-shade.png'))
