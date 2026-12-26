import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,Mesh,Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument,visitMonument} from '../pipeline/monument-models.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {buildAcropolisStatuaryAndHonorifics,waitForMuseumScans} from '../src/world/athens_sculptures.js';
import {statueSites} from '../src/sculpt/gallery.js';
import {footing} from './support/statue-feet.mjs';
import {baseSpecs,exedraWalls,honorifics,inscribedBase,smallerDedications,steleCluster,
  steleSpecs,summitFixtures,summitFootprints,votives} from '../src/world/summit-votives.js';
import {distanceToWay,distanceToWorks,spine} from '../src/world/summit-paving.js';
import {porchVisit,oliveGateVisit} from '../src/arch/erechtheion-plan.js';
import {prepareWorld} from '../tools/city-geometry.mjs';

const {world}=await prepareWorld();
const casts=[];
const load=GLTFLoader.prototype.load;
let court;
try{
  // Load the same vertex buffers as the browser. Node has no image decoder
  // for the two clothed figures, whose materials are replaced on arrival.
  GLTFLoader.prototype.load=function(url,ready){
    casts.push(url);
    const bytes=readFileSync(new URL('..'+url,import.meta.url));
    const loader=new GLTFLoader().register(parser=>({
      name:'geometryOnly',
      beforeRoot(){parser.json.materials=parser.json.materials?.map(()=>({}))}
    }));
    loader.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'',ready);
  };
  court=offlineMonument(buildAcropolisStatuaryAndHonorifics);
  await waitForMuseumScans();
}finally{GLTFLoader.prototype.load=load}

test('both column orders and loaded casts meet the moulded stones, including the seated figure',()=>{
  const pieces=[];
  visitMonument(court,(label,geo,matrix,material)=>{
    if(!label.startsWith('acropolis:'))return;
    geo.computeBoundingBox();
    const {min,max}=geo.boundingBox.clone().applyMatrix4(matrix);
    pieces.push({label,geo,matrix,material,x:matrix.elements[12],z:matrix.elements[14],bottom:min.y,top:max.y});
  });
  assert.ok(!casts.some(url=>url.includes('sophocles')));
  const basins=pieces.filter(p=>p.label.startsWith('acropolis:votive-basin'));
  // Two bowls left the entrance court, which takes no free-standing gifts (D24).
  assert.equal(basins.length,2);
  assert.ok(basins.every(p=>p.material.startsWith('smk-votive-')));
  for(const {pos:[x,z],order} of [...honorifics,...votives]){
    // Three stores per-instance coordinates in a Float32Array.
    const layers=pieces.filter(p=>p.x===Math.fround(x)&&p.z===Math.fround(z)).sort((a,b)=>a.bottom-b.bottom);
    const cast=statueSites().find(s=>Math.fround(s.x)===Math.fround(x)&&Math.fround(s.z)===Math.fround(z));
    assert.equal(layers.length,(order?2:1)+!cast);
    if(order)assert.equal(layers[1].label,'acropolis:honorific-'+order+'-cols');
    for(let i=1;i<layers.length;i++){
      const gap=layers[i].bottom-layers[i-1].top;
      assert.ok(Math.abs(gap)<.0002,layers[i].label+' at '+[x,z]+' has a gap of '+gap);
    }
    if(cast){
      const {gap,held}=footing(cast,court);
      assert.ok(Math.abs(cast.y-layers.at(-1).top)<.0002&&held===1&&gap<.001,cast.figure+' overhangs '+[x,z]);
      continue;
    }
    // Equal elevations hid up to 15 cm of overhang on the Ionic
    // capitals. Enclose the entire low scan in its support frame,
    // then check all four extremes with a small dressing margin.
    const base=layers.at(-2),crown=layers.at(-1);
    const toBase=base.matrix.clone().invert().multiply(crown.matrix);
    const bounds=new Box3(),p=crown.geo.attributes.position;
    for(let k=0;k<p.count;k++){
      if(p.getY(k)>crown.geo.boundingBox.min.y+.035)continue;
      bounds.expandByPoint(new Vector3().fromBufferAttribute(p,k).applyMatrix4(toBase));
    }
    const stone=new Mesh(base.geo);
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.051);
    assert.ok(!bounds.isEmpty());
    for(const a of [bounds.min.x-.006,bounds.max.x+.006]){
      for(const b of [bounds.min.z-.006,bounds.max.z+.006]){
        ray.ray.origin.set(a,bounds.min.y+.05,b);
        const [bearing]=ray.intersectObject(stone);
        assert.ok(bearing&&Math.abs(bearing.distance-.05)<.0002,crown.label+' overhangs '+[x,z]);
      }
    }
  }
});

