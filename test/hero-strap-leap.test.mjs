// He crouches for a leap from standing: he drops by a hand in one picture, and the strap of his bag stayed in the air over his shoulder as a hoop.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {T} from './support/hero-rig.mjs';import {stepsLab} from './support/steps-lab.mjs';
const lab=await stepsLab({city:false}),{rig,body}=lab,{walker:w,hero}=rig,MOST=.05;
for(const [name,wear] of [['the sack',{tunic:'t-sack',belt:'b-cord',feet:'f-plain'}],['the cream tunic',{tunic:'t-cream',belt:'b-woven',feet:'f-laced'}]])test('the strap stays on his shoulder when he leaps from standing: '+name,async t=>{
  await lab.wear({mantle:null,hand:null,...wear});w.enterAt(-1520,-1890,0,-.1);w.setThirdPerson(true);hero.waits=99;for(let i=0;i<40;i++)w.update(1/60);
  // Over the shoulder, from the collarbone to the blade: how far each joint of the strap is from the nearest wool. The wool itself puffs up as he drops, and may carry it. Only what stands off outwards counts. (Farther down it runs straight to the bag, over the hollow of his bent back.)
  let strap;body.root.traverse(o=>{if(o.name==='hero-strap')strap=o});const bones=strap.skeleton.bones.filter(b=>/^hero-strap-(3\d|40)$/.test(b.name)),B=body.parts.chiton,at=B.geometry.attributes.position,use=[],M=new T.Matrix4(),v=new T.Vector3(),n=new T.Vector3();
  for(let i=0;i<at.count;i++)if(at.getY(i)>1.1)use.push(i);const wool=use.map(()=>new T.Vector3());
  const off=()=>{body.root.updateMatrixWorld(true);M.copy(body.root.matrixWorld).invert().multiply(B.matrixWorld);use.forEach((i,k)=>B.getVertexPosition(i,wool[k]).applyMatrix4(M));let most=0;for(const b of bones){v.setFromMatrixPosition(b.matrix);let d=9,by=null;for(const q of wool){const l=q.distanceToSquared(v);if(l<d){d=l;by=q}}n.setFromMatrixColumn(b.matrix,2);if(n.dot(v.sub(by))>0)most=Math.max(most,Math.sqrt(d))}return most};
  const stands=off();let worst=0,when=0;rig.down('Space');for(let i=1;i<=60;i++){w.update(1/60);if(i===4)rig.up('Space');const h=off();if(h>worst){worst=h;when=i/60}}
  t.diagnostic(`standing ${(100*stands).toFixed(1)} cm, at most ${(100*worst).toFixed(1)} cm at ${when.toFixed(2)} s`);assert.ok(worst<MOST,`the strap is ${(100*worst).toFixed(1)} cm off the wool at ${when.toFixed(2)} s of the leap`);
});
