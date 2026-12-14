"""Blender background bake. Simplify distant figures by material.
Use the game GLBs for seated poses or run node pipeline/standing-detail.mjs for the fitted standing poses.
Run from the project root with blender -b --factory-startup -P pipeline/seated_detail.py.
"""
from pathlib import Path
import bpy
import json
import numpy as np
import struct
import sys
import zlib
from mathutils.bvhtree import BVHTree

base = Path(__file__).resolve().parents[1]
src = base/'external_assets/scans/citizens'
bpy.ops.wm.read_factory_settings(use_empty=True)
blocks = []

def seated_parts():
    for name in ['man', 'man_b', 'woman', 'elder_woman']:
        key = 'citizen_seated_'+name
        data = (src/(key+'.glb')).read_bytes()
        length = struct.unpack_from('<I', data, 12)[0]
        doc = json.loads(data[20:20+length])
        assert len(doc['nodes']) == 1 and set(doc['nodes'][0]) <= {'mesh', 'name'}
        parts = doc['meshes'][0]['primitives']
        def array(k):
            acc = doc['accessors'][k]
            view = doc['bufferViews'][acc['bufferView']]
            assert view['buffer'] == 0 and 'byteStride' not in view and not acc.get('sparse')
            dtype = {5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[acc['componentType']]
            dim = {'VEC2':2,'VEC3':3,'VEC4':4,'SCALAR':1}[acc['type']]
            offset = 28+length+view.get('byteOffset',0)+acc.get('byteOffset',0)
            a = np.frombuffer(data,dtype,acc['count']*dim,offset).reshape(-1,dim)
            if acc.get('normalized'):
                return a.astype('f')/float(np.iinfo(dtype).max)
            return a
        floor = min(array(part['attributes']['POSITION'])[:,1].min() for part in parts)
        for part in parts:
            slot = doc['materials'][part['material']]['name']
            idx = array(part['indices']).reshape(-1,3)
            if len(idx) < 400 or slot in ['mat_eyes', 'mat_brows']:
                continue
            attrs = part['attributes']
            xyz = array(attrs['POSITION']).copy()
            if abs(floor) > .0005:
                xyz[:,1] -= floor
            yield key,slot,xyz,idx,{label:array(attrs[label])[:,:3] for label in ['NORMAL','COLOR_0','TEXCOORD_0']}

def standing_parts(folder):
    for key,slot,n,f in json.loads((folder/'actors.json').read_text()):
        values = (folder/(key+'-'+slot+'.bin')).read_bytes()
        assert len(values)==44*n+12*f
        def points(start,width):
            return np.frombuffer(values,'<f4',n*width,4*n*start).reshape(-1,width)
        idx = np.frombuffer(values,'<u4',3*f,n*44).reshape(-1,3)
        yield key,slot,points(0,3),idx,{'NORMAL':points(3,3),'COLOR_0':points(6,3),'TEXCOORD_0':points(9,2)}

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
standing = args[:1] == ['standing']
parts = standing_parts(Path(args[1])) if standing else seated_parts()
for key,slot,xyz,idx,channels in parts:
    m = bpy.data.meshes.new(slot)
    m.from_pydata(xyz.tolist(), [], idx.tolist())
    m.update()
    # Keep UV splits and color on the same point domains as the GLB.
    for label in ['NORMAL','COLOR_0','TEXCOORD_0']:
        values = channels[label]
        if values.shape[1] == 2:
            values = np.column_stack((values,np.zeros(len(values),dtype='f')))
        m.attributes.new(label,'FLOAT_VECTOR','POINT').data.foreach_set('vector',values.astype('<f4').ravel())
    obj = bpy.data.objects.new(key+' '+slot,m)
    bpy.context.scene.collection.objects.link(obj)
    mod = obj.modifiers.new('Audience silhouette','DECIMATE')
    mod.use_collapse_triangulate = True
    source = BVHTree.FromPolygons(xyz.tolist(),idx.tolist(),all_triangles=True)
    for ratio in [.245,.33,.43,.55,.68,.8]:
        mod.ratio = ratio
        mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        count = len(mesh.vertices)
        def points(coll,attr):
            values = np.empty((count,3),'<f4')
            coll.foreach_get(attr,values.ravel())
            return values
        pos = points(mesh.vertices,'co')
        normal, color, uv = [points(mesh.attributes[t].data,'vector') for t in ['NORMAL','COLOR_0','TEXCOORD_0']]
        normal /= np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-6)
        faces = np.empty((len(mesh.loop_triangles),3),dtype='<i4')
        mesh.loop_triangles.foreach_get('vertices',faces.ravel())
        assert 0 < count < 65535 and faces.min()>=0 and faces.max()<count
        # Measure source vertex to reduced surface error in game metres.
        tree = BVHTree.FromPolygons(pos.tolist(),faces.tolist(),all_triangles=True)
        distances = [tree.find_nearest(v)[3] for v in xyz]
        peak = max(max(distances),max(source.find_nearest(v)[3] for v in pos))
        if peak <= .021:
            break
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.meshes.remove(m)
    if peak > .021 or len(faces)>=len(idx)*.9:
        print(key,slot,'retain original')
        continue
    print(key,slot,len(idx),'->',len(faces),'peak mm',round(peak*1000,1),flush=True)
    payload = np.hstack((pos,normal,uv[:,:2],color)).astype('<f4')
    assert np.isfinite(payload).all()
    header = struct.pack('<32s24sIIII',key.encode(),slot.encode(),len(xyz),len(idx),count,len(faces))
    if standing:
        header += struct.pack('<I', zlib.crc32(xyz.tobytes()))
    blocks.append(header+payload.tobytes()+faces.astype('<u2').tobytes())
assert len(blocks) >= 8
dest = base/'src/data'/('standing-distance.bin' if standing else 'seated-distance.bin')
payload = struct.pack('<4sI',b'STN1' if standing else b'SEA1',len(blocks))+b''.join(blocks)
tmp = dest.with_suffix('.bin.tmp')
tmp.write_bytes(payload)
tmp.replace(dest)
print('Saved',len(blocks),'parts',dest.stat().st_size)
