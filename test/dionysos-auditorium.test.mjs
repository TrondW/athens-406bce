import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {buildPericleanTheatreOfDionysus,getTheatreTierLayout} from '../src/world/athens_monuments.js';
import {buildDionysosAuditorium} from '../src/arch/dionysos-auditorium.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

let theatre,walk,ground;
const world=new AthensCollisionWorld(),plan=getTheatreTierLayout();
const at=(x,z)=>theatre.localToWorld(new Vector3(x,0,z));
const point=(a,r,u=0)=>at(Math.cos(a)*r+u*Math.sin(a),
  plan.bowlCenterZ-Math.sin(a)*r+u*Math.cos(a));
const level=p=>walk(p.x,p.z)-p.y;
const hit=(p,y)=>world.resolveCapsule(p.x,p.z,p.y+y).hitTag;

before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    theatre=buildPericleanTheatreOfDionysus();
    theatre.updateMatrixWorld(true);
    world.populateMonumentsAndProps();
    walk=buildAthensCrowds(null,{monuments:theatre},{people:false}).walkableHeightAt;
    ground=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  }finally{
    for(const [key,value] of Object.entries({fetch,document,Image})){
      if(value===undefined)delete globalThis[key];
      else globalThis[key]=value;
    }
  }
});

test('all five aisles climb from the orchestra to the final row with no hidden steps',()=>{
  for(const [i,a] of plan.axes.entries()){
    for(const u of [-.55,-.3,-.015,0,.015,.3,.55]){
      const end=plan.rows.at(-1).rInner;
      const stop=i%2 ? end-Math.abs(u)*Math.tan(plan.half) : end*plan.cos;
      let previous=plan.orchestraY;
      for(let r=9;r<stop;r+=.065){
        const p=point(a,r,u),y=level(p);
        assert.ok(y>previous-.01 && y<previous+.215,'aisle '+i+' at '+r+' m');
        assert.ok(y+p.y-ground(p.x,p.z)>.02);
        assert.equal(hit(p,y),null);
        previous=y;
      }
      assert.ok(Math.abs(previous-plan.rimY)<.01);
    }
  }
});

test('the crosswalk continues across all six blocks and meets the wing rails',()=>{
  for(let k=0;k<=500;k++){
    const a=plan.aStart+k/500*plan.tierSpan;
    const p=point(a,plan.diazoma.rMid+plan.curvOff(a,8));
    assert.ok(Math.abs(level(p)-plan.diazoma.yFloor)<.01);
    assert.equal(hit(p,plan.diazoma.yFloor),null);
  }
  for(const rail of plan.rails)
    assert.equal(hit(at(rail.x,rail.z),(rail.from+rail.to)/2-.91),'monument:theatre-rail');
});

test('optional spectator positions land on the actual straight seats in every row',()=>{
  for(const row of plan.tiers)for(const f of [.08,.23,.41,.59,.77,.92]){
    const a=plan.aStart+f*plan.tierSpan;
    const p=point(a,row.rMid+plan.curvOff(a,row.idx)-.26);
    assert.ok(Math.abs(level(p)-row.seatTopY)<.012,'tier '+row.idx+' at '+f);
  }
});

test('the polygonal orchestra clears the coarse terrain triangles across its interior',()=>{
  const g=theatre.getObjectByName('theatre:orchestra').geometry;
  const {position,normal}=g.attributes;
  let faces=0;
  for(let i=0;i<g.index.count;i+=3){
    const ia=g.index.getX(i);
    if(normal.getY(ia)<.99)continue;
    const ib=g.index.getX(i+1),ic=g.index.getX(i+2);
    faces++;
    for(let u=0;u<=50;u++)for(let v=0;v<=50-u;v++){
      const mix=f=>(f(ia)*(50-u-v)+f(ib)*u+f(ic)*v)/50;
      const q=at(mix(j=>position.getX(j)),mix(j=>position.getZ(j)));
      assert.ok(q.y+plan.orchestraY-ground(q.x,q.z)>.02);
    }
  }
  assert.equal(faces,8);
  for(const x of [-9,0,9])for(let z=3.4;z<=11;z+=.09){
    const y=level(at(x,z));
    assert.ok(y>.18 && y<.23);
  }
});

test('bake and renderer share all nine batches, with trestles buried below the drawn surface',()=>{
  const {mb}=buildDionysosAuditorium(heightAt);
  let buried=0;
  for(const [key,b] of Object.entries(mb)){
    const name=key==='earth'?'orchestra':key==='stone'?'stone-proedria':'ikria-'+key;
    const mesh=theatre.getObjectByName('theatre:'+name);
    const {position,normal}=mesh.geometry.attributes;
    assert.deepEqual(position.array,b.P.array,key);
    assert.ok(position.array.every(Number.isFinite),key);
    if(mesh.userData.walkable)assert.ok(mesh.userData.noMerge);
    for(let i=0;i<position.count;i++){
      const point=at(position.getX(i),position.getZ(i));
      const y=point.y+position.getY(i);
      if(mesh.userData.walkable && normal.getY(i)>.78)
        assert.ok(y-ground(point.x,point.z)>.02,key);
      // Only the side vertices remain on the posts. Their end caps are
      // buried in the hill or inside the bearers.
      if(key==='frame' && Math.abs(normal.getY(i))<.01 && y<heightAt(point.x,point.z)-.48){
        assert.ok(y<ground(point.x,point.z)-.05);
        buried++;
      }
    }
  }
  assert.ok(buried>2000);
});
