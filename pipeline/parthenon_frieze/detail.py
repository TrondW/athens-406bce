# What the image model drew, carved back: a small network learns on our own stones how light and form belong together
# (exact pictures of them under lamps like the model's, and the model's own pictures of them), then reads the model's
# picture; only slopes finer than ~14 mm are taken, only inside a form, only where picture and stone agree.
import time;T0=time.time()
import numpy as np,torch,cv2,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));W0=os.environ['RELIEFS_WORK']+'/'   # stones in out/, the model's pictures in imgup/
import learnform as LF
from learnform import prepare,learn,read,carve,gray,G
from porchlight import porch_light,studio
say=lambda *a:print(round(time.time()-T0,1),*a,flush=True);I=W0+'imgup/';O=W0+'out/'
def stone(f):
    d=np.load(O+f,allow_pickle=True);return d['z'].astype(np.float32)*1000,d['part']<0
def lamp(k,f,a,b):
    """An exact picture of our stone under a lamp like the model's."""
    p=f'{I}lamp-{f[:-4]}-{a}-{k}.npy'
    if os.path.exists(p):return np.load(p)
    z,g=stone(f);r=np.random.default_rng(k);A=dict(az=225+r.uniform(-14,14),el=r.uniform(32,48),wide=r.uniform(14,26),sky=r.uniform(.3,.6))
    q=porch_light(z[:,a:b]/1000,1000.,14,6,.5,light=lambda u,v:studio(u,v,**A))[0];q=np.clip(q*r.uniform(.45,.62),0,1)**(1/2.2);np.save(p,q.astype(np.float32));return q
if sys.argv[1]=='lamp':
    k,f,a,b=int(sys.argv[2]),sys.argv[3],int(sys.argv[4]),int(sys.argv[5]);lamp(k,f,a,b);say('lamp',k,a)
if sys.argv[1]=='train':
    S=[]
    for f,a,b,k in(('round-1.npz',0,1500,1),('round-1.npz',1460,2960,2),('round-1.npz',2920,4420,3)):
        z,g=stone(f);S.append(prepare(z[:,a:b],lamp(k,f,a,b),g[:,a:b]))
    for f,p,a,b in(('round-1.npz','u1-kl.png',0,2040),('round-0.npz','t2-kl.png',1200,3248),('round-0.npz','t1-kl.png',0,1020)):
        z,g=stone(f);x,y,w=prepare(z[:,a:b],gray(I+p,z[:,a:b].shape),g[:,a:b]);S.append((x,y,w*.6))
    say('ready',LF.D);n=learn(S,steps=int(sys.argv[2]));torch.save(n.state_dict(),I+'net.pt');say('kept')
if sys.argv[1]=='apply':
    src,out=sys.argv[2:4];n=LF.Net().to(LF.D);n.load_state_dict(torch.load(I+'net.pt',map_location=LF.D));n.eval();d=dict(np.load(src,allow_pickle=True));Z=d['z'].astype(np.float32)*1000;g=d['part']<0;N=np.zeros_like(Z);W=np.zeros_like(Z)+1e-6
    for q in sys.argv[4:]:
        p,a,b=q.split(':');a,b=int(a),int(b);z,gg=Z[:,a:b],g[:,a:b];x,y,w=prepare(z,gray(I+p,z.shape),gg);r=read(n,x)
        ok=w>.6;gain=float(np.clip((r*y)[:,ok].sum()/max(1e-6,(r*r)[:,ok].sum()),1,1.4));c=G((r*y).sum(0),7);s=np.sqrt(G((r*r).sum(0),7)*G((y*y).sum(0),7))+1e-3;agree=np.clip((c/s-.25)/.35,0,1);small=np.clip(1-(G((y*y).sum(0),7)**.5-.05)/.1,0,1);agree=G(np.maximum(agree,small),5)
        q=y*(1-agree)+r*gain*agree;m0,_=carve(z,q,gg,None,1.0);h=b-a;e=np.minimum(np.arange(h)+1,h-np.arange(h))/160.;e=np.clip(e,.001,1)
        if a==0:e[:h//2]=1
        N[:,a:b]+=m0*e;W[:,a:b]+=e;say(p,'gain',round(gain,2),'agreeing',round(float(agree[~gg].mean()),2))
    w=np.clip(W,0,1);M=np.where(W>.001,N/W,Z)*w+Z*(1-w);d['z']=(M/1000).astype(np.float32);np.savez(out,**d);say('mm',np.quantile(np.abs(M-Z)[~g],[.5,.9,.99]).round(2))
