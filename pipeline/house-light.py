"""Distance-weighted visibility from the actual walls to the house joinery.
Work in Three coordinates (+Y up), without baking sunlight or a camera.
"""
import sys, math, json
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np

folder=Path(sys.argv[-1])
source=json.loads((folder/'input.json').read_text())
size,pad=source['sheetSize'],source['gutter']
sheet=np.full((size,size),255,dtype=np.uint8)
samples=24
rays=[]
for k in range(samples):
    radius=math.sqrt((k+.5)/samples)
    angle=k*math.pi*(3-math.sqrt(5))
    rays.append((math.cos(angle)*radius,math.sin(angle)*radius,math.sqrt(1-radius**2)))

for id,coords in enumerate(source['assets']):
    pts=np.array(coords).reshape(-1,3)
    faces=np.arange(len(pts)).reshape(-1,3)
    tree=BVHTree.FromPolygons(pts.tolist(),faces.tolist(),all_triangles=True)
    for chart in source['charts']:
        if chart['id']!=id:
            continue
        a,u,v=[Vector(chart[key]) for key in ('a','u','v')]
        nx,ny,x,y=[chart[key] for key in ('nx','ny','x','y')]
        normal=v.cross(u).normalized()
        U,V=u.normalized(),v.normalized()
        # Sky and bright paving contribute from different directions.
        # Account for both, giving a little more weight to the sky.
        directions=[U*i+V*j+normal*k for i,j,k in rays]
        weights=[1+.52*d.y for d in directions]
        total=sum(weights)
        directions=list(zip(directions,weights))
        a+=normal*.006
        u/=nx-1
        v/=ny-1
        tile=np.zeros((ny,nx),dtype=np.float32)
        for row in range(ny):
            p=a+row*v
            for col in range(nx):
                occ=0
                for direction,weight in directions:
                    dist=tree.ray_cast(p,direction,2.4)[3]
                    if dist is not None:
                        occ+=weight*(1-dist/2.4)/(.96+dist*.44)
                tile[row,col]=max(0,1-occ/total)
                p+=u
        # A narrow tent filter removes the individual probe directions.
        t=np.pad(tile,1,mode='edge')
        t=(t[:-2]+2*t[1:-1]+t[2:])*.25
        t=(t[:,:-2]+2*t[:,1:-1]+t[:,2:])*.25
        sheet[y-pad:y+ny+pad,x-pad:x+nx+pad]=np.pad(np.rint(t*255),pad,mode='edge')
    print('House',id,'visibility complete',flush=True)
(folder/'visibility.raw').write_bytes(sheet.tobytes())
