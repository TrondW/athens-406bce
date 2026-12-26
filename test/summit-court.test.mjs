import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {loadAthensTerrain,heightAt,normalAt} from '../src/world/athens_heightfield.js';
import {buildAcropolisPavingTerraces,buildPhotogrammetryAcropolisCliffs,buildAcropolisCliffSeamScreeAndTerraces,
  waitForAcropolisAssets} from '../src/world/athens_acropolis_detail.js';
import {promX,promZ,promYaw,spine,votivePlatforms} from '../src/world/summit-paving.js';
import {porosHalfWidth,promachosPodium} from '../src/arch/promachos-podium.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';
import {earlyWall} from '../src/arch/entrance-court.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

const previous=globalThis.fetch;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=previous}
const site=offlineMonument(()=>buildAcropolisPavingTerraces());
site.updateMatrixWorld(true);
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
const visibleGround=slopeSurface();
const hits=(x,z,object=site)=>{
  ray.ray.origin.set(x,180,z);
  return ray.intersectObject(object);
};
const floor=buildAthensCrowds(null,{acropolis:site},{people:false}).walkableHeightAt;

test('both northern platforms bear at .12 and .42 m without raised or sunken beds',()=>{
  const platforms=site.children.filter(m=>m.name==='acropolis:votive-platform');
  assert.equal(platforms.length,2);
  for(const [i,{x,z,w,d,yaw}] of votivePlatforms.entries()){
    const group=platforms[i],y=heightAt(x,z);
    assert.deepEqual(group.position.toArray(),[x,y,z]);
    assert.equal(group.rotation.y,yaw);
    const [bed,steps]=group.children.map(o=>o.geometry.boundingBox);
    assert.ok(Math.abs(bed.max.y-.12)<1e-6&&steps.min.y===bed.max.y);
    assert.ok(Math.abs(steps.max.y-.73)<1e-6);
    for(const u of [-1,1])for(const v of [-1,1]){
      for(const [inset,top] of [[.05,.12],[.435,.42],[.73,.73]]){
        const p=new Vector3(u*(w/2-inset),0,v*(d/2-inset)).applyMatrix4(group.matrixWorld);
        const [hit]=hits(p.x,p.z,group);
        assert.ok(hit&&Math.abs(hit.point.y-y-top)<.0001);
        assert.ok(visibleGround(p.x,p.z)>y+bed.min.y);
      }
    }
    const cap=group.children[1].geometry.attributes.position;
    const levels=new Set();
    for(let j=0;j<cap.count;j++)levels.add(Math.round(cap.getY(j)*1000));
    assert.ok(levels.has(420)&&levels.has(446)&&!levels.has(390));
  }
});

test('the inner ring clears the poros and the broad substructure stays below all four sides',()=>{
  const {bed}=promachosPodium(),p=bed.attributes.position;
  const cs=Math.cos(promYaw),sn=Math.sin(promYaw);
  const base=heightAt(promX,promZ)+.15;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getZ(i);
    if(Math.max(Math.abs(u),Math.abs(v))<porosHalfWidth+.0001)continue;
    const ground=visibleGround(promX+cs*u+sn*v,promZ-sn*u+cs*v);
    assert.ok(base+p.getY(i)<ground-.10);
  }
});

test('the rock-cut way lies on the ground from the gate to the Parthenon and carries a walker',()=>{
  const way=site.getObjectByName('acropolis:rock-cut-way');
  let met=0;
  // The first few centimetres lie under the threshold of the gate hall.
  for(let i=1;i<spine.length;i++){
    const [x,z]=spine[i-1],[u,v]=spine[i],n=Math.ceil(Math.hypot(u-x,v-z));
    for(let k=0;k<n;k++)for(const w of [-1.6,0,1.6]){
      const l=Math.hypot(u-x,v-z),px=x+(u-x)*k/n-(v-z)/l*w,pz=z+(v-z)*k/n+(u-x)/l*w;
      const [hit]=hits(px,pz,way);
      if(!hit||px<-123.5)continue;
      const lift=hit.point.y-Math.max(heightAt(px,pz),visibleGround(px,pz));
      assert.ok(lift>-.03&&lift<.2,'rock leaves the hill at '+[px,pz,lift]);
      assert.ok(Math.abs(floor(px,pz)-hit.point.y)<.08,'feet leave the rock at '+[px,pz]);
      met++;
    }
  }
  assert.ok(met>380,'way is broken: '+met);
});

