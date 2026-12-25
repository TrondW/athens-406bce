#!/usr/bin/env python3.11
"""Judge rendered sound without ears: numbers and pictures.
   python3.11 tools/sound-judge.py DIR [--pics OUT] [--compare DIR2] [name...]
Loudness after ITU-R BS.1770 / EBU R128 (gated), short-term range, true peak,
clipped samples, octave balance, stereo likeness, clicks, holes, and the
strongest repetition between 1.5 and 75 s (0 = never the same twice)."""
import sys,json,os
import numpy as np
from scipy.io import wavfile
from scipy import signal as S
from PIL import Image,ImageDraw
def load(p):
    sr,x=wavfile.read(p);x=x.astype(np.float64)
    if x.ndim==1:x=np.stack([x,x],1)
    return sr,x
def kw(x,sr):
    def sh(f0,G,Q):
        K=np.tan(np.pi*f0/sr);Vh=10**(G/20);Vb=Vh**.4996667741545416;a0=1+K/Q+K*K
        return [(Vh+Vb*K/Q+K*K)/a0,2*(K*K-Vh)/a0,(Vh-Vb*K/Q+K*K)/a0],[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0]
    b,a=sh(1681.974450955533,3.999843853973347,.7071752369554196);y=S.lfilter(b,a,x,axis=0)
    K=np.tan(np.pi*38.13547087602444/sr);Q=.5003270373238773;a0=1+K/Q+K*K
    return S.lfilter([1,-2,1],[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0],y,axis=0)
db=lambda p:-.691+10*np.log10(np.maximum(p,1e-14))
def loud(x,sr):
    w=kw(x,sr);c=np.cumsum(np.vstack([np.zeros((1,2)),w**2]),0)
    def win(sec,hop):
        n=int(sec*sr);h=int(hop*sr);i=np.arange(0,len(x)-n+1,h);return ((c[i+n]-c[i])/n).sum(1)
    m=win(.4,.1);g=m[db(m)>-70]
    if len(g):g=g[db(g)>db(g.mean())-10]
    st=win(3,.5) if len(x)>3*sr else m
    q=db(st[db(st)>-70]) if (db(st)>-70).any() else np.array([-99.])
    return dict(lufs=float(db(g.mean())) if len(g) else -99.,momentary=float(db(m.max())),lra=float(np.percentile(q,95)-np.percentile(q,10)),quiet=float(np.percentile(db(m),10)))
