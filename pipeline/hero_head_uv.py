"""One flat layout for skin, mouth, teeth and tongue of the hero's head. Runs inside Blender:
blender -b --factory-startup --python pipeline/hero_head_uv.py -- JOB.npz OUT.npy
JOB: v (points), f (quads or triangles padded with -1), chart (one number a face), cut (edges along which the skin is opened),
weight (how much picture a face deserves, 0..1), uv (known layout for charts from 10 on, a corner each)."""
import sys, numpy as np, bpy, bmesh
job, out = sys.argv[sys.argv.index('--') + 1:][:2]; J = np.load(job); f = [[int(x) for x in q if x >= 0] for q in J['f']]; chart = J['chart']
me = bpy.data.meshes.new('h'); me.from_pydata(J['v'].tolist(), [], f); me.update(); ob = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
assert len(me.polygons) == len(f), (len(me.polygons), len(f)); lay = me.uv_layers.new(name='uv')
cut = {tuple(sorted(e)) for e in J['cut'].tolist()}; by = {}
for p in me.polygons:
    for e in p.edge_keys: by.setdefault(tuple(sorted(e)), set()).add(int(chart[p.index]))
for e in me.edges: k = tuple(sorted(e.vertices)); e.use_seam = k in cut or len(by[k]) > 1
g = ob.vertex_groups.new(name='uv_importance'); w = np.zeros(len(me.vertices)); n = np.zeros(len(me.vertices))
for p in me.polygons:
    for v in p.vertices: w[v] += J['weight'][p.index]; n[v] += 1
for i, x in enumerate(w / np.maximum(n, 1)): g.add([i], float(x), 'REPLACE')
first = [p.loop_start for p in me.polygons]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bm = bmesh.from_edit_mesh(me); bm.faces.ensure_lookup_table()
def pick(test):
    for x in bm.faces: x.select = bool(test(chart[x.index]))
    bm.select_flush_mode(); bmesh.update_edit_mesh(me)
pick(lambda c: c < 10); bpy.ops.uv.unwrap(method='MINIMUM_STRETCH', fill_holes=True, iterations=300, use_weights=True, weight_group='uv_importance', weight_factor=1.0)
uv = bm.loops.layers.uv.active; bm = bmesh.from_edit_mesh(me); bm.faces.ensure_lookup_table(); uv = bm.loops.layers.uv.active; k = 0; at = np.cumsum([0] + [len(q) for q in f])
for x in bm.faces:
    if chart[x.index] >= 10:
        for a, l in enumerate(x.loops): l[uv].uv = J['uv'][at[x.index] + a]
bmesh.update_edit_mesh(me)
bpy.ops.object.mode_set(mode='OBJECT'); u = np.zeros(2 * len(me.loops)); me.uv_layers.active.data.foreach_get('uv', u); np.save(out, u.reshape(-1, 2).astype('f4')); print('uv', u.reshape(-1, 2).min(0), u.reshape(-1, 2).max(0))