test('the terrace walls hold back higher ground and the surveyed flights climb it',()=>{
  // Levels from Stevens: the old temple terrace stands over the Promachos,
  // and the Parthenon terrace 3.77 m over the court to its west.
  assert.ok(heightAt(-70,-40)-heightAt(-90,-39)>1);
  assert.ok(Math.abs(heightAt(-34,2)-heightAt(-60,2)-3.77)<.3);
  let last,rise=0;
  for(let t=0;t<=1;t+=.004){
    const x=-62+26*t,z=1,y=floor(x,z);
    if(last!==undefined){assert.ok(Math.abs(y-last)<.32,'step at '+[x,z,y-last]);rise+=y-last}
    last=y;
  }
  assert.ok(rise>3.2);
});

test('every stone of the early wall is one skin, and its face stays within a hand of the wall',()=>{
  const g=earlyWall(()=>148.6),{position,normal}=g.attributes,ids=g.index.array,seen=new Map();
  // Light broke on every triangle when each had its own corners. Now those of a face share theirs.
  for(const i of ids)seen.set(i,(seen.get(i)??0)+1);
  const shared=[...seen.values()].filter(n=>n>=4).length;
  assert.ok(shared>position.count*.4,`${shared} of ${position.count} corners belong to four triangles or more`);
  for(let i=0;i<normal.count;i++)assert.ok(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<1e-3);
  assert.ok(ids.length/3<80000,`${ids.length/3} triangles`);
});
test('all six headers of every western tread clear the hill and agree with the walking surface',()=>{
  const stairs=site.getObjectByName('acropolis:west-approach-stairs');
  const {position:p,normal:n}=stairs.geometry.attributes;
  let treads=0;
  for(let i=0;i<p.count;i+=4){
    if(n.getY(i)<.999)continue;
    const a=new Vector3().fromBufferAttribute(p,i);
    const b=new Vector3().fromBufferAttribute(p,i+1);
    const c=new Vector3().fromBufferAttribute(p,i+2);
    const d=new Vector3().fromBufferAttribute(p,i+3);
    if(a.distanceTo(b)<.5)continue; // cheek
    const axis=b.clone().sub(a).normalize();
    const depth=d.clone().sub(a);
    assert.ok(depth.addScaledVector(axis,-depth.dot(axis)).length()>.245);
    for(const u of [.05,.5,.95])for(const v of [0,.5,1]){
      const q=a.clone().lerp(b,u).lerp(d.clone().lerp(c,u),v);
      const ground=visibleGround(q.x,q.z);
      assert.ok(q.y>ground+.003&&q.y<ground+.99,'tread at '+[q.x,q.z,q.y-ground]);
      assert.ok(Math.abs(floor(q.x,q.z)-q.y)<.016);
    }
    treads++;
  }
  assert.ok(treads%6===0&&treads>=36*6);
  // Follow the full incline down several oblique courses, including
  // the chamfer and the transition out onto the irregular earth.
  for(const w of [-2.5,-1.55,-.58,.032,.63,1.47,2.36]){
    let last,risers=0;
    for(let run=-.5;run<27;run+=.05){
      const x=-216+(22*run+12*w)/Math.hypot(22,12);
      const z=21+(22*w-12*run)/Math.hypot(22,12);
      const h=floor(x,z);
      if(last!==undefined){
        if(h>last+.12)risers++;
        assert.ok(Math.abs(h-last)<.202,'irregular step at '+[x,z]);
      }
      last=h;
    }
    // The head runs out flush with the hill on the north side.
    assert.ok(risers<=treads/6&&risers>=treads/6-1);
  }
});

