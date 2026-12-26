#!/usr/bin/env python3.11
"""mix.py OUT.wav   the stems of score.mjs and the city's own voices (audio/v), laid on the bars of the teaser."""
import sys,glob,wave,json
import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve,butter,sosfilt
SR=48000;N=60*SR;W='audio/';rng=np.random.default_rng(406)
def rd(f):
    sr,x=wavfile.read(f);x=x.astype(np.float64)/(32768 if x.dtype==np.int16 else 1)
    if x.ndim==1:x=np.stack([x,x],1)
    if sr!=SR:
        t=np.arange(int(len(x)*SR/sr))*sr/SR;x=np.stack([np.interp(t,np.arange(len(x)),x[:,c]) for c in (0,1)],1)
    return x
def hall(t60,dark,pre,seed):
    """a room by arithmetic: noise dying away, the high tones first"""
    r=np.random.default_rng(seed);n=int(SR*t60*1.25);T=np.arange(n)/SR;o=np.zeros((n,2))
    for lo,hi,k in ((90,400,1.1),(400,1600,1.0),(1600,5200,dark),(5200,11000,dark*.55)):
        s=butter(2,[lo,hi],'band',fs=SR,output='sos')
        for c in (0,1):o[:,c]+=sosfilt(s,r.normal(size=n))*np.exp(-6.9*T/(t60*k))*{90:1,400:.8,1600:.5,5200:.28}[lo]
    o*=np.minimum(1,T/.012)[:,None];o=np.concatenate([np.zeros((int(pre*SR),2)),o]);return o/np.sqrt((o**2).sum(0))
def wet(x,ir):return np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in (0,1)],1)
def hp(x,f):return sosfilt(butter(2,f,'high',fs=SR,output='sos'),x,axis=0)
def lp(x,f):return sosfilt(butter(2,f,'low',fs=SR,output='sos'),x,axis=0)
rms=lambda x:float(np.sqrt(np.mean(x*x)))+1e-12
db=lambda v:10**(v/20)
# ---- music: every group first to a known loudness over its loud half second, then its level
LEVEL=dict(lyre=-17,bass=-17,drum=-15,rim=-22,choir=-20.5,boom=-11,brass=-20,pipe=-20.5,high=-26,string=-22)
SEND=dict(lyre=.30,bass=.18,drum=.25,rim=.35,choir=1.0,boom=.45,brass=.7,pipe=.5,high=.45,string=.6)
def loud(x):
    h=SR//2;return max(rms(x[i:i+h]) for i in range(0,len(x)-h,h//2))
stems={k:rd(W+f'stems/{k}.wav')[:N+SR] for k in LEVEL}
dry=np.zeros((N+SR,2));send=np.zeros_like(dry);part={}
for k,x in stems.items():
    x=x*db(LEVEL[k])/loud(x)
    if k in('lyre','high','rim','pipe','brass','choir'):x=hp(x,110)
    if k in('lyre','rim','high'):x=x+hp(x,4200)*.45
    dry+=x*(.75 if k=='choir' else 1);send+=x*SEND[k];part[k]=x
room=hall(2.6,.62,.022,1);music=dry+wet(hp(send,140),room)*1.05
# the court: everything is cut off on the beat, only the room is left
# ---- the city
V={}
def voice(v):
    if v not in V:
        f=[p for p in sorted(glob.glob(W+f'v/{v}-*.wav')) if p[len(W)+3+len(v):-4].isdigit()]
        assert f,v;V[v]=[rd(p) for p in f]
    return V[v]
bed=np.zeros((N+SR,2));near=np.zeros((N+SR,2))
def loop(v,a,b,level,fin=.25,fout=.25):
    """a sound that lasts, from a to b seconds, level in dB (its own loudness)"""
    x=voice(v)[0];n=int((b-a)*SR);o=rng.integers(len(x));y=x[(np.arange(n)+o)%len(x)]*db(level)/rms(x);t=np.arange(n)/SR
    e=np.minimum(1,t/fin)*np.minimum(1,(b-a-t)/fout);i=int(a*SR);m=min(n,len(bed)-i);bed[i:i+m]+=(y*e[:,None])[:m]
