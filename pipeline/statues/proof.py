"""A painter's proof: the paint worked out for every pixel of a picture, on the full carved surface.

  python3.11 proof.py WORK OUT.jpg NAME:FINISH [NAME:FINISH ...] yaw:x,y,half[:pitch] [...]

Seconds instead of the quarter of an hour that unwrapping, painting and packing take; --size N, --cols N,
--texel MM (no line finer than this, as in the statue's own picture), --flat (colour without light).
WORK/NAME must hold what build.py left. The light is a plain sun, sky and polish: colours are judged in the studio.
"""
import sys,os,json,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));sys.dont_write_bytecode=True
import figures as F,peek,paint as P,polychromy as C
def surface(S,view,H,wide=1.):
    """What stands behind each pixel: place, normal, and how many metres a pixel covers."""
    hit,z,o,_=peek.shoot(S.v,S.f,view,H,None,S.n.astype(np.float32),wide=wide,raw=True);yaw,x,y,half,pitch=view;a,b=np.radians(yaw),np.radians(pitch);r=np.array([np.cos(a),0,-np.sin(a)]);d=np.array([np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)]);u=np.cross(d,r)
    h,w=hit.shape;k=H/(2*half);j,i=np.where(hit);p=((i+.5-w/2)/k+x)[:,None]*r+((h/2-j-.5)/k+y)[:,None]*u+z[hit][:,None]*d;n=o[hit][:,:3];n=n[:,:1]*r+n[:,1:2]*u+n[:,2:3]*d;return hit,p,n/np.linalg.norm(n,axis=1)[:,None].clip(1e-9),1/k,d
def light(c,rough,metal,n,ao,d,sun=(-.45,.72,.62)):
    l=np.array(sun)/np.linalg.norm(sun);h=l+d;h/=np.linalg.norm(h);nl=np.clip((n@l+.06)/1.06,0,1);nv=np.clip(n@d,.05,1);nh=np.clip(n@h,0,1);a=(rough**2)[:,None]
    f0=np.where(metal[:,None]>.5,c,.045);D=a*a/(np.pi*((nh[:,None]**2)*(a*a-1)+1)**2);s=D*f0/(4*np.maximum(nl,.1)*nv)[:,None]*nl[:,None]*(.5+.5*ao[:,None]);sky=(.5+.5*n[:,1])[:,None]*np.array([.52,.60,.74])+(.5-.5*n[:,1])[:,None]*np.array([.40,.33,.25])
    e=c*(1-metal[:,None])*(nl[:,None]*np.array([2.35,2.15,1.85])*(.45+.55*ao[:,None])+sky*(ao[:,None]**(1-.45*c)))/np.pi*1.25+s*np.array([2.35,2.15,1.85])
    return (e*(2.51*e+.03))/(e*(2.43*e+.59)+.14)
def proof(S,K,spec,opt,view,H=900,texel=0,flat=False,over=2):
    h=H*over;hit,p,n,px,d=surface(S,view,h);i=np.zeros(hit.shape,int);T=P.Texels(S,p,n,hit,np.full(len(p),max(px,texel)))
    if opt['kind']=='bronze':c,r,m=P.bronze(T,spec,opt)
    elif K:c,r,m,_=C.paint(T,K,spec,opt)
    else:c,r,m=P.painted(T,spec,opt)
    q=c if flat else light(c,r,m,T.nmap,T.ao,d);im=np.full(hit.shape+(3,),.02);im[hit]=q;im=im.reshape(H,over,-1,over,3).mean((1,3));return Image.fromarray(np.round(P.srgb(im.clip(0,1))*255).astype(np.uint8))
if __name__=='__main__':
    a=sys.argv[1:];opt=lambda k,d:(lambda i:(a.pop(i+1),a.pop(i))[0] if i>=0 else d)(a.index(k) if k in a else -1);H=int(opt('--size',900));cols=int(opt('--cols',3));tx=float(opt('--texel',0))/1000;flat='--flat' in a;a=[x for x in a if x!='--flat'];work,out=a[:2]
    jobs=[x for x in a[2:] if ':' in x and not x.replace('-','').replace('.','')[0].isdigit()];views=[peek.view(x) for x in a[2:] if x not in jobs];ims=[];held={}
    for j in jobs:
        name,fin=j.split(':')
        if name not in held:S=P.Shape(work,name);f=f'{S.dir}/face.json';S.spec['face']=json.load(open(f)) if os.path.exists(f) else [];held[name]=S,C.Skin(S) if S.spec.get('areas') else None
        S,K=held[name];ims+=[proof(S,K,S.spec,F.finish(name,fin),v,H,tx,flat) for v in views]
    peek.sheet(ims,cols,out)