test('the Ionic seats bear on their abaci and the foundations stay in the pedestal batch',()=>{
  const columns=court.getObjectByName('acropolis:honorific-ionic-cols');
  const m=new Mesh(columns.geometry);
  assert.equal(columns.count,3);
  const seats=court.getObjectByName('acropolis:honorific-pedestals');
  assert.equal(seats.count,honorifics.length);
  assert.ok(seats.geometry.boundingBox.min.y<-1.3);
  for(const {pos:[x,z]} of honorifics)assert.ok(!court.children.some(o=>o.isMesh&&
    !o.isInstancedMesh&&o.position.x===x&&o.position.z===z));
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.024);
  for(const x of [-.326,.326])for(const z of [-.291,.291]){
    ray.ray.origin.set(x,4.652,z);
    const [hit]=ray.intersectObject(m);
    assert.ok(hit&&Math.abs(hit.point.y-4.632)<.00002);
  }
});

test('summit plinths have distinct footprints and collision, and both routes to the gate remain open',()=>{
  const stones=[...summitFootprints()];
  const radius=p=>p.radius??Math.hypot(p.halfW,p.halfD);
  const hit=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z)).hitTag;
  assert.equal(stones.length,28);
  assert.equal(steleCluster.length,11);
  const markers=court.getObjectByName('acropolis:votive-cluster-stelai');
  assert.equal(markers.count,steleCluster.length);
  for(const [i,[x,z,rot,s]] of steleCluster.entries()){
    const pose=markers.matrix.clone();
    markers.getMatrixAt(i,pose);
    assert.ok(Math.abs(pose.elements[12]-x)<.00001&&Math.abs(pose.elements[14]-z)<.00001);
    assert.ok(Math.abs(pose.elements[0]-s*Math.cos(rot))<.00001);
    const base=markers.geometry.boundingBox.clone().applyMatrix4(pose);
    assert.ok(base.min.y<heightAt(x,z)-.4);
    assert.ok(stones.some(stone=>stone.pos[0]===x&&stone.pos[1]===z&&stone.rot===rot
      &&stone.halfW===.46*s&&stone.halfD===.31*s));
  }
  for(const [i,p] of stones.entries()){
    const [x,z]=p.pos;
    assert.equal(hit(x+.05,z),'acropolis:dedication',String(p.pos));
    for(const q of stones.slice(0,i)){
      const [u,v]=q.pos;
      assert.ok(Math.hypot(u-x,v-z)>radius(p)+radius(q),p.pos+' overlaps '+q.pos);
    }
  }
  for(const path of [
    [[-48,-32],[-50.3,-43],[-55.5,-58.5],[-55.3,-63],oliveGateVisit],
    [[-26,-34],porchVisit,[-43.6,-48.2],[-52.5,-47.6],[-55.5,-58.5],[-55.3,-63],oliveGateVisit]
  ]){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i];
      const n=Math.ceil(Math.hypot(u-x,v-z)*10);
      for(let j=0;j<=n;j++)assert.equal(hit(x+(u-x)*j/n,z+(v-z)*j/n),null);
    }
  }
});

test('the way, the walls and the flights clear the summit offerings',()=>{
  const blocks=[...summitFootprints(),...summitFixtures(),...smallerDedications(),...exedraWalls()];
  const distance=distanceToWay;
  for(const {pos:[x,z],radius,halfW,halfD} of blocks){
    const r=radius??Math.hypot(halfW,halfD);
    assert.ok(distance(x,z)>r+2.9,[x,z]+' stands in the way');
    assert.ok(distanceToWorks(x,z)>r+.05,[x,z]+' stands in a wall or on the steps');
  }
  const {pos:[x,z],rot}=inscribedBase;
  for(const p of [...steleSpecs,...baseSpecs,{x,z,rot}]){
    const front=distance(p.x+Math.sin(p.rot),p.z+Math.cos(p.rot));
    assert.ok(front<distance(p.x,p.z)-.48,[p.x,p.z]+' turns its inscription away from the path');
  }
});

