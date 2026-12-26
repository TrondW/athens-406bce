import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three/webgpu';
import {SoftLens,FAR,TAKES} from '../src/ui/soft-lens.js';
// His own lens stands at the origin; the scene's at `there`.
const rig=(there,o={})=>{
  const camera=new PerspectiveCamera(60,1.6,.1,100),floatingOrigin={x:-700,localToWorldXZ(x,z){return [x+this.x,z]},worldToLocalXZ(x,z){return [x-this.x,z]}},lens=new SoftLens({camera,floatingOrigin},o);let last=null,most=0;
  const frame=film=>{const [x,y,z]=film?there:[0,2,0],w=-700+x;camera.position.set(w-floatingOrigin.x,y,z);camera.lookAt(w-floatingOrigin.x+(film?-3:0),1.4,z-(film?0:5));camera.fov=film?34:60;lens.update(1/60,film);
    const p=[camera.position.x+floatingOrigin.x,camera.position.y,camera.position.z];if(last)most=Math.max(most,Math.hypot(...p.map((v,i)=>v-last[i])));last=p;const fov=camera.fov;lens.after();return {p,fov}};
  return {frame,camera,floatingOrigin,get most(){return most},reset(){most=0}};
};
test('the lens goes to a scene and comes back without a jump, and arrives',()=>{
  const r=rig([3,1.6,-2]);for(let i=0;i<5;i++)r.frame(false);
  const first=r.frame(true);assert.ok(Math.abs(first.fov-60)<1);assert.equal(r.camera.fov,34,'the scene finds its own angle again');
  // The world is moved under the lens in the middle of it.
  for(let i=0;i<90;i++){if(i===20)r.floatingOrigin.x=-650;r.frame(true)}
  let q=r.frame(true);assert.deepEqual(q.p.map(v=>+v.toFixed(6)),[-697,1.6,-2]);assert.equal(q.fov,34);
  for(let i=0;i<90;i++)q=r.frame(false);assert.deepEqual(q.p.map(v=>+v.toFixed(6)),[-700,2,0]);assert.equal(q.fov,60);
  assert.ok(r.most<Math.hypot(3,.4,2)*1.875/(.75*60)*1.05,'never faster than the ease: '+r.most);
});
test('it changes at once behind a card, through a wall, far away and with motion off; a scene cuts as it likes',()=>{
  for(const [there,o] of [[[3,1.6,-2],{hidden:()=>true}],[[3,1.6,-2],{open:()=>false}],[[3,1.6,-2],{still:()=>true}],[[FAR+1,2,0],{}]]){const r=rig(there,o);r.frame(false);assert.equal(r.frame(true).p[0],-700+there[0])}
  const there=[3,1.6,-2],r=rig(there);r.frame(false);for(let i=0;i<TAKES*60+2;i++)r.frame(true);there[0]=-3;assert.equal(r.frame(true).p[0],-703);
});
test('the scene thinks better of it while the lens is on its way: a way that is open goes on softly, one through a wall is cut',()=>{
  for(const [walled,most] of [[false,.2],[true,9]]){
    // A wall stands at x = -698.5 from z = 1 on: the first picture is reached past it, the second lies behind it.
    const there=[3,1.6,-2],asked=[],r=rig(there,{open:(a,b)=>{asked.push(b.z);return !(walled&&b.z>1)}});r.frame(false);
    for(let i=0;i<20;i++)r.frame(true);assert.equal(asked.length,1,'asked once while the picture stays');
    there[2]=3;r.reset();const p=r.frame(true).p;assert.equal(asked.length,2);
    if(walled)assert.deepEqual(p.map(v=>+v.toFixed(6)),[-697,1.6,3]);else assert.ok(r.most<.02,'it goes on from where it is: '+r.most);
    for(let i=0;i<60;i++)r.frame(true);if(!walled)assert.ok(r.most<most,r.most+'');assert.deepEqual(r.frame(true).p.map(v=>+v.toFixed(6)),[-697,1.6,3]);
  }
});
