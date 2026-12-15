"""Build the composite chryselephantine study in Blender.
SMK KAS255 (drapery, head), KAS2918 (hand and small draped figure).
The new poses, polychromy, scale and wings are interpretive.
blender -b --factory-startup --python-exit-code 1 -P pipeline/parthenon-cast.py
"""
from pathlib import Path
import bpy, bmesh, math, struct, sys
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from math import pi, sin, cos, sqrt

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scans=root/'external_assets/scans/_raw'
draft='draft' in sys.argv
parts=[]

def original(name):
    bpy.ops.wm.stl_import(filepath=str(scans/(name+'.stl')))
    o=bpy.context.object
    m=bmesh.new()
    m.from_mesh(o.data)
    mid=sum([Vector(c) for c in o.bound_box],Vector())/8
    mid.z=0
    factor=10/o.dimensions.z
    for v in m.verts:
        v.co=(v.co-mid)*factor
    bpy.data.objects.remove(o,do_unlink=True)
    return m

def plane(b,z):
    bmesh.ops.bisect_plane(b,geom=[*b.verts,*b.edges,*b.faces],plane_co=(0,0,z),
        plane_no=(0,0,1),clear_inner=True,dist=.00001)

def discard(b,predicate):
    bmesh.ops.delete(b,geom=[v for v in b.verts if predicate(*v.co)],context='VERTS')

def seal(b):
    # Drop detached slivers left by separating the casts before closing
    # their cut faces. Preserve every connected fold of the main garment.
    seen=set()
    lumps=[]
    for v in b.verts:
        if v in seen: continue
        queue=[v]
        seen.add(v)
        for p in queue:
            for e in p.link_edges:
                q=e.other_vert(p)
                if q not in seen:
                    queue.append(q)
                    seen.add(q)
        lumps.append(queue)
    scrap=[v for lump in sorted(lumps,key=len)[:-1] for v in lump]
    if scrap: bmesh.ops.delete(b,geom=scrap,context='VERTS')
    bmesh.ops.holes_fill(b,edges=[e for e in b.edges if e.is_boundary])
    bmesh.ops.triangulate(b,faces=list(b.faces))
    bmesh.ops.recalc_face_normals(b,faces=list(b.faces))

def finish_cast(name,b,budget,finish):
    data=bpy.data.meshes.new(name)
    b.to_mesh(data)
    b.free()
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    if len(data.polygons)>budget:
        mod=obj.modifiers.new('Carve','DECIMATE')
        if name=='Athena':
            # The silhouette alone would let the simplifier erase the
            # shallow eyelids and lips. Retain the scan in this region.
            group=obj.vertex_groups.new(name='Facial planes')
            group.add([v.index for v in data.vertices if 7.9<v.co.z<8.52
                and v.co.y<-.23 and abs(v.co.x-.21)<.42],1,'REPLACE')
            mod.vertex_group=group.name
            mod.invert_vertex_group=True
            mod.vertex_group_factor=95
        mod.ratio=budget/len(data.polygons)
        mod.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    data=obj.data
    data.update()
    data.shade_smooth()
    parts.append((obj,finish))

def rings(name,rows,material=0):
    # Each row follows the limb or the feather's rachis. There are no
    # camera-facing cards, including on the reverse of each wing.
    m=bmesh.new()
    for row in rows:
        last=None
        for section in row:
            vs=[m.verts.new(v) for v in section]
            if last:
                for i in range(len(vs)):
                    m.faces.new((last[i-1],last[i],vs[i],vs[i-1]))
            else:m.faces.new(vs[::-1])
            last=vs
        m.faces.new(last)
    bmesh.ops.recalc_face_normals(m,faces=list(m.faces))
    bmesh.ops.triangulate(m,faces=list(m.faces))
    finish_cast(name,m,100000,lambda p:material)

