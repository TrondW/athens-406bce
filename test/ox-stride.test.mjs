import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {Box3,Vector3} from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {buildAthensLivingTraffic} from '../src/living/living_traffic.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {cartPath,cartPose} from '../src/living/cart-motion.js';
import {CART_ROUTES} from '../src/city/cart-routes.js';

function wagons(t,ground){
  const data=new Uint8Array(readFileSync(new URL('../src/data/rock-dove.bin',import.meta.url)));
  let swap;
  t.mock.method(GLTFLoader.prototype,'load',(url,callback)=>{swap=callback});
  const traffic=offlineMonument(()=>buildAthensLivingTraffic({},ground,data.buffer));
  const cart=id=>traffic.group.getObjectByName('athens-traffic:ox-cart-'+CART_ROUTES.findIndex(c=>c.roadId===id));
  return {swap,cart,update:traffic.update,colliders:traffic.getDynamicColliders};
}

// Measure the actual lowest vertices, including the model's scale, the
// cart pitch, the axle roll and the individual hoof deformations.
function contact(mesh,ground){
  const p=mesh.geometry.attributes.position,v=new Vector3();
  const soles=Array.from({length:4},()=>[]);
  for(let i=0;i<p.count;i++)if(p.getY(i)<.012){
    soles[Number(p.getX(i)>0)+2*Number(p.getZ(i)>-.2)].push(i);
  }
  assert.ok(soles.every(ids=>ids.length>5));
  return ()=>{
    mesh.updateWorldMatrix(true,false);
    return soles.map(ids=>{
      const box=new Box3();
      let gap=Infinity;
      for(const i of ids){
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
        box.expandByPoint(v);
        gap=Math.min(gap,v.y-ground(v.x,v.z,'wheel'));
      }
      return {gap,at:box.getCenter(new Vector3())};
    });
  };
}

test('the temporary ox walks before the scan loads and settles on all four hooves when braking',t=>{
  const ground=(x,z)=>x*.14-z*.18;
  const {cart,update}=wagons(t,ground);
  const wagon=cart('acharnian_road'),ox=wagon.children[2],feet=contact(ox,ground);
  const player=new Vector3(0,0,5).applyQuaternion(wagon.quaternion).add(wagon.position);
  assert.ok(feet().some(f=>f.gap>.035));
  for(let j=1;j<=90;j++)update(j/30,1/30,player,true);
  const stopped=feet();
  assert.ok(stopped.every(f=>Math.abs(f.gap)<.006));
  update(3.08,.08,player,true);
  assert.deepEqual(feet(),stopped);
  for(let j=1;j<=30;j++)update(3.08+j/30,1/30);
  assert.ok(feet().some(f=>f.gap>.035));
});

