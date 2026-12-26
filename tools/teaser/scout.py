#!/usr/bin/env python3.11
"""scout.py MODE OUT.jpg [--w 960] 'name|x,y,z|tx,ty,tz|fov|hour[|rel][|look json]' ...   one sheet of camera marks"""
import sys,json,subprocess,os,base64
D=os.getcwd();T=os.path.dirname(os.path.abspath(__file__))
a=sys.argv[1:];mode=a.pop(0);out=a.pop(0);w=640
if a and a[0]=='--w':a.pop(0);w=int(a.pop(0))
marks=[]
for s in a:
    p=s.split('|');m=dict(name=p[0],pos=[float(v) for v in p[1].split(',')],target=[float(v) for v in p[2].split(',')],fov=float(p[3]),hour=float(p[4]),rel='rel' in p[5:],look={})
    for q in p[5:]:
        if q.startswith('{'):m['look']=json.loads(q)
    marks.append(m)
js='const marks='+json.dumps(marks)+',W='+str(w)+''';
const A=window.__ATHENS,po=A.post,cols=Math.min(marks.length,3),rows=Math.ceil(marks.length/cols),H=Math.round(W*9/16),sheet=new OffscreenCanvas(cols*W,rows*H),pen=sheet.getContext('2d');
const rest=ms=>new Promise(r=>setTimeout(r,ms));const info=[];
window.__own??={...po.settings};const own=window.__own;let hour=null;
for(let i=0;i<marks.length;i++){const m=marks[i],L={mist:0,sun:1,fill:1,lens:0,focus:3,...m.look};
  for(const k of ['air','bloom','shafts','exposure','contrast','punch'])po.settings[k]=L[k]??own[k];
  const p=[...m.pos],t=[...m.target];if(m.rel){p[1]+=__heightAt(p[0],p[2]);t[1]+=__heightAt(t[0],t[2])}
  __setHour(m.hour);A._baseDaySunIntensity*=L.sun;A.scene.environmentIntensity*=L.fill;A.hemiLight.intensity*=L.fill;window.__haze?.(L.mist);
  po.uniforms.focusBlend.value=L.lens?1:0;po.uniforms.inspectionLens.value=L.lens;po.uniforms.focusDistance.value=L.focus;
  const high=p[1]-__heightAt(p[0],p[2])>=12?'lookout':'street';delete A.setViewMode;const ch=A.setViewMode;A.setViewMode=()=>ch.call(A,high);
  const d=Math.hypot(t[0]-p[0],t[2]-p[2])||1;window.__peopleNear?.([[p[0],p[2],(t[0]-p[0])/d,(t[2]-p[2])/d,p[1]-__heightAt(p[0],p[2])<3,0]]);
  for(let k=0;k<(m.look.settle??18);k++){__filmStep(1/30,p,t,m.fov,0);if(k%6===5)await rest(30)}__filmStep(1/60,p,t,m.fov,0);
  if('bare' in m.look)window.__bare(m.look.bare);__filmStep(1/60,p,t,m.fov,0);__filmStep(1/60,p,t,m.fov,0);if(m.look.layer)window.__layer[m.look.layer](m.look.clock??4);const c=A.renderer.domElement;pen.drawImage(c,(i%cols)*W,Math.floor(i/cols)*H,W,H);pen.fillStyle='#000a';pen.fillRect((i%cols)*W,Math.floor(i/cols)*H,W*.42,20);pen.fillStyle='#fff';pen.font='14px sans-serif';pen.fillText(m.name+'  '+m.hour+'h  ground '+__heightAt(p[0],p[2]).toFixed(1),(i%cols)*W+6,Math.floor(i/cols)*H+15);
}
const b=new Uint8Array(await(await sheet.convertToBlob({type:'image/jpeg',quality:.88})).arrayBuffer());let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s);'''
o=os.path.join(D,'o-%d.json'%os.getpid());json.dump({'js':js,'size':[1280,720]},open(o,'w'))
r=subprocess.run(['node',T+'/ask.mjs',D,mode,'@'+o,'280'],capture_output=True,text=True).stdout.strip();os.remove(o)
if r.startswith('"'):open(out,'wb').write(base64.b64decode(json.loads(r)));print(out)
else:print(r[:1500])
