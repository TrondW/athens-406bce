import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildErechtheion} from '../src/world/athens_monuments.js';
import {erechtheionPlan,leafPlan,leaves} from '../src/arch/erechtheion-plan.js';
import {lampFlame,litRooms} from '../src/core/cella-light.js';
import {ceilingPlan} from '../src/arch/erechtheion-cella.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {prepareWorld} from '../tools/city-geometry.mjs';

const {world}=await prepareWorld();
const hall=offlineMonument(()=>buildErechtheion());
hall.updateMatrixWorld(true);
const plan=erechtheionPlan(),{room,cella}=plan;
const walk=buildAthensCrowds(null,{monuments:hall},{people:false}).walkableHeightAt;
const at=(x,y,z)=>hall.localToWorld(new Vector3(x,y,z));
const place=(x,z)=>{const p=at(x,0,z);return {...p,x:p.x,z:p.z,floor:walk(p.x,p.z)-hall.position.y};};

test('one walks from the east porch over the sill into the eastern cella',()=>{
  let before=place(0,8.6).floor;
  for(let z=8.6;z>room.back+1.9;z-=.05){
    const p=place(0,z),y=p.floor;
    assert.ok(Math.abs(y-before)<.72,'step '+(y-before)+' at '+z);
    assert.equal(world.resolveCapsule(p.x,p.z,y+hall.position.y).hitTag,null,'barrier at '+z);
    before=y;
  }
  assert.ok(Math.abs(before-room.floor)<.004,before+' is the floor '+room.floor);
});

test('walls, windows and the open leaves of the door stop the walker',()=>{
  const tag=(x,z)=>{const p=place(x,z);return world.resolveCapsule(p.x,p.z,hall.position.y+room.floor).hitTag;};
  for(const x of [-4.8,-3.4,-2.2,2.2,3.4,4.8])assert.equal(tag(x,(room.front+room.face)/2),'monument:erechtheion');
  for(const s of [-1,1])assert.equal(tag(s*(room.half+.1),2.5),'monument:erechtheion');
  assert.equal(tag(1.2,room.back-.1),'monument:erechtheion');
  for(const {x,z,turn,hand} of leaves(plan)){
    const r=leafPlan.width*.6;
    assert.equal(tag(x+hand*Math.cos(turn)*r,z-hand*Math.sin(turn)*r),'monument:erechtheion-door');
  }
  // The corners of the room behind the leaves stay open.
  assert.equal(tag(3.4,1.2),null);
});

test('the room is dark but for its door and its windows',()=>{
  const list=[];
  hall.traverse(o=>{if(o.isMesh&&o.castShadow&&o.visible)list.push(o);});
  const ray=new Raycaster(),clear=(from,to)=>{
    const p=at(...from),d=at(...to).sub(p),far=d.length();
    ray.set(p,d.normalize());ray.far=far;ray.near=.001;
    // The sun's map holds the far sides of solids, so either side stops the light.
    for(const o of list)for(const m of [o.material].flat())if(m.side===undefined)assert.fail(o.name);
    return !ray.intersectObjects(list,false).length;
  };
  const door=[0,2.4,room.face+1.2];
  assert.ok(clear([0,1.2,2],door));
  for(const {x} of room.windows)assert.ok(clear([x,3.4,4.6],[x,3.4,room.face+1.2]));
  // From the corners of the room nothing outside is seen through the walls.
  for(const x of [-room.half+.05,room.half-.05])for(const y of [room.floor+.05,3.2,room.beam-.2]){
    for(const z of [room.back+.05,2.5]){
      assert.ok(!clear([x,y,z],[Math.sign(x)*(cella.w/2+2),y+1.1,z]),'side wall at '+[x,y,z]);
      assert.ok(!clear([x,y,z],[x*.9,y+9,z+.4]),'ceiling at '+[x,y,z]);
    }
    assert.ok(!clear([x*.98,y,5.2],[x*.98,y,room.face+1]),'pier at '+[x,y]);
  }
});

test('the light of each room keeps to its own walls',()=>{
  const rooms=litRooms(),inside=(r,p)=>p.every((v,i)=>v>r.lo[i]&&v<r.hi[i]);
  assert.equal(rooms.length,4);
  for(const r of rooms){
    assert.equal(r.panes.length,3);
    for(const [x0,z0,x1,z1,y0,y1] of r.panes)assert.ok(y1>y0&&(x0!==x1||z0!==z1));
  }
  const [north,east,maidens,inner]=rooms;
  assert.ok(inside(inner,lampFlame)&&![north,east,maidens].some(r=>inside(r,lampFlame)));
  assert.ok(inside(east,[0,1.7,8]));
  assert.ok(inside(north,[plan.north.x,plan.north.floor+1.7,plan.north.z]));
  assert.ok(inside(maidens,[plan.south.x,3.5,plan.south.z]));
  assert.ok(![east,maidens,inner].some(r=>inside(r,[0,1.7,14])));
  // The coffer over the lamp stands open.
  const {vent}=ceilingPlan(plan);
  assert.ok(Math.hypot(vent.x-lampFlame[0],vent.z-lampFlame[2])<.01);
});
