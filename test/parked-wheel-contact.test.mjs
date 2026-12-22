import {publicPlaces} from '../src/city/public-places.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Raycaster,Vector3} from 'three';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildAthensRoadsAndWaterworks,tripodsGround} from '../src/city/athens_roads.js';
import {agoraSurface} from '../src/city/procession-dressing.js';
import {buildGateStablesAndCarts} from '../src/city/athens_living_props.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {ANCIENT_ROADS,ANCIENT_STREAMS,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,distToPolylineWithTangent,roadWidthAt} from '../src/city/athens_master_plan.js';
import {gateCarts} from '../src/city/barrow.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {touchesBurialPlot} from '../src/city/kerameikos-plots.js';
import {campSites} from '../src/city/long-wall-camp.js';

async function parkedWorld(){
  const saved=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=saved}
  const points=buildAtticaCoreGeometry().attributes.position;
  const soil=terrainSurface(points,heightAt);
  const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks());
  roads.updateMatrixWorld(true);
  const ground=tripodsGround(roads,points);
  const fleet=offlineMonument(()=>buildGateStablesAndCarts(null,ground,agoraSurface(roads,ground),roads));
  fleet.updateMatrixWorld(true);
  return {soil,roads,fleet};
}

const assembled=parkedWorld();
test('all parked wheels, rests and barrow legs meet the rendered terrain and street surfaces',async()=>{
  const {soil,roads,fleet}=await assembled;

  // Check the built meshes independently of the placement sampler. The
  // polygonal iron tyres have their low points either side of the axle.
  const surfaces=[];
  roads.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh)surfaces.push(m)});
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1);
  function gap(p){
    const y=soil(p.x,p.z);
    ray.ray.origin.set(p.x,y+1,p.z);
    return p.y-(ray.intersectObjects(surfaces,false)[0]?.point.y??y);
  }
  const poses=name=>{
    const m=fleet.getObjectByName(name);
    return Array.from({length:m.count},(_,i)=>{
      const pose=new Matrix4();
      m.getMatrixAt(i,pose);
      return pose;
    });
  };
  const rests=poses('agora-cart-timber-rests');
  for(const hand of [true,false]){
    const iron=hand?'athens-handbarrows-iron-strapping':'athens-supply-cart-iron';
    const wood=poses(hand?'athens-wooden-handbarrows':'athens-supply-cart-timber');
    const p=fleet.getObjectByName(iron).geometry.attributes.position;
    const tyres=poses(iron);
    let gateCount=0,meliteCount=0;
    for(const [i,pose] of tyres.entries()){
      const {x,z}=new Vector3().setFromMatrixPosition(pose);
      // Include the entire Sacred Gate yard, south through the last
      // parked shaft. Check the masonry district separately.
      if(x>-770&&x<-632&&z>-846&&z<-691)gateCount++;
      if(x>-574&&x<-404&&z>-381&&z<-102)meliteCount++;
      assert.deepEqual(pose.elements,wood[i].elements);
      const seated=d=>assert.ok(d<=.0001&&d>-.009,'height error '+d+' at '+[x,z]);
      for(const side of [-1,1]){
        const rim=new Map();
        for(let j=0;j<p.count;j++){
          if(p.getX(j)*side<0||p.getY(j)>.002)continue;
          const v=new Vector3().fromBufferAttribute(p,j);
          rim.set(v.toArray().join(','),v.applyMatrix4(pose));
        }
        seated(Math.min(...Array.from(rim.values(),gap)));
        if(hand)seated(gap(new Vector3(side*.35,0,.56).applyMatrix4(pose)));
      }
      if(!hand){
        assert.ok(rests.some(m=>m.equals(pose)));
        seated(gap(new Vector3(0,-.042,1.72).applyMatrix4(pose)));
      }
    }
    assert.equal(gateCount,hand?2:9);
    assert.equal(meliteCount,hand?1:3);
    assert.equal(tyres.length,hand?10:39);
  }
});

test('the eighteen gate wagons and their shafts clear houses, traffic lanes and the riverbank',async()=>{
  const {world}=await prepareWorld();
  let count=0;
  for(const gate of HISTORIC_GATES.filter(g=>g.major)){
    const origin=THEMISTOCLEAN_WALL_RING[gate.idx];
    for(const {x,z,rotY} of gateCarts(gate.id,...origin)){
      count++;
      const c=Math.cos(rotY),s=Math.sin(rotY);
      for(const along of [-1.32,-.66,0,.66,1.32,2,2.68,3.38]){
        for(const across of [-1,-.5,0,.5,1]){
          const u=across*(along>1.32?.52:1.1);
          const a=x+u*c+along*s,b=z-u*s+along*c;
          assert.equal(world.resolveCapsule(a,b,heightAt(a,b)).hitTag,null,gate.id+' at '+[a,b]);
          for(const lane of ANCIENT_ROADS)
            assert.ok(distToPolylineWithTangent(a,b,lane.pts).dist>roadWidthAt(lane,a,b)/2+.25,gate.id+' on '+lane.id);
          for(const stream of Object.values(ANCIENT_STREAMS))
            assert.ok(distToPolylineWithTangent(a,b,stream.pts).dist>stream.width/2+1,gate.id+' on riverbank');
        }
      }
    }
  }
  assert.equal(count,18);
});