test('pier caps exactly meet the bases of braziers, urns, columns and Athena Promachos',async()=>{
  const {pedestalGeometry}=await import('../src/sculpt/props.js');
  for(const [w,h] of [[.95,1.25],[.92,.95],[1.35,1.35],[3.05,2.58],[1.55,1.60]]){
    const mesh=pedestalGeometry({w,d:w,h});
    mesh.computeBoundingBox();
    assert.ok(Math.abs(mesh.boundingBox.max.y-h)<1e-6);
    assert.equal(mesh.boundingBox.min.y,0);
    assert.ok(mesh.attributes.normal.array.every(Number.isFinite));
  }
});

test('painted vessels and two ranks of stores clear each other and the west approach',async()=>{
  const {summitStores,storeLayout}=await import('../src/world/summit-stores.js');
  const {summitLocal}=await import('../src/world/parthenon-axis.js');
  for(const store of summitStores){
    const {back,front,painted:[x,z]}=storeLayout(store);
    const group=[...back.map(p=>[...p,.34]),...front.map(p=>[...p,.22]),[x,z,.26],[x+.52,z+.32,.17]];
    for(const [i,[a,b,r]] of group.entries()){
      assert.equal(world.resolveCapsule(a+.02,b,heightAt(a,b)).hitTag,'acropolis:storage');
      assert.ok(Math.abs(summitLocal(a,b)[0])>5);
      for(const [u,v,s] of group.slice(0,i))assert.ok(Math.hypot(a-u,b-v)>r+s);
    }
  }
});

test('each loose drum bears on two level timbers, with an open socket on the exposed face',async()=>{
  const {Raycaster,Vector3,DoubleSide}=await import('three');
  const {masons,workpieces,buildMasons}=await import('../src/world/summit-masons.js');
  const [stone,wood]=buildMasons(heightAt);
  for(const mesh of [stone,wood]){
    mesh.material.side=DoubleSide;
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  }
  const above=new Vector3(0,1,0),below=new Vector3(0,-1,0);
  const cast=(mesh,origin,dir)=>new Raycaster(origin,dir,0,2).intersectObject(mesh,false)[0]?.point;
  const near=(a,b)=>assert.ok(Math.abs(a-b)<.0002,a+' differs from '+b);
  for(const site of masons){
    const {r,h,rotY}=site,c=Math.cos(rotY),s=Math.sin(rotY);
    const point=(x,y,z)=>new Vector3(site.x+x*c+z*s,y,site.z-x*s+z*c);
    for(const {x,z,w,kind} of workpieces(site)){
      const centre=point(x,0,z);
      const y=heightAt(centre.x,centre.z);
      assert.equal(world.resolveCapsule(centre.x+.03,centre.z,y).hitTag,'acropolis:stonework');
      let level;
      for(const side of [-1,1]){
        // The standing drum bears on its outer annulus. Its recessed
        // centre clears the timber by 5 mm.
        const v=kind==='upright'?Math.sqrt((r-.05)**2-(w*.61)**2):0;
        const start=point(x+w*.61*side,y,z+v);
        const timber=cast(wood,start,above);
        assert.ok(timber&&timber.y>heightAt(start.x,start.z));
        const base=cast(stone,start,above);
        near(base.y,timber.y);
        if(level!==undefined)near(base.y,level);
        level=base.y;
      }
      if(kind==='upright'){
        const peg=cast(wood,point(x,level+h+.25,z),below);
        near(peg.y,level+h+.055);
      }
      if(kind==='side'){
        const start=point(x-h/2-.075,level+r,z);
        const hit=cast(stone,start,new Vector3(c,0,-s));
        near(start.distanceTo(hit),.075+.005+.06);
      }
    }
  }
});

test('urns, braziers and benches clear the summit stones and have collision at their visible centres',async()=>{
  const fixtures=[...summitFixtures()],stones=[...summitFootprints()];
  const radius=p=>p.radius??Math.hypot(p.halfW,p.halfD);
  const hit=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z)).hitTag;
  assert.equal(fixtures.length,13);
  for(const p of fixtures){
    const [x,z]=p.pos;
    assert.equal(hit(x+.03,z),'acropolis:'+p.tag,String(p.pos));
    for(const q of stones){
      const [u,v]=q.pos;
      assert.ok(Math.hypot(u-x,v-z)>radius(p)+radius(q),p.pos+' overlaps '+q.pos);
    }
    stones.push(p);
  }
  // The two piers in the gateway and the krater beneath the west
  // foundation used to intersect elevated stairs.
  for(const [x,z] of [[-131.5,-28.5],[-155.5,-18.5],[-41,-10],[12,-52.5]]){
    assert.ok(!['acropolis:urn','acropolis:brazier'].includes(hit(x,z)));
  }
});

