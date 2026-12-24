import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,MeshBasicMaterial,PerspectiveCamera,Raycaster,Vector3} from 'three/webgpu';
import {addStreetHearths} from '../src/city/bread-oven.js';
import {ovenSites,roadsideSupplies,troughSites} from '../src/city/street-supplies.js';
import {createFires} from '../src/materials/gl-fires.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,distToPolylineWithTangent,roadWidthAt} from '../src/city/athens_master_plan.js';
import {touchesBurialPlot} from '../src/city/kerameikos-plots.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {AthensCollisionWorld} from '../src/core/collision_world.js';

test('a clear view through the firebrick arch reaches a lined chamber, open flue and hot hearth',()=>{
  const group=new Group(),mat=new MeshBasicMaterial();
  addStreetHearths(group,()=>0,{stone:mat,water:mat});
  const part=name=>group.getObjectByName('street-oven-'+name);
  const dome=new Mesh(part('dome').geometry,mat);
  const {color}=dome.geometry.attributes;
  for(let i=0;i<color.count;i++){
    // Bevel wear from the stone builder must never become green pigment.
    assert.ok(color.getX(i)>color.getY(i)&&color.getY(i)>color.getZ(i));
  }
  const cast=(from,dir,mesh=dome)=>new Raycaster(new Vector3(...from),
    new Vector3(...dir).normalize()).intersectObject(mesh,false)[0]?.point;
  for(const x of [-.23,0,.23]){
    const back=cast([x,1.282,1.6],[0,0,-1]);
    assert.ok(back.z<-.68&&back.z>-.83);
  }
  for(let i=0;i<=42;i++){
    const a=Math.PI*i/42;
    const arch=cast([.36*Math.cos(a),1.185+.36*Math.sin(a),1.6],[0,0,-1]);
    assert.ok(arch.z>.995&&arch.z<1.01);
  }
  for(const side of [-1,1]){
    assert.ok(cast([side*.35,1.074,1.6],[0,0,-1]).z>.995);
    assert.ok(Math.abs(cast([0,1.074,.78],[side,0,0]).x-.294*side)<.001);
  }
  for(const y of [1.09,1.31,1.532,1.68,1.79,2.11,2.265]){
    for(let i=0;i<64;i++){
      const a=2*Math.PI*i/64;
      if(y<1.48&&Math.cos(a)>.93)continue;
      assert.ok(cast([0,y,-.08],[Math.sin(a),0,Math.cos(a)]),'daylight in the lining at '+[y,a]);
    }
  }
  for(const x of [-.08,0,.08])assert.equal(cast([x,1.33,-.08],[0,1,0]),undefined);
  const lip=cast([.159,3,-.08],[0,-1,0]);
  assert.ok(Math.abs(lip.y-2.307)<.001);
  // The fire kit draws all smoke (c0aa747). Ask it what stands over this oven:
  // one column, up through the vent, and none out of the baking mouth.
  const kit=createFires(),eye=new PerspectiveCamera(50,1.6,.1,500);
  eye.position.set(0,2,6);eye.updateMatrixWorld();
  kit.see(new Mesh(part('fire').geometry,part('fire').material));kit.update(eye,0,0,1080);
  const plume=kit.group.getObjectByName('fires:smoke').geometry;
  assert.equal(plume.instanceCount,1);
  const [x,foot,z,tall]=plume.attributes.iSeat.array,[,wide,,strength]=plume.attributes.iForm.array;
  assert.ok(Math.abs(x)<.001&&Math.abs(z+.08)<.001&&strength>.5);
  // It begins in the throat, is no wider than that, and rises two metres. The
  // pictures it replaced stood three metres high and faded towards the top.
  assert.ok(foot<lip.y&&foot>1.86&&foot+tall>lip.y+1.9,'plume from '+foot+' to '+(foot+tall));
  for(let i=0;i<16;i++){
    const a=Math.PI*i/8,wall=cast([0,foot,-.08],[Math.sin(a),0,Math.cos(a)]);
    assert.ok(Math.hypot(wall.x,wall.z+.08)>wide,'smoke through the wall of the flue');
  }
  const bed=part('coals'),{position:p,uv}=bed.geometry.attributes;
  assert.ok(bed.material.emissiveMap);
  const deck=cast([0,1.45,.24],[0,-1,0],new Mesh(part('stone').geometry,mat)).y;
  let high=-Infinity,hot=0,ash=0;
  for(let i=0;i<p.count;i++){
    if(p.getY(i)<deck)continue;
    high=Math.max(high,p.getY(i)-deck);
    if(uv.getX(i)>.48)hot++;
    if(uv.getX(i)<.32)ash++;
    if(p.getZ(i)>.322)assert.ok(Math.abs(p.getX(i))<.294,'coal through jamb');
  }
  assert.ok(hot>60&&ash>500&&high>.08&&high<.2);
});

test('six ovens, four water troughs and the shop stock leave the lanes and baking spaces open',async()=>{
  const {world,houses,entries}=await prepareWorld();
  const buildings=new AthensCollisionWorld();
  buildings.populateNeighborhoodHouses(houses,entries);
  buildings.populateEnterableBuildings(entries);
  buildings.populateFortificationWalls();
  const check=(x,z)=>{
    assert.equal(buildings.resolveCapsule(x,z,heightAt(x,z),.35).hitTag,null,'obstruction at '+[x,z]);
    assert.ok(!touchesBurialPlot(x,z,.33));
    for(const r of ANCIENT_ROADS)
      assert.ok(distToPolylineWithTangent(x,z,r.pts).dist>roadWidthAt(r,x,z)/2+.43,r.id+' at '+[x,z]);
    for(const r of Object.values(ANCIENT_STREAMS))
      assert.ok(distToPolylineWithTangent(x,z,r.pts).dist>r.width/2+1,'stream at '+[x,z]);
  };
  assert.equal(ovenSites.length,6);
  assert.equal(troughSites.length,4);
  for(const [sites,width,depth,tag] of [[ovenSites,1.04,1.04,'bread-oven'],[troughSites,1.055,.44,'stone-trough']]){
    for(const {x,z,rotY} of sites){
      const c=Math.cos(rotY),s=Math.sin(rotY);
      assert.equal(world.resolveCapsule(x,z,heightAt(x,z)).hitTag,'prop:'+tag);
      for(const u of [-width,-width/2,0,width/2,width]){
        for(const v of [-depth,0,depth])check(x+c*u+s*v,z-s*u+c*v);
        const a=x+c*u+s*(depth+.56),b=z-s*u+c*(depth+.56);
        assert.equal(world.resolveCapsule(a,b,heightAt(a,b)).hitTag,null,'blocked approach at '+[x,z]);
      }
    }
  }
  const {baskets,pitchers}=roadsideSupplies();
  assert.equal(baskets.length,39);
  assert.equal(pitchers.length,7);
  for(const {x,z} of [...baskets,...pitchers]){
    check(x,z);
    assert.equal(world.resolveCapsule(x,z,heightAt(x,z),.16).hitTag,'prop:shop-goods');
  }
});
