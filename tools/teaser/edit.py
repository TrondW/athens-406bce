#!/usr/bin/env python3.11
"""edit.py SHOTS OUT.mp4 [--size WxH] [--crf N] [--parts 4] [--audio audio/mix.wav]   the teaser from its shots, its lettering and its sound"""
import sys,subprocess,json,os,numpy as np,cv2
a=sys.argv[1:]
def opt(n,d):
    if '--'+n in a:
        i=a.index('--'+n);v=a[i+1];del a[i:i+2];return v
    return d
W,H=map(int,opt('size','3840x2160').split('x'));crf=opt('crf','14');parts=int(opt('parts','4'));audio=opt('audio','audio/mix.wav');piece=opt('piece','');src,out=a;FPS=30
CUT=[('rise',0,10),('b-gable',10,12.5),('c-parthenon',12.5,15),('d-maidens',15,20),('e-athena',20,25),('f-room',25,27.5),('g-dipylon',27.5,30),('g-garlands',30,32.5),('g-assembly',32.5,35),('g-ship',35,37.5),('h-lykos',37.5,40),('i-ride',40,42.5),('j-haggle',42.5,45),('k-chorus',45,47.5),('l-home',47.5,50),('m-fire',50,52.5),('n-court',52.5,53.6),('n-face',53.6,54.6),(None,54.6,55),('z-end',55,60)]
SKIP=dict(json.load(open('skip.json'))) if os.path.exists('skip.json') else {}
UI={'j-haggle','k-chorus'}
if not piece:
    n=1800;cuts=[round(n*i/parts) for i in range(parts+1)];ps=[subprocess.Popen(['taskpolicy','-a',sys.executable,__file__,src,f'{out}.{i}.mp4','--size',f'{W}x{H}','--crf',crf,'--piece',f'{cuts[i]}:{cuts[i+1]}']) for i in range(parts)]
    if any([p.wait() for p in ps]):sys.exit('a part failed')
    open(out+'.txt','w').write(''.join(f"file '{os.path.abspath(out)}.{i}.mp4'\n" for i in range(parts)))
    subprocess.check_call(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',out+'.txt','-i',audio,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','320k','-movflags','+faststart','-t','60',out])
    for i in range(parts):os.remove(f'{out}.{i}.mp4')
    os.remove(out+'.txt');sys.exit()
A,B=map(int,piece.split(':'))
kind=json.load(open('type/map.json'));letters={}
def lettering(f):
    n=kind[f]
    if not n:return None
    if n not in letters:
        letters.clear();x=cv2.imread('type/'+n,cv2.IMREAD_UNCHANGED)
        if x.shape[1]!=W:x=cv2.resize(x,(W,H),interpolation=cv2.INTER_AREA)
        ys=np.where(x[:,:,3].any(1))[0];xs=np.where(x[:,:,3].any(0))[0]
        if len(ys)==0:letters[n]=None
        else:
            y0,y1,x0,x1=ys[0],ys[-1]+1,xs[0],xs[-1]+1;x=x[y0:y1,x0:x1];letters[n]=(y0,y1,x0,x1,x[:,:,2::-1].astype(np.float32),x[:,:,3:4].astype(np.float32)/255)
    return letters[n]
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);rim=1-.13*np.clip(((xx/W-.5)**2*1.5+(yy/H-.5)**2*1.7)*1.45,0,1)[:,:,None]**1.4
night=np.array([13,17,10],np.float32)
enc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf',crf,'-g','30','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',out],stdin=subprocess.PIPE)
for name,s,e in CUT:
    f0,f1=round(s*FPS),round(e*FPS);x0,x1=max(A,f0),min(B,f1)
    if x0>=x1:continue
    rd=None
    if name:
        at=(x0-f0)/FPS+SKIP.get(name,0);rd=subprocess.Popen(['ffmpeg','-v','error','-ss',f'{at:.5f}','-i',f'{src}/{name}.mp4','-vf',f'scale={W}:{H}:flags=area:in_color_matrix=bt709:in_range=tv,format=rgb24','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE,bufsize=W*H*3);last=None
    for f in range(x0,x1):
        if rd:
            b=rd.stdout.read(W*H*3)
            if len(b)==W*H*3:last=np.frombuffer(b,np.uint8).reshape(H,W,3)
            elif f<x1-1:print('too short:',name,f-f0,flush=True)
            img=last.astype(np.float32)
            if name not in UI:img=img*rim
        else:img=np.broadcast_to(night,(H,W,3)).copy()
        t=f/FPS
        l=lettering(f)
        if l:y0,y1,q0,q1,c,al=l;p=img[y0:y1,q0:q1];img[y0:y1,q0:q1]=p*(1-al)+c*al
        if t>59.2:u=min(1,(t-59.2)/.72);img=img+(night-img)*u*u*(3-2*u)
        enc.stdin.write(np.clip(img+.5,0,255).astype(np.uint8).tobytes())
    if rd:rd.stdout.close();rd.kill()
enc.stdin.close();sys.exit(enc.wait())