def sweep(points,widths,thickness=None,axis=(0,1,0),sides=12):
    nodes=list(map(Vector,points))
    result=[]
    for i,p in enumerate(nodes):
        tangent=(nodes[min(i+1,len(nodes)-1)]-nodes[max(0,i-1)]).normalized()
        n=tangent.cross(Vector(axis)).normalized()
        u=n.cross(tangent)
        x=widths[i]
        y=thickness[i] if thickness else x
        result.append([p+x*cos(2*pi*k/sides)*u+y*sin(2*pi*k/sides)*n for k in range(sides)])
    return result

def soften(x):
    t=min(1,max(0,x))
    return t*t*(3-2*t)

def main_finish(p):
    x,y,h=p
    def band(a,x,b):return min(x-a,b-x)
    # Mask in the original cast coordinates, before changing its scale.
    face=min(band(7.48,h,8.492),band(-.15,x,.535),.325-y,
             .407-abs(x-.206)-max(0,7.89-h)*.32,.103-y+.5*(8.14-h))
    hand=min(band(5.91,h,6.49),band(.252,x,1.628),
             -.998-y+.63*max(0,x-.88),.267-abs(h-6.079-.109*x))
    toes=min(.718-h,.64-abs(x-.22),-.415-y)
    return soften(.5+max(face,hand,toes)*12)

body=original('athena_promachos')
# Keep the drapery and the serpent at the feet. Free the right shoulder to
# carry the new bearing arm. The original flat display stand is omitted.
plane(body,.361)
discard(body,lambda x,y,z:(z>5.18 and x<-1.265) or
    (z>6.95 and x<-1.108) or
    (1.39<z<5.21 and x< -1.358 and y>.77-.158*(z-1.4)))
# The long upright portion is separate from the garments below the elbow.
discard(body,lambda x,y,z:1.42<z<5.2 and x< -1.35 and y>.49-.151*(z-1.4))
seal(body)
finish_cast('Athena',body,51300,main_finish)

# The inlays follow the original eyelid contours. Use a separate closed
# lens for each eye so that the colour stops cleanly at the rim.
skin=parts[0][0].data
face_tree=BVHTree.FromPolygons([v.co for v in skin.vertices],
    [f.vertices[:] for f in skin.polygons],all_triangles=True)
eyes=[]
lids=[]
for u,v in [(.149,8.447),(.445,8.476)]:
    rows=[]
    for r,depth in [(.91,-.006),(1,.001),(.84,.004),(.54,.006),(.15,.007)]:
        rim=[]
        for i in range(24):
            t=i*2*pi/24
            x,z=u+.028*r*cos(t),v+.027*r*sin(t)+.002*cos(t)
            hit=face_tree.ray_cast((x,-1,z),(0,1,0))[0]
            rim.append((x,hit.y-depth,z))
        rows.append(rim)
    eyes.append(rows)
    for sign in (1,-1):
        path=[]
        widths=[]
        for i in range(15):
            t=i/14
            x=u+.125*(t-.5)
            z=v+.009*(t-.5)+sign*(.024 if sign>0 else .022)*sin(pi*t)
            hit=face_tree.ray_cast((x,-1,z),(0,1,0))[0]
            path.append((x,hit.y-.003*sin(pi*t),z))
            widths.append(.001+(.012 if sign>0 else .008)*sin(pi*t)**.5)
        lids.append(sweep(path,widths,axis=(0,1,0),sides=10))
rings('Carved eyelids',lids,1)
rings('Stone inlays',eyes,-1)
hebe=original('citizens/hero_woman_hebe_KAS2918')
palm=hebe.copy()
discard(palm,lambda x,y,z:x<.946 or y>-.617 or z<6.96 or z>8.0)
seal(palm)
plate=Vector((-2.74,-.955,5.925))
pivot=Vector((1.337,-1.404,7.766))
place=Matrix.Rotation(-.944,3,'Z') @ Matrix.Diagonal((-1.,1.,1.))
for v in palm.verts:
    v.co=place@(v.co-pivot)+plate
