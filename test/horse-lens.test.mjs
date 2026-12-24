import test from 'node:test';
import assert from 'node:assert/strict';
import {film,smoothness,stage} from './support/lens.mjs';

// The real horse, the real man and the game's own lens on open ground, moved by keys. Heights and sides run from -1 to 1 across the picture.
const st=await stage(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),most=(rows,f)=>Math.max(...rows.map(f)),least=(rows,f)=>Math.min(...rows.map(f));
const fast=film(st,'gallop',{look:11,hidden:true}),seen=fast.filter(r=>r.seen);
test('from standing to a gallop the whole horse is in the picture, and he does not hide his man',()=>{
  assert(least(seen,r=>r.seen.low)>-.96,'hooves at '+least(seen,r=>r.seen.low));assert(least(seen,r=>r.seen.left)>-.9&&most(seen,r=>r.seen.head)<.6);
  assert(most(seen,r=>r.seen.hidden)<.12,'hidden '+most(seen,r=>r.seen.hidden));
  // He rides a little to the left of the middle: the way ahead is free.
  assert(least(seen,r=>r.seen.man)>-.4&&most(seen,r=>r.seen.man)<-.06,'man at '+most(seen,r=>r.seen.man));
});
test('the faster he goes the further, lower and wider the lens, and never by a jump',()=>{
  const a=fast.find(r=>r.t>.1),z=fast.at(-1),m=smoothness(fast,1/60,.1);assert.equal(z.gait,'gallop');
  assert(z.dist>a.dist+.3&&z.y-z.hy<a.y-a.hy-.15&&z.fov>a.fov+7&&z.fov<68,JSON.stringify([a.dist,z.dist,a.y-a.hy,z.y-z.hy,a.fov,z.fov]));
  assert(m.a<5&&m.v<1.6&&m.zoom<9&&m.turn<.08,JSON.stringify(m));
  // The bounce of the back stays out of it.
  const late=fast.filter(r=>r.t>11).map(r=>r.y);assert(Math.max(...late)-Math.min(...late)<.03,'the lens bobs '+(Math.max(...late)-Math.min(...late)));
});
test('turned by a key the view follows late and softly, and stays when the key is let go',()=>{
  const rows=film(st,'canter, turn by key',{look:13}),m=smoothness(rows,1/60,.1),turn=(a,b)=>wrap(rows.find(r=>r.t>=b).yaw-rows.find(r=>r.t>=a).yaw);
  assert(m.turn<.95&&m.swing<5&&m.a<10,JSON.stringify(m));assert(Math.abs(turn(8,12))>.9,'turned '+turn(8,12));
  // Neither the view nor the horse turns back.
  assert(Math.sign(turn(13.5,17.5))!==-Math.sign(turn(8,12))||Math.abs(turn(13.5,17.5))<.05,'turned back '+turn(13.5,17.5));
  assert(least(rows.filter(r=>r.seen),r=>r.seen.low)>-1,'hooves at '+least(rows.filter(r=>r.seen),r=>r.seen.low));
});
test('with reduced motion the lens keeps its place behind him',()=>{
  const rows=film(st,'gallop',{look:0,reduced:true}).filter(r=>r.t>.5);st.w.reducedMotion=false;
  for(const k of ['dist','fov'])assert(most(rows,r=>r[k])-least(rows,r=>r[k])<.02,k+' '+least(rows,r=>r[k])+' to '+most(rows,r=>r[k]));
});
test('on foot the lens has its own place behind his shoulder, whatever a horse needs',async()=>{
  const {FollowCamera,STAND}=await import('../src/game/hero-camera.js'),c=new FollowCamera(),s={x:0,y:0,z:0,yaw:0,pitch:-.1,vx:0,vz:0,speed:0,crouch:0,height:1.68,world:null,ground:()=>0,ceiling:null,looked:9,baseFov:60,reduced:false,ride:null};
  for(let i=0;i<90;i++)c.update(1/60,s);assert(Math.abs(c.out.dist-STAND)<.01&&Math.abs(c.out.fov-56)<.01&&Math.abs(c.out.x-.40)<.01,JSON.stringify(c.out));
});
