import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three/webgpu';
import {buildIndustrial,industrialPoint,industrialPlans} from '../src/city/industrial-houses.js';
import {cStoneLayout,c6Pans,c6Clearances,c4South} from '../src/city/industrial-masonry.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {industrialSurface} from '../src/world/attica-ground.js';
import {classifyFinish} from '../src/materials/gl-finish.js';

let c,d,poros,stone;
const edge=i=>industrialPlans[0].outer[i];
const length=([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const area=points=>points.reduce((sum,[x,y],i)=>{
  const [u,v]=points[(i+1)%points.length];
  return sum+(x*v-u*y)/2;
},0);
before(async()=>{
  const old=globalThis.fetch;
  try {
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=old}
  const root=buildIndustrial(heightAt);
  root.updateMatrixWorld(true);
  [c,d]=root.children;
  poros=c.getObjectByName('Industrial house C:poros-bedding');
  stone=c.getObjectByName('Industrial house C:fieldstone');
});

test('the three construction zones leave full bearings except for the existing pan openings',()=>{
  for(const face of [1,2,4]){
    const run=edge(face),span=length(run),left=-.2,right=span+.2;
    const toe=Math.min(-.6,...[left,right].map(u=>{
      const [a,b]=run;
      return heightAt(...industrialPoint(...a.map((n,i)=>n+(b[i]-n)*u/span)))-c.position.y-.34;
    }));
    const pieces=cStoneLayout(face,run,left,right,toe,.41);
    const apertures=face===2?c6Clearances(run):[];
    const solid=(right-left)*(.41-toe)-apertures.reduce((s,p)=>s+(p.right-p.left)*(p.top-p.bottom),0);
    assert.ok(Math.abs(pieces.reduce((s,p)=>s+area(p.points),0)-solid)<1e-8);
    const kinds=new Set(pieces.map(p=>p.kind));
    if(face===1)assert.deepEqual(kinds,new Set(['rough','restored']));
    if(face===2)assert.deepEqual(kinds,new Set(['poros','polygonal','return']));
    if(face===4)assert.deepEqual(kinds,new Set(['fitted','packing']));
    for(const {kind,points} of pieces){
      assert.ok(area(points)>.001);
      for(const [u,y] of points){
        assert.ok(u>=left-1e-6&&u<=right+1e-6&&y>=toe-1e-6&&y<=.410001);
        const z=run[0][1]+u/span*(run[1][1]-run[0][1]);
        if(kind==='rough')assert.ok(z<=c4South+1e-6);
        if(kind==='restored')assert.ok(z>=c4South-1e-6);
      }
    }
  }
});

test('buried poros belongs only below C6–8 and stays separate from the stair material',t=>{
  assert.ok(poros);
  assert.equal(d.getObjectByName('Industrial house D:poros-bedding'),undefined);
  assert.equal(poros.userData.walkable,undefined);
  assert.equal(classifyFinish(poros.material,poros),'stone');
  assert.equal(classifyFinish(stone.material,stone),'rubble');
  const [a,b]=edge(2),run=length(edge(2));
  let minCover=Infinity,outside=Infinity,inside=-Infinity;
  const pos=poros.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const offset=((z-a[1])*(b[0]-a[0])-(x-a[0])*(b[1]-a[1]))/run;
    inside=Math.max(inside,offset);
    outside=Math.min(outside,offset);
    assert.ok(y<=-.34999&&y>=-.60001);
    minCover=Math.min(minCover,industrialSurface(...industrialPoint(x,z))-c.position.y-y);
  }
  assert.ok(inside-outside>.44999&&inside-outside<.45001);
  assert.ok(minCover>0);
  t.diagnostic('Least model soil over a poros vertex in metres '+minCover);
});

test('the C6 pan sections cross the local stone without inventing an external discharge',()=>{
  const [a,b]=edge(2);
  function section(z,y){
    const x=a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]);
    const [u,v]=industrialPoint(x+.45,z),[r,s]=industrialPoint(x-.45,z);
    const ray=new Raycaster(new Vector3(u,c.position.y+y,v),new Vector3(r-u,0,s-v).normalize(),0,.9);
    return ray.intersectObjects([poros,stone],false).length;
  }
  for(const pan of c6Pans){
    for(let k=-3;k<=3;k++){
      const z=pan.z+k*.061;
      const y=pan.y-.059+.069*(k/3)**2;
      assert.equal(section(z,y),0,'blocked tile at '+[z,y]);
    }
    assert.ok(section(pan.z,.23),'no upper bearing');
    assert.ok(section(pan.z,-.42),'no poros below tile');
    assert.ok(section(pan.z+.34,pan.y-.05),'open adjacent wall');
  }
  const pottery=c.getObjectByName('Industrial house C:pottery').geometry.attributes.position;
  assert.ok(Math.max(...Array.from({length:pottery.count},(_,i)=>pottery.getX(i)))<=16.64001);
});

