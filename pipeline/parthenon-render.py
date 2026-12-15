"""Verify the linked study, then render the review images from the file."""
from pathlib import Path
import sys
import bpy

base=bpy.context.scene
scenes=bpy.data.scenes
assert base.camera.name=='west'
assert len(scenes)==23 and len(base.collection.children)==7
assert not bpy.data.libraries
assets=[i for i in bpy.data.images if i.source=='FILE']
assert len(assets)>=2 and all(i.packed_file for i in assets)
for prefix,count in [('columns',46),('porchColumns',12),('westIonic',4),('eastLower',23),('eastUpper',23),('Game ',11)]:
    assert sum(obj.name.startswith(prefix) for obj in base.objects)==count
assert len(set(s.world.as_pointer() for s in scenes))==len(scenes)
for s in scenes:
    assert len(s.objects)==len(base.objects) and s.objects['columns']==base.objects['columns']
    assert sum(obj.type=='LIGHT' and obj.data.type=='SUN' for obj in s.objects)==1
    assert s.camera in list(s.objects)
    if s.name.startswith('Game'):
        assert s.camera.name.startswith('Game ')
        assert (s.render.resolution_x,s.render.resolution_y)==(1440,810)
    if s.camera.name=='treasury': assert s.view_settings.exposure>3
print('Verified',len(scenes),'setups sharing',len(base.objects)-1,'objects with',len(assets),'packed images',flush=True)
out=Path(bpy.data.filepath).parent
names=('west','frieze','porch','treasury','sanctuary','victory','pandora','aisle','attic','bearing','approach')
selected=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if any(name not in names for name in selected):
    raise ValueError('Choose shots from '+', '.join(names))
for name in selected or names:
    shot=scenes[('Game · ' if name=='approach' else 'Study · ')+name]
    shot.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True,scene=shot.name)