def hit(v,t,level,pan=0,i=None,rate=1,to=None,cut=None):
    xs=voice(v);x=xs[(rng.integers(len(xs)) if i is None else i%len(xs))]
    if rate!=1:
        q=np.arange(int(len(x)/rate))*rate;x=np.stack([np.interp(q,np.arange(len(x)),x[:,c]) for c in (0,1)],1)
    if cut:x=x[:int(cut*SR)].copy();k=min(len(x),int(.12*SR));x[-k:]*=np.linspace(1,0,k)[:,None]
    x=x*db(level)/np.abs(x).max()*np.array([np.sqrt(.5-pan/2),np.sqrt(.5+pan/2)])*1.41;a=int(t*SR);m=min(len(x),len(near)-a);(near if to is None else to)[a:a+m]+=x[:m]
B=.625
# 0–10 the ground; every line drawn is a scratch of the pick
loop('wind',0,5.6,-41,.8,.8)
for t in (.625,1.25,2.5,3.125,3.4375,3.75,4.375):hit('chip',t+.01,-27,rng.uniform(-.5,.5))
loop('gust',4.8,10.1,-31,3.2,.1);hit('thunder',7.2,-22,0,0,.8,cut=2.9)
t=5.2
while t<9.9:   # masons, thicker and thicker
    u=(t-5.2)/4.7;hit(['chisel','mallet','wood','chip','saw' if 0 else 'axe'][rng.integers(5)],t,-34+9*u,rng.uniform(-.8,.8));t+=.24*(1-u)+.045
# 10–15 the temple
loop('wind',10,15,-36);[hit('swallows',t,-27,p) for t,p in((10.6,.5),(12.9,-.5))];loop('murmur',12.5,15.1,-35);[hit('step-stone-walk',12.7+.54*i,-32,.3) for i in range(4)];hit('doves',11.6,-33,-.6)
# 15–20 the maidens: three voting pebbles for three labels
loop('wind',15,20,-39);loop('olive-leaves',15,20,-41) if glob.glob(W+'v/olive-leaves-*') else None
for t in (15.625,16.875,18.125):hit('pebble',t,-17,-.35)
[hit('chisel',t,-35,.7) for t in(15.9,16.3,17.4,19.0)]
# 20–25 the goddess
loop('fire',20,25.1,-34);[hit('step-stone-walk',20.5+.62*i,-29,-.2+.1*i) for i in range(7)]
# 25–27.5 the room
loop('murmur',25,27.5,-37);hit('laugh-man',25.9,-34,.3)
# 27.5–35 the people
loop('murmur',27.5,35.05,-31);loop('market',30,35.05,-31);loop('cicadas',27.5,35,-41);hit('dog',28.6,-31,.6);hit('hoof-earth',27.7,-27,-.4);hit('hoof-earth',28.3,-27,-.3);hit('talk-man',28.0,-26,.5);hit('laugh-woman',29.3,-28,-.5);hit('hawker',30.2,-25,.4);hit('coins',31.1,-24,-.3);hit('talk-woman',31.4,-25,.2);hit('goat',31.9,-29,.55) if glob.glob(W+'v/goat-*') else None;hit('talk-man',32.7,-24,-.3);hit('talk-man',33.6,-25,.4);hit('laugh-man',34.1,-26,.1)
# 35–37.5 the ship
loop('surf',35,37.6,-30);loop('sea-hulls',35,37.6,-32);loop('oars',35,37.6,-29);[hit('gull',t,-25,p) for t,p in((35.3,.6),(36.5,-.4))]
# 37.5–40 he walks
loop('murmur',37.5,40.05,-32);loop('market',37.5,40.05,-34);[hit('step-dirt-walk',37.55+.47*i,-20,-.08+.16*(i%2)) for i in range(5)];hit('sparrows',38.2,-31,.5)
# 40–42.5 the gallop: three beats and a breath
for i in range(5):
    for d,g in((0,-18),(.13,-20),(.25,-16)):hit('hoof-earth',40.02+.5*i+d,g,(-.1,.1,.0)[int(d*7)%3],cut=.16)