test('both C6 runs clear the partition and floor along every profile, including 20 mm above the pans',t=>{
  // Derive profiles from the finished mesh, independent of the slot helper.
  const material=new MeshBasicMaterial({side:DoubleSide});
  const local=key=>new Mesh(c.getObjectByName('Industrial house C:'+key).geometry,material);
  const obstructions=['fieldstone','poros-bedding','beaten-earth','mudbrick-plaster','ashlar-poros'].map(local);
  const tile=local('pottery').geometry.attributes.position;
  const body=local('pottery-body');
  const rows=new Map();
  for(let i=0;i<tile.count;i++){
    const p=new Vector3().fromBufferAttribute(tile,i);
    if(!rows.has(p.z))rows.set(p.z,[]);
    rows.get(p.z).push(p);
  }
  assert.equal(rows.size,14);
  let traversals=0;
  for(const points of rows.values()){
    points.sort((a,b)=>a.x-b.x);
    const a=points[0],b=points.at(-1);
    assert.ok(Math.abs(a.y-b.y-.059)<1e-6);
    for(const [start,end] of [[a,b],[b,a]])for(const h of [0,.020]){
      const dir=end.clone().sub(start),length=dir.length();
      const ray=new Raycaster(start.clone().add(new Vector3(0,h,0)),dir.normalize(),0,length);
      assert.equal(ray.intersectObjects(obstructions,false).length,0,'blocked at z '+a.z+', height '+h);
      traversals++;
    }
    // The tile body bears on earth. Probe off a facet edge where successive
    // runs meet so an edge shared by two triangles cannot mask an air gap.
    if(Math.abs(a.z-5.47)<1e-5||Math.abs(a.z-7.18)<1e-5){
      for(const k of [.03,.27,.58,.94,.998]){
        const p=a.clone().lerp(b,k);
        p.z+=.02;
        p.y+=.02/.061*.069/9;
        const down=new Raycaster(p,new Vector3(0,-1,0),.001,.030);
        for(const obj of [body,obstructions[2]]){
          const [hit]=down.intersectObject(obj,false);
          assert.ok(hit&&Math.abs(hit.distance-.012)<.00001,'missing support at '+p.x);
        }
      }
    }
  }
  t.diagnostic(traversals+' clear full-length rays');
});

test('C2/C6 has solid returns below and beside the lower pan and a bearing over it',()=>{
  const wall=new Mesh(stone.geometry,new MeshBasicMaterial({side:DoubleSide}));
  const cross=(z,y)=>new Raycaster(new Vector3(12,y,z),new Vector3(1,0,0),0,.9).intersectObject(wall,false);
  assert.equal(cross(7.18,-.21).length,0);
  for(const [z,y] of [[6.92,-.21],[7.44,-.21],[7.18,-.35],[7.18,-.085],[7.18,.084]]){
    const hits=cross(z,y);
    assert.ok(hits.length>=2&&hits.at(-1).point.x-hits[0].point.x>.40,'missing bearing at '+[z,y]);
  }
  for(const z of [6.925,7.435]){
    const contact=new Raycaster(new Vector3(12.43,-.21,z),new Vector3(0,1,0),0,.14)
      .intersectObject(wall,false);
    // The C6/C7 return also enters the southern ray. Require the two
    // opposing faces of the intended bearing at the actual seat height.
    const bearing=contact.filter(hit=>Math.abs(hit.point.y+.141)<.00001);
    for(const sign of [-1,1])assert.ok(bearing.some(hit=>hit.face.normal.y*sign>.999));
  }
  const earth=new Mesh(c.getObjectByName('Industrial house C:beaten-earth').geometry,wall.material);
  const [top]=new Raycaster(new Vector3(12.18,.1,7.18),new Vector3(0,-1,0),0,.14)
    .intersectObject(earth,false);
  assert.ok(Math.abs(top.point.y-(.017-(12.18-5.73)*.006))<1e-5,'court slope over the inferred inlet');
});