bmesh.ops.reverse_faces(palm,faces=list(palm.faces))
wrist=Vector((-2.15,-.63,5.51))
direction=Vector((-.654,-.576,.489)).normalized()
# End the irregular scan inside a closed band, on a plane orthogonal
# to the tendon. The scanned wrist has an eccentric cross-section.
bmesh.ops.bisect_plane(palm,geom=[*palm.verts,*palm.edges,*palm.faces],
    plane_co=wrist-direction*.047,plane_no=direction,clear_inner=True,dist=.00001)
seal(palm)
finish_cast('Offering hand',palm,5800,lambda p:soften((5.746-p.z)*27))

# Build from shoulder to elbow, turning up again toward the scanned wrist.
# Golden sleeve and cuff cover the seams at either end of the ivory.
arm=[(-.98,.28,6.99),(-1.103,.249,6.83),(-1.217,.213,6.52),
     (-1.328,.147,6.23),(-1.424,.063,5.98),(-1.50,-.002,5.696),
     (-1.586,-.079,5.476),(-1.71,-.197,5.377),(-1.824,-.329,5.363),
     (-1.949,-.453,5.395),(-2.031,-.535,5.444),(-2.122,-.636,5.511)]
radii=[.186,.303,.335,.32,.282,.239,.245,.262,.259,.23,.197,.174]
rings('Bearing arm',[sweep(arm,radii,[r*.96 for r in radii],sides=32)],1)
cuffs=[]
bracelet=wrist+Vector((.036,-.018,.031))
for mid,d,r,w,taper in [
        (Vector(arm[2]).lerp(Vector(arm[3]),.47),(Vector(arm[3])-Vector(arm[2])).normalized(),.363,.108,-.007),
        (bracelet,direction,.236,.082,.004)]:
    across=[-1,-.96,-.82,-.69,-.66,-.54,.54,.66,.69,.82,.96,1]
    points=[mid+d*(u*w) for u in across]
    shape=[.86,1,1.027,1.025,.985,.99,.99,.985,1.025,1.027,1,.86]
    cuffs.append(sweep(points,[(r+taper*u)*k for u,k in zip(across,shape)],sides=36))
rings('Repoussé bands',cuffs)
# Victory turns towards the goddess. The two sides of her mantle and wings
# must read from the high side galleries and when looking back at the door.
# Remove the two vessels of the Hebe prototype before adding the wreath.
discard(hebe,lambda x,y,z:(x>.942 and y<-.918 and z>7.522) or
        (x< -1.019 and y<.19 and 3.22<z<4.182))
# Tuck the lip remaining on the garment back into the adjacent fold.
for vertex in hebe.verts:
    x,y,h=vertex.co
    if x<-.98 and 3.14<h<4.62:
        k=soften((4.62-h)*2.5)*soften((h-3.14)*4)
        vertex.co.x+=max(0,-x-1.02)*k*.93
plane(hebe,.397)
seal(hebe)
turn=Matrix.Rotation(1.017,3,'Z')
def small(v):
    return plate+Vector((.01,.018,-.013))+turn@((Vector(v)-Vector((0,.57,.397)))*.191)
for v in hebe.verts:v.co=small(v.co)
def nike_finish(p):
    x,y,h=(turn.transposed()@(p-plate))/.191
    return max(soften(min(h-7.89,9.056-h,.034-y)*6),
               soften((abs(x)-.92)*9)*soften((h-3.76)*5)*soften((7.29-h)*8))
finish_cast('Nike',hebe,12600,nike_finish)
# Gilded olive spray. The inventories which mention Victory's wreath
# postdate the scene. Its inclination, scale and details are inferred.
def spray(t,offset=0,tip=0):
    r=.742+offset
    return small((1.31+r*sin(t),-1.44-r*.39*(1-cos(t))+tip,7.485+r*.921*(1-cos(t))))
wreath=[sweep([spray(i*pi/24) for i in range(49)],[.0065]*49,sides=8)]
for j in range(32):
    t=(j+.5)*pi/16
    out=.173 if j%2 else -.129
    tip=.137*sin(j*2.4)
    d=1 if j<16 else -1
    path=[spray(t+d*.43*q,out*q,tip*q) for q in (0,.38,.69,1)]
    wreath.append(sweep(path,[.002,.012,.010,.0008],[.001,.003,.003,.0006],
        axis=spray(t,.2)-spray(t),sides=6))