const scan=new URL('../external_assets/pbr/models/animals/ox_draft.glb',import.meta.url);
test('at the Acharnian cart passage the scanned hooves hold the road during stance and clear it in turn',
  {skip:!existsSync(scan)&&'Local draft ox scan is unavailable'},async t=>{
    const loader=new GLTFLoader().register(()=>({name:'geometryOnly',loadTexture:async()=>null}));
    const bytes=new Uint8Array(readFileSync(scan));
    const ox=await loader.parseAsync(bytes.buffer,'');
    t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(new URL('..'+url,import.meta.url))));
    await loadAthensTerrain();
    const roads=offlineMonument(buildAthensRoadsAndWaterworks);
    roads.updateMatrixWorld();
    const {walkableHeightAt:ground}=buildAthensCrowds(null,{roads},{people:false});
    const {cart,swap,update}=wagons(t,ground);
    swap(ox);
    const body=id=>cart(id).getObjectByName('athens-traffic:sculpted-ox-root').getObjectByProperty('isMesh',true);
    const mesh=body('acharnian_road'),other=body('street_of_marble_workers');
    assert.equal(mesh.geometry,other.geometry);
    assert.notEqual(mesh.morphTargetInfluences,other.morphTargetInfluences);
    const feet=contact(mesh,ground),lift=[0,0,0,0],held=[0,0,0,0];
    // Use real road travel to the v070 camera and sample the next two
    // seconds at 60 Hz. The cart advances 25 mm every frame.
    for(let j=1;j<=1575;j++)update(j*.08,.08);
    let previous=feet();
    for(let j=1;j<=120;j++){
      update(126+j/60,1/60);
      const now=feet();
      assert.ok(now.filter(f=>f.gap<.001).length>=2);
      now.forEach(({gap,at},i)=>{
        assert.ok(gap>-.009&&gap<.10);
        lift[i]=Math.max(lift[i],gap);
        if(gap<-.002&&previous[i].gap<-.002&&at.distanceTo(previous[i].at)<.002)held[i]++;
      });
      previous=now;
    }
    assert.ok(lift.every(y=>y>.08));
    assert.ok(held.every(n=>n>=55),'planted samples '+held);

    // Actual turning circles, including the Acharnian flight and
    // both kerbs on the narrower workshop street. Check the scanned
    // toes at each frame as well as the yoke at the shaft tips.
    let clock=128;
    for(const [id,start,duration] of [
      ['acharnian_road',186.9,500],
      ['street_of_marble_workers',507.8,900],
      ['street_of_marble_workers',1138.5,1100],
    ]){
      while(clock+.08<start)update(clock+=.08,.08);
      const wagon=cart(id),hooves=contact(body(id),ground);
      const yoke=()=>new Vector3(0,1.08,2.95).applyQuaternion(wagon.quaternion).add(wagon.position);
      const first=new Vector3(0,0,1).applyQuaternion(wagon.quaternion);
      let prev=yoke();
      for(let j=0;j<duration;j++){
        update(clock+=1/60,1/60);
        const next=yoke();
        assert.ok(next.distanceTo(prev)<.045,'yoke jump '+[id,j]);
        // The road stands 7 cm above its verge: a hoof set half over that edge.
        for(const {gap,at} of hooves())assert.ok(gap>-.06&&gap<.106,'toe contact '+[id,j,gap,...at.toArray(),...wagon.position.toArray()]);
        prev=next;
      }
      assert.ok(first.dot(new Vector3(0,0,1).applyQuaternion(wagon.quaternion))<-.98);
    }
  });

test('the ox takes shorter planted side steps as the axle pivots at a road end',t=>{
  const ground=()=>0;
  const {cart,update,colliders}=wagons(t,ground);
  const wagon=cart('acharnian_road'),feet=contact(wagon.children[2],ground);
  // Use the game's full player capsule and the moving wagon bounds.
  // The stair support test measures the same line on the actual grade.
  const world=new AthensCollisionWorld();
  world.addDynamicProvider(colliders);
  const pre=cartPath(ANCIENT_ROADS.find(r=>r.id==='acharnian_road'));
  const lane=Array.from({length:161},(_,i)=>
    cartPose({pre,lane:-2.79,dir:1,u:(30+i*.1)/pre.total,turn:0}));
  // Approach the southern end of the route at its ordinary travel speed.
  for(let j=1;j<=2336;j++)update(j*.08,.08);
  const heading=new Vector3(0,0,1).applyQuaternion(wagon.quaternion);
  let old=feet(),contacts=0,slide=0;
  for(let j=1;j<=500;j++){
    update(186.88+j/60,1/60);
    const now=feet();
    for(const {x,z} of lane)assert.equal(world.resolveCapsule(x,z,0,.42,1.72).hitCount,0);
    for(let i=0;i<4;i++){
      if(Math.max(old[i].gap,now[i].gap)>-.0025)continue;
      contacts++;
      slide+=old[i].at.distanceTo(now[i].at);
    }
    old=now;
  }
  assert.ok(heading.dot(new Vector3(0,0,1).applyQuaternion(wagon.quaternion))<-.99);
  assert.ok(contacts>900);
  assert.ok(slide/contacts<.001,'average drift per planted sample '+slide/contacts);
});
