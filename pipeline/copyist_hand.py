"""Blender -b --factory-startup -P pipeline/copyist_hand.py

Refit the copyist's fingers around the roll, or Myrto's fingers around
the pitcher with -- --myrto. Keep topology, vertex order, UVs and the
wrist intact. Dimensions for the grip and fingers below in mm.
"""
import struct
import sys
import zlib
from pathlib import Path

import bpy
import bmesh
import numpy as np
from mathutils.bvhtree import BVHTree
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bake_citizen_light import MODEL_DIR, ROOT, read_mesh

myrto='--myrto' in sys.argv
actor='myrto' if myrto else 'copyist'
model='hero_woman_hebe.glb' if myrto else 'hero_demosthenes.glb'
parts={name:(p,n,f) for name,p,n,f in read_mesh(MODEL_DIR/model)}
p,n,f=parts['mat_skin']
feet=parts['mat_leather'][0]
offset=(feet.min(0)+feet.max(0))/2
offset[1]=0
centre=offset+np.array([-.108,.991,.328] if myrto else [-.11864,.99376,.319])
axis=np.array([0.,1.,0.] if myrto else [-.04261,.44518,.89443])
axis/=np.linalg.norm(axis)
side=np.array([1.,0.,0.]) if myrto else np.cross([0,1,0],axis)
side/=np.linalg.norm(side)
basis=np.array([side,np.cross(axis,side),axis])
mesh=bpy.data.meshes.new(actor)
mesh.from_pydata(p.tolist(),[],f.tolist())
b=bmesh.new()
b.from_mesh(mesh)
bmesh.ops.remove_doubles(b,verts=list(b.verts),dist=.00001)
b.verts.index_update()
b.faces.index_update()
b.faces.ensure_lookup_table()
b.normal_update()
if myrto:
    grip={v for v in b.verts if v.co.z>offset[2]+.155 and v.co.x<offset[0] and v.co.y<1.1}
    free=set()
else:
    grip={v for v in b.verts if v.co.z>.151 and v.co.x<0 and v.co.y<1.1}
    free={v for v in b.verts if v.co.z>.045 and v.co.x>0 and v.co.y<1.1}
region=free|grip
if zlib.crc32(p.tobytes())!=(17723870 if myrto else 852533679):
    raise ValueError('Changed body for '+actor)
triangles={face for v in region for face in v.link_faces}
key=lambda co: tuple(round(float(x)*1e6) for x in co)
original={key(v.co):v for v in region}
graph={v:[e.other_vert(v) for e in v.link_edges] for v in region}


def crossings():
    tree=BVHTree.FromBMesh(b)
    hits={tuple(sorted((i,j))) for i,j in tree.overlap(tree) if i!=j and b.faces[i] in triangles
          and not set(b.faces[i].verts).intersection(b.faces[j].verts)}
    return len(hits)


def digits(hand, distance):
    # Flood from a section across the wrist. The five separated components
    # identify the digits even where the original skin intersects itself.
    pending=set(hand)
    for step in range(distance):
        pending-={v for v in pending if any(w not in pending for w in graph[v])}
    groups=[]
    while pending:
        nodes={pending.pop()}
        group=set(nodes)
        while nodes:
            nodes={w for v in nodes for w in graph[v] if w in pending}
            group.update(nodes)
            pending-=nodes
        groups.append(sorted(group,key=lambda v:v.index))
    groups.sort(key=len,reverse=True)
    return groups


def wrap(finger, start, end, z0, z1, width):
    # Parameterize the pad as a harmonic disk. The loop immediately
    # above the knuckle sets orientation and the closed tip maps near zero.
    index={v:i for i,v in enumerate(finger)}
    boundary={}
    for v in finger:
        for loop in v.link_loops:
            if loop.link_loop_next.vert in index and loop.link_loop_prev.vert not in index:
                boundary[v]=loop.link_loop_next.vert
    ring=[min(boundary,key=lambda v:v.index)]
    while len(ring)<len(boundary):
        ring.append(boundary[ring[-1]])
    assert boundary[ring[-1]]==ring[0] and len(set(ring))==len(boundary)
    values=np.array([v.co for v in ring])-centre
    xyz=1000*np.einsum('ij,kj->ik',values,basis)
    radial=np.array([np.cos(start),np.sin(start),0])
    projection=np.stack([xyz@radial,xyz[:,2]],axis=1)
    a=projection-projection.mean(0)
    u=np.exp(2j*np.pi*np.arange(len(ring))/len(ring))
    signal=a[:,0]+1j*a[:,1]
    # On Myrto the collapsed fingers can invert this projection. The
    # upright handle follows the positive winding of the boundary loop.
    if not myrto and abs(signal @ u)>abs(signal @ u.conj()):
        u=u.conj()
    u*=np.exp(1j*np.angle(signal@u.conj()))
    n=len(finger)
    laplace=np.eye(n)
    rhs=np.zeros((n,2))
    for v,coord in zip(ring,u):
        rhs[index[v]]=(coord.real,coord.imag)
    for v,i in index.items():
        if v not in boundary:
            around=[index[w] for w in graph[v] if w in index]
            laplace[i,around]=-1/len(around)
    disk=np.linalg.solve(laplace,rhs)
    wave=set(ring)
    layer=wave.copy()
    levels=[]
    while wave:
        levels.append([index[v] for v in wave])
        wave={w for v in wave for w in graph[v] if w in index and w not in layer}
        layer.update(wave)
    mid=disk[levels[-1]].mean(0)
    polar=disk[:,0]+1j*disk[:,1]
    tip=mid[0]+1j*mid[1]
    conformal=(polar-tip)/(1-tip.conjugate()*polar)
    disk=np.stack((conformal.real,conformal.imag),axis=1)
    distance=np.linalg.norm(disk,axis=1)

    length=-np.log(np.maximum(distance,.00001))
    # The disk shrinks exponentially down the tube. Round the fingertip
    # with a hemisphere instead of pinching its last rings to a point.
    cap=np.clip(distance/.0042,0,1)
    t=np.minimum(1,length/-np.log(.0042))
    z=z0+(z1-z0)*np.sin(t*np.pi*.5)
    half=width*(1-.21*t+.075*np.cos(t*4*np.pi))
    s=np.sqrt(1-cap**2)
    angle=start+(end-start)*t+s*half/(19 if myrto else 42)
    radius=(12 if myrto else 33.2)+half+.55*np.sin(2*np.pi*t)**2
    radius+=half*disk[:,0]/np.maximum(distance,.0042)
    z+=half*disk[:,1]/np.maximum(distance,.0042)
    for i,v in enumerate(finger):
        pos=np.array([np.cos(angle[i])*radius[i],np.sin(angle[i])*radius[i],z[i]])
        v.co=centre+np.einsum('i,ij->j',pos*.001,basis)


