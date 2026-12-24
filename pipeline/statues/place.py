"""The way of a part into its figure: bent, mirrored, turned about a point, scaled, moved, pressed."""
import numpy as np
def turn(a,axis):
    c,s=np.cos(a),np.sin(a);return np.array({'X':[[1,0,0],[0,c,-s],[0,s,c]],'Y':[[c,0,s],[0,1,0],[-s,0,c]],'Z':[[c,-s,0],[s,c,0],[0,0,1]]}[axis],float)
def placer(p):
    c=np.array(p.get('about',(0,0,0)),float);R=(turn(p.get('ry',0),'Y')@turn(p.get('rx',0),'X')@turn(p.get('rz',0),'Z')).T
    s=np.ones(3)*p.get('scale',1) if np.ndim(p.get('scale',1))==0 else np.array(p['scale'],float);t=np.array(p.get('to',p.get('about',(0,0,0))),float)
    def go(v):
        v=np.array(v,float)
        if 'bend' in p:v=p['bend'](v)
        if p.get('mirror'):v[:,0]*=-1
        v=((v-c)*s)@R+t
        return p['warp'](v) if p.get('warp') else v
    return go
