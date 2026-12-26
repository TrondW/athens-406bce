#!/usr/bin/env python3.11
"""rise.py DIR OUT.mp4 [--fps N] [--start S]  bare ground, outlines, risen city and mask of one camera move → one film. a-city and a-mask start at 4.8 s, a-bare ends at 9, a-lines and a-mask at 9.6."""
import sys,subprocess,numpy as np,cv2
a=sys.argv[1:]
def opt(n,d):
    if '--'+n in a:
        i=a.index('--'+n);v=type(d)(a[i+1]);del a[i:i+2];return v
    return d
fps=opt('fps',30.0);crf=opt('crf',11);dir_,out=a
def info(f):
    p=subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0',f]).decode().strip().split(',');return int(p[0]),int(p[1])
W,H=info(f'{dir_}/a-city.mp4')
class Reel:
    def __init__(s,n,at,gray=False):
        s.at=round(at*fps);s.p=subprocess.Popen(['ffmpeg','-v','error','-i',f'{dir_}/{n}.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE,bufsize=W*H*3)
        s.last=None
    def get(s,i):
        if i<s.at:return None
        b=s.p.stdout.read(W*H*3)
        if len(b)==W*H*3:s.last=np.frombuffer(b,np.uint8).reshape(H,W,3)
        else:s.last=None
        return s.last
bare,lines,city,mask=Reel('a-bare',0),Reel('a-lines',0),Reel('a-city',4.8),Reel('a-mask',4.8)
enc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-crf',str(crf),'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out],stdin=subprocess.PIPE)
warm=np.array([1.0,.90,.66],np.float32);k=H/1080
def soft(x,s):  # wide blur at a quarter of the size
    q=cv2.resize(x,(W//4,H//4),interpolation=cv2.INTER_AREA);q=cv2.GaussianBlur(q,(0,0),max(.6,s*k/4));return cv2.resize(q,(W,H),interpolation=cv2.INTER_LINEAR)
st=lambda e0,e1,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-e0)/(e1-e0))))
i=0
while True:
    t=i/fps;b,l,c,m=[r.get(i) for r in (bare,lines,city,mask)]
    if b is None and c is None:break
    if m is not None and b is not None:
        r=(m[:,:,0:1].astype(np.float32)/255);img=b.astype(np.float32)*(1-r)+c.astype(np.float32)*r
    elif c is not None and t>=4.8 and b is None:img=c.astype(np.float32)
    else:img=b.astype(np.float32)
    # The bare land is a little darker and cooler, so that the drawing reads on it.
    if b is not None:
        dim=st(.2,1.6,t);# only the surveyed lines may speak: the painted street plan sinks back into the ground
        far=soft(img,20);calm=far*.72+img*.28;g=calm.mean(2,keepdims=True);tone=(calm*.5+g*.5)*np.array([.56,.62,.57],np.float32)
        w=dim if m is None else dim*(1-r);img=img*(1-w)+tone*w
    if l is not None:
        fade=1-st(7.0,9.5,t);L=l.astype(np.float32)*fade;img=255-(255-img)*(1-np.minimum(1,(L+soft(L,5)*.9+soft(L,18)*.7)/255))
    if m is not None:
        e=m[:,:,1].astype(np.float32);G=(e+soft(e,7)*1.1+soft(e,24)*.8)[:,:,None]*warm*(1-st(8.8,9.6,t));img=255-(255-img)*(1-np.minimum(1,G/255*.85))
    enc.stdin.write(np.clip(img+.5,0,255).astype(np.uint8).tobytes());i+=1
enc.stdin.close();enc.wait();print(i,'frames')