test('the gate stables sit on the slope with solid posts, sloped rafters and watertight troughs',async()=>{
  const {soil,fleet}=await assembled;
  const sheds=fleet.children.filter(g=>g.name.startsWith('gate-stable:'));
  // One at each of the six gates and one in each yard of the city plan.
  assert.equal(sheds.length,6+publicPlaces().stables.length);
  for(const shed of sheds){
    const local=(u,h,v)=>new Vector3(u,h,v).applyMatrix4(shed.matrixWorld);
    const part=label=>shed.getObjectByName('gate-stable-'+label);
    const cast=(u,h,v,dy,material)=>{
      const ray=new Raycaster(local(u,h,v),new Vector3(0,dy,0));
      const hits=ray.intersectObject(part(material),false);
      assert.ok(hits.length,shed.name+' missing '+material+' at '+[u,h,v]);
      return hits.map(hit=>hit.point.y);
    };
    for(const z of [-1.9,1.9])for(const x of [-3.65,0,3.65]){
      const p=local(x,0,z),earth=soil(p.x,p.z);
      const sole=cast(x,-2,z,1,'stone')[0],seat=cast(x,6,z,-1,'stone')[0];
      assert.ok(sole<earth-.1&&seat>earth+.15,shed.name+' foundation');
      const foot=cast(x,-2,z,1,'timber')[0];
      assert.ok(Math.abs(foot-seat)<.002,shed.name+' post off plinth');
      const wood=cast(x,6,z,-1,'timber');
      const undersides=cast(x,-2,z,1,'timber');
      // Separate surfaces of the upright and the full-width cross beam.
      assert.ok(Math.abs(wood.at(-1)-undersides[1])<.002,shed.name+' tie off post');
      assert.ok(wood.at(-1)-earth>2.5,shed.name+' headroom');
    }
    const pitch=[-1.86,1.86].map(z=>{
      const roof=cast(.208,-2,z,1,'roof')[0];
      const deck=cast(.208,6,z,-1,'timber')[0];
      assert.ok(Math.abs(roof-deck)<.004,shed.name+' roof off boarding');
      return roof;
    });
    assert.ok(Math.abs((pitch[1]-pitch[0])/3.72-.17)<.0001,shed.name+' roof slope');
    const wet=part('water').geometry.attributes.position;
    const level=cast(.11,3,3.08,-1,'water')[0];
    const rim=cast(.986,3,3.08,-1,'stone')[0];
    assert.ok(rim>level+.07&&rim<level+.09);
    assert.ok(cast(.11,3,3.08,-1,'stone')[0]<level-.28);
    const centre=local(0,wet.getY(0),3.08);
    for(let i=0;i<wet.count;i++){
      const p=new Vector3().fromBufferAttribute(wet,i).applyMatrix4(shed.matrixWorld);
      assert.ok(Math.abs(p.y-level)<1e-6);
      const radius=p.distanceTo(centre);
      if(radius<.01)continue;
      const ray=new Raycaster(centre,p.sub(centre).normalize());
      const wall=ray.intersectObject(part('stone'),false)[0];
      assert.ok(wall&&wall.distance<=radius&&wall.distance>radius-.03,shed.name+' wet edge');
    }
    const roots=part('feed').geometry.attributes.position;
    // Every stem starts just inside the floor of an attached feed bin.
    for(const side of [-1,1]){
      const h=cast(side*1.825,-2,-1.647,1,'timber')[0];
      const stems=[];
      let straw=0;
      for(let i=0;i<roots.count;i++){
        if(roots.getX(i)*side<=0)continue;
        const p=local(roots.getX(i),roots.getY(i),roots.getZ(i));
        if(roots.getZ(i)<-1.29)stems.push(p.y);
        else{
          const gap=p.y-soil(p.x,p.z);
          assert.ok(gap>-.002&&gap<.019,shed.name+' straw off ground');
          if(gap<0)straw++;
        }
      }
      assert.ok(straw>200);
      assert.ok(stems.length>500);
      assert.ok(Math.abs(Math.min(...stems)-h-.066)<.002,shed.name+' loose hay');
    }
  }
});

test('both stable bays are accessible without crossing houses, camp tents, burial plots or roads',async()=>{
  const {soil,fleet}=await assembled;
  const {world,houses,entries}=await prepareWorld();
  const buildings=new AthensCollisionWorld();
  buildings.populateNeighborhoodHouses(houses,entries);
  buildings.populateEnterableBuildings(entries);
  buildings.populateFortificationWalls();
  const tents=campSites().tents;
  for(const gt of HISTORIC_GATES.filter(g=>g.major)){
    const shed=fleet.getObjectByName('gate-stable:'+gt.id);
    const at=(u,v)=>new Vector3(u,0,v).applyMatrix4(shed.matrixWorld);
    for(let i=0;i<=12;i++)for(let j=0;j<=9;j++){
      const {x,z}=at(-4.2+.7*i,-2.5+.68*j);
      assert.equal(buildings.resolveCapsule(x,z,soil(x,z),.68).hitTag,null,gt.id);
      assert.ok(!touchesBurialPlot(x,z,.65),gt.id);
      assert.ok(tents.every(t=>Math.hypot(t.x-x,t.z-z)>4.5*t.scale),gt.id);
      for(const r of ANCIENT_ROADS)
        assert.ok(distToPolylineWithTangent(x,z,r.pts).dist>roadWidthAt(r,x,z)/2+.5,gt.id+' '+r.id);
    }
    const contact=(u,v)=>{
      const {x,z}=at(u,v);
      return world.resolveCapsule(x,z,soil(x,z)).hitTag;
    };
    for(const u of [-1.825,1.825]){
      for(let v=-.71;v<4.24;v+=.15)assert.equal(contact(u,v),null,gt.id+' blocked bay');
      assert.equal(contact(u,-1.42),'prop:gate-stable');
    }
    for(const x of [-3.65,0,3.65])assert.equal(contact(x,1.9),'prop:gate-stable');
    assert.equal(contact(0,3.08),'prop:gate-stable');
  }
});
