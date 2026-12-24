// The choice of what to draw may outlive a step or a small turn, but must
// never leave out anything that the eye can see.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {steadyView,SWAY} from '../src/core/steady-view.js';
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,span=(a,b)=>a+(b-a)*rnd();
const place=(cam,x,y,z,yaw,pitch)=>{cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld(true)};
const inside=(planes,p,n=16)=>{for(let i=0;i<n;i+=4)if(planes[i]*p.x+planes[i+1]*p.y+planes[i+2]*p.z+planes[i+3]<-1e-6)return false;return true};
test('whatever the eye sees while the choice holds was chosen',()=>{
  let held=0,seen=0;
  for(let round=0;round<400;round++){
    const cam=new PerspectiveCamera(span(28,75),span(.6,2.4),.1,9000);cam.updateProjectionMatrix();
    const x=span(-900,900),y=span(1,140),z=span(-900,900),yaw=span(-3,3),pitch=span(-.6,.5);place(cam,x,y,z,yaw,pitch);
    const calm=steadyView();calm.take(cam,cam.projectionMatrix);assert.ok(calm.holds(cam,cam.projectionMatrix),'it holds where it was made');
    for(let k=0;k<12;k++){
      const d=span(0,.4),a=span(0,6.28);place(cam,x+d*Math.cos(a),y+span(-.12,.12),z+d*Math.sin(a),yaw+span(-.06,.06),pitch+span(-.05,.05));
      if(!calm.holds(cam,cam.projectionMatrix))continue;held++;
      for(let i=0;i<30;i++){const p=new Vector3(span(-1,1),span(-1,1),span(.2,.99995)).unproject(cam);seen++;assert.ok(inside(calm.planes,p),'a point in view was left out')}
    }
  }
  assert.ok(held>1200&&seen>30000,'the test saw enough: '+held);
});
test('a long step, a turn, a jump of the origin or another lens asks for a new choice',()=>{
  const cam=new PerspectiveCamera(50,1.78,.1,9000);place(cam,0,2,0,0,0);const calm=steadyView();
  assert.equal(calm.holds(cam,cam.projectionMatrix),false);calm.take(cam,cam.projectionMatrix);
  place(cam,SWAY+.02,2,0,0,0);assert.equal(calm.holds(cam,cam.projectionMatrix),false);
  place(cam,0,2.12,0,0,0);assert.equal(calm.holds(cam,cam.projectionMatrix),false);
  place(cam,0,2,0,.09,0);assert.equal(calm.holds(cam,cam.projectionMatrix),false);
  place(cam,512,2,0,0,0);assert.equal(calm.holds(cam,cam.projectionMatrix),false);
  place(cam,.1,2.02,-.2,.02,.01);assert.ok(calm.holds(cam,cam.projectionMatrix));
  cam.fov=40;cam.updateProjectionMatrix();assert.equal(calm.holds(cam,cam.projectionMatrix),false);
  cam.fov=50;cam.updateProjectionMatrix();calm.drop();assert.equal(calm.holds(cam,cam.projectionMatrix),false);
});
test('walking asks for a new choice only every dozen frames',()=>{
  const cam=new PerspectiveCamera(50,1.78,.1,9000),calm=steadyView();let taken=0;
  for(let i=0;i<600;i++){place(cam,i*1.45/60,2,0,Math.sin(i/90)*.05,0);if(!calm.holds(cam,cam.projectionMatrix)){calm.take(cam,cam.projectionMatrix);taken++}}
  assert.ok(taken<62,'made '+taken+' choices in 600 frames');
});