hit('snort',41.2,-27,.2) if glob.glob(W+'v/snort-*') else None;loop('wind',40,42.55,-32);hit('harness',40.4,-28)
# 42.5–45 the bargain: his word falls on the beat
loop('market',42.5,45.05,-31);hit('coins',42.55,-22,.3);hit('ui-choose',43.75,-20,.3) if glob.glob(W+'v/ui-choose-*') else None;hit('coin',43.8,-19,.35);hit('coin',44.0,-21,.4)
# 45–47.5 the chorus
loop('murmur',45,47.55,-33);[hit('stamp',45+B/2*i,-19-(i%2)*4,-.2) for i in range(8)];[hit('clap',45+B*(2*i+1),-19,.2) for i in range(2)];hit('roar',46.2,-27,0,0,cut=1.5)
# 47.5–50 the house: one blow for every stage
for i in range(8):hit(['mallet','axe','wood','mallet','stamp','logs','mallet','wood'][i],47.5+.3125*i,-17+.4*i,(-.25,.25)[i%2]);hit('chip',47.5+.3125*i+.01,-22,.2)
loop('sparrows',47.5,50,-40)
# 50–52.5 the fire
loop('fire',50,52.62,-22,.05,.12);loop('roar',50,52.62,-29,.1,.12);hit('gust',50.0,-23);[hit('step-stone-run',50.1+.31*i,-20,.1) for i in range(8)];hit('bucket',50.9,-22,-.5);hit('splash',51.6,-24,.5);hit('talk-man',50.8,-23,-.6,None,1.15);hit('logs',52.0,-19,.2)
# 52.5–55 the court
loop('murmur',52.6,54.2,-36,.3,.7);hit('benches',52.7,-32,.4,cut=1.2)
# 55–60 the name is cut into stone, and rings
for i in range(12):hit('chisel',55.02+.05*i,-21-.2*i,(i%6-2.5)*.16)
hit('ring-long',55.62,-22,0,0);loop('wind',55,60,-37,.4,1.6);hit('swallows',56.4,-29,.5);hit('swallows',58.3,-31,-.5)
stone=hall(1.5,.5,.012,2);city=bed*db(16)+(near+wet(near,stone)*.32)*db(11)
# the bed bows to the music
env=np.sqrt(sosfilt(butter(1,3,'low',fs=SR,output='sos'),(music**2).mean(1)).clip(0));duck=1/(1+.55*env/db(-14));mix=music+city*duck[:,None]
mix=mix[:N];T=np.arange(N)/SR
# silence before the name
gap=np.interp(T,[0,54.55,54.93,54.995,55,60],[1,1,.12,.12,1,1]);mix*=gap[:,None]
mix=hp(mix,28);mix*=np.interp(T,[0,.02,58.6,59.95,60],[0,1,1,0,0])[:,None]
raw=mix.copy()
def limit(x,ceil=.80):
    from scipy.ndimage import maximum_filter1d,uniform_filter1d
    p=np.abs(x).max(1);w=int(.004*SR);g=np.minimum(1,ceil/np.maximum(p,1e-9));g=-maximum_filter1d(-g,2*w+1);g=uniform_filter1d(g,2*w+1)
    # let go slowly
    k=np.exp(-1/(.12*SR));o=np.empty_like(g);v=1.
    for i in range(len(g)):v=g[i] if g[i]<v else 1-(1-v)*k if 1-(1-v)*k<g[i] else g[i];o[i]=v
    return x*o[:,None]
import subprocess,re
def lufs(f):
    e=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr;s=e[e.rindex('Summary'):]
    return float(re.search(r'I:\s+(-?[\d.]+)',s)[1]),float(re.search(r'LRA:\s+([\d.]+)',s)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',s)[1])
def save(x,f):
    with wave.open(f,'wb') as w:w.setnchannels(2);w.setsampwidth(3);w.setframerate(SR);w.writeframes((np.clip(x,-1,1)*8388607).astype('<i4').view(np.uint8).reshape(-1,4)[:,:3].tobytes())
out=sys.argv[1];g=1.
for _ in range(3):
    y=limit(raw*g);save(y,out);i,l,p=lufs(out);g*=db(-14.5-i)
print('LUFS',i,'range',l,'peak',p)
mus,cit=music[:N],(city*duck[:,None])[:N]
print('bar  music  city  mix (dB)');
for b in range(24):
    s=slice(int(b*2.5*SR),int((b+1)*2.5*SR));print(f'{b:2d} {b*2.5:5.1f} {20*np.log10(rms(mus[s])):6.1f} {20*np.log10(rms(cit[s])):6.1f} {20*np.log10(rms(y[s])):6.1f}')

print('stems, loudest and mean dB:',{k:(round(20*np.log10(loud(x)),1),round(20*np.log10(rms(x[:N])),1)) for k,x in part.items()})
f=np.fft.rfftfreq(1<<15,1/SR);w=np.hanning(1<<15);P=np.zeros(len(f));c=0
for i in range(0,N-(1<<15),1<<14):P+=np.abs(np.fft.rfft(y[i:i+(1<<15)].mean(1)*w))**2;c+=1
print('octaves:',' '.join(f'{int(a)}:{10*np.log10(P[(f>=a)&(f<2*a)].sum()/P.sum()):.1f}' for a in 31.25*2.0**np.arange(9)))