def clicks(x,sr):
    """Steps in the wave that no filter would leave: a jump far beyond the local activity of the top octave."""
    m=x.mean(1);h=np.abs(np.diff(m,3));n=int(.004*sr);loc=S.lfilter(np.ones(n)/n,1,h);loc=np.maximum(np.roll(loc,-n//2-2),1e-5)
    far=np.maximum(S.lfilter(np.ones(n)/n,1,np.roll(h,-2*n)),S.lfilter(np.ones(n)/n,1,np.roll(h,n)))
    i=np.where((h>28*np.maximum(far,2e-5))&(h>.0025))[0]
    if not len(i):return 0
    return int(1+(np.diff(i)>.03*sr).sum())
def holes(x,sr):
    m=np.abs(x).max(1);n=int(.02*sr);e=np.array([m[i:i+n].max() for i in range(0,len(m)-n,n)]);q=e<10**(-75/20)
    r=0;k=0
    for v in q[25:-25]:
        if v:k+=1
        else:
            if 0<k<8:r+=1
            k=0
    return r
def repeat(x,sr):
    """Likeness of the sound's fine pattern with itself, seconds later."""
    m=x.mean(1);f,t,Z=S.stft(m,sr,nperseg=1024,noverlap=1024-480,padded=False);P=np.abs(Z)**2      # 100 a second
    ed=np.geomspace(120,11000,33);B=np.stack([P[(f>=a)&(f<b)].sum(0)+1e-13 for a,b in zip(ed[:-1],ed[1:])]);L=np.log(B)
    L-=S.sosfiltfilt(S.butter(2,.25,'hp',fs=100,output='sos'),L)*0+L.mean(1,keepdims=True);L=S.sosfiltfilt(S.butter(2,.4,'hp',fs=100,output='sos'),L);L/=L.std(1,keepdims=True)+1e-9
    n=L.shape[1];N=2**int(np.ceil(np.log2(2*n)));F=np.fft.rfft(L,N,axis=1);ac=np.fft.irfft((np.abs(F)**2).sum(0),N)[:n]/L.shape[0]
    cnt=n-np.arange(n);ac=ac/cnt;hi=min(n-1500,7500) if n>4000 else int(n*.55)
    if hi<200:return 0.,0.
    k=150+int(np.argmax(ac[150:hi]));return float(ac[k]),k/100
OCT=[63,125,250,500,1000,2000,4000,8000]
def octaves(x,sr):
    f,P=S.welch(x.mean(1),sr,nperseg=8192);T=P.sum()+1e-20;return [float(10*np.log10(P[(f>=c/2**.5)&(f<c*2**.5)].sum()/T+1e-9)) for c in OCT]
def judge(p):
    sr,x=load(p);o=loud(x,sr);up=S.resample_poly(x,4,1,axis=0);o['peak']=float(20*np.log10(np.abs(up).max()+1e-9));o['clipped']=int((np.abs(x)>=.999).sum())
    l,r=x[:,0],x[:,1];o['mono']=float((l*r).sum()/np.sqrt((l*l).sum()*(r*r).sum()+1e-20));o['clicks']=clicks(x,sr);o['holes']=holes(x,sr);o['repeat'],o['every']=repeat(x,sr);o['oct']=octaves(x,sr);o['seconds']=len(x)/sr;return o
STOP=np.array([[10,10,14],[34,24,72],[92,36,104],[170,52,86],[226,98,52],[250,176,60],[255,250,210]],float)
def colour(v):
    v=np.clip(v,0,1)*(len(STOP)-1);i=np.minimum(v.astype(int),len(STOP)-2);u=(v-i)[...,None];return (STOP[i]*(1-u)+STOP[i+1]*u).astype(np.uint8)
def picture(p,out,note='',W=1500,H=420,a=0,b=None,lo=40,hi=16000,rng=78,top=None):
    sr,x=load(p);x=x[int(a*sr):None if b is None else int(b*sr)];m=x.mean(1);n=2048 if len(m)/sr>8 else 1024;hop=max(64,len(m)//(W*2));f,t,Z=S.stft(m,sr,nperseg=n,noverlap=n-hop if hop<n else 0,padded=False)
    D=20*np.log10(np.abs(Z)+1e-9);y=np.geomspace(hi,lo,H);fi=np.clip(y/(sr/n),0,D.shape[0]-1.001);i=fi.astype(int);u=(fi-i)[:,None];I=D[i]*(1-u)+D[i+1]*u
    # bin width grows upward: take the loudest of the bins under each row
    edges=np.geomspace(hi*1.004,lo*.996,H+1)/(sr/n)
    for k in range(H):
        c0,c1=int(edges[k+1]),int(edges[k])
        if c1>c0+1:I[k]=D[c0+1:c1+1].max(0)
    xs=np.linspace(0,I.shape[1]-1,W+1).astype(int);J=np.stack([I[:,xs[k]:max(xs[k]+1,xs[k+1])].max(1) for k in range(W)],1)
    tp=np.percentile(J,99.7) if top is None else top
    im=Image.new('RGB',(W+60,H+44),(250,248,242));im.paste(Image.fromarray(colour((J-tp+rng)/rng)),(56,20));d=ImageDraw.Draw(im);d.text((56,4),os.path.basename(p)+'   '+note,fill=(20,20,20))
    for c in [50,100,200,500,1000,2000,5000,10000]:
        yy=20+int(np.log(hi/c)/np.log(hi/lo)*H);d.line((50,yy,56,yy),fill=(0,0,0));d.text((4,yy-6),str(c) if c<1000 else f'{c//1000}k',fill=(30,30,30))
    L=len(m)/sr;st=next(s for s in [.05,.1,.2,.5,1,2,5,10,20,30] if L/s<=22)
    for k in range(int(L/st)+1):
        xx=56+int(k*st/L*W);d.line((xx,20+H,xx,25+H),fill=(0,0,0));d.text((xx-6,26+H),f'{a+k*st:g}',fill=(30,30,30))
    im.save(out,quality=90)
if __name__=='__main__':
    A=sys.argv[1:]
    def opt(n,d=None):
        if '--'+n in A:
            i=A.index('--'+n);v=A[i+1];del A[i:i+2];return v
        return d
    pics=opt('pics');span=opt('span');js=opt('json');D=A.pop(0);names=A or sorted(f[:-4] for f in os.listdir(D) if f.endswith('.wav'));res={}
    print(f"{'':24}{'LUFS':>7}{'loudest':>8}{'quiet':>7}{'range':>6}{'peak':>7}{'clip':>5}{'click':>6}{'holes':>6}{'mono':>6}{'repeat':>12}   octaves 63..8k")
    for n in names:
        o=res[n]=judge(os.path.join(D,n+'.wav'))
        print(f"{n:24}{o['lufs']:7.1f}{o['momentary']:8.1f}{o['quiet']:7.1f}{o['lra']:6.1f}{o['peak']:7.1f}{o['clipped']:5d}{o['clicks']:6d}{o['holes']:6d}{o['mono']:6.2f}{o['repeat']:6.2f}@{o['every']:5.1f}   "+' '.join(f'{v:4.0f}' for v in o['oct']))
        if pics:
            os.makedirs(pics,exist_ok=True);s=[float(v) for v in span.split('-')] if span else [0,None];picture(os.path.join(D,n+'.wav'),os.path.join(pics,n+'.jpg'),f"{o['lufs']:.1f} LUFS, peak {o['peak']:.1f} dBTP",a=s[0],b=s[1])
    if js:json.dump(res,open(js,'w'),indent=1)