test('the feet of all four summit tripods and all free-standing vessels rest on their supports',async()=>{
  const {buildAcropolisBraziers,buildAcropolisPlanterUrns}=await import('../src/world/athens_sculptures.js');
  const {summitUrns,summitBraziers}=await import('../src/world/summit-votives.js');
  const parts=[];
  for(const build of [buildAcropolisBraziers,buildAcropolisPlanterUrns]){
    visitMonument(offlineMonument(build),(name,g,m)=>{
      if(/plants|flames|coals|theatre/.test(name))return;
      g.computeBoundingBox();
      const box=g.boundingBox.clone().applyMatrix4(m);
      parts.push({x:m.elements[12],z:m.elements[14],lo:box.min.y,hi:box.max.y,name});
    });
  }
  for(const {pos:[x,z],pad} of [...summitUrns,...summitBraziers]){
    const layers=parts.filter(p=>Math.hypot(x-p.x,z-p.z)<.001).sort((a,b)=>a.lo-b.lo);
    assert.equal(layers.length,2,String([x,z]));
    const [base,vessel]=layers;
    assert.ok(base.lo<heightAt(x,z));
    // The lower ring of the foot sinks slightly into the stone.
    const seat=base.hi-vessel.lo;
    assert.ok(seat>=-.0001&&seat<.004,vessel.name+' contact '+seat);
    if(pad)assert.ok(Math.abs(base.hi-heightAt(x,z)-pad)<.0001);
  }
});

test('the smaller offerings and curved benches leave the processional path and seating recesses open',async()=>{
  const {exedrae,summitSeats}=await import('../src/world/summit-votives.js');
  const other=[...smallerDedications()],arches=[...exedraWalls()];
  const fixtures=[...summitFootprints(),...summitFixtures()];
  const radius=p=>p.radius??Math.hypot(p.halfW,p.halfD);
  const hit=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z)).hitTag;
  assert.equal(other.length,30);
  assert.equal(arches.length,0);
  assert.equal(summitSeats.filter(s=>s.seated).length,5);
  for(const p of [...other,...arches]){
    const [x,z]=p.pos;
    assert.equal(hit(x+.01,z),'acropolis:'+(p.tag??'dedication'),String(p.pos));
    for(const q of fixtures){
      const [u,v]=q.pos;
      assert.ok(Math.hypot(x-u,z-v)>radius(p)+radius(q),p.pos+' overlaps '+q.pos);
    }
    if(p.tag!=='exedra')fixtures.push(p);
  }
  for(const {pos:[x,z],rot} of exedrae){
    for(let i=0;i<18;i++)assert.equal(hit(x+.1*i*Math.sin(rot),z+.1*i*Math.cos(rot)),null);
  }
  const way=spine.slice(1);
  for(const [i,[x,z]] of way.slice(0,-1).entries()){
    const [u,v]=way[i+1],n=Math.ceil(Math.hypot(u-x,v-z)*10);
    for(let k=0;k<=n;k++)assert.equal(hit(x+(u-x)*k/n,z+(v-z)*k/n),null);
  }
});

test('the eastern mason yard leaves a passage beyond the outer coping of Zeus Polieus',async()=>{
  const {buildMasons}=await import('../src/world/summit-masons.js');
  const {buildCivicHall}=await import('../src/world/athens_monuments.js');
  const {MONUMENTS_406BCE:sites}=await import('../src/data/monuments_406bce.js');
  const precinct=offlineMonument(()=>buildCivicHall({...sites.zeus_polieus,H:3.4,variant:'poros',courtyard:true}));
  precinct.updateMatrixWorld(true);
  const coping=precinct.getObjectByName('podium:chamfered-coping');
  const edge=new Box3().setFromBufferAttribute(coping.geometry.attributes.position).applyMatrix4(coping.matrix).min.z;
  const point=new Vector3();
  for(const mesh of buildMasons(heightAt)){
    const p=mesh.geometry.attributes.position;
    let vertices=0;
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i);
      if(point.x<0)continue;
      precinct.worldToLocal(point);
      assert.ok(edge-point.z>1.2,mesh.name+' too close to the coping');
      vertices++;
    }
    assert.ok(vertices>1000);
  }
  for(let i=0;i<=80;i++){
    const {x,z}=precinct.localToWorld(point.set(6+i*.08,0,edge-.64));
    assert.equal(world.resolveCapsule(x,z,heightAt(x,z)).hitTag,null);
  }
});