rings('Olive wreath',wreath)
wings=[]
for side in (-1,1):
    # A folded shoulder with a raised leading edge. The longest
    # primaries sweep upwards. The inner row curls down at the tips.
    def wing(t,v,offset):
        reach=1-.43*t**2
        bend=sin(pi*v)
        return small((side*(.41+v*reach*(2.49+.72*t)+.67*bend),
             .62+v*reach*(3.57+1.06*t)+.39*bend+offset,
             7.29-1.24*t+v*(4.97-5.37*t+.27*side)+bend*(.61+.63*t)-.46*sin(2*pi*v)*v))
    # Cross-sections follow the local tangent of the fan so even the
    # forward-tilted wing has individually modelled vanes on both sides.
    for row,count,length,lift in [(0,15,1,0),(1,12,.62,-.18),(2,9,.42,.12)]:
        for i in range(count):
            t=i/(count-1)
            extent=length*(.989+.016*cos(i*1.77)-.033*t**3)
            path=[wing(t,v*extent,lift-.065*cos(t*pi)) for v in (0,.19,.37,.56,.75,.89,.964,1)]
            axis=wing(t+.02,.89,0)-wing(t-.02,.89,0)
            wings.append(sweep(path,[.035,.048,.052,.056,.054,.044,.025,.0018],
                [.039,.043,.038,.032,.024,.017,.009,.0018],axis=axis,sides=8))
rings('Overlapping flight feathers',wings)

# One draw with per-vertex finish. Recompute ambient visibility across the
# joins (not just within each individual cast) and quantise in millimetres.
verts,faces,normals,masks=[],[],[],[]
for obj,material in parts:
    me=obj.data
    me.calc_loop_triangles()
    start=len(verts)
    verts.extend(v.co.copy() for v in me.vertices)
    normals.extend(v.normal.copy() for v in me.vertices)
    masks.extend(material(v.co) for v in me.vertices)
    faces.extend(tuple(j+start for j in f.vertices) for f in me.loop_triangles)
    print(obj.name,len(verts)-start,len(me.loop_triangles),flush=True)
assert 0<len(verts)<65536 and len(faces)<89000
bottom=min(p.z for p in verts)
scale=10.107/(max(p.z for p in verts)-bottom)
for p in verts:
    p.z-=bottom
    p*=scale
tree=BVHTree.FromPolygons(verts,faces,all_triangles=True)
count=6 if draft else 48
samples=[]
for i in range(count):
    r=sqrt((i+.5)/count)
    a=i*pi*(3-sqrt(5))
    samples.append(Vector((r*cos(a),r*sin(a),sqrt(1-r*r))))
def occlusion(v,n):
    p=v+n*.005
    rot=n.to_track_quat('Z','Y')
    blocked=0
    for d in samples:
        dist=tree.ray_cast(p,rot@d,.67)[3]
        if dist is not None:blocked+=1-dist/.67
    return round(255*(1-blocked/count))
out=bytearray(struct.pack('<4sII',b'K255',len(verts),len(faces)))
for p,n,k in zip(verts,normals,masks):
    x,y,h=p
    # Reserve visibility byte zero for the two inlays. Every other
    # material has a measurable visibility floor of one byte.
    ivory,visibility=(255,0) if k<0 else (round(k*255),max(1,occlusion(p,n)))
    out.extend(struct.pack('<hhhBB',round(x*3000),round(h*3000),round(-y*3000),ivory,visibility))
for face in faces: out.extend(struct.pack('<HHH',*face))
target=root/('out/cinema/naos/study.bin' if draft else 'src/data/parthenon-cast.bin')
target.parent.mkdir(parents=True,exist_ok=True)
target.write_bytes(out)
print('Athena and Nike',len(verts),len(faces),len(out),flush=True)
