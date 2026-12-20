import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {loadAthensTerrain,heightAt,normalAt} from '../src/world/athens_heightfield.js';
import {buildAcropolisPavingTerraces,buildPhotogrammetryAcropolisCliffs,buildAcropolisCliffSeamScreeAndTerraces,
  waitForAcropolisAssets} from '../src/world/athens_acropolis_detail.js';
import {inPromachosCourt,promX,promZ,promYaw,spine,votivePlatforms} from '../src/world/summit-paving.js';
import {porosHalfWidth,promachosPodium} from '../src/arch/promachos-podium.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';
import {buildAthensCrowds} from '../src/living/crowds.js';

const previous=globalThis.fetch;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=previous}
const site=offlineMonument(()=>buildAcropolisPavingTerraces(null));
site.updateMatrixWorld(true);
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
const visibleGround=slopeSurface();
const hits=(x,z,object=site)=>{
  ray.ray.origin.set(x,180,z);
  return ray.intersectObject(object);
};
const left=site.getObjectByName('acropolis:flagstones-left');
const right=site.getObjectByName('acropolis:flagstones-right');
const kerb=site.getObjectByName('acropolis:panathenaic-curbs');
const gutter=site.getObjectByName('acropolis:panathenaic-drainage-channels');
const floor=buildAthensCrowds(null,{acropolis:site},{people:false}).walkableHeightAt;
const laneFlags=231;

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

test('all paired paving faces share the diagonal, colour and texture coordinates',()=>{
  assert.equal(left.count,laneFlags+40+12);
  assert.equal(left.count,right.count);
  assert.equal(left.material,right.material);
  assert.deepEqual(left.instanceColor.array,right.instanceColor.array);
  const a=new Matrix4(),b=new Matrix4();
  let joints=0,last;
  for(let i=0;i<left.count;i++){
    left.getMatrixAt(i,a);
    right.getMatrixAt(i,b);
    const onWay=i<laneFlags;
    const area=onWay?2.6:2;
    assert.ok(a.determinant()>area&&b.determinant()>area);
    for(const t of [-.496,0,.496]){
      const p=new Vector3(t,0,t);
      assert.ok(p.clone().applyMatrix4(a).distanceTo(p.applyMatrix4(b))<.00001);
    }
    const near=new Vector3(-.5,0,-.5).applyMatrix4(a);
    const far=new Vector3(.5,0,.5).applyMatrix4(b);
    if(onWay&&i%3){
      assert.ok(last.distanceTo(near)<.005);
      const midpoint=last.lerp(near,.5);
      assert.ok(Math.abs(floor(midpoint.x,midpoint.z)-midpoint.y)<.022);
      joints++;
    }
    last=new Vector3(-.5,0,.5).applyMatrix4(b);
    for(const p of [near,far]){
      assert.ok(Math.abs(p.y-heightAt(p.x,p.z)-(onWay?.25:.11))<.0001);
      assert.equal(inPromachosCourt(p.x,p.z,0),!onWay);
    }
  }
  assert.equal(joints,154);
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
  for(const s of [-1,1])for(const w of [2.813,3.14,3.50,3.885,3.9,3.928]){
    for(const t of [-2.7,-1.5,-.32,.6,1.6,2.55])for(const [u,v] of [[s*w,t],[t,s*w]]){
      const x=promX+u*cs+v*sn,z=promZ-u*sn+v*cs;
      const y=floor(x,z);
      assert.ok(Math.abs(y-heightAt(x,z)-.11)<.025);
      if(w!==3.9){
        const [hit]=hits(x,z);
        assert.ok(hit.object===left||hit.object===right);
      }
    }
  }
});

test('both lips and invert stay visible above the terrain on every stretch of gutter',()=>{
  // For each flag, examine both ends of the adjoining gutter and
  // its midpoint. Look through all meshes, including the rock cuts.
  const a=new Matrix4(),b=new Matrix4();
  let sections=0;
  for(let i=0;i<laneFlags;i++){
    if(i%3===1)continue;
    const sign=i%3===0?-1:1;
    left.getMatrixAt(i,a);
    right.getMatrixAt(i,b);
    for(const k of [.02,.5,.98]){
      const sample=offset=>{
        const v=sign*(.5+offset/2.196);
        const p=new Vector3(-.5,0,v).applyMatrix4(b);
        const q=new Vector3(.5,0,v).applyMatrix4(a);
        const {x,z}=p.lerp(q,k);
        const [hit]=hits(x,z);
        assert.equal(hit?.object,gutter,'channel obstructed near '+[x,z]);
        return hit.point.y-visibleGround(x,z);
      };
      const bottom=sample(.162);
      assert.ok(bottom>.067&&bottom<.103);
      for(const lip of [.031,.293])assert.ok(sample(lip)>bottom+.059);
    }
    sections++;
  }
  assert.equal(sections,154);
});

test('the bends have only narrow stone joints on the inner and outer edge',()=>{
  let bends=0;
  for(let i=1;i<spine.length-1;i++){
    const [x,z]=spine[i];
    if(inPromachosCourt(x,z))continue;
    const dir=j=>new Vector3(spine[j][0]-x,0,spine[j][1]-z).normalize();
    const before=dir(i-1),after=dir(i+1);
    const bisector=before.clone().sub(after).normalize().cross(new Vector3(0,-1,0));
    const scale=1/Math.abs(bisector.x*after.z-bisector.z*after.x);
    for(const offset of [-3.86,-3.46,-2.9,-1.9,-.7,.2,1.5,2.7,3.46,3.86]){
      const cut=new Vector3(x,0,z).addScaledVector(bisector,offset*scale);
      for(const direction of [before,after]){
        const p=cut.clone().addScaledVector(direction,.014);
        const [hit]=hits(p.x,p.z);
        if(Math.abs(offset)>3.6)assert.equal(hit?.object,kerb);
        else if(Math.abs(offset)>3.3)assert.equal(hit?.object,gutter);
        else assert.ok(hit?.object===left||hit?.object===right);
      }
    }
    bends++;
  }
  assert.equal(bends,8);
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
      assert.ok(q.y>ground+.013&&q.y<ground+.99);
      assert.ok(Math.abs(floor(q.x,q.z)-q.y)<.016);
    }
    treads++;
  }
  assert.equal(treads,42*6);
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
    assert.equal(risers,42);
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
  assert.equal(samples,42*8*3);
  assert.ok(below>10);

  // The final leg of the Way crosses the Peripatos diagonally. The two
  // sets of scans that framed the entrance used to obscure both surfaces.
  for(const [x,z,u,v,half] of [[-235,-45,-185,-18,5.5],[-225,25,-195,-50,2.25],[-195,-50,-145,-115,2.25]]){
    const len=Math.hypot(u-x,v-z),tx=(u-x)/len,tz=(v-z)/len;
    for(let s=0;s<len;s+=.54)for(const w of [-.99,-.72,-.38,0,.36,.71,.99]){
      const a=x+s*tx-tz*w*half,b=z+s*tz+tx*w*half;
      if(b>-15)continue;
      const [rock]=hits(a,b,outcrops);
      if(rock)assert.ok(rock.point.y<Math.max(visibleGround(a,b),heightAt(a,b))+.02,'rock through the road at '+[a,b]);
    }
  }
});