print('Original intersections',crossings())
groups=digits(grip,17 if myrto else 10)
if list(map(len,groups))!=([230,227,198,173,102] if myrto else [223,215,209,200,102]):
    raise ValueError('Changed hand topology')
if myrto:
    # Mesh order is little, index, ring, middle. Keep the thumb above
    # the return of the bronze strap and the fingers below it.
    settings=[(152,325,-26,-26,7.6),(190,359,26,24,8.5),(164,352,-10,-10,8.3),(180,365,8,7,8.7)]
else:
    settings=[(-161,-35,29,30,9.1),(-151,-27,8,12,9.5),(-143,-38,-13,-7,9),(-140,-60,-34,-25,7.5)]
for finger,(a,beta,z0,z1,w) in zip(groups,settings):
    wrap(finger,np.deg2rad(a),np.deg2rad(beta),z0,z1,w)


def smooth(vertices,passes,strength=.4):
    ordered=sorted(vertices,key=lambda v:v.index)
    for _ in range(passes):
        bmesh.ops.smooth_vert(b,verts=ordered,factor=strength,use_axis_x=True,use_axis_y=True,use_axis_z=True)


# Relax only the bridge to the knuckles. Keep all UV seam copies together.
fixed=set().union(*[set(digit) for digit in groups[:4]])
bridge={v for v in grip-fixed if any(w in fixed for w in graph[v])}
for _ in range(5 if myrto else 2):
    bridge.update(w for v in list(bridge) for w in graph[v] if w in grip)
smooth(bridge,5,.43)
if myrto:
    palm=[v for v in grip-fixed if v.co.z>offset[2]+.2]
    lower=[v for v in palm if v.co.y<1.04]
    smooth(palm,4)
    smooth(lower,11)
    # Ease the pad down onto the thumb rest, leaving the wrist alone.
    for v in grip:
        t=np.clip((v.co.z-offset[2]-.284)/.041,0,1)*np.clip((v.co.y-1.034)/.008,0,1)
        v.co.y-=.002*t
        v.co.x-=.006*t
        v.co.z+=.012*t
    smooth([v for v in fixed if v.co.x>offset[0]-.094],2,.36)
else:
    smooth([v for v in grip-fixed if v.co.z>.169],6)
    # Open the free thumb away from the index. The two smallest islands
    # are the same size, so identify the thumb by height.
    tips=digits({v for v in free if v.co.z>.101},9)
    thumb=set(max(tips,key=lambda group:sum(v.co.y for v in group)/len(group)))
    for _ in range(7):
        thumb.update(w for v in list(thumb) for w in graph[v] if w in free and w.co.y>.951)
        for v in thumb:
            v.co.x-=.0035
            v.co.y+=.0008
            v.co.z-=.0011
    smooth([v for v in free if v.co.z>.065],6,.43)
b.normal_update()
# Validate the same quantized points that will be shipped.
for co in p:
    v=original.get(key(co))
    if v is not None:
        v.co=co+np.rint((np.array(v.co)-co)*1e5)*.00001
b.normal_update()
count=crossings()
print('Repaired intersections',count)
if count:
    raise ValueError('Intersecting hand triangles')
entries=[]
for i,co in enumerate(p):
    v=original.get(key(co))
    if v is None or np.linalg.norm(np.array(v.co)-co)<.000001:
        continue
    delta=np.rint((np.array(v.co)-co)*1e5).astype(int)
    entries.append(struct.pack('<H3h3b',i,*delta,*np.rint(np.array(v.normal)*127).astype(int)))
print(len(entries),'corrected vertices')
target=ROOT/'src/data'/(actor+'_hand.bin')
target.write_bytes(struct.pack('<4sII',b'GRP1',zlib.crc32(p.tobytes()),len(entries))+b''.join(entries))
