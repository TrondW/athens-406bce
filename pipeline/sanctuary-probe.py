"""Capture the eastern interior for reflections on the gold and ivory.
Run after the scene is packed. The active game supplies direct sunlight
and lamp light. Only diffuse sky and its return belong in this panorama.
"""
import bpy, numpy as np, struct
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
out=root/'out/parthenon'
scene=bpy.data.scenes['Study · sanctuary']
# In temple coordinates the camera is at (0, 6.78, +0.60). The equirectangular
# image faces the entrance, with positive temple X to image left.
origin=(0.,6.78,.60)
cam=bpy.data.cameras.new('Central reflection')
cam.type='PANO'
cam.panorama_type='EQUIRECTANGULAR'
cam.clip_start=.01
eye=bpy.data.objects.new(cam.name,cam)
scene.collection.objects.link(eye)
eye.location=(origin[0],-origin[2],origin[1])
eye.rotation_euler=Vector((0,-1,0)).to_track_quat('-Z','Y').to_euler()
scene.camera=eye
scene.objects['East chamber · Athena'].hide_render=True
for obj in scene.objects:
    if obj.type=='LIGHT' and obj.data.type in ('SUN','POINT'):
        obj.hide_render=True
for node in scene.world.node_tree.nodes:
    if node.type=='TEX_SKY':node.sun_disc=False
# Two samples across each final texel on both axes. Preserve scene-linear
# colour, before AgX. Blender stores the south pole in the bottom row.
w,h=256,128
scene.render.resolution_x=w*2
scene.render.resolution_y=h*2
scene.render.resolution_percentage=100
scene.cycles.samples=32
scene.render.image_settings.file_format='OPEN_EXR'
scene.render.image_settings.color_depth='16'
scene.render.filepath=str(out/'naos-sky.exr')
bpy.ops.render.render(write_still=True,scene=scene.name)
image=bpy.data.images.load(scene.render.filepath,check_existing=False)
rgb=np.array(image.pixels[:],dtype=np.float32).reshape(h,2,w,2,4).mean(axis=(1,3))[:,:,:3]
assert np.isfinite(rgb).all() and rgb.max()>0
print('Raw window, walls, opposite',rgb[h//2,w//2],rgb[h//2,w//4],rgb[h//2,0])
# Filter with a 4.5 degree cone on the sphere. Each ring gets the area
# of its texels. A pole must not turn into a row of bright streaks.
lat=np.pi*((np.arange(h)+.5)/h-.5)
lon=2*np.pi*np.arange(w)/w
sigma=np.deg2rad(4.5)
src=np.fft.rfft(np.clip(rgb,0,8),axis=1)
filtered=np.empty_like(rgb)
for i,a in enumerate(lat):
    cosine=(np.sin(a)*np.sin(lat)[:,None]+np.cos(a)*np.cos(lat)[:,None]*np.cos(lon)[None,:])
    kernel=np.exp((cosine-1)/sigma**2)*np.cos(lat)[:,None]
    ring=np.fft.rfft(kernel/kernel.sum(),axis=1)
    filtered[i]=np.fft.irfft((src*ring[:,:,None]).sum(axis=0),axis=0,n=w)
# A square-root encoding gives more precision to dark stone. Use a single
# shared scale so bilinear filtering remains continuous even at the seam.
scale=float(filtered.max())
assert scale>0
rgba=np.full((h,w,4),255,dtype=np.uint8)
rgba[:,:,:3]=np.rint(255*np.sqrt(np.clip(filtered/scale,0,1)))
print('Filtered min/median/p95/peak',np.percentile(filtered,[0,50,95,100]))
print('Door, side, partition',filtered[h//2,w//2],filtered[h//2,w//4],filtered[h//2,0])
asset=struct.pack('<4sHH4f',b'NAO1',w,h,*origin,scale)+rgba.tobytes()
(root/'src/data/naos-radiance.bin').write_bytes(asset)
