# Light of the porch on a relief: it comes from below and in front, through the columns. For every point: how much of it
# the carving itself lets through, times how squarely the surface faces it; 1.0 = the bare flat ground of the slab.
import numpy as np
def _shift(z,dx,dy):
    h,w=z.shape;y=np.clip(np.arange(h)+dy,0,h-1);x=np.clip(np.arange(w)+dx,0,w-1);return z[y][:,x]
def _light(phi,th,side=158.):
    """Light of the porch from the direction phi (0 = right, 90 = down, in the plane of the slab), th from its normal: the sun on
    floor and steps throws it up through the columns, most from the side where the sun stands (side: 158 = left and a little
    below, for the east front in the morning; 22 = right, for the west front in the afternoon). The ceiling gives little."""
    w=np.array([np.sin(th)*np.cos(phi),np.sin(th)*np.sin(phi),np.cos(th)]);a,e=np.radians(side),np.radians(36.);d=np.array([np.cos(e)*np.cos(a),np.cos(e)*np.sin(a),np.sin(e)])
    below=np.clip((np.degrees(np.arcsin(np.clip(w[1],-1,1)))+20)/60,0,1)
    return .16+.55*below+2.6*np.exp(-(np.degrees(np.arccos(np.clip(d@w,-1,1)))/27.)**2/2)
def studio(phi,th,az=225.,el=38.,wide=20.,sky=.42):
    """One large lamp from the upper left and a pale sky, as in the pictures the image model makes."""
    a,e=np.radians(az),np.radians(el);d=np.array([np.cos(e)*np.cos(a),np.cos(e)*np.sin(a),np.sin(e)]);w=np.array([np.sin(th)*np.cos(phi),np.sin(th)*np.sin(phi),np.cos(th)])
    return sky+3.2*np.exp(-(np.degrees(np.arccos(np.clip(d@w,-1,1)))/wide)**2/2)
def porch_light(z,ppm,azimuths=20,tilts=7,bounce=.45,normals=None,light=None):
    light=light or _light
    z=np.asarray(z,np.float32)*float(ppm);gy,gx=np.gradient(z) if normals is None else normals;k=1/np.sqrt(1+gx*gx+gy*gy);nx,ny,nz=-gx*k,-gy*k,k
    reach=.24*ppm;S=[1,2,3,4,6]
    while S[-1]<reach:S.append(int(np.ceil(S[-1]*1.42)))
    out=np.zeros_like(z);open_=np.zeros_like(z);flat=0.;top=float(z.max())
    T=(np.arange(tilts)+.5)/tilts*np.pi/2;dT=np.pi/2/tilts
    for a in range(azimuths):
        p=2*np.pi*(a+.5)/azimuths;c,s=np.cos(p),np.sin(p);H=np.zeros_like(z);seen=set()
        for r in S:
            dx,dy=int(round(c*r)),int(round(s*r))
            if (dx,dy) in seen or (dx,dy)==(0,0):continue
            seen.add((dx,dy));np.maximum(H,(_shift(z,dx,dy)-z)/np.hypot(dx,dy),out=H)
        free=np.pi/2-np.arctan(H)                                                                                    # tilt at which the carving begins to hide the sky
        for t in T:
            L=float(light(p,t))*np.sin(t);v=np.clip((free-t)/dT+.5,0,1);q=np.maximum(0,nz*np.cos(t)+np.sin(t)*(nx*c+ny*s));out+=L*v*q;open_+=np.sin(t)*np.cos(t)*v;flat+=L*np.cos(t)
    out/=flat;open_/=azimuths*float((np.sin(T)*np.cos(T)).sum())
    if bounce:                                                                                                       # white stone lights its own hollows
        from scipy.ndimage import gaussian_filter as G
        n=.012*ppm;out=out+bounce*(1-open_)*G(out,n)
    return out.astype(np.float32),open_.astype(np.float32)
