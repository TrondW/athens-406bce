"""A studio look at finished maps: Blender -b -P preview.py -- WORK OUT.png NAME:FINISH[:level[:yaw[:x,y,width]]] ...  (after paint.py --png)"""
import bpy,sys,os,math
import numpy as np
from mathutils import Vector
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import build as B
a=sys.argv[sys.argv.index('--')+1:];work,out=a[:2];sc=bpy.context.scene
for k,j in enumerate(a[2:]):
    q=(j.split(':')+['0','0',''])[:5] if j.count(':')<4 else j.split(':');q+=['']*(5-len(q));n,f,l,yaw,box=q[0],q[1],int(q[2] or 0),float(q[3] or 0),q[4];B.fresh();z=np.load(f'{work}/{n}/lod{l}.npz')
    o=B.obj('o',z['v'],z['loop']);o.data.shade_smooth();u=o.data.uv_layers.new();u.data.foreach_set('uv',z['uv'].astype(np.float32).ravel())
    m=bpy.data.materials.new('m');m.use_nodes=True;t=m.node_tree;p=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED')
    def tex(file,cs):
        i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(f'{work}/{n}/{file}');i.image.colorspace_settings.name=cs;return i
    t.links.new(tex(f'{f}{l}.png','sRGB').outputs[0],p.inputs['Base Color']);s=t.nodes.new('ShaderNodeSeparateColor');t.links.new(tex(f'{f}{l}_orm.png','Non-Color').outputs[0],s.inputs[0]);t.links.new(s.outputs[1],p.inputs['Roughness']);t.links.new(s.outputs[2],p.inputs['Metallic'])
    nm=t.nodes.new('ShaderNodeNormalMap');nm.space='OBJECT';e=t.nodes.new('ShaderNodeVectorMath');nn=tex(f'n{l}.png','Non-Color')
    mul=t.nodes.new('ShaderNodeVectorMath');mul.operation='MULTIPLY_ADD';mul.inputs[1].default_value=(2,2,2);mul.inputs[2].default_value=(-1,-1,-1);t.links.new(nn.outputs[0],mul.inputs[0]);t.links.new(mul.outputs[0],p.inputs['Normal'])
    o.data.materials.append(m)
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;g=w.node_tree;g.nodes.clear();sky=g.nodes.new('ShaderNodeTexGradient');bg=g.nodes.new('ShaderNodeBackground');oo=g.nodes.new('ShaderNodeOutputWorld');tc=g.nodes.new('ShaderNodeTexCoord');sp=g.nodes.new('ShaderNodeSeparateXYZ');r=g.nodes.new('ShaderNodeValToRGB')
    g.links.new(tc.outputs['Generated'],sp.inputs[0]);mr=g.nodes.new('ShaderNodeMapRange');mr.inputs[1].default_value=-1;g.links.new(sp.outputs[1],mr.inputs[0]);g.links.new(mr.outputs[0],r.inputs[0]);e=r.color_ramp.elements;e[0].position=.46;e[0].color=(.20,.16,.11,1);e[1].position=.52;e[1].color=(.55,.68,.85,1);x=e.new(1.);x.color=(.10,.22,.52,1);g.links.new(r.outputs[0],bg.inputs[0]);g.links.new(bg.outputs[0],oo.inputs[0])
    L=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN'));L.data.energy=4;L.data.color=(1,.93,.82);L.data.angle=.01;sc.collection.objects.link(L);L.rotation_euler=Vector((-.55,.75,.6)).to_track_quat('Z','Y').to_euler()
    b=[float(v) for v in box.split(',')] if box else [0,1.,2.15];cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam;y=math.radians(yaw);d=Vector((math.sin(y),0,math.cos(y)));uu=Vector((math.cos(y),0,-math.sin(y)));c=uu*b[0]+Vector((0,b[1],0));cam.data.type='PERSP';cam.data.lens=85;D=b[2]*85/36
    import mathutils;cam.matrix_world=mathutils.Matrix.Translation(c+d*D)@mathutils.Matrix((uu,(0,1,0),d)).transposed().to_4x4()
    sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=True;sc.render.resolution_x=700;sc.render.resolution_y=1000;sc.render.threads_mode='FIXED';sc.render.threads=6;cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=36;sc.view_settings.view_transform='AgX';sc.render.filepath=f'{out}_{k}.png';bpy.ops.render.render(write_still=True)
