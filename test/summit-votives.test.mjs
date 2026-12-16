import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument,visitMonument} from '../pipeline/monument-models.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {buildAcropolisStatuaryAndHonorifics,waitForMuseumScans} from '../src/world/athens_sculptures.js';
import {honorifics,summitFootprints,votives} from '../src/world/summit-votives.js';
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
    pieces.push({label,material,x:matrix.elements[12],z:matrix.elements[14],bottom:min.y,top:max.y});
  });
  assert.ok(!casts.some(url=>url.includes('sophocles')));
  const basins=pieces.filter(p=>p.label.startsWith('acropolis:votive-basin'));
  assert.equal(basins.length,6);
  assert.ok(basins.every(p=>p.material.startsWith('smk-votive-')));
  for(const {pos:[x,z],order} of [...honorifics,...votives]){
    // Three stores per-instance coordinates in a Float32Array.
    const layers=pieces.filter(p=>p.x===Math.fround(x)&&p.z===Math.fround(z)).sort((a,b)=>a.bottom-b.bottom);
    assert.equal(layers.length,order?3:2);
    if(order)assert.equal(layers[1].label,'acropolis:honorific-'+order+'-cols');
    for(let i=1;i<layers.length;i++){
      const gap=layers[i].bottom-layers[i-1].top;
      assert.ok(Math.abs(gap)<.0002,layers[i].label+' at '+[x,z]+' has a gap of '+gap);
    }
  }
});

test('summit plinths have distinct footprints and collision, and both routes to the gate remain open',()=>{
  const stones=[...summitFootprints()];
  const radius=p=>p.radius??Math.hypot(p.halfW,p.halfD);
  const hit=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z)).hitTag;
  assert.equal(stones.length,32);
  for(const [i,p] of stones.entries()){
    const [x,z]=p.pos;
    assert.equal(hit(x+.05,z),'acropolis:dedication',String(p.pos));
    for(const q of stones.slice(0,i)){
      const [u,v]=q.pos;
      assert.ok(Math.hypot(u-x,v-z)>radius(p)+radius(q),p.pos+' overlaps '+q.pos);
    }
  }
  for(const path of [
    [[-48,-32],[-50.3,-43],oliveGateVisit],
    [[-26,-34],porchVisit,[-36,-50],[-45,-52],[-50,-59],oliveGateVisit]
  ]){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i];
      const n=Math.ceil(Math.hypot(u-x,v-z)*10);
      for(let j=0;j<=n;j++)assert.equal(hit(x+(u-x)*j/n,z+(v-z)*j/n),null);
    }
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
  const {summitFixtures}=await import('../src/world/summit-votives.js');
  const fixtures=[...summitFixtures()],stones=[...summitFootprints()];
  const radius=p=>p.radius??Math.hypot(p.halfW,p.halfD);
  const hit=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z)).hitTag;
  assert.equal(fixtures.length,33);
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
  const {smallerDedications,summitFixtures,exedraWalls,exedrae,summitSeats}=await import('../src/world/summit-votives.js');
  const other=[...smallerDedications()],arches=[...exedraWalls()];
  const fixtures=[...summitFootprints(),...summitFixtures()];
  const radius=p=>p.radius??Math.hypot(p.halfW,p.halfD);
  const hit=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z)).hitTag;
  assert.equal(other.length,30);
  assert.equal(arches.length,20);
  assert.equal(summitSeats.filter(s=>s.seated).length,6);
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
  const way=[[-86,-34],[-68,-34],[-48,-32],[-26,-34],[-4,-36]];
  for(const [i,[x,z]] of way.slice(0,-1).entries()){
    const [u,v]=way[i+1],n=Math.ceil(Math.hypot(u-x,v-z)*10);
    for(let k=0;k<=n;k++)assert.equal(hit(x+(u-x)*k/n,z+(v-z)*k/n),null);
  }
});