test('loaded cliff scans follow the southwest bank and remain below both western step cheeks',async()=>{
  const original=GLTFLoader.prototype.load;
  let outcrops;
  try{
    // Use the original vertex buffers. The game replaces the embedded
    // images with Attic limestone and Node lacks an image decoder.
    GLTFLoader.prototype.load=function(url,ready,progress,fail){
      const data=readFileSync(new URL('..'+url,import.meta.url));
      const reader=new GLTFLoader().register(parser=>({
        name:'geometryOnly',
        beforeRoot(){parser.json.materials=parser.json.materials?.map(()=>({}))},
      }));
      const bytes=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
      reader.parse(bytes,'',asset=>offlineMonument(()=>ready(asset)),fail);
    };
    outcrops=buildPhotogrammetryAcropolisCliffs();
    await waitForAcropolisAssets();
  }finally{GLTFLoader.prototype.load=original}
  assert.ok(outcrops.getObjectByName('acropolis:photogrammetry-coast_land_rocks_02-talus')?.count>80);
  const matrix=new Matrix4(),sample=new Vector3(),up=new Vector3();
  for(const suffix of ['hero','talus']){
    const group=outcrops.getObjectByName('acropolis:photogrammetry-coast_land_rocks_02-'+suffix);
    const vertices=group.geometry.attributes.position;
    let fitted=0;
    for(let i=0;i<group.count;i++){
      group.getMatrixAt(i,matrix);
      const {x,z}=sample.setFromMatrixPosition(matrix);
      if(x< -166||x> -85||z<14||z>61)continue;
      const normal=new Vector3().fromArray(normalAt(x,z,3));
      if(normal.y>.90)continue;
      assert.ok(up.set(0,1,0).transformDirection(matrix).dot(normal)>.999);
      // Check the entire scan, including vertices between the sparse
      // placement probes, against the actual displaced terrain.
      let exposed=0;
      for(let j=0;j<vertices.count;j++){
        sample.fromBufferAttribute(vertices,j).applyMatrix4(matrix);
        const rise=sample.y-visibleGround(sample.x,sample.z);
        if(rise>0)exposed++;
        assert.ok(rise<1.2,'projecting scan at '+sample.toArray());
      }
      assert.ok(exposed>20&&exposed<vertices.count*.45);
      fitted++;
    }
    assert.ok(fitted>=12);
  }
  outcrops.add(offlineMonument(buildAcropolisCliffSeamScreeAndTerraces));
  outcrops.updateMatrixWorld(true);
  const steps=site.getObjectByName('acropolis:west-approach-stairs');
  const {position:p,normal:n}=steps.geometry.attributes;
  let samples=0,below=0;
  for(let i=0;i<p.count;i+=4){
    if(n.getY(i)<.999)continue;
    const a=new Vector3().fromBufferAttribute(p,i);
    const b=new Vector3().fromBufferAttribute(p,i+2);
    for(const t of [.1,.5,.9]){
      const pt=a.clone().lerp(b,t);
      const [rock]=hits(pt.x,pt.z,outcrops);
      samples++;
      if(!rock)continue;
      assert.ok(rock.point.y<pt.y-.02,'protruding rock at '+pt.toArray());
      below++;
    }
  }
  assert.ok(samples%24===0&&samples>=36*24);
  assert.ok(below>2,'too few rocks reach the steps to prove anything: '+below);

  const line=id=>ANCIENT_ROADS.find(r=>r.id===id).pts,ring=line('peripatos');
  const legs=[[line('panathenaic_way').slice(-2),5.5],[ring.slice(-6),2.25],[ring.slice(0,2),2.25]]
    .flatMap(([p,half])=>p.slice(1).map((b,i)=>[...p[i],...b,half]));
  // The final leg of the Way meets the Peripatos on the forecourt. The two
  // sets of scans that framed the entrance used to obscure both surfaces.
  for(const [x,z,u,v,half] of legs){
    const len=Math.hypot(u-x,v-z),tx=(u-x)/len,tz=(v-z)/len;
    for(let s=0;s<len;s+=.54)for(const w of [-.99,-.72,-.38,0,.36,.71,.99]){
      const a=x+s*tx-tz*w*half,b=z+s*tz+tx*w*half;
      if(b>-15)continue;
      const [rock]=hits(a,b,outcrops);
      if(rock)assert.ok(rock.point.y<Math.max(visibleGround(a,b),heightAt(a,b))+.02,'rock through the road at '+[a,b]);
    }
  }
});
