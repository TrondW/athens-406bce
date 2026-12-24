"""Scan to statue, step 0 (ordinary Python): carve the faces and find skin, hair and cloth on every
scan that the named figures use.   python3.11 ready.py WORK FIGURE ...
Leaves WORK/ready/SCAN.npz: v, f (the scan's own corners first), raw (how many those are),
names and P (chance of each area on the scan's own corners), marks (json)."""
import sys,os,json,hashlib,time,numpy as np
sys.dont_write_bytecode=True;here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here)
import figures as F,peek,carve,areas,cast_areas
def key(n):
    src=''.join(open(os.path.join(here,x)).read().split('if __name__')[0] for x in ('carve.py','areas.py','peek.py'));src+=json.dumps([carve.faces.get(n),cast_areas.areas.get(n.split('~')[0]),F.axes.get(n),F.heights.get(n)],sort_keys=True)
    return hashlib.md5(src.encode()).hexdigest()
def ready(work,n):
    d=os.path.join(work,'ready');os.makedirs(d,exist_ok=True);out=os.path.join(d,n+'.npz');k=key(n)
    if os.path.exists(out) and str(np.load(out)['key'])==k:return
    t=time.time();v,f=peek.scan(n);b=n.split('~')[0];names,P=areas.find(b,v,f) if b in cast_areas.areas else ([],np.zeros((0,0)))   # NAME~b: the same scan with other features
    skin=P[:,list(names).index('skin')] if 'skin' in names else None;k_=carve.faces.get(n,{}).get('slim')
    if k_ and skin is not None:v=carve.slim(v.astype(float),skin,k_)
    V,G,M=carve.face(n,v,f,skin=skin);np.savez(out,v=V.astype(np.float32),f=G.astype(np.int32),raw=len(v),names=np.array(names,dtype='U24'),P=P.astype(np.float32),marks=json.dumps(M),key=k);print('ready',n,len(f),'->',len(G),*names,round(time.time()-t),'s',flush=True)
if __name__=='__main__':
    os.environ['STATUE_WORK']=sys.argv[1]
    for fig in sys.argv[2:]:
        for p in F.figures[fig.lstrip('=')]['parts']:
            if 'scan' in p:ready(sys.argv[1],p['scan'])
            if 'ahead' in p:p['ahead']()     # what only this Python can make
