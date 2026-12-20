import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {watchCart,approachDepth} from '../tools/cart-passage.js';
import {locations} from '../tools/city-scenes.mjs';
import {CART_ROUTES} from '../src/city/cart-routes.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {cartPath,cartPose,advanceCart} from '../src/living/cart-motion.js';

test('v070 waits for real road travel, ignoring the opposite lane, a rebase and carts behind the lens',async()=>{
  const v=locations.find(s=>s.id==='kydathenaion').views.find(f=>f.id==='v070');
  assert.ok(approachDepth(v,-260,-674)<0);
  assert.equal(approachDepth(v,-250,-655),null);
  const worldRoot=new Group(),cart=new Group();
  const i=CART_ROUTES.findIndex(c=>c.roadId==='acharnian_road'),r=CART_ROUTES[i];
  const c={...r,u:r.u0,turn:0,pre:cartPath(ANCIENT_ROADS.find(a=>a.id===r.roadId))};
  worldRoot.add(cart);cart.name='athens-traffic:ox-cart-'+i;
  let time=0;
  function step(){
    advanceCart(c,c.speed*.05);time+=50;
    if(time>35000)worldRoot.position.set(-256,0,768);
    const {x,z}=cartPose(c);
    cart.position.set(x,66,z);
    return time;
  }
  const w=await watchCart({worldRoot},v,step,()=>{});
  assert.ok(w.arrival.waitMs>125000&&w.arrival.waitMs<128000);
  for(let i=0;i<65;i++)step();
  const [x,,z]=w.location();
  assert.ok(approachDepth(v,x,z)>10&&approachDepth(v,x,z)<10.5);
});
