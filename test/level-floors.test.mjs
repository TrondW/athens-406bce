// Rooms that a visitor can enter have one level, closed floor each. Where the
// plot falls the difference is taken up at the doors, in treads of a hand.
import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {quarterPoint} from '../src/city/agora-layout.js';
import {fittedPlots,planFloors,floorHeight,quarterFloor,quarterHoles,roomDoors} from '../src/city/quarter-rooms.js';
import {zPlan} from '../src/city/kerameikos-z-plan.js';
import {buildQuarters} from '../src/city/agora-quarters.js';
import {buildSimon} from '../src/city/agora-simon.js';
import {buildTriangle} from '../src/city/agora-triangle.js';
import {buildNorthBlock} from '../src/city/areopagus-block.js';
import {buildIndustrial} from '../src/city/industrial-houses.js';
import {buildZ} from '../src/city/kerameikos-z.js';
import {buildHillSites} from '../src/city/hill-sites.js';

const plots=[...fittedPlots,zPlan].filter(p=>p.wings.length);
before(async()=>{
  const {fetch}=globalThis;
  try{globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));await loadAthensTerrain()}
  finally{globalThis.fetch=fetch}
});

test('no floor of a house one can enter falls more than 5 cm',()=>{
  const sloping=[],p=new Vector3();let area=0;
  for(const build of [buildQuarters,buildSimon,buildTriangle,buildNorthBlock,buildIndustrial,buildZ,buildHillSites])build(heightAt).traverse(m=>{
    if(!m.isMesh||!/clay floor|mortar|earth/.test(m.material.name+m.name))return;
    const {position}=m.geometry.attributes,index=m.geometry.index;
    for(let i=0;i<(index??position).count;i+=3){
      const [a,b,c]=[0,1,2].map(k=>p.fromBufferAttribute(position,index?index.getX(i+k):i+k).clone());
      const n=b.clone().sub(a).cross(c.clone().sub(a)),size=n.length();
      // Slivers, risers and fillets are not floor.
      if(size<.02||n.y/size<.8)continue;
      area+=size/2;
      const fall=Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y);
      if(fall>.05)sloping.push(m.name+' '+fall.toFixed(2)+' at '+a.toArray().map(v=>v.toFixed(1)));
    }
  });
  assert.deepEqual(sloping,[]);
  assert.ok(area>2500,String(area));
});

test('every fitted room has a finished floor to the middle of its walls, above the soil or in a cut',()=>{
  const holes=quarterHoles();
  const cut=(x,z)=>holes.some(q=>{
    let odd=false;
    q.forEach(([a,b],i)=>{const [c,d]=q[(i+1)%4];if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))odd=!odd});
    return odd;
  });
  for(const p of plots){
    const ground=(u,v)=>heightAt(...quarterPoint(p,u,v)),plan=planFloors(p,ground);
    const area=plan.rooms.reduce((s,{rect:[l,t,r,b]})=>s+(r-l)*(b-t),0);
    const wings=p.wings.reduce((s,{rect:[l,t,r,b]})=>s+(r-l)*(b-t),0);
    assert.ok(Math.abs(area-wings)<1e-6,p.id+' rooms cover the wings');
    plan.rooms.forEach(({rect:[l,t,r,b]},i)=>{
      for(let u=l+.3;u<r-.25;u+=.4)for(let v=t+.3;v<b-.25;v+=.4){
        const at=quarterPoint(p,u,v);
        assert.ok(cut(...at)||ground(u,v)<plan.levels[i]-.03,p.id+' soil through the floor '+[u,v]);
        // Feet, furniture and paint agree, except on a tread.
        const feet=quarterFloor(...at,heightAt);
        assert.equal(floorHeight(p,plan,ground)(u,v),plan.levels[i]);
        if(!plan.steps.some(({rect:[a,c,d,e]})=>u>=a-.01&&u<=d+.01&&v>=c-.01&&v<=e+.01))
          assert.ok(Math.abs(feet-plan.levels[i])<1e-6,p.id+' '+[u,v]);
      }
    });
  }
});

test('one steps over every sill by a hand at a time, three treads at most',()=>{
  for(const p of plots){
    const ground=(u,v)=>heightAt(...quarterPoint(p,u,v)),plan=planFloors(p,ground);
    assert.equal(plan.doors.length,roomDoors(p).length);
    for(const d of plan.doors){
      let last=null;
      for(let a=-1.5;a<=1.5;a+=.05){
        const [x,z]=quarterPoint(p,d.at[0]+d.n[0]*a,d.at[1]+d.n[1]*a),y=quarterFloor(x,z,heightAt)??heightAt(x,z);
        if(last!==null)assert.ok(Math.abs(y-last)<.33,p.id+' '+d.at+' '+(y-last).toFixed(2));
        last=y;
      }
      const treads=plan.steps.filter(s=>Math.hypot((s.rect[0]+s.rect[2])/2-d.at[0],(s.rect[1]+s.rect[3])/2-d.at[1])<1.3);
      assert.ok(treads.length<=3,p.id+' '+treads.length);
    }
  }
});
