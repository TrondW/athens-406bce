import {wallMoved} from './support/old-plan.mjs';
import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,InstancedMesh,Matrix4,MeshBasicMaterial,PerspectiveCamera,Quaternion,Vector3} from 'three';
import {buildAccessDoors} from '../src/city/access-doors.js';
import {accessDoors,baseLandings,routedLandings,directCenters,directPoints,residentialPaths} from '../src/city/residential-paths.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';

const world=new AthensCollisionWorld(),doors=buildAccessDoors();
const at=(d,u,v=0)=>[d.faceX+u*Math.sin(d.rotY)+v*Math.cos(d.rotY),d.faceZ+u*Math.cos(d.rotY)-v*Math.sin(d.rotY)];
const dist=([x,z],[a,b])=>Math.hypot(x-a,z-b);
let floor;
before(async()=>{
  await cityLayout(false);
  const {houseColliders,siteBases,terraces}=prepareNeighborhoodPlan();
  world.populateNeighborhoodHouses(houseColliders.concat(siteBases));
  world.populateStreetObstacles();
  world.populateFortificationWalls();
  world.populateMonumentsAndProps({animals:false});
  // Fit the same terrace templates under the same houses. The four tile
  // variants have different chips in their coping, so seed matters.
  const root=new Group();
  root.add(doors);
  const shelves=terraces.placements.filter(p=>accessDoors.some(d=>Math.hypot(d.plotX-p.x,d.plotZ-p.z)<1e-5));
  assert.equal(shelves.length,accessDoors.filter(d=>d.edge>0).length);
  const tile=p=>p.splay?4:Number(p.x>=-80)+2*Number(p.z>=-80);
  for(const [key,instances] of Object.entries(Object.groupBy(shelves,tile))){
    const shape=terraces.geometry({seed:Number(key)%4,splay:instances[0].splay});
    const mesh=new InstancedMesh(shape,new MeshBasicMaterial(),instances.length);
    mesh.name='neighborhoods:stepped-terraces:'+key;
    mesh.userData.walkable=true;
    for(const [i,p] of instances.entries()){
      mesh.setMatrixAt(i,new Matrix4().compose(new Vector3(p.x,p.y,p.z),
        new Quaternion().setFromAxisAngle(new Vector3(0,1,0),p.rotY),new Vector3(p.scaleX,p.scaleY,p.scaleZ)));
    }
    root.add(mesh);
  }
  floor=buildAthensCrowds(null,{neighborhoods:root},{people:false,animals:false}).walkableHeightAt;
});

const collision=([x,z])=>world.resolveCapsule(x,z,floor(x,z),.42,1.72);
test('the stone supports each tread and terrace joint, with timber and hardware excluded',t=>{
  for(const m of doors.children){
    const stone=m.name.endsWith(':fieldstone');
    assert.equal(!!m.userData.walkable,stone);
    assert.equal(!!m.userData.walkableChamfers,stone);
  }
  let count=0,high=0,peak=0,largest=0,blocked=0;
  const problems=[];
  for(const [i,d] of accessDoors.entries()){
    if(collision(at(d,.115)).hitCount)blocked++;
    for(let j=0;j<d.n;j++){
      const h=floor(...at(d,d.edge+j*.325+.15),'wheel');
      const delta=h-(d.floor-(j+1)*d.rise);
      count++;
      if(delta>.1){
        // Where there is no raised terrace, the closed sill overlaps
        // the first tread. That part of the stone is behind the capsule.
        assert.ok(!d.edge&&j===0&&!d.existing);
        assert.ok(collision(at(d,.15)).hitCount);
        assert.ok(Math.abs(h-(d.floor+.005))<.001);
        high++;
      }
      peak=Math.max(peak,-delta);
    }
    for(const offset of [-.15,0,.15]){
      let prior=null;
      for(let mm=d.edge?540:150;mm<=(d.edge+d.n*.325+.12)*1000;mm++){
        const h=floor(...at(d,mm/1000,offset),'wheel');
        if(prior!==null){
          largest=Math.max(largest,Math.abs(h-prior));
          if(Math.abs(h-prior)>.25)problems.push([i,offset,mm,h-prior]);
        }
        prior=h;
      }
    }
  }
  t.diagnostic(JSON.stringify({count,high,peak,largest,blocked,problems:problems.slice(0,8)}));
  assert.deepEqual(problems,[]);
  assert.equal(blocked,180);
  assert.equal(high,5);
  assert.equal(count,384);
  assert.ok(peak<.001);
});

class Walker extends StreetWalkerController{_bindEvents(){}}
const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}};
function walk(line,hz){
  const w=new Walker(engine,{target:new Vector3()},{collisionWorld:world,getWalkableY:floor,showAvatar:false});
  const [p,q]=line;
  w.enterAt(...p,Math.atan2(p[0]-q[0],p[1]-q[1]));
  const pos=()=>[w.worldPos.x,w.worldPos.z];
  const r={air:0,hits:0,miss:false,ticks:0,spawn:dist(pos(),p)};
  w.keys.add('w');w.keys.add('alt');
  for(const target of line.slice(1)){
    let k=0;
    while(dist(pos(),target)>.04){
      if(k++>4*hz){r.miss=true;return r}
      const [x,z]=pos();
      w.yaw=Math.atan2(x-target[0],z-target[1]);
      w.update(1/hz);
      r.ticks++;
      if(!w._isGrounded)r.air++;
      if(w.lastCollision.hitCount)r.hits++;
    }
  }
  return r;
}
test('from each closed side entrance the walker can turn onto its own route and return',wallMoved,t=>{
  const issues=[],stats={legs:0,ticks:0,air:0,hits:0,misses:0,spawns:0,fromWall:0,far:0};
  for(const [i,d] of accessDoors.entries()){
    const trace=routedLandings.indexOf(baseLandings+i);
    const goal=trace<0?directPoints[directCenters.findIndex(p=>dist(p,[d.plotX,d.plotZ])<.01)]:residentialPaths[trace].pts[0];
    assert.ok(goal);
    for(const offset of [0,-.15,.15]){
      // Locate the first position the actual closed-house collider permits
      // at this offset, then leave 25 mm between the player and the stop.
      let m=.54;
      while(m<=1&&collision(at(d,m,offset)).hitCount)m+=.005;
      m+=.025;
      assert.ok(m<=1&&!collision(at(d,m,offset)).hitCount);
      stats.fromWall=Math.max(stats.fromWall,m);
      if(m>.57)stats.far++;
      const start=at(d,m,offset),foot=d.edge+d.n*.325+.08;
      const pts=[start];
      if(foot>m+.08)pts.push(at(d,foot,offset));
      pts.push(goal);
      for(const hz of [30,60])for(const dir of [1,-1]){
        const r=walk(dir===1?pts:pts.toReversed(),hz);
        assert.ok(r.ticks>0,'Must move at '+[i,offset,hz,dir]);
        stats.legs++;stats.ticks+=r.ticks;stats.air+=r.air;stats.hits+=r.hits;stats.misses+=+r.miss;
        if(r.spawn>.001)stats.spawns++;
        if(r.air||r.hits||r.miss||r.spawn>.001)issues.push({i,trace,offset,hz,dir,m,...r});
      }
    }
  }
  t.diagnostic(JSON.stringify({stats,plots:[...new Set(issues.map(r=>r.i))],issues:issues.slice(0,5)}));
  assert.equal(stats.legs,2160);
  assert.equal(issues.length,0);
});
