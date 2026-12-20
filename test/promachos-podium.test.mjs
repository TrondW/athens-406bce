import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildColossalAthenaPromachos,waitForMuseumScans} from '../src/world/athens_sculptures.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';

const {fetch}=globalThis,{load}=GLTFLoader.prototype;
let base;
try{
  globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
  await loadAthensTerrain();
  GLTFLoader.prototype.load=function(path,ready){
    assert.equal(path,'/external_assets/scans/athena_promachos.glb');
    const b=readFileSync(new URL('..'+path,import.meta.url));
    this.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'',ready);
  };
  base=offlineMonument(buildColossalAthenaPromachos);
  await waitForMuseumScans();
}finally{
  globalThis.fetch=fetch;
  GLTFLoader.prototype.load=load;
}
// Check the actual local mounting surface without changing the scan.
base.position.set(0,0,0);
base.rotation.y=0;
base.updateMatrixWorld(true);
const upper=base.getObjectByName('promachos:moulded-pedestal');
const near=(a,b,tol=.00005)=>assert.ok(Math.abs(a-b)<tol,a+' expected '+b);
const up=new Vector3(0,1,0),down=new Vector3(0,-1,0);
const first=(mesh,x,y,z,direction)=>new Raycaster(new Vector3(x,y,z),direction,0,.42)
  .intersectObject(mesh,false)[0]?.point;

test('each edge of the bronze cast sits in the slab with a visible marble lip',()=>{
  const figure=base.getObjectByName('athena-promachos-figure-group');
  const cast=figure.children.find(m=>m.userData.noMerge);
  const p=cast.geometry.attributes.position;
  const corners=new Set();
  let count=0,extent=0;
  for(let i=0;i<p.count;i++){
    const {x,y,z}=new Vector3().fromBufferAttribute(p,i).applyMatrix4(cast.matrixWorld);
    if(y>figure.position.y+.01)continue;
    const top=first(upper,x,y+.14,z,down).y;
    assert.ok(top>y&&top<y+.009);
    corners.add(Math.sign(x)+','+Math.sign(z));
    extent=Math.max(extent,Math.abs(x));
    count++;
  }
  const lip=upper.geometry.boundingBox.max.x;
  assert.ok(count>32&&corners.size===4&&extent>2.14&&lip>extent+.045);
  for(const x of [-2.19,2.19])near(first(upper,x,4,.04,down).y,3.867);
  assert.ok(upper.geometry.index.count/3<8000);
  assert.ok(upper.geometry.attributes.normal.array.every(Number.isFinite));
});

test('the inscribed blocks meet the poros bed and retain seven narrow joints per side',()=>{
  const course=base.getObjectByName('promachos:inscribed-course');
  const bed=base.getObjectByName('promachos:poros-foundation');
  near(course.geometry.boundingBox.max.x,2.627);
  for(let side=0;side<4;side++){
    const turn=new Matrix4().makeRotationY(side*Math.PI/2);
    const front=new Vector3(0,0,1).applyMatrix4(turn);
    const across=(u,z)=>new Vector3(u,0,z).applyMatrix4(turn);
    for(let i=0;i<7;i++){
      const x=2.627-.612*(i+1);
      const {x:a,z:b}=across(x+.216,2.456);
      near(first(course,a,.28,b,up).y,.36);
      near(first(bed,a,.55,b,down).y,.36);
      const hit=u=>{
        const o=across(u,2.8);
        return first(course,o.x,.69,o.z,front.clone().negate()).dot(front);
      };
      near(hit(x+.008),2.627);
      near(hit(x-.008),2.627);
      near(hit(x+.0002),2.6232,.0002);
    }
    const v=across(.14,2.9);
    near(first(bed,v.x,.153,v.z,front.clone().negate()).dot(front),2.787);
  }
});

test('both circular reliefs sit in the marble above the foot moulding',()=>{
  const bosses=base.children.filter(g=>g.name==='promachos:bronze-wreath');
  assert.equal(bosses.length,2);
  for(const boss of bosses){
    const sign=Math.sign(boss.position.z);
    const front=new Vector3(0,0,sign);
    for(let j=0;j<32;j++){
      const a=(j+.25)*Math.PI/16;
      const hit=(mesh,r,d)=>{
        const x=r*Math.cos(a),y=boss.position.y+r*Math.sin(a);
        return first(mesh,x,y,sign*(d>0?1.32:1.72),front.clone().multiplyScalar(d)).z*sign;
      };
      const die=hit(upper,.412,-1);
      near(die,1.525);
      assert.ok(hit(boss,.412,1)<die-.002);
      assert.ok(hit(boss,.412,-1)>die+.01);
      assert.ok(hit(upper,.484,-1)>die+.04);
      near(hit(upper,.566,-1),die);
    }
  }
});
