# Learn, from our own stone and the picture an image model made of it, how light and form belong together in that
# picture; read the finer form the model drew, and carve it back. Outlines and large volumes stay ours.
import time;T0=time.time()
import numpy as np,torch,cv2,sys,json,torch.nn as nn,torch.nn.functional as F
from scipy.ndimage import gaussian_filter as G,binary_dilation as BD
say=lambda *a:print(round(time.time()-T0,1),*a,flush=True)
D='mps' if torch.backends.mps.is_available() else 'cpu'
def grads(z):
    gy,gx=np.gradient(z);return gx,gy
class Net(nn.Module):
    def __init__(s,c=28,i=5):
        super().__init__();b=lambda a,o:nn.Sequential(nn.Conv2d(a,o,3,padding=1,padding_mode='replicate'),nn.GroupNorm(4,o),nn.SiLU(),nn.Conv2d(o,o,3,padding=1,padding_mode='replicate'),nn.SiLU())
        s.a,s.b,s.c,s.d=b(i,c),b(c,2*c),b(2*c,3*c),b(3*c,4*c);s.e,s.f,s.g=b(7*c,3*c),b(5*c,2*c),b(3*c,c);s.o=nn.Conv2d(c,2,1)
    def forward(s,x):
        p=lambda q:F.avg_pool2d(q,2);u=lambda q,r:torch.cat([F.interpolate(q,size=r.shape[-2:],mode='bilinear',align_corners=False),r],1)
        a=s.a(x);b=s.b(p(a));c=s.c(p(b));d=s.d(p(c));return s.o(s.g(u(s.f(u(s.e(u(d,c)),b)),a)))
LOW=14.
def prepare(z,pic,ground):
    """z in pixels, pic 0..1"""
    h=pic-G(pic,40);h/=h.std()+1e-6;lo=G(z,LOW);lx,ly=grads(lo);gx,gy=grads(z)
    x=np.stack([(pic-pic.mean())/pic.std(),h,np.clip(h-G(h,4),-3,3),4*lx,4*ly]).astype(np.float32);y=np.stack([gx-lx,gy-ly]).astype(np.float32)
    steep=np.hypot(gx,gy);w=(1/(1+(steep/1.2)**4)).astype(np.float32);w[ground]*=.15;return x,y,w
def learn(sets,steps=420,size=256,batch=6,seed=1):
    torch.manual_seed(seed);R=np.random.default_rng(seed);net=Net().to(D);opt=torch.optim.AdamW(net.parameters(),2.5e-3,weight_decay=1e-4);sch=torch.optim.lr_scheduler.OneCycleLR(opt,4e-3,total_steps=steps)
    A=[tuple(torch.tensor(q,device=D) for q in s) for s in sets];p=np.array([s[0].shape[2] for s in sets],float);p/=p.sum()
    for k in range(steps):
        X,Y,W=[],[],[]
        for _ in range(batch):
            x,y,w=A[R.choice(len(A),p=p)];i,j=R.integers(0,x.shape[1]-size+1),R.integers(0,x.shape[2]-size+1);X.append(x[:,i:i+size,j:j+size]);Y.append(y[:,i:i+size,j:j+size]);W.append(w[i:i+size,j:j+size])
        X,Y,W=torch.stack(X),torch.stack(Y),torch.stack(W)[:,None];q=net(X);l=(W*torch.sqrt((q-Y)**2+1e-3)).mean()
        opt.zero_grad();l.backward();opt.step();sch.step()
        if k%60==0 or k==steps-1:say('step',k,round(float(l.detach()),4))
        if time.time()-T0>200:say('time');break
    return net.eval()
def read(net,x):
    with torch.no_grad():
        h,w=x.shape[1:];P=(-h)%8,(-w)%8;q=F.pad(torch.tensor(x,device=D)[None],(0,P[1],0,P[0]),mode='replicate');return net(q)[0,:,:h,:w].cpu().numpy()
def integrate(z0,gx,gy,far=34.):
    """Surface with these slopes that keeps z0 wherever a form is larger than `far` pixels."""
    ax,ay=grads(z0);dx,dy=gx-ax,gy-ay;h,w=z0.shape;py,px=64,64
    dx,dy=(np.pad(q,((py,py),(px,px)),mode='reflect') for q in(dx,dy));u=2*np.pi*np.fft.rfftfreq(dx.shape[1]);v=2*np.pi*np.fft.fftfreq(dx.shape[0])[:,None]
    su,sv=np.sin(u),np.sin(v);k=u*u+v*v;kc=(2*np.pi/far)**2;H=(-1j*su*np.fft.rfft2(dx)-1j*sv*np.fft.rfft2(dy))/(su*su+sv*sv+1e-4)*(k*k/(k*k+kc*kc));d=np.fft.irfft2(H,s=dx.shape)
    return d[py:py+h,px:px+w]
def carve(z0,pred,ground,part,gain=1.,edge=3):
    """New stone in pixels: the model's slopes inside every form, our own at each outline and on the ground."""
    lo=G(z0,LOW);lx,ly=grads(lo);gx,gy=grads(z0);px,py=pred[0]*gain+lx,pred[1]*gain+ly
    step=np.hypot(gx,gy)>1.5;m=~BD(step,iterations=edge)&~BD(ground,iterations=edge+1);m=np.clip(G(m.astype(float),2.)*1.6-.6,0,1)
    return z0+integrate(z0,m*px+(1-m)*gx,m*py+(1-m)*gy)*np.clip(G((~ground).astype(float),1.2)*1.4-.2,0,1),m
def gray(p,shape):
    im=cv2.imread(p);im=cv2.resize(im,(shape[1],shape[0]),interpolation=cv2.INTER_AREA if im.shape[1]>=shape[1] else cv2.INTER_CUBIC);return cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32)/255
