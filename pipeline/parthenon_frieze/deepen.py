# More depth, measured on the original. In the original a form climbs from its contour over its whole half width; ours
# stood up at once and was flat above ("a plate with a rim"). Here every form is turned the original's way, what lies
# in front stands clearer before what lies behind, and the ground sinks along the contour so that a shadow stands there.
import numpy as np
from scipy.ndimage import gaussian_filter as G,distance_transform_edt as E
def thickness(D,rad=(90,75,62,52,43,36,30,25,21,17,14,11,9,7,5)):
    """Half width of the form a point belongs to: the largest disc inside the figure that covers it."""
    q=D[::2,::2]/2;T=np.zeros_like(q)
    for r in rad:
        c=q>=r/2
        if c.any():m=(E(~c)<=r/2)&(T==0);T[m]=r
    T[(T==0)&(q>0)]=4;T=np.repeat(np.repeat(T,2,0),2,1)[:D.shape[0],:D.shape[1]]
    if T.shape!=D.shape:T=np.pad(T,((0,D.shape[0]-T.shape[0]),(0,D.shape[1]-T.shape[1])),mode='edge')
    return T
def inside_blur(z,m,s):
    w=G(m.astype(np.float32),s);return G(np.where(m,z,0).astype(np.float32),s)/np.maximum(w,1e-4)
def deepen(z,part,ppm,round_=.8,front=.38,groove=.0058,keep=None):
    """z in metres. keep: 0..1 map where nothing is to change (mouldings)."""
    k=1000/ppm;Z=z*1000.;g=part<0;D=E(~g)*k;Go=E(g)*k;T=np.minimum(thickness(D),62.);T=np.where(g,0,inside_blur(T,~g,5/k));u=np.clip(D/np.maximum(T,1),0,1)
    out=Z.copy();h=z.shape[0]
    # 1 the turn of every form: from our own mean profile to a parabola over the whole half width
    if round_:
        cu=np.array([0,.04,.08,.13,.19,.26,.35,.45,.56,.68,.8,.9,1.]);cT=[8.,18.,31.,50.];bT=[(4,13),(12,25),(23,41),(38,63)];cy=[.17,.52,.86];by=[(0,.40),(.32,.74),(.64,1.)];tab=np.ones((4,3,len(cu)))
        for i,(a,b) in enumerate(bT):
            for j,(y0,y1) in enumerate(by):
                s=slice(int(y0*h),int(y1*h),2);m=(~g[s,::2])&(T[s,::2]>=a)&(T[s,::2]<b)
                if m.sum()<900:tab[i,j]=np.nan;continue
                uu,zz=u[s,::2][m],Z[s,::2][m];o=np.array([np.median(zz[np.abs(uu-c)<.03]) if (np.abs(uu-c)<.03).sum()>25 else np.nan for c in cu]);ok=np.isfinite(o)
                if ok.sum()<5:tab[i,j]=np.nan;continue
                o=np.maximum.accumulate(np.interp(cu,cu[ok],o[ok]));top=o[-1];wall=.12+.10*(b<=25);t=top*(wall+(1-wall)*(1-(1-cu)**1.9));r=np.clip(t/np.maximum(o,1.),.42,1.05);r[0]=r[1]=max(r[1],.75);tab[i,j]=1+(r-1)*round_
        for i in range(4):
            for j in range(3):
                if np.isnan(tab[i,j]).any():q=[tab[a,b] for a in range(4) for b in range(3) if not np.isnan(tab[a,b]).any()];tab[i,j]=np.mean(q,0) if q else 1
        from scipy.ndimage import map_coordinates
        yy=np.broadcast_to((np.arange(h)/h)[:,None],Z.shape);ratio=map_coordinates(tab,[np.interp(T,cT,range(4)),np.interp(yy,cy,range(3)),np.interp(u,cu,range(len(cu)))],order=1,mode='nearest').astype(np.float32)
        ratio=np.where(g,1,inside_blur(ratio,~g,3.0/k));lo=inside_blur(Z,~g,3/k);w=np.clip((D-1.5)/7,0,1);out=np.where(g,Z,w*(lo*ratio+(Z-lo))+(1-w)*Z*ratio);out=np.where(g,out,np.maximum(out,np.minimum(Z,1.2)))
    # 2 nearer before farther, folds deeper: more of everything between 6 and 30 mm wide
    if front:
        a,b=inside_blur(out,~g,2.5/k),inside_blur(out,~g,11/k);d=a-b;d=np.where(d>0,d*.55,d*1.25);lim=9.;d=lim*np.tanh(d/lim);out=np.where(g,out,out+front*d*np.clip((D-2)/9,0,1))
    # 3 the ground sinks along the contour, most on the lower right
    if groove:
        s=G((~g).astype(np.float32),7/k);gy,gx=np.gradient(s);n=np.hypot(gx,gy)+1e-6;side=np.clip(.5+.5*(-gx/n*.6-gy/n*.8),0,1);sink=groove*1000*(.25+.75*G(side,4/k))*np.exp(-(Go/13)**1.3);out=np.where(g,out-sink,out)
    if keep is not None:out=out*(1-keep)+Z*keep
    return (out/1000).astype(np.float32)
