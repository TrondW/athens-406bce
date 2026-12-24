// What the porters of the Emporion carry: a pole across the shoulder with a
// load at each end (the asilla of the vase painters), a sack, or a wine jar.
import {DynamicDrawUsage,InstancedMesh,Matrix4} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {streetStep} from '../living/crowds.js';
import {portPorters} from '../geo/port-people.js';
import {trays} from './port-cargo.js';
import {at} from './port-kit.js';
import {kitMaterial,surfaced} from './sanctuary-surface.js';

const shapes={
  yoke(k){
    k.cord([[.15,1.36,-.92],[.15,1.475,-.35],[.15,1.49,0],[.15,1.475,.35],[.15,1.36,.92]],.02,'oak',18,7,'wood');
    for(const s of [-1,1]){
      const z=s*.86;
      for(const a of [-1,1])for(const b of [-1,1])k.cord([[.15,1.375,z],[.15+a*.05,1.05,z+b*.05],[.15+a*.15,.74,z+b*.13]],.006,'rope',8,4);
      const p=[[0,.42],[.13,.42]];for(let i=0;i<9;i++){const r=.15+.045*i/8;p.push([r-.006,.42+.034*i],[r+.01,.437+.034*i])}
      p.push([.2,.735],[.17,.72],[0,.69]);k.turn('wood',p,'willow',[.15,0,z],[0,0,0],16);
      for(let i=0;i<12;i++){const a=i*2.4,d=.12*Math.sqrt(i/12);k.ball('food',.036,s<0?'fig':'wheat',[.15+d*Math.cos(a),.735,z+d*Math.sin(a)],[1,.75,1],undefined,0)}
    }
  },
  sack(k){
    k.turn('cloth',[[0,0],[.12,.01],[.185,.11],[.195,.32],[.175,.52],[.07,.64],[.035,.67],[.08,.74],[.03,.72],[0,.70]],'sack',[.34,1.46,-.10],[0,.3,Math.PI/2-.10],14);
    k.turn('rope',[[.037,.655],[.052,.667],[.037,.68]],'rope',[.34,1.46,-.10],[0,.3,Math.PI/2-.10],10);
  },
  jar(k){
    k.turn('clay',[[0,.02],[.03,0],[.038,.05],[.036,.07],[.085,.22],[.135,.40],[.150,.50],[.128,.555],[.062,.585],[.05,.62],[.05,.755],[.06,.775],[.06,.80],[0,.79]],'buff',[.20,1.52,-.44],[Math.PI/2-.12,0,0],20);
  },
};
export function portLoads(root){
  const all=portPorters(),material=kitMaterial();
  const sets=Object.keys(shapes).map(load=>{
    const k=trays('load/'+load);shapes[load](k);
    const parts=k.done().map(p=>p.geometry),geometry=surfaced(mergeGeometries(parts)),who=all.filter(p=>p.load===load);
    const mesh=new InstancedMesh(geometry,material,who.length);
    mesh.name='port:load-'+load;mesh.frustumCulled=false;
    mesh.castShadow=mesh.userData.castShadow=mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    root.add(mesh);
    return {mesh,who};
  });
  const away=new Matrix4().makeScale(0,0,0);
  return (time,x,z)=>{
    for(const {mesh,who} of sets){
      let shown=0;
      who.forEach((a,i)=>{
        const p=streetStep(a,time),near=Math.hypot(p.x-x,p.z-z)<110;
        if(near)shown++;
        mesh.setMatrixAt(i,near?at(p.x,1.6+.012*Math.abs(Math.sin(time*5.2+a.phase)),p.z,p.yaw,{sx:a.scale,sy:a.scale,sz:a.scale}):away);
      });
      mesh.visible=shown>0;
      if(shown)mesh.instanceMatrix.needsUpdate=true;
    }
  };
}
