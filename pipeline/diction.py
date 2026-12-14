"""Author four short facial actions on Damon's actual fitted mesh and bake
their Blender interpolation curves for the text-driven browser performance.

Run this on a copy of the portrait study. Existing art is left untouched.
"""
import bpy
import numpy as np
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root/'out'/'diction'
out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
scene.render.fps=30
scene.frame_start=1
scene.frame_end=100
# Locally authored actions. Sampled curves have no dependency on frame rate.
actions={
    'jaw': [(0,0),(3,.13),(8,.82),(12,1),(17,.75),(22,.17),(24,0)],
    'round': [(0,0),(2,.32),(7,.95),(10,1),(16,.75),(23,.11),(24,0)],
    'accent': [(0,0),(4,.33),(9,1),(15,.43),(21,.065),(24,0)],
    'nod': [(0,0),(4,-.21),(7,-.29),(14,.96),(16,1),(21,.23),(24,0)],
}
def coordinates(obj):
    p=np.empty(len(obj.data.vertices)*3,dtype=np.float32)
    obj.data.vertices.foreach_get('co',p)
    return p.reshape(-1,3)
def smooth(x,a,b):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)
eyes=coordinates(bpy.data.objects['mat_eyes'])
center=eyes.mean(0)
right=((eyes-center)*np.sign(eyes[:,0]-center[0])[:,None]).mean(0)
right/=np.linalg.norm(right)
front=np.cross(right,[0,0,1])
front/=np.linalg.norm(front)
up=np.cross(front,right)
keys={}
for ob in list(scene.objects):
    if ob.type!='MESH':continue
    pos=coordinates(ob)
    x,y,z=(pos-center)@right,(pos-center)@up,(pos-center)@front
    frontMask=smooth(z,-.054,-.012)
    ax=abs(x)
    neck=smooth((pos-center)[:,2],-.20,-.10)
    displacements={'nod':.068*neck[:,None]*(y[:,None]*front-z[:,None]*up)}
    if ob.name in ('mat_skin','mat_beard'):
        hinge=y+.067-.078*ax
        jaw=frontMask*(1-smooth(ax,.016,.054))*(1-smooth(hinge,-.005,.001))*smooth(y,-.164,-.101)
        upper=frontMask*(1-smooth(ax,.007,.021))*(1-smooth(abs(hinge-.003),.001,.008))
        lips=frontMask*(1-smooth(abs(y+.067),.005,.024))*(1-smooth(ax,.016,.037))
        displacements['jaw']=jaw[:,None]*(-.0056*up-.0013*front)+.00065*upper[:,None]*up
        displacements['round']=lips[:,None]*(.0015*front-.065*x[:,None]*right)
    if ob.name in ('mat_skin','mat_brows'):
        brow=frontMask*(1-smooth(abs(y-.015),.004,.018))*(1-smooth(abs(ax-.031),.015,.032))
        displacements['accent']=(.0029*brow*(1-.27*np.sign(x)))[:,None]*up
    ob.shape_key_add(name='Rest')
    for channel,delta in displacements.items():
        key=ob.shape_key_add(name=channel)
        key.slider_min=-1
        key.data.foreach_set('co',np.ascontiguousarray(pos+delta,dtype=np.float32).reshape(-1))
        keys.setdefault(channel,key)
        start=1+25*list(actions).index(channel)
        for frame,value in actions[channel]:
            key.value=value
            key.keyframe_insert(data_path='value',frame=start+frame)
samples={}
for j,name in enumerate(actions):
    samples[name]=[]
    start=1+25*j
    scene.timeline_markers.new(name,frame=start)
    for frame in range(start,start+25):
        scene.frame_set(frame)
        samples[name].append(round(keys[name].value,5))
    assert max(samples[name])>.98 and samples[name][0]==samples[name][-1]==0
scene.frame_set(1)
scene.render.filepath='//gesture-'
bpy.context.preferences.filepaths.file_preview_type='NONE'
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Speech.blend'))
(root/'src'/'data'/'diction.js').write_text('// Baked in Blender by pipeline/diction.py\nexport const curves = '+json.dumps(samples,indent=None)+';\n')
print('Diction:',list(samples), 'in',out)
