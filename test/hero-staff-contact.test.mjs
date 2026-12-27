// A correct grip centre alone missed the tilted shaft cutting across the
// little finger. Measure the drawn skin against the crooked wood on stairs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {stepsLab} from './support/steps-lab.mjs';

function shaft(mesh){
  // The high detail wood has 20 sides and a duplicate vertex on the seam.
  const points=mesh.userData.levels[0].attributes.position;
  const rings=[],point=new Vector3(),centre=new Vector3();
  assert.equal(points.count%21,0);
  for(let i=0;i<points.count;i+=21){
    const c=new Vector3();
    for(let j=0;j<20;j++)c.add(point.fromBufferAttribute(points,i+j));
    c.multiplyScalar(.05);
    let r=0;
    for(let j=0;j<20;j++)r+=point.fromBufferAttribute(points,i+j).distanceTo(c)/20;
    rings.push({c,r});
  }
  return pt=>{
    let lo=0,hi=rings.length-1;
    while(hi-lo>1){
      const mid=(hi+lo)>>1;
      if(rings[mid].c.y<pt.y)lo=mid;else hi=mid;
    }
    const a=rings[lo],b=rings[hi];
    const f=Math.max(0,Math.min(1,(pt.y-a.c.y)/(b.c.y-a.c.y)));
    return pt.distanceTo(centre.lerpVectors(a.c,b.c,f))-a.r*(1-f)-b.r*f;
  };
}

test('the mantled stair grip keeps the thumb and four fingers around the wood',async t=>{
  const lab=await stepsLab({city:false});
  await lab.wear({tunic:'t-cream',belt:'b-woven',mantle:'m-madder',feet:'f-laced',hand:'s-staff'});
  const {walker:w,hero}=lab.rig,{root,parts}=hero.body;
  const skin=parts.hands,staff=parts.staff,gap=shaft(staff);
  const ids=skin.geometry.attributes.skinIndex,vertices=[],point=new Vector3();
  for(let i=0;i<ids.count;i++){
    const digit=skin.skeleton.bones[ids.getX(i)].name.match(/L_Finger(\d)/);
    if(skin.skeleton.bones[ids.getX(i)].name.endsWith("L_Hand"))vertices.push([i,5]);
    if(digit)vertices.push([i,Number(digit[1])]);
  }
  const old=w.update;
  let tick=0,inside=0,outside=0,frames=0,last,step=0;
  w.update=function(dt){
    if(!tick){this.eyeBody='full';this.setThirdPerson(false,{asked:true});this.pitch=-.99}
    old.call(this,dt);
    if(++tick<22)return;
    root.updateMatrixWorld(true);skin.skeleton.update();
    const toWood=staff.matrixWorld.clone().invert().multiply(skin.matrixWorld);
    const closest=Array(6).fill(Infinity);
    for(const [i,d] of vertices){
      skin.getVertexPosition(i,point).applyMatrix4(toWood);
      closest[d]=Math.min(closest[d],gap(point));
    }
    const y=hero.motion.pose.hold('L').y;
    if(frames)step=Math.max(step,Math.abs(y-last));
    last=y;frames++;
    inside=Math.max(inside,-Math.min(...closest));
    outside=Math.max(outside,...closest);
  };
  try{lab.run({flight:'yard',g:'jog',off:2.15,sunk:.006})}
  finally{w.update=old}
  t.diagnostic(`${frames} frames, pad compression ${(inside*1000).toFixed(2)} mm, gap ${(outside*1000).toFixed(2)} mm`);
  t.diagnostic('Largest rise or drop in hand height '+(1000*step).toFixed(1)+' mm');
  assert(step<.04);
  assert.equal(frames,111);
  assert.ok(inside<.0022&&outside<.0015);
});
